import type { Candle, IBrokerService, PairMetadata, PairSymbol, PriceTick, Timeframe } from '../types/forex';
import { getAllBistInstruments } from './bistMarketService';

export const PAIR_METADATA: Record<string, PairMetadata> = {
  'EUR/USD': {
    symbol: 'EUR/USD',
    name: 'Euro / US Dollar',
    pipSize: 0.0001,
    decimals: 5,
    contractSize: 100_000,
    pipValuePerStandardLot: 10,
    spreadPips: 0.8,
    basePrice: 1.0842,
    market: 'FOREX',
    currencySymbol: '$',
  },
  'GBP/USD': {
    symbol: 'GBP/USD',
    name: 'British Pound / US Dollar',
    pipSize: 0.0001,
    decimals: 5,
    contractSize: 100_000,
    pipValuePerStandardLot: 10,
    spreadPips: 1.2,
    basePrice: 1.2685,
    market: 'FOREX',
    currencySymbol: '$',
  },
  'XAU/USD': {
    symbol: 'XAU/USD',
    name: 'Gold Spot / US Dollar',
    pipSize: 0.01,
    decimals: 2,
    contractSize: 100,
    pipValuePerStandardLot: 1, // $0.01 move * 100 oz = $1 per pip per 1.00 lot
    spreadPips: 22, // $0.22 spread
    basePrice: 2638.5,
    market: 'FOREX',
    currencySymbol: '$',
  },
};

export function getPairMetadata(symbol: PairSymbol): PairMetadata {
  if (PAIR_METADATA[symbol]) return PAIR_METADATA[symbol];
  const bist = getAllBistInstruments().find(
    (b) => b.symbol === symbol || b.code === symbol
  );
  const cleanCode = symbol.replace('.IS', '');
  return {
    symbol: symbol.endsWith('.IS') ? symbol : `${cleanCode}.IS`,
    name: bist ? `${bist.name} (${bist.type})` : `${cleanCode} BIST`,
    pipSize: 0.01,
    decimals: 2,
    contractSize: 1,
    pipValuePerStandardLot: 0.01, // 1 share * 0.01 move = 0.01 per share
    spreadPips: 2,
    basePrice: bist?.basePrice ?? 50.0,
    market: 'BIST',
    currencySymbol: '₺',
  };
}

const TIMEFRAME_SECONDS: Record<Timeframe, number> = {
  '15m': 15 * 60,
  '1H': 60 * 60,
  '4H': 4 * 60 * 60,
  '1D': 24 * 60 * 60,
};

// Deterministic pseudo-random generator per symbol+timeframe so historical data is consistent
function createSeededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function hashKey(symbol: PairSymbol, timeframe: Timeframe): number {
  const str = `${symbol}_${timeframe}`;
  let h = 1337;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) % 1_000_000_007;
  }
  return h;
}

function roundPrice(price: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(price * factor) / factor;
}

/**
 * Realistic Mock Market Data & Paper Broker Feed.
 * Generates multi-regime OHLCV candles (trend + mean-reversion + volatility clustering)
 * and emits live ticks every ~1.2s.
 */
export class MockMarketDataService implements IBrokerService {
  readonly providerName = 'QuantSim Feed (Mock / OANDA-Ready)';
  private candleCache = new Map<string, Candle[]>();
  private open24hMap = new Map<PairSymbol, number>();

  getPairMetadata(symbol: PairSymbol): PairMetadata {
    return getPairMetadata(symbol);
  }

  getAllPairs(): PairMetadata[] {
    return Object.values(PAIR_METADATA);
  }

