import { getPairMetadata } from '../services/marketDataService';
import type { Candle, OrderDirection, PairSymbol } from '../types/forex';
import { calculateEMA, calculateMACD, calculateRSI } from './indicators';

export type SignalStrength =
  | 'GÜÇLÜ AL'
  | 'AL'
  | 'NÖTR'
  | 'SAT'
  | 'GÜÇLÜ SAT';

export interface SignalFactor {
  name: string;
  bias: 'BULLISH' | 'BEARISH' | 'NEUTRAL';
  detail: string;
  score: number; // -25 to +25
}

export interface OneHourForecast {
  symbol: PairSymbol;
  signal: SignalStrength;
  direction: OrderDirection | 'NEUTRAL';
  confidencePercent: number; // 50 - 92
  score: number; // -100 to +100
  currentPrice: number;
  projectedPrice1H: number;
  projectedChangePips: number;
  suggestedSL: number;
  suggestedTP: number;
  atrPips: number;
  targetTimeLabel: string;
  factors: SignalFactor[];
}

function calculateATR(candles: Candle[], period = 14): number {
  if (candles.length < period + 1) return 0;
  let sum = 0;
  const start = candles.length - period;
  for (let i = start; i < candles.length; i++) {
    const curr = candles[i];
    const prev = candles[i - 1];
    const tr = Math.max(
      curr.high - curr.low,
      Math.abs(curr.high - prev.close),
      Math.abs(curr.low - prev.close)
    );
    sum += tr;
  }
  return sum / period;
}

function roundPrice(price: number, decimals: number): number {
  const f = Math.pow(10, decimals);
  return Math.round(price * f) / f;
}

/**
 * Multi-factor 1-Hour Quantitative Forecast & Signal Engine.
 * Combines Trend (EMA 20/50/200), Momentum (RSI 14 + slope),
 * MACD Histogram acceleration, and Recent Price Action + ATR projection.
 */
