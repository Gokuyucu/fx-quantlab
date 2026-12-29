export type PairSymbol = string;

export type Timeframe = '15m' | '1H' | '4H' | '1D';

export interface PairMetadata {
  symbol: PairSymbol;
  name: string;
  pipSize: number; // e.g. 0.0001 for EUR/USD, 0.01 for XAU/USD & BIST
  decimals: number; // 5 for EUR/USD & GBP/USD, 2 for XAU/USD & BIST
  contractSize: number; // 100,000 for FX, 100 oz for XAU/USD, 1 share for BIST
  pipValuePerStandardLot: number; // $10 for EUR/USD & GBP/USD, $1 for XAU/USD, 0.01 for 1 BIST share
  spreadPips: number;
  basePrice: number;
  market?: 'FOREX' | 'BIST';
  currencySymbol?: '$' | '₺';
}

export interface Candle {
  time: number; // Unix timestamp in seconds (required by lightweight-charts)
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface PriceTick {
  symbol: PairSymbol;
  bid: number;
  ask: number;
  mid: number;
  timestamp: number;
  changePct24h: number;
}

export interface IndicatorToggles {
  ema20: boolean;
  ema50: boolean;
  ema200: boolean;
  rsi14: boolean;
  macd: boolean;
}

export interface RiskInput {
  balance: number;
  riskPercent: number;
  entryPrice: number;
  stopLoss: number;
  takeProfit: number;
  symbol: PairSymbol;
  dailyRealizedPnl: number;
  dailyMaxLossPercent: number;
}

export interface RiskCalculation {
  lotSize: number;
  riskAmountUsd: number;
  rewardAmountUsd: number;
  stopDistancePips: number;
  takeProfitDistancePips: number;
  riskRewardRatio: number;
  direction: 'BUY' | 'SELL' | 'INVALID';
  isDisciplineLocked: boolean;
  dailyLossPercent: number;
  remainingDailyRiskUsd: number;
  validationError?: string;
}

export type OrderDirection = 'BUY' | 'SELL';

export interface OpenPosition {
  id: string;
  symbol: PairSymbol;
  direction: OrderDirection;
  lotSize: number;
  entryPrice: number;
  stopLoss: number;
  takeProfit: number;
  openedAt: number;
  riskRewardRatio: number;
  riskAmountUsd: number;
}

export type CloseReason = 'MANUEL' | 'TP' | 'SL';

export interface JournalEntry {
  id: string;
  symbol: PairSymbol;
  direction: OrderDirection;
  lotSize: number;
  entryPrice: number;
  exitPrice: number;
  stopLoss: number;
  takeProfit: number;
  pnlUsd: number;
  pnlPercent: number;
  riskRewardRatio: number;
  closeReason: CloseReason;
  openedAt: number;
  closedAt: number;
  note: string;
}

// Strategy Builder & Backtest Types
export type ConditionLeftOperand = 'PRICE' | 'RSI_14' | 'EMA_20' | 'EMA_50' | 'EMA_200' | 'MACD_HIST';
export type ConditionOperator = 'GT' | 'LT' | 'CROSS_ABOVE' | 'CROSS_BELOW';
export type ConditionRightType = 'VALUE' | 'EMA_20' | 'EMA_50' | 'EMA_200';

export interface StrategyCondition {
  id: string;
  left: ConditionLeftOperand;
  operator: ConditionOperator;
  rightType: ConditionRightType;
  rightValue: number;
}

export interface StrategyConfig {
  name: string;
  direction: OrderDirection;
  logicOperator: 'AND' | 'OR';
  conditions: StrategyCondition[];
  stopLossPips: number;
  takeProfitPips: number;
  riskPerTradePercent: number;
}

export interface BacktestTrade {
  entryTime: number;
  exitTime: number;
  direction: OrderDirection;
  entryPrice: number;
  exitPrice: number;
  pnlUsd: number;
  pnlPercent: number;
  outcome: 'WIN' | 'LOSS';
  closeReason: 'TP' | 'SL' | 'EOD';
}

export interface BacktestResult {
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  winRate: number;
  netReturnPercent: number;
  netReturnUsd: number;
  maxDrawdownPercent: number;
  profitFactor: number;
  expectancyUsd: number;
  equityCurve: { time: number; equity: number }[];
  trades: BacktestTrade[];
}

/**
 * Modular Broker / Market Data Adapter Interface.
 * Implement this interface to connect OANDA v20, MetaTrader Bridge, or TwelveData.
 */
export interface IBrokerService {
  readonly providerName: string;
  getPairMetadata(symbol: PairSymbol): PairMetadata;
  getAllPairs(): PairMetadata[];
  getHistoricalCandles(symbol: PairSymbol, timeframe: Timeframe, count?: number): Promise<Candle[]>;
  subscribeTicks(symbol: PairSymbol, onTick: (tick: PriceTick, updatedCandle: Candle) => void): () => void;
}
