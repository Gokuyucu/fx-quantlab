import type { BistAssetType, BistFetchedSeries } from '../services/bistMarketService';
import { calculateEMA, calculateRSI } from './indicators';

export type BistSignalLabel =
  | 'TAVAN ADAYI (+%10)'
  | 'GÜÇLÜ MOMENTUM'
  | 'İZLEMEDE'
  | 'ZAYIF';

export interface BistScanResult {
  symbol: string;
  code: string;
  name: string;
  type: BistAssetType;
  sector: string;
  currentPrice: number;
  prevClose: number;
  tavanPrice: number;
  stopLossPrice: number;
  stopLossPct: number;
  dailyChangePct: number;
  distanceToTavanPct: number;
  rvol: number;
  rsi14: number;
  breakoutScore: number; // 0 - 100
  signalLabel: BistSignalLabel;
  reasons: string[];
  isLive: boolean;
}

export function evaluateBistBreakout(data: BistFetchedSeries): BistScanResult {
  const { instrument, candles, prevClose, currentPrice, isLive } = data;

  const dailyChangePct = prevClose > 0 ? ((currentPrice - prevClose) / prevClose) * 100 : 0;
  const tavanPrice = Number((prevClose * 1.1).toFixed(2));
  const distanceToTavanPct =
    currentPrice > 0 ? Math.max(0, ((tavanPrice - currentPrice) / currentPrice) * 100) : 10;

  const ema20Arr = calculateEMA(candles, 20);
  const ema50Arr = calculateEMA(candles, 50);
  const rsiArr = calculateRSI(candles, 14);

  const ema20 = ema20Arr[ema20Arr.length - 1]?.value ?? currentPrice;
  const ema50 = ema50Arr[ema50Arr.length - 1]?.value ?? currentPrice;
  const rsi14 = rsiArr[rsiArr.length - 1]?.value ?? 50;

  // Relative Volume (last 3 bars vs 20-bar baseline)
  const recentBars = candles.slice(-3);
  const baselineBars = candles.slice(-23, -3);
  const recentVol =
    recentBars.reduce((acc, c) => acc + c.volume, 0) / Math.max(1, recentBars.length);
  const avgVol =
    baselineBars.reduce((acc, c) => acc + c.volume, 0) / Math.max(1, baselineBars.length);
  const rvol = avgVol > 0 ? recentVol / avgVol : 1;

  // Intraday range strength (last 8 bars ~ 1 trading day on 1H)
  const dayBars = candles.slice(-8);
  const dayHigh = Math.max(...dayBars.map((c) => c.high));
  const dayLow = Math.min(...dayBars.map((c) => c.low));
  const rangePos = dayHigh > dayLow ? ((currentPrice - dayLow) / (dayHigh - dayLow)) * 100 : 50;

  let score = 0;
  const reasons: string[] = [];

  // 1. Volume Explosion (max 30 pts)
  if (rvol >= 2.2) {
    score += 30;
    reasons.push(`Hacim ${rvol.toFixed(1)}x patlaması`);
  } else if (rvol >= 1.5) {
    score += 20;
    reasons.push(`Hacim artışı (${rvol.toFixed(1)}x)`);
  } else if (rvol >= 1.15) {
    score += 10;
  }

  // 2. Trend & EMA Breakout (max 25 pts)
  if (currentPrice > ema20 && ema20 > ema50) {
    score += 25;
    reasons.push('EMA 20 & 50 üzeri güçlü trend');
  } else if (currentPrice > ema20) {
    score += 15;
    reasons.push('EMA 20 üzeri kırılım');
  }

  // 3. Intraday Price Strength (max 20 pts)
  if (rangePos >= 80) {
    score += 20;
    reasons.push(`Gün içi zirveye yakın (%${rangePos.toFixed(0)})`);
  } else if (rangePos >= 60) {
    score += 12;
  }

  // 4. RSI Momentum Sweet Spot (max 15 pts)
  if (rsi14 >= 55 && rsi14 <= 78) {
    score += 15;
    reasons.push(`RSI(${rsi14.toFixed(0)}) alıcı momentumu`);
  } else if (rsi14 > 78) {
    score += 10;
    reasons.push(`RSI(${rsi14.toFixed(0)}) yüksek ivme`);
  } else if (rsi14 < 34) {
    score += 12;
    reasons.push(`RSI(${rsi14.toFixed(0)}) tepki alımı bölgesi`);
  }

  // 5. Intraday Velocity (max 10 pts)
  if (dailyChangePct >= 4 && dailyChangePct < 9.8) {
    score += 10;
    reasons.push(`+%${dailyChangePct.toFixed(1)} gün içi ivme`);
  } else if (dailyChangePct >= 1.5) {
    score += 6;
  } else if (dailyChangePct < -1.5) {
    score = Math.max(0, score - 12);
  }

  const clampedScore = Math.max(0, Math.min(100, Math.round(score)));

  let signalLabel: BistSignalLabel = 'ZAYIF';
  if (clampedScore >= 72) signalLabel = 'TAVAN ADAYI (+%10)';
  else if (clampedScore >= 55) signalLabel = 'GÜÇLÜ MOMENTUM';
  else if (clampedScore >= 38) signalLabel = 'İZLEMEDE';

  if (reasons.length === 0) {
    reasons.push('Yatay / zayıf hacimli seyir');
  }

  // Stop-Loss calculation: max(2.2% below price, 1.5x recent hourly range) clamped between 2% and 5.5%
  const avgRange =
    dayBars.reduce((acc, c) => acc + (c.high - c.low), 0) / Math.max(1, dayBars.length);
  const rawSlPct = currentPrice > 0 ? ((avgRange * 1.8) / currentPrice) * 100 : 3.2;
  const stopLossPct = Number(Math.max(2.0, Math.min(5.5, rawSlPct)).toFixed(2));
  const stopLossPrice = Number((currentPrice * (1 - stopLossPct / 100)).toFixed(2));

  return {
    symbol: instrument.symbol,
    code: instrument.code,
    name: instrument.name,
    type: instrument.type,
    sector: instrument.sector,
    currentPrice,
    prevClose,
    tavanPrice,
    stopLossPrice,
    stopLossPct,
    dailyChangePct,
    distanceToTavanPct,
    rvol,
    rsi14,
    breakoutScore: clampedScore,
    signalLabel,
    reasons,
    isLive,
  };
}
