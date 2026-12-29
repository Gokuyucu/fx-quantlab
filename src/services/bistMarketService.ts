import type { Candle } from '../types/forex';

export type BistAssetType = 'HISSE' | 'FON';

export interface BistInstrument {
  symbol: string; // e.g. THYAO.IS
  code: string; // e.g. THYAO
  name: string;
  type: BistAssetType;
  sector: string;
  basePrice: number;
}

export const BIST_UNIVERSE: BistInstrument[] = [
  // BIST 30 / Yüksek Hacimli Hisseler
  { symbol: 'THYAO.IS', code: 'THYAO', name: 'Türk Hava Yolları', type: 'HISSE', sector: 'Ulaştırma', basePrice: 294.5 },
  { symbol: 'ASELS.IS', code: 'ASELS', name: 'Aselsan', type: 'HISSE', sector: 'Savunma', basePrice: 72.4 },
  { symbol: 'GARAN.IS', code: 'GARAN', name: 'Garanti BBVA', type: 'HISSE', sector: 'Bankacılık', basePrice: 124.8 },
  { symbol: 'AKBNK.IS', code: 'AKBNK', name: 'Akbank', type: 'HISSE', sector: 'Bankacılık', basePrice: 63.2 },
  { symbol: 'YKBNK.IS', code: 'YKBNK', name: 'Yapı Kredi', type: 'HISSE', sector: 'Bankacılık', basePrice: 30.8 },
  { symbol: 'ISCTR.IS', code: 'ISCTR', name: 'İş Bankası (C)', type: 'HISSE', sector: 'Bankacılık', basePrice: 13.95 },
  { symbol: 'KCHOL.IS', code: 'KCHOL', name: 'Koç Holding', type: 'HISSE', sector: 'Holding', basePrice: 189.2 },
  { symbol: 'SAHOL.IS', code: 'SAHOL', name: 'Sabancı Holding', type: 'HISSE', sector: 'Holding', basePrice: 96.4 },
  { symbol: 'TUPRS.IS', code: 'TUPRS', name: 'Tüpraş', type: 'HISSE', sector: 'Enerji', basePrice: 152.6 },
  { symbol: 'EREGL.IS', code: 'EREGL', name: 'Ereğli Demir Çelik', type: 'HISSE', sector: 'Metal', basePrice: 24.1 },
  { symbol: 'BIMAS.IS', code: 'BIMAS', name: 'BİM Mağazalar', type: 'HISSE', sector: 'Perakende', basePrice: 518.0 },
  { symbol: 'SISE.IS', code: 'SISE', name: 'Şişecam', type: 'HISSE', sector: 'Cam / Sanayi', basePrice: 41.3 },
  { symbol: 'TCELL.IS', code: 'TCELL', name: 'Turkcell', type: 'HISSE', sector: 'Telekom', basePrice: 98.7 },
  { symbol: 'PGSUS.IS', code: 'PGSUS', name: 'Pegasus', type: 'HISSE', sector: 'Ulaştırma', basePrice: 231.4 },
  { symbol: 'FROTO.IS', code: 'FROTO', name: 'Ford Otosan', type: 'HISSE', sector: 'Otomotiv', basePrice: 965.0 },
  { symbol: 'TOASO.IS', code: 'TOASO', name: 'Tofaş Oto', type: 'HISSE', sector: 'Otomotiv', basePrice: 214.5 },
  { symbol: 'SASA.IS', code: 'SASA', name: 'SASA Polyester', type: 'HISSE', sector: 'Kimya', basePrice: 4.18 },
  { symbol: 'HEKTS.IS', code: 'HEKTS', name: 'Hektaş', type: 'HISSE', sector: 'Tarım / Kimya', basePrice: 3.92 },
  { symbol: 'PETKM.IS', code: 'PETKM', name: 'Petkim', type: 'HISSE', sector: 'Petrokimya', basePrice: 18.65 },
  { symbol: 'ASTOR.IS', code: 'ASTOR', name: 'Astor Enerji', type: 'HISSE', sector: 'Enerji / Ekipman', basePrice: 108.4 },
  { symbol: 'KONTR.IS', code: 'KONTR', name: 'Kontrolmatik', type: 'HISSE', sector: 'Teknoloji', basePrice: 46.8 },
  { symbol: 'EUPWR.IS', code: 'EUPWR', name: 'Europower Enerji', type: 'HISSE', sector: 'Enerji', basePrice: 37.5 },
  { symbol: 'MIATK.IS', code: 'MIATK', name: 'Mia Teknoloji', type: 'HISSE', sector: 'Yazılım', basePrice: 42.1 },
  { symbol: 'REEDR.IS', code: 'REEDR', name: 'Reeder Teknoloji', type: 'HISSE', sector: 'Teknoloji', basePrice: 17.8 },
  { symbol: 'GUBRF.IS', code: 'GUBRF', name: 'Gübre Fabrikaları', type: 'HISSE', sector: 'Kimya', basePrice: 248.0 },
  { symbol: 'ODAS.IS', code: 'ODAS', name: 'Odaş Elektrik', type: 'HISSE', sector: 'Enerji', basePrice: 6.45 },
  { symbol: 'ZOREN.IS', code: 'ZOREN', name: 'Zorlu Enerji', type: 'HISSE', sector: 'Enerji', basePrice: 4.62 },
  { symbol: 'ALARK.IS', code: 'ALARK', name: 'Alarko Holding', type: 'HISSE', sector: 'Holding', basePrice: 94.2 },
  { symbol: 'KOZAL.IS', code: 'KOZAL', name: 'Koza Altın', type: 'HISSE', sector: 'Madencilik', basePrice: 22.4 },
  { symbol: 'ENKAI.IS', code: 'ENKAI', name: 'Enka İnşaat', type: 'HISSE', sector: 'İnşaat', basePrice: 49.8 },
  { symbol: 'MGROS.IS', code: 'MGROS', name: 'Migros', type: 'HISSE', sector: 'Perakende', basePrice: 542.0 },
  { symbol: 'DOAS.IS', code: 'DOAS', name: 'Doğuş Otomotiv', type: 'HISSE', sector: 'Otomotiv', basePrice: 208.0 },
  { symbol: 'TTKOM.IS', code: 'TTKOM', name: 'Türk Telekom', type: 'HISSE', sector: 'Telekom', basePrice: 47.9 },
  { symbol: 'VESTL.IS', code: 'VESTL', name: 'Vestel', type: 'HISSE', sector: 'Elektronik', basePrice: 68.5 },
  { symbol: 'ARCLK.IS', code: 'ARCLK', name: 'Arçelik', type: 'HISSE', sector: 'Dayanıklı Tüketim', basePrice: 138.2 },
  { symbol: 'BRSAN.IS', code: 'BRSAN', name: 'Borusan Boru', type: 'HISSE', sector: 'Sanayi', basePrice: 412.0 },
  { symbol: 'CWENE.IS', code: 'CWENE', name: 'CW Enerji', type: 'HISSE', sector: 'Yenilenebilir Enerji', basePrice: 24.6 },
  { symbol: 'SMRTG.IS', code: 'SMRTG', name: 'Smart Güneş', type: 'HISSE', sector: 'Yenilenebilir Enerji', basePrice: 39.4 },
  { symbol: 'GESAN.IS', code: 'GESAN', name: 'Girişim Elektrik', type: 'HISSE', sector: 'Enerji', basePrice: 51.2 },
  { symbol: 'ALFAS.IS', code: 'ALFAS', name: 'Alfa Solar', type: 'HISSE', sector: 'Yenilenebilir Enerji', basePrice: 64.8 },

  // BIST Borsa Yatırım Fonları (BYF) ve Fon Temsilcileri
  { symbol: 'ZPX30.IS', code: 'ZPX30', name: 'Ziraat Portföy BIST 30 BYF', type: 'FON', sector: 'Hisse Fonu (BYF)', basePrice: 134.5 },
  { symbol: 'Z30EA.IS', code: 'Z30EA', name: 'Ziraat BIST 30 Eşit Ağırlık BYF', type: 'FON', sector: 'Hisse Fonu (BYF)', basePrice: 82.4 },
  { symbol: 'GLDTR.IS', code: 'GLDTR', name: 'QNB Finans Portföy Altın BYF', type: 'FON', sector: 'Altın Fonu (BYF)', basePrice: 286.0 },
  { symbol: 'GMSTR.IS', code: 'GMSTR', name: 'QNB Finans Portföy Gümüş BYF', type: 'FON', sector: 'Emtia Fonu (BYF)', basePrice: 194.2 },
  { symbol: 'ZGOLD.IS', code: 'ZGOLD', name: 'Ziraat Portföy Altın Katılım BYF', type: 'FON', sector: 'Altın Fonu (BYF)', basePrice: 312.5 },
  { symbol: 'USDTR.IS', code: 'USDTR', name: 'QNB Finans Dolar BYF', type: 'FON', sector: 'Döviz Fonu (BYF)', basePrice: 354.0 },
  { symbol: 'APX30.IS', code: 'APX30', name: 'Ak Portföy BIST 30 BYF', type: 'FON', sector: 'Hisse Fonu (BYF)', basePrice: 118.6 },
  { symbol: 'ZTL20.IS', code: 'ZTL20', name: 'Ziraat Portföy BIST Likit Banka BYF', type: 'FON', sector: 'Banka Fonu (BYF)', basePrice: 74.2 },
];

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

