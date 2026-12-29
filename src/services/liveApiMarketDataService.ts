import { Capacitor } from '@capacitor/core';
import { getPairMetadata, MockMarketDataService, PAIR_METADATA } from './marketDataService';
import type {
  Candle,
  IBrokerService,
  PairMetadata,
  PairSymbol,
  PriceTick,
  Timeframe,
} from '../types/forex';

const isCorsFreeNative = (): boolean =>
  Boolean(window.electronMarketApi?.fetchJson) || Capacitor.isNativePlatform();

declare global {
  interface Window {
    electronMarketApi?: {
      fetchJson: (
        url: string,
        options?: { method?: string; headers?: Record<string, string>; body?: string }
      ) => Promise<unknown>;
      openTradingView?: (symbol: string) => Promise<void>;
      loadState?: () => Promise<unknown>;
      saveState?: (state: unknown) => Promise<boolean>;
    };
  }
}

export type LiveConnectionState = 'connecting' | 'live' | 'fallback';

const YAHOO_SYMBOL_MAP: Record<PairSymbol, string> = {
  'EUR/USD': 'EURUSD=X',
  'GBP/USD': 'GBPUSD=X',
  'XAU/USD': 'GC=F',
};

const YAHOO_INTERVAL_MAP: Record<Timeframe, { interval: string; range: string }> = {
  '15m': { interval: '15m', range: '5d' },
  '1H': { interval: '1h', range: '1mo' },
  '4H': { interval: '1h', range: '3mo' }, // aggregated to 4H or 1h
  '1D': { interval: '1d', range: '2y' },
};

const KRAKEN_PAIR_MAP: Record<PairSymbol, string> = {
  'EUR/USD': 'EURUSD',
  'GBP/USD': 'GBPUSD',
  'XAU/USD': 'PAXGUSD',
};

const KRAKEN_INTERVAL_MAP: Record<Timeframe, number> = {
  '15m': 15,
  '1H': 60,
  '4H': 240,
  '1D': 1440,
};

function roundPrice(price: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(price * factor) / factor;
}

async function fetchJsonSafe<T>(url: string): Promise<T> {
  if (window.electronMarketApi?.fetchJson) {
    return (await window.electronMarketApi.fetchJson(url)) as T;
  }
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as T;
  } finally {
    window.clearTimeout(timeout);
  }
}

interface YahooChartResponse {
  chart?: {
    result?: Array<{
      meta?: {
        regularMarketPrice?: number;
        chartPreviousClose?: number;
      };
      timestamp?: number[];
      indicators?: {
        quote?: Array<{
          open?: Array<number | null>;
          high?: Array<number | null>;
          low?: Array<number | null>;
          close?: Array<number | null>;
          volume?: Array<number | null>;
        }>;
      };
    }>;
  };
}

interface KrakenOhlcResponse {
  error?: string[];
  result?: Record<string, Array<[number, string, string, string, string, string, string, number]>>;
}

interface KrakenTickerResponse {
  error?: string[];
  result?: Record<
    string,
    {
      a: [string, string, string]; // ask
      b: [string, string, string]; // bid
      c: [string, string]; // last trade closed
      o: string; // today's opening price
    }
  >;
}

/**
 * Real-Time Forex & Gold Market Data Service.
 * - In Electron (.exe): fetches real Yahoo Finance FX & Gold data (EURUSD=X, GBPUSD=X, GC=F)
 *   via CORS-free IPC bridge.
 * - In Browser: fetches real Kraken Public API (EURUSD, GBPUSD, PAXGUSD).
 * - Automatically falls back to MockMarketDataService only if offline/blocked,
 *   and accurately reports connection state to the UI.
 */
export class LiveApiMarketDataService implements IBrokerService {
  private fallback = new MockMarketDataService();
  private lastCandles = new Map<string, Candle[]>();
  private open24hMap = new Map<PairSymbol, number>();
  private symbolStatus = new Map<PairSymbol, LiveConnectionState>();
  private statusListeners = new Set<(state: LiveConnectionState, sourceLabel: string) => void>();
  private activeSourceLabel = 'Bağlanıyor...';

  get providerName(): string {
    return this.activeSourceLabel;
  }