  async getHistoricalCandles(symbol: PairSymbol, timeframe: Timeframe, count = 450): Promise<Candle[]> {
    const cacheKey = `${symbol}_${timeframe}`;
    const existing = this.candleCache.get(cacheKey);
    if (existing && existing.length >= count) {
      return existing.slice(-count);
    }

    const meta = getPairMetadata(symbol);
    const tfSec = TIMEFRAME_SECONDS[timeframe];
    const nowSec = Math.floor(Date.now() / 1000);
    const alignedNow = Math.floor(nowSec / tfSec) * tfSec;
    const rng = createSeededRandom(hashKey(symbol, timeframe));

    const tfVolMultiplier = Math.sqrt(tfSec / 3600);
    const baseStepVol =
      meta.market === 'BIST'
        ? meta.basePrice * 0.0085 * tfVolMultiplier
        : symbol === 'XAU/USD'
          ? 3.8 * tfVolMultiplier
          : 0.0011 * tfVolMultiplier;

    const candles: Candle[] = [];
    // Start slightly offset so price arrives near basePrice
    let price = meta.basePrice * (0.985 + rng() * 0.02);
    let trendBias = 0;

    for (let i = count - 1; i >= 0; i--) {
      const time = alignedNow - i * tfSec;

      // Regime switching every ~35 bars for realistic swings (creates RSI < 30 & > 70 setups)
      if (i % 35 === 0) {
        trendBias = (rng() - 0.48) * baseStepVol * 0.45;
      }

      // Box-Muller normal-ish distribution
      const u1 = Math.max(1e-6, rng());
      const u2 = rng();
      const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);

      // Mean reversion pull toward basePrice
      const meanReversion = (meta.basePrice - price) * 0.015;
      const open = price;
      const delta = z * baseStepVol + trendBias + meanReversion;
      const close = Math.max(meta.pipSize * 10, open + delta);

      const wickUp = Math.abs(rng() * baseStepVol * 0.85);
      const wickDown = Math.abs(rng() * baseStepVol * 0.85);
      const high = Math.max(open, close) + wickUp;
      const low = Math.max(meta.pipSize * 5, Math.min(open, close) - wickDown);

      const volume = Math.round(800 + rng() * 4200 + Math.abs(delta / baseStepVol) * 1500);

      candles.push({
        time,
        open: roundPrice(open, meta.decimals),
        high: roundPrice(high, meta.decimals),
        low: roundPrice(low, meta.decimals),
        close: roundPrice(close, meta.decimals),
        volume,
      });

      price = close;
    }

    // Track 24h reference price
    const refIdx = Math.max(0, candles.length - 24);
    this.open24hMap.set(symbol, candles[refIdx].open);

    this.candleCache.set(cacheKey, candles);
    return candles;
  }

  subscribeTicks(
    symbol: PairSymbol,
    onTick: (tick: PriceTick, updatedCandle: Candle) => void,
    timeframe: Timeframe = '1H'
  ): () => void {
    const meta = getPairMetadata(symbol);
    const tfSec = TIMEFRAME_SECONDS[timeframe];
    const tickVol =
      meta.market === 'BIST'
        ? meta.basePrice * 0.0015
        : symbol === 'XAU/USD'
          ? 0.55
          : 0.00018;

    const timer = window.setInterval(async () => {
      const cacheKey = `${symbol}_${timeframe}`;
      let candles = this.candleCache.get(cacheKey);
      if (!candles || candles.length === 0) {
        candles = await this.getHistoricalCandles(symbol, timeframe);
      }

      const last = candles[candles.length - 1];
      const nowSec = Math.floor(Date.now() / 1000);
      const alignedNow = Math.floor(nowSec / tfSec) * tfSec;

      const randomMove = (Math.random() - 0.495) * tickVol;
      const nextMid = roundPrice(Math.max(meta.pipSize * 10, last.close + randomMove), meta.decimals);

      let updatedCandle: Candle;
      if (alignedNow > last.time) {
        updatedCandle = {
          time: alignedNow,
          open: last.close,
          high: Math.max(last.close, nextMid),
          low: Math.min(last.close, nextMid),
          close: nextMid,
          volume: Math.round(50 + Math.random() * 150),
        };
        candles.push(updatedCandle);
      } else {
        updatedCandle = {
          ...last,
          high: roundPrice(Math.max(last.high, nextMid), meta.decimals),
          low: roundPrice(Math.min(last.low, nextMid), meta.decimals),
          close: nextMid,
          volume: last.volume + Math.round(10 + Math.random() * 45),
        };
        candles[candles.length - 1] = updatedCandle;
      }

      const halfSpread = (meta.spreadPips * meta.pipSize) / 2;
      const bid = roundPrice(nextMid - halfSpread, meta.decimals);
      const ask = roundPrice(nextMid + halfSpread, meta.decimals);
      const ref24h = this.open24hMap.get(symbol) ?? meta.basePrice;
      const changePct24h = ((nextMid - ref24h) / ref24h) * 100;

      onTick(
        {
          symbol,
          bid,
          ask,
          mid: nextMid,
          timestamp: Date.now(),
          changePct24h,
        },
        updatedCandle
      );
    }, 1200);

    return () => window.clearInterval(timer);
  }
}

export const marketDataService = new MockMarketDataService();
