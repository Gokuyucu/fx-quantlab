import { MockMarketDataService, PAIR_METADATA } from './marketDataService';
import type {
  Candle,
  IBrokerService,
  PairMetadata,
  PairSymbol,
  PriceTick,
  Timeframe,
} from '../types/forex';

const BINANCE_SYMBOL_MAP: Record<PairSymbol, string> = {
  'EUR/USD': 'EURUSDT',
  'GBP/USD': 'GBPUSDT',
  'XAU/USD': 'PAXGUSDT', // PAX Gold tracks XAU/USD spot price 1:1
};

const BINANCE_INTERVAL_MAP: Record<Timeframe, string> = {
  '15m': '15m',
  '1H': '1h',
  '4H': '4h',
  '1D': '1d',
};

function roundPrice(price: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(price * factor) / factor;
}

/**
 * Live Public Market Data Service (No API key required).
 * Uses Binance public spot klines/ticker (EURUSDT, GBPUSDT, PAXGUSDT for Gold)
 * with automatic graceful fallback to MockMarketDataService if unreachable.
 */
export class LiveApiMarketDataService implements IBrokerService {
  readonly providerName = 'Canlı Piyasa API (Binance FX/Gold)';
  private fallback = new MockMarketDataService();
  private lastCandles = new Map<string, Candle[]>();
  private open24hMap = new Map<PairSymbol, number>();
  private usingFallback = false;

  get isFallbackActive(): boolean {
    return this.usingFallback;
  }

  getPairMetadata(symbol: PairSymbol): PairMetadata {
    return PAIR_METADATA[symbol];
  }

  getAllPairs(): PairMetadata[] {
    return Object.values(PAIR_METADATA);
  }

  async getHistoricalCandles(
    symbol: PairSymbol,
    timeframe: Timeframe,
    count = 450
  ): Promise<Candle[]> {
    const binanceSym = BINANCE_SYMBOL_MAP[symbol];
    const interval = BINANCE_INTERVAL_MAP[timeframe];
    const meta = PAIR_METADATA[symbol];

    try {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 5000);
      const url = `https://api.binance.com/api/v3/klines?symbol=${binanceSym}&interval=${interval}&limit=${Math.min(
        1000,
        count
      )}`;

      const res = await fetch(url, { signal: controller.signal });
      window.clearTimeout(timeoutId);

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const raw = (await res.json()) as [
        number,
        string,
        string,
        string,
        string,
        string,
        ...unknown[],
      ][];

      const candles: Candle[] = raw.map((k) => ({
        time: Math.floor(k[0] / 1000),
        open: roundPrice(parseFloat(k[1]), meta.decimals),
        high: roundPrice(parseFloat(k[2]), meta.decimals),
        low: roundPrice(parseFloat(k[3]), meta.decimals),
        close: roundPrice(parseFloat(k[4]), meta.decimals),
        volume: Math.round(parseFloat(k[5])),
      }));

      if (candles.length === 0) {
        throw new Error('Empty klines');
      }

      this.usingFallback = false;
      const refIdx = Math.max(0, candles.length - 24);
      this.open24hMap.set(symbol, candles[refIdx].open);
      this.lastCandles.set(`${symbol}_${timeframe}`, candles);
      return candles;
    } catch {
      this.usingFallback = true;
      return this.fallback.getHistoricalCandles(symbol, timeframe, count);
    }
  }

  subscribeTicks(
    symbol: PairSymbol,
    onTick: (tick: PriceTick, updatedCandle: Candle) => void,
    timeframe: Timeframe = '1H'
  ): () => void {
    if (this.usingFallback) {
      return this.fallback.subscribeTicks(symbol, onTick, timeframe);
    }

    const binanceSym = BINANCE_SYMBOL_MAP[symbol];
    const meta = PAIR_METADATA[symbol];
    let stopped = false;

    const pollPrice = async () => {
      if (stopped) return;
      try {
        const res = await fetch(
          `https://api.binance.com/api/v3/ticker/24hr?symbol=${binanceSym}`
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as {
          lastPrice: string;
          priceChangePercent: string;
        };

        const mid = roundPrice(parseFloat(data.lastPrice), meta.decimals);
        const changePct24h = parseFloat(data.priceChangePercent);
        const halfSpread = (meta.spreadPips * meta.pipSize) / 2;
        const bid = roundPrice(mid - halfSpread, meta.decimals);
        const ask = roundPrice(mid + halfSpread, meta.decimals);

        const cacheKey = `${symbol}_${timeframe}`;
        const candles = this.lastCandles.get(cacheKey);
        const last = candles?.[candles.length - 1];

        const updatedCandle: Candle = last
          ? {
              ...last,
              high: roundPrice(Math.max(last.high, mid), meta.decimals),
              low: roundPrice(Math.min(last.low, mid), meta.decimals),
              close: mid,
            }
          : {
              time: Math.floor(Date.now() / 1000),
              open: mid,
              high: mid,
              low: mid,
              close: mid,
              volume: 100,
            };

        if (candles && candles.length > 0) {
          candles[candles.length - 1] = updatedCandle;
        }

        onTick(
          {
            symbol,
            bid,
            ask,
            mid,
            timestamp: Date.now(),
            changePct24h,
          },
          updatedCandle
        );
      } catch {
        // Silent retry or fallback on next cycle
      }
    };

    void pollPrice();
    const timer = window.setInterval(pollPrice, 2500);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }
}

export const liveApiMarketDataService = new LiveApiMarketDataService();
