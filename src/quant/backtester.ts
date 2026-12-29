import { getPairMetadata } from '../services/marketDataService';
import type {
  BacktestResult,
  BacktestTrade,
  Candle,
  ConditionLeftOperand,
  ConditionRightType,
  PairSymbol,
  StrategyCondition,
  StrategyConfig,
} from '../types/forex';
import { calculateEMA, calculateMACD, calculateRSI } from './indicators';

interface IndicatorSeriesLookup {
  ema20: Map<number, number>;
  ema50: Map<number, number>;
  ema200: Map<number, number>;
  rsi14: Map<number, number>;
  macdHist: Map<number, number>;
}

function buildLookup(candles: Candle[]): IndicatorSeriesLookup {
  const ema20 = new Map(calculateEMA(candles, 20).map((p) => [p.time, p.value]));
  const ema50 = new Map(calculateEMA(candles, 50).map((p) => [p.time, p.value]));
  const ema200 = new Map(calculateEMA(candles, 200).map((p) => [p.time, p.value]));
  const rsi14 = new Map(calculateRSI(candles, 14).map((p) => [p.time, p.value]));
  const macdHist = new Map(calculateMACD(candles).map((p) => [p.time, p.histogram]));
  return { ema20, ema50, ema200, rsi14, macdHist };
}

function getLeftValue(
  operand: ConditionLeftOperand,
  candle: Candle,
  lookup: IndicatorSeriesLookup
): number | undefined {
  switch (operand) {
    case 'PRICE':
      return candle.close;
    case 'RSI_14':
      return lookup.rsi14.get(candle.time);
    case 'EMA_20':
      return lookup.ema20.get(candle.time);
    case 'EMA_50':
      return lookup.ema50.get(candle.time);
    case 'EMA_200':
      return lookup.ema200.get(candle.time);
    case 'MACD_HIST':
      return lookup.macdHist.get(candle.time);
  }
}

function getRightValue(
  rightType: ConditionRightType,
  rightValue: number,
  candle: Candle,
  lookup: IndicatorSeriesLookup
): number | undefined {
  switch (rightType) {
    case 'VALUE':
      return rightValue;
    case 'EMA_20':
      return lookup.ema20.get(candle.time);
    case 'EMA_50':
      return lookup.ema50.get(candle.time);
    case 'EMA_200':
      return lookup.ema200.get(candle.time);
  }
}

function evaluateCondition(
  cond: StrategyCondition,
  prevCandle: Candle,
  currCandle: Candle,
  lookup: IndicatorSeriesLookup
): boolean {
  const currLeft = getLeftValue(cond.left, currCandle, lookup);
  const currRight = getRightValue(cond.rightType, cond.rightValue, currCandle, lookup);
  if (currLeft === undefined || currRight === undefined) return false;

  if (cond.operator === 'GT') return currLeft > currRight;
  if (cond.operator === 'LT') return currLeft < currRight;

  const prevLeft = getLeftValue(cond.left, prevCandle, lookup);
  const prevRight = getRightValue(cond.rightType, cond.rightValue, prevCandle, lookup);
  if (prevLeft === undefined || prevRight === undefined) return false;

  if (cond.operator === 'CROSS_ABOVE') {
    return prevLeft <= prevRight && currLeft > currRight;
  }
  if (cond.operator === 'CROSS_BELOW') {
    return prevLeft >= prevRight && currLeft < currRight;
  }
  return false;
}