  get connectionState(): LiveConnectionState {
    const states = Array.from(this.symbolStatus.values());
    if (states.some((s) => s === 'live')) return 'live';
    if (states.length > 0 && states.every((s) => s === 'fallback')) return 'fallback';
    return 'connecting';
  }

  onStatusChange(listener: (state: LiveConnectionState, sourceLabel: string) => void): () => void {
    this.statusListeners.add(listener);
    listener(this.connectionState, this.activeSourceLabel);
    return () => this.statusListeners.delete(listener);
  }

  private updateStatus(symbol: PairSymbol, state: LiveConnectionState, label: string) {
    this.symbolStatus.set(symbol, state);
    this.activeSourceLabel = label;
    const agg = this.connectionState;
    this.statusListeners.forEach((cb) => cb(agg, label));
  }

  getPairMetadata(symbol: PairSymbol): PairMetadata {
    return getPairMetadata(symbol);
  }

  getAllPairs(): PairMetadata[] {
    return Object.values(PAIR_METADATA);
  }

  private async fetchYahooCandles(symbol: PairSymbol, timeframe: Timeframe): Promise<Candle[]> {
    const ySym = YAHOO_SYMBOL_MAP[symbol] ?? symbol;
    const { interval, range } = YAHOO_INTERVAL_MAP[timeframe];
    const meta = getPairMetadata(symbol);
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
      ySym
    )}?interval=${interval}&range=${range}`;

    const data = await fetchJsonSafe<YahooChartResponse>(url);
    const result = data.chart?.result?.[0];
    const timestamps = result?.timestamp ?? [];
    const quote = result?.indicators?.quote?.[0];
    if (!quote || timestamps.length === 0) {
      throw new Error('Empty Yahoo Finance data');
    }

    const candles: Candle[] = [];
    for (let i = 0; i < timestamps.length; i++) {
      const o = quote.open?.[i];
      const h = quote.high?.[i];
      const l = quote.low?.[i];
      const c = quote.close?.[i];
      if (o == null || h == null || l == null || c == null) continue;
      candles.push({
        time: timestamps[i],
        open: roundPrice(o, meta.decimals),
        high: roundPrice(h, meta.decimals),
        low: roundPrice(l, meta.decimals),
        close: roundPrice(c, meta.decimals),
        volume: Math.round(quote.volume?.[i] ?? 1000),
      });
    }

    if (candles.length === 0) throw new Error('No valid candles');
    return candles;
  }

  private async fetchKrakenCandles(symbol: PairSymbol, timeframe: Timeframe): Promise<Candle[]> {
    const kPair = KRAKEN_PAIR_MAP[symbol];
    if (!kPair) {
      throw new Error('Kraken only supports Forex/Gold');
    }
    const interval = KRAKEN_INTERVAL_MAP[timeframe];
    const meta = getPairMetadata(symbol);
    const url = `https://api.kraken.com/0/public/OHLC?pair=${kPair}&interval=${interval}`;

    const data = await fetchJsonSafe<KrakenOhlcResponse>(url);
    if (data.error && data.error.length > 0) {
      throw new Error(data.error.join(', '));
    }

    const resultObj = data.result ?? {};
    const pairKey = Object.keys(resultObj).find((k) => k !== 'last');
    if (!pairKey) throw new Error('Kraken pair not found');

    const raw = resultObj[pairKey];
    const candles: Candle[] = raw.map((row) => ({
      time: row[0],
      open: roundPrice(parseFloat(row[1]), meta.decimals),
      high: roundPrice(parseFloat(row[2]), meta.decimals),
      low: roundPrice(parseFloat(row[3]), meta.decimals),
      close: roundPrice(parseFloat(row[4]), meta.decimals),
      volume: Math.round(parseFloat(row[6]) || 100),
    }));

    if (candles.length === 0) throw new Error('Empty Kraken OHLC');
    return candles;
  }

  async getHistoricalCandles(
    symbol: PairSymbol,
    timeframe: Timeframe,
    count = 450
  ): Promise<Candle[]> {
    try {
      let candles: Candle[];
      let label: string;

      if (isCorsFreeNative()) {
        candles = await this.fetchYahooCandles(symbol, timeframe);
        label = 'Canlı Piyasa (Yahoo Finance FX/BIST)';
      } else {
        candles = await this.fetchKrakenCandles(symbol, timeframe);
        label = 'Canlı Piyasa (Kraken FX/Altın)';
      }

      const sliced = candles.slice(-count);
      const refIdx = Math.max(0, sliced.length - 24);
      this.open24hMap.set(symbol, sliced[refIdx].open);
      this.lastCandles.set(`${symbol}_${timeframe}`, sliced);
      this.updateStatus(symbol, 'live', label);
      return sliced;
    } catch {
      this.updateStatus(symbol, 'fallback', 'Simülasyon (Canlı API Bağlanamadı)');
      return this.fallback.getHistoricalCandles(symbol, timeframe, count);
    }
  }

  subscribeTicks(
    symbol: PairSymbol,
    onTick: (tick: PriceTick, updatedCandle: Candle) => void,
    timeframe: Timeframe = '1H'
  ): () => void {
    const meta = getPairMetadata(symbol);
    let stopped = false;
    let fallbackUnsub: (() => void) | null = null;
    let consecutiveErrors = 0;

    const activateFallback = () => {
      if (fallbackUnsub || stopped) return;
      this.updateStatus(symbol, 'fallback', 'Simülasyon (Canlı API Bağlanamadı)');
      fallbackUnsub = this.fallback.subscribeTicks(symbol, onTick, timeframe);
    };

    const pollLiveTick = async () => {
      if (stopped || fallbackUnsub) return;

      try {
        let mid: number;
        let bid: number;
        let ask: number;
        let changePct24h: number;
        let label: string;

        if (isCorsFreeNative()) {
          const ySym = YAHOO_SYMBOL_MAP[symbol] ?? symbol;
          const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
            ySym
          )}?interval=1m&range=1d`;
          const data = await fetchJsonSafe<YahooChartResponse>(url);
          const result = data.chart?.result?.[0];
          const price = result?.meta?.regularMarketPrice;
          if (!price) throw new Error('No Yahoo price');
          const prevClose = result?.meta?.chartPreviousClose ?? price;

          mid = roundPrice(price, meta.decimals);
          const halfSpread = (meta.spreadPips * meta.pipSize) / 2;
          bid = roundPrice(mid - halfSpread, meta.decimals);
          ask = roundPrice(mid + halfSpread, meta.decimals);
          changePct24h = prevClose > 0 ? ((mid - prevClose) / prevClose) * 100 : 0;
          label = 'Canlı Piyasa (Yahoo Finance FX/BIST)';
        } else {
          const kPair = KRAKEN_PAIR_MAP[symbol];
          if (!kPair) throw new Error('No Kraken pair for BIST');
          const url = `https://api.kraken.com/0/public/Ticker?pair=${kPair}`;
          const data = await fetchJsonSafe<KrakenTickerResponse>(url);
          if (data.error && data.error.length > 0) throw new Error(data.error.join(', '));
          const resultObj = data.result ?? {};
          const key = Object.keys(resultObj)[0];
          if (!key) throw new Error('Empty Kraken ticker');

          const ticker = resultObj[key];
          ask = roundPrice(parseFloat(ticker.a[0]), meta.decimals);
          bid = roundPrice(parseFloat(ticker.b[0]), meta.decimals);
          mid = roundPrice(parseFloat(ticker.c[0]) || (bid + ask) / 2, meta.decimals);
          const openToday = parseFloat(ticker.o) || mid;
          changePct24h = openToday > 0 ? ((mid - openToday) / openToday) * 100 : 0;
          label = 'Canlı Piyasa (Kraken FX/Altın)';
        }

        consecutiveErrors = 0;
        this.updateStatus(symbol, 'live', label);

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
        consecutiveErrors += 1;
        if (consecutiveErrors >= 2) {
          activateFallback();
        }
      }
    };

    void pollLiveTick();
    const timer = window.setInterval(pollLiveTick, 2000);

    return () => {
      stopped = true;
      window.clearInterval(timer);
      if (fallbackUnsub) fallbackUnsub();
    };
  }
}

export const liveApiMarketDataService = new LiveApiMarketDataService();