export function generateOneHourForecast(
  candles: Candle[],
  symbol: PairSymbol
): OneHourForecast | null {
  if (candles.length < 60) return null;

  const meta = getPairMetadata(symbol);
  const lastCandle = candles[candles.length - 1];
  const currentPrice = lastCandle.close;

  const ema20Arr = calculateEMA(candles, 20);
  const ema50Arr = calculateEMA(candles, 50);
  const ema200Arr = calculateEMA(candles, 200);
  const rsiArr = calculateRSI(candles, 14);
  const macdArr = calculateMACD(candles, 12, 26, 9);

  const ema20 = ema20Arr[ema20Arr.length - 1]?.value;
  const ema50 = ema50Arr[ema50Arr.length - 1]?.value;
  const ema200 = ema200Arr[ema200Arr.length - 1]?.value;
  const rsi = rsiArr[rsiArr.length - 1]?.value;
  const prevRsi = rsiArr[rsiArr.length - 2]?.value;
  const macd = macdArr[macdArr.length - 1];
  const prevMacd = macdArr[macdArr.length - 2];

  const factors: SignalFactor[] = [];
  let totalScore = 0;

  // 1. Trend Alignment (EMA 20 / 50 / 200) -> max +/- 30
  if (ema20 !== undefined && ema50 !== undefined) {
    let trendScore = 0;
    let detail = '';
    if (currentPrice > ema20 && ema20 > ema50) {
      trendScore = ema200 && currentPrice > ema200 ? 30 : 20;
      detail = 'Fiyat EMA 20 ve EMA 50 üzerinde (Yükseliş trendi)';
    } else if (currentPrice < ema20 && ema20 < ema50) {
      trendScore = ema200 && currentPrice < ema200 ? -30 : -20;
      detail = 'Fiyat EMA 20 ve EMA 50 altında (Düşüş trendi)';
    } else {
      detail = 'EMA 20/50 yatay veya geçiş bölgesinde';
    }
    totalScore += trendScore;
    factors.push({
      name: 'Trend Yapısı (EMA)',
      bias: trendScore > 0 ? 'BULLISH' : trendScore < 0 ? 'BEARISH' : 'NEUTRAL',
      detail,
      score: trendScore,
    });
  }

  // 2. RSI(14) Mean Reversion & Momentum Slope -> max +/- 25
  if (rsi !== undefined && prevRsi !== undefined) {
    let rsiScore = 0;
    let detail = `RSI: ${rsi.toFixed(1)}`;
    const rsiSlope = rsi - prevRsi;

    if (rsi < 32) {
      rsiScore = rsiSlope > 0 ? 25 : 18;
      detail = `RSI ${rsi.toFixed(1)} aşırı satım bölgesinde (Yukarı tepki potansiyeli)`;
    } else if (rsi > 68) {
      rsiScore = rsiSlope < 0 ? -25 : -18;
      detail = `RSI ${rsi.toFixed(1)} aşırı alım bölgesinde (Geri çekilme riski)`;
    } else if (rsi > 52 && rsiSlope > 0) {
      rsiScore = 15;
      detail = `RSI ${rsi.toFixed(1)} ve yukarı yönlü ivme kazanıyor`;
    } else if (rsi < 48 && rsiSlope < 0) {
      rsiScore = -15;
      detail = `RSI ${rsi.toFixed(1)} ve aşağı yönlü baskı artıyor`;
    } else {
      detail = `RSI ${rsi.toFixed(1)} nötr bölgede`;
    }
    totalScore += rsiScore;
    factors.push({
      name: 'Momentum (RSI 14)',
      bias: rsiScore > 0 ? 'BULLISH' : rsiScore < 0 ? 'BEARISH' : 'NEUTRAL',
      detail,
      score: rsiScore,
    });
  }

  // 3. MACD Histogram Acceleration -> max +/- 25
  if (macd && prevMacd) {
    let macdScore = 0;
    let detail = '';
    const histDiff = macd.histogram - prevMacd.histogram;

    if (macd.histogram > 0 && histDiff > 0) {
      macdScore = 25;
      detail = 'MACD histogramı pozitif ve güçleniyor';
    } else if (macd.histogram < 0 && histDiff < 0) {
      macdScore = -25;
      detail = 'MACD histogramı negatif ve derinleşiyor';
    } else if (histDiff > 0) {
      macdScore = 12;
      detail = 'MACD düşüş ivmesi zayıflıyor (Yukarı dönüş sinyali)';
    } else if (histDiff < 0) {
      macdScore = -12;
      detail = 'MACD yükseliş ivmesi zayıflıyor (Aşağı dönüş sinyali)';
    } else {
      detail = 'MACD yatay seyrediyor';
    }
    totalScore += macdScore;
    factors.push({
      name: 'MACD İvmesi',
      bias: macdScore > 0 ? 'BULLISH' : macdScore < 0 ? 'BEARISH' : 'NEUTRAL',
      detail,
      score: macdScore,
    });
  }

  // 4. Short-term Price Action (last 3 candles) -> max +/- 20
  const c1 = candles[candles.length - 3];
  const c2 = candles[candles.length - 2];
  const c3 = lastCandle;
  const bullishCount = [c1, c2, c3].filter((c) => c.close > c.open).length;
  let paScore = 0;
  let paDetail = 'Son 3 mumda kararsız fiyat hareketi';
  if (bullishCount === 3) {
    paScore = 20;
    paDetail = 'Son 3 mum art arda alıcı kapanışlı';
  } else if (bullishCount === 2 && c3.close > c3.open) {
    paScore = 10;
    paDetail = 'Son mumlarda alıcı baskısı önde';
  } else if (bullishCount === 0) {
    paScore = -20;
    paDetail = 'Son 3 mum art arda satıcı kapanışlı';
  } else if (bullishCount === 1 && c3.close < c3.open) {
    paScore = -10;
    paDetail = 'Son mumlarda satıcı baskısı önde';
  }
  totalScore += paScore;
  factors.push({
    name: 'Fiyat Hareketi (3 Mum)',
    bias: paScore > 0 ? 'BULLISH' : paScore < 0 ? 'BEARISH' : 'NEUTRAL',
    detail: paDetail,
    score: paScore,
  });

  // Clamp totalScore to [-100, 100]
  const clampedScore = Math.max(-100, Math.min(100, totalScore));
  let signal: SignalStrength = 'NÖTR';
  let direction: OrderDirection | 'NEUTRAL' = 'NEUTRAL';

  if (clampedScore >= 50) {
    signal = 'GÜÇLÜ AL';
    direction = 'BUY';
  } else if (clampedScore >= 18) {
    signal = 'AL';
    direction = 'BUY';
  } else if (clampedScore <= -50) {
    signal = 'GÜÇLÜ SAT';
    direction = 'SELL';
  } else if (clampedScore <= -18) {
    signal = 'SAT';
    direction = 'SELL';
  }

  const confidencePercent = Math.min(92, Math.round(50 + Math.abs(clampedScore) * 0.42));

  // ATR-based 1H projection and SL/TP (1:2 R:R)
  const atr = calculateATR(candles, 14) || meta.pipSize * 20;
  const atrPips = Math.max(5, atr / meta.pipSize);
  const moveFraction = (clampedScore / 100) * 0.85;
  const projectedPrice1H = roundPrice(currentPrice + atr * moveFraction, meta.decimals);
  const projectedChangePips = (projectedPrice1H - currentPrice) / meta.pipSize;

  const slDistance = atr * 1.25;
  const tpDistance = atr * 2.5; // 1:2 R:R
  const suggestedSL =
    direction === 'SELL'
      ? roundPrice(currentPrice + slDistance, meta.decimals)
      : roundPrice(currentPrice - slDistance, meta.decimals);
  const suggestedTP =
    direction === 'SELL'
      ? roundPrice(currentPrice - tpDistance, meta.decimals)
      : roundPrice(currentPrice + tpDistance, meta.decimals);

  const oneHourLater = new Date(Date.now() + 60 * 60 * 1000);
  const targetTimeLabel = oneHourLater.toLocaleTimeString('tr-TR', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return {
    symbol,
    signal,
    direction,
    confidencePercent,
    score: clampedScore,
    currentPrice,
    projectedPrice1H,
    projectedChangePips,
    suggestedSL,
    suggestedTP,
    atrPips,
    targetTimeLabel,
    factors,
  };
}