export function runBacktest(
  candles: Candle[],
  symbol: PairSymbol,
  config: StrategyConfig,
  initialBalance = 10_000
): BacktestResult {
  const meta = getPairMetadata(symbol);
  const lookup = buildLookup(candles);

  let equity = initialBalance;
  let peakEquity = initialBalance;
  let maxDrawdownPercent = 0;

  const trades: BacktestTrade[] = [];
  const equityCurve: { time: number; equity: number }[] = [];

  if (candles.length < 30 || config.conditions.length === 0) {
    return {
      totalTrades: 0,
      winningTrades: 0,
      losingTrades: 0,
      winRate: 0,
      netReturnPercent: 0,
      netReturnUsd: 0,
      maxDrawdownPercent: 0,
      profitFactor: 0,
      expectancyUsd: 0,
      equityCurve: candles.map((c) => ({ time: c.time, equity: initialBalance })),
      trades: [],
    };
  }

  let activeTrade: {
    entryTime: number;
    entryPrice: number;
    sl: number;
    tp: number;
    lotSize: number;
  } | null = null;

  for (let i = 1; i < candles.length; i++) {
    const prev = candles[i - 1];
    const curr = candles[i];

    // Check active trade SL/TP first
    if (activeTrade) {
      let exitPrice: number | null = null;
      let closeReason: 'TP' | 'SL' | null = null;

      if (config.direction === 'BUY') {
        if (curr.low <= activeTrade.sl) {
          exitPrice = activeTrade.sl;
          closeReason = 'SL';
        } else if (curr.high >= activeTrade.tp) {
          exitPrice = activeTrade.tp;
          closeReason = 'TP';
        }
      } else {
        if (curr.high >= activeTrade.sl) {
          exitPrice = activeTrade.sl;
          closeReason = 'SL';
        } else if (curr.low <= activeTrade.tp) {
          exitPrice = activeTrade.tp;
          closeReason = 'TP';
        }
      }

      if (exitPrice !== null && closeReason !== null) {
        const priceDiff =
          config.direction === 'BUY'
            ? exitPrice - activeTrade.entryPrice
            : activeTrade.entryPrice - exitPrice;
        const pips = priceDiff / meta.pipSize;
        const pnlUsd = pips * meta.pipValuePerStandardLot * activeTrade.lotSize;
        const pnlPercent = (pnlUsd / equity) * 100;

        equity += pnlUsd;
        if (equity > peakEquity) peakEquity = equity;
        const dd = peakEquity > 0 ? ((peakEquity - equity) / peakEquity) * 100 : 0;
        if (dd > maxDrawdownPercent) maxDrawdownPercent = dd;

        trades.push({
          entryTime: activeTrade.entryTime,
          exitTime: curr.time,
          direction: config.direction,
          entryPrice: activeTrade.entryPrice,
          exitPrice,
          pnlUsd,
          pnlPercent,
          outcome: pnlUsd >= 0 ? 'WIN' : 'LOSS',
          closeReason,
        });

        activeTrade = null;
      }
    }

    // If flat, check entry signal
    if (!activeTrade) {
      const results = config.conditions.map((c) => evaluateCondition(c, prev, curr, lookup));
      const triggered =
        config.logicOperator === 'AND' ? results.every(Boolean) : results.some(Boolean);

      if (triggered) {
        const riskUsd = (equity * config.riskPerTradePercent) / 100;
        const rawLot = riskUsd / (config.stopLossPips * meta.pipValuePerStandardLot);
        const lotSize = Math.max(0.01, Math.floor(rawLot * 100) / 100);
        const slOffset = config.stopLossPips * meta.pipSize;
        const tpOffset = config.takeProfitPips * meta.pipSize;

        activeTrade = {
          entryTime: curr.time,
          entryPrice: curr.close,
          sl: config.direction === 'BUY' ? curr.close - slOffset : curr.close + slOffset,
          tp: config.direction === 'BUY' ? curr.close + tpOffset : curr.close - tpOffset,
          lotSize,
        };
      }
    }

    equityCurve.push({ time: curr.time, equity });
  }

  // Close remaining open trade at End of Data
  if (activeTrade) {
    const last = candles[candles.length - 1];
    const priceDiff =
      config.direction === 'BUY'
        ? last.close - activeTrade.entryPrice
        : activeTrade.entryPrice - last.close;
    const pips = priceDiff / meta.pipSize;
    const pnlUsd = pips * meta.pipValuePerStandardLot * activeTrade.lotSize;
    const pnlPercent = (pnlUsd / equity) * 100;
    equity += pnlUsd;
    if (equity > peakEquity) peakEquity = equity;
    const dd = peakEquity > 0 ? ((peakEquity - equity) / peakEquity) * 100 : 0;
    if (dd > maxDrawdownPercent) maxDrawdownPercent = dd;

    trades.push({
      entryTime: activeTrade.entryTime,
      exitTime: last.time,
      direction: config.direction,
      entryPrice: activeTrade.entryPrice,
      exitPrice: last.close,
      pnlUsd,
      pnlPercent,
      outcome: pnlUsd >= 0 ? 'WIN' : 'LOSS',
      closeReason: 'EOD',
    });
  }

  const winningTrades = trades.filter((t) => t.outcome === 'WIN').length;
  const losingTrades = trades.length - winningTrades;
  const winRate = trades.length > 0 ? (winningTrades / trades.length) * 100 : 0;
  const grossProfit = trades.filter((t) => t.pnlUsd > 0).reduce((acc, t) => acc + t.pnlUsd, 0);
  const grossLoss = Math.abs(
    trades.filter((t) => t.pnlUsd < 0).reduce((acc, t) => acc + t.pnlUsd, 0)
  );
  const profitFactor = grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? 99.9 : 0;
  const netReturnUsd = equity - initialBalance;
  const netReturnPercent = (netReturnUsd / initialBalance) * 100;
  const expectancyUsd = trades.length > 0 ? netReturnUsd / trades.length : 0;

  return {
    totalTrades: trades.length,
    winningTrades,
    losingTrades,
    winRate,
    netReturnPercent,
    netReturnUsd,
    maxDrawdownPercent,
    profitFactor,
    expectancyUsd,
    equityCurve,
    trades,
  };
}