function seededRng(seedStr: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let s = (h >>> 0) % 2147483647 || 12345;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function generateMockBistCandles(instrument: BistInstrument, count = 60): {
  candles: Candle[];
  prevClose: number;
} {
  const rng = seededRng(`${instrument.symbol}_${new Date().toISOString().slice(0, 10)}`);
  const nowSec = Math.floor(Date.now() / 1000);
  const candles: Candle[] = [];
  let price = instrument.basePrice * (0.94 + rng() * 0.08);

  // Give a subset of instruments realistic breakout momentum so scanner demos clearly
  const isHotCandidate = rng() > 0.72;

  for (let i = count - 1; i >= 0; i--) {
    const time = nowSec - i * 3600;
    const vol = price * 0.012;
    const drift = isHotCandidate && i < 6 ? vol * 0.95 : (rng() - 0.49) * vol;
    const open = price;
    const close = Math.max(0.5, open + drift);
    const high = Math.max(open, close) + rng() * vol * 0.5;
    const low = Math.max(0.5, Math.min(open, close) - rng() * vol * 0.4);
    const baseVol = instrument.type === 'HISSE' ? 2_500_000 : 350_000;
    const volSpike = isHotCandidate && i < 4 ? 2.4 + rng() * 1.4 : 0.7 + rng() * 0.8;

    candles.push({
      time,
      open: Number(open.toFixed(2)),
      high: Number(high.toFixed(2)),
      low: Number(low.toFixed(2)),
      close: Number(close.toFixed(2)),
      volume: Math.round(baseVol * volSpike),
    });
    price = close;
  }

  const prevCloseIdx = Math.max(0, candles.length - 10);
  return {
    candles,
    prevClose: candles[prevCloseIdx].close,
  };
}

export interface BistFetchedSeries {
  instrument: BistInstrument;
  candles: Candle[];
  prevClose: number;
  currentPrice: number;
  isLive: boolean;
}

export async function fetchBistInstrumentData(
  instrument: BistInstrument
): Promise<BistFetchedSeries> {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
    instrument.symbol
  )}?interval=1h&range=1mo`;

  try {
    let data: YahooChartResponse;
    if (window.electronMarketApi?.fetchJson) {
      data = (await window.electronMarketApi.fetchJson(url)) as YahooChartResponse;
    } else {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 3500);
      try {
        const res = await fetch(url, { signal: controller.signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        data = (await res.json()) as YahooChartResponse;
      } finally {
        window.clearTimeout(timeout);
      }
    }

    const result = data.chart?.result?.[0];
    const timestamps = result?.timestamp ?? [];
    const quote = result?.indicators?.quote?.[0];
    if (!quote || timestamps.length < 20) {
      throw new Error('Insufficient Yahoo BIST data');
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
        open: Number(o.toFixed(2)),
        high: Number(h.toFixed(2)),
        low: Number(l.toFixed(2)),
        close: Number(c.toFixed(2)),
        volume: Math.round(quote.volume?.[i] ?? 100_000),
      });
    }

    if (candles.length < 20) throw new Error('Too few candles');

    const currentPrice =
      result?.meta?.regularMarketPrice ?? candles[candles.length - 1].close;
    const prevClose =
      result?.meta?.chartPreviousClose ?? candles[Math.max(0, candles.length - 10)].close;

    return {
      instrument,
      candles,
      prevClose,
      currentPrice: Number(currentPrice.toFixed(2)),
      isLive: true,
    };
  } catch {
    const mock = generateMockBistCandles(instrument);
    return {
      instrument,
      candles: mock.candles,
      prevClose: mock.prevClose,
      currentPrice: mock.candles[mock.candles.length - 1].close,
      isLive: false,
    };
  }
}
