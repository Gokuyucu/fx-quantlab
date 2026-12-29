import { getPairMetadata } from '../services/marketDataService';
import type { OpenPosition, PairSymbol, RiskCalculation, RiskInput } from '../types/forex';

export function calculatePositionRisk(input: RiskInput): RiskCalculation {
  const meta = getPairMetadata(input.symbol);
  const {
    balance,
    riskPercent,
    entryPrice,
    stopLoss,
    takeProfit,
    dailyRealizedPnl,
    dailyMaxLossPercent,
  } = input;

  const dailyLossAmount = dailyRealizedPnl < 0 ? Math.abs(dailyRealizedPnl) : 0;
  const referenceBalance = Math.max(1, balance - dailyRealizedPnl);
  const dailyLossPercent = (dailyLossAmount / referenceBalance) * 100;
  const isDisciplineLocked = dailyLossPercent >= dailyMaxLossPercent;
  const maxDailyLossUsd = (referenceBalance * dailyMaxLossPercent) / 100;
  const remainingDailyRiskUsd = Math.max(0, maxDailyLossUsd - dailyLossAmount);

  if (balance <= 0 || entryPrice <= 0 || stopLoss <= 0) {
    return {
      lotSize: 0,
      riskAmountUsd: 0,
      rewardAmountUsd: 0,
      stopDistancePips: 0,
      takeProfitDistancePips: 0,
      riskRewardRatio: 0,
      direction: 'INVALID',
      isDisciplineLocked,
      dailyLossPercent,
      remainingDailyRiskUsd,
      validationError: 'Bakiye, giriş fiyatı ve Stop-Loss sıfırdan büyük olmalıdır.',
    };
  }

  if (Math.abs(entryPrice - stopLoss) < meta.pipSize * 0.5) {
    return {
      lotSize: 0,
      riskAmountUsd: 0,
      rewardAmountUsd: 0,
      stopDistancePips: 0,
      takeProfitDistancePips: 0,
      riskRewardRatio: 0,
      direction: 'INVALID',
      isDisciplineLocked,
      dailyLossPercent,
      remainingDailyRiskUsd,
      validationError: 'Giriş fiyatı ile Stop-Loss aynı olamaz.',
    };
  }

  const isBuy = stopLoss < entryPrice;
  const direction = isBuy ? 'BUY' : 'SELL';

  // Validate Take Profit direction if provided
  if (takeProfit > 0) {
    if (isBuy && takeProfit <= entryPrice) {
      return {
        lotSize: 0,
        riskAmountUsd: 0,
        rewardAmountUsd: 0,
        stopDistancePips: Math.abs(entryPrice - stopLoss) / meta.pipSize,
        takeProfitDistancePips: 0,
        riskRewardRatio: 0,
        direction: 'INVALID',
        isDisciplineLocked,
        dailyLossPercent,
        remainingDailyRiskUsd,
        validationError: 'AL (BUY) işlemde Take-Profit, giriş fiyatının üzerinde olmalıdır.',
      };
    }
    if (!isBuy && takeProfit >= entryPrice) {
      return {
        lotSize: 0,
        riskAmountUsd: 0,
        rewardAmountUsd: 0,
        stopDistancePips: Math.abs(entryPrice - stopLoss) / meta.pipSize,
        takeProfitDistancePips: 0,
        riskRewardRatio: 0,
        direction: 'INVALID',
        isDisciplineLocked,
        dailyLossPercent,
        remainingDailyRiskUsd,
        validationError: 'SAT (SELL) işlemde Take-Profit, giriş fiyatının altında olmalıdır.',
      };
    }
  }

  const stopDistancePips = Math.abs(entryPrice - stopLoss) / meta.pipSize;
  const takeProfitDistancePips =
    takeProfit > 0 ? Math.abs(takeProfit - entryPrice) / meta.pipSize : 0;

  const riskAmountUsd = (balance * riskPercent) / 100;
  const rawLotSize = riskAmountUsd / (stopDistancePips * meta.pipValuePerStandardLot);
  // Round down to nearest micro-lot (0.01) to respect strict risk cap
  const lotSize = Math.max(0.01, Math.floor(rawLotSize * 100) / 100);
  const actualRiskUsd = lotSize * stopDistancePips * meta.pipValuePerStandardLot;
  const rewardAmountUsd =
    takeProfitDistancePips > 0
      ? lotSize * takeProfitDistancePips * meta.pipValuePerStandardLot
      : 0;
  const riskRewardRatio =
    stopDistancePips > 0 && takeProfitDistancePips > 0
      ? takeProfitDistancePips / stopDistancePips
      : 0;

  return {
    lotSize,
    riskAmountUsd: actualRiskUsd,
    rewardAmountUsd,
    stopDistancePips,
    takeProfitDistancePips,
    riskRewardRatio,
    direction,
    isDisciplineLocked,
    dailyLossPercent,
    remainingDailyRiskUsd,
  };
}

export function calculatePnlUsd(
  symbol: PairSymbol,
  direction: 'BUY' | 'SELL',
  entryPrice: number,
  exitPrice: number,
  lotSize: number
): number {
  const meta = getPairMetadata(symbol);
  const priceDiff = direction === 'BUY' ? exitPrice - entryPrice : entryPrice - exitPrice;
  const pips = priceDiff / meta.pipSize;
  return pips * meta.pipValuePerStandardLot * lotSize;
}

export function calculateOpenPositionPnl(
  pos: OpenPosition,
  currentBid: number,
  currentAsk: number
): number {
  // BUY closes at Bid, SELL closes at Ask
  const closePrice = pos.direction === 'BUY' ? currentBid : currentAsk;
  return calculatePnlUsd(pos.symbol, pos.direction, pos.entryPrice, closePrice, pos.lotSize);
}
