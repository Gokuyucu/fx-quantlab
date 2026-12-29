import React, { useMemo } from 'react';
import {
  Activity,
  Eye,
  FlaskConical,
  Play,
  Plus,
  Sparkles,
  Trash2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { getPairMetadata } from '../services/marketDataService';
import type {
  BacktestResult,
  Candle,
  ConditionLeftOperand,
  ConditionOperator,
  ConditionRightType,
  PairSymbol,
  StrategyCondition,
  StrategyConfig,
  Timeframe,
} from '../types/forex';

interface StrategyBacktestPanelProps {
  symbol: PairSymbol;
  timeframe: Timeframe;
  candles: Candle[];
  strategy: StrategyConfig;
  onStrategyChange: (config: StrategyConfig) => void;
  backtestResult: BacktestResult | null;
  onRunBacktest: () => void;
  onViewOnChart: () => void;
}

const PRESET_STRATEGIES: { label: string; config: StrategyConfig }[] = [
  {
    label: 'RSI < 30 & Fiyat > EMA 200 (AL)',
    config: {
      name: 'Trend İçi Aşırı Satım (AL)',
      direction: 'BUY',
      logicOperator: 'AND',
      stopLossPips: 25,
      takeProfitPips: 50,
      riskPerTradePercent: 1.5,
      conditions: [
        { id: 'c1', left: 'RSI_14', operator: 'LT', rightType: 'VALUE', rightValue: 35 },
        { id: 'c2', left: 'PRICE', operator: 'GT', rightType: 'EMA_200', rightValue: 0 },
      ],
    },
  },
  {
    label: 'EMA 20 / EMA 50 Kesişimi (AL)',
    config: {
      name: 'EMA 20/50 Golden Cross (AL)',
      direction: 'BUY',
      logicOperator: 'AND',
      stopLossPips: 30,
      takeProfitPips: 65,
      riskPerTradePercent: 1,
      conditions: [
        { id: 'c1', left: 'EMA_20', operator: 'CROSS_ABOVE', rightType: 'EMA_50', rightValue: 0 },
      ],
    },
  },
  {
    label: 'RSI > 68 & MACD < 0 (SAT)',
    config: {
      name: 'Aşırı Alım Momentum Dönüşü (SAT)',
      direction: 'SELL',
      logicOperator: 'AND',
      stopLossPips: 25,
      takeProfitPips: 50,
      riskPerTradePercent: 1,
      conditions: [
        { id: 'c1', left: 'RSI_14', operator: 'GT', rightType: 'VALUE', rightValue: 68 },
        { id: 'c2', left: 'MACD_HIST', operator: 'LT', rightType: 'VALUE', rightValue: 0 },
      ],
    },
  },
];

const LEFT_OPTIONS: { value: ConditionLeftOperand; label: string }[] = [
  { value: 'PRICE', label: 'Fiyat (Close)' },
  { value: 'RSI_14', label: 'RSI (14)' },
  { value: 'EMA_20', label: 'EMA (20)' },
  { value: 'EMA_50', label: 'EMA (50)' },
  { value: 'EMA_200', label: 'EMA (200)' },
  { value: 'MACD_HIST', label: 'MACD Histogram' },
];

const OPERATOR_OPTIONS: { value: ConditionOperator; label: string }[] = [
  { value: 'GT', label: 'Büyüktür (>)' },
  { value: 'LT', label: 'Küçüktür (<)' },
  { value: 'CROSS_ABOVE', label: 'Yukarı Keser (↗)' },
  { value: 'CROSS_BELOW', label: 'Aşağı Keser (↘)' },
];

const RIGHT_OPTIONS: { value: ConditionRightType; label: string }[] = [
  { value: 'VALUE', label: 'Sabit Değer' },
  { value: 'EMA_20', label: 'EMA (20)' },
  { value: 'EMA_50', label: 'EMA (50)' },
  { value: 'EMA_200', label: 'EMA (200)' },
];

export const StrategyBacktestPanel: React.FC<StrategyBacktestPanelProps> = ({
  symbol,
  timeframe,
  candles,
  strategy,
  onStrategyChange,
  backtestResult,
  onRunBacktest,
  onViewOnChart,
}) => {
  const meta = getPairMetadata(symbol);

  const handleAddCondition = () => {
    const next: StrategyCondition = {
      id: `cond_${Date.now()}`,
      left: 'RSI_14',
      operator: 'LT',
      rightType: 'VALUE',
      rightValue: 30,
    };
    onStrategyChange({
      ...strategy,
      conditions: [...strategy.conditions, next],
    });
  };

  const handleRemoveCondition = (id: string) => {
    onStrategyChange({
      ...strategy,
      conditions: strategy.conditions.filter((c) => c.id !== id),
    });
  };

  const handleUpdateCondition = (id: string, patch: Partial<StrategyCondition>) => {
    onStrategyChange({
      ...strategy,
      conditions: strategy.conditions.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    });
  };

  // Build SVG path for Equity Curve
  const equitySvg = useMemo(() => {
    if (!backtestResult || backtestResult.equityCurve.length < 2) return null;
    const pts = backtestResult.equityCurve;
    const width = 680;
    const height = 160;
    const pad = 12;

    const equities = pts.map((p) => p.equity);
    const minEq = Math.min(...equities);
    const maxEq = Math.max(...equities);
    const range = Math.max(1, maxEq - minEq);

    const pathD = pts
      .map((p, idx) => {
        const x = pad + (idx / (pts.length - 1)) * (width - pad * 2);
        const y = height - pad - ((p.equity - minEq) / range) * (height - pad * 2);
        return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');

    const isPositive = backtestResult.netReturnUsd >= 0;
    return { pathD, width, height, minEq, maxEq, isPositive };
  }, [backtestResult]);

  return (
    <div className="flex-1 overflow-y-auto p-4 grid grid-cols-1 xl:grid-cols-12 gap-4">
      {/* Left: Strategy Rule Builder */}
      <div className="xl:col-span-5 bg-[#111622] border border-[#1E293B] rounded-xl p-4 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <FlaskConical className="w-4 h-4 text-blue-400" />
              Strateji Kurucu
            </h2>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {symbol} ({timeframe}) • {candles.length} geçmiş mum üzerinde test
            </p>
          </div>
        </div>

        {/* Preset Templates */}
        <div>
          <span className="text-[11px] text-slate-400 flex items-center gap-1 mb-1.5">
            <Sparkles className="w-3 h-3 text-amber-400" />
            Hazır Şablonlar
          </span>
          <div className="flex flex-wrap gap-1.5">
            {PRESET_STRATEGIES.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => onStrategyChange(preset.config)}
                className="px-2.5 py-1 rounded-lg bg-[#0B0E14] border border-[#1E293B] hover:border-blue-500/50 text-[11px] text-slate-300 hover:text-white transition-colors cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Strategy Settings */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="col-span-2">
            <label className="block text-[11px] text-slate-400 mb-1">Strateji Adı</label>
            <input
              type="text"
              value={strategy.name}
              onChange={(e) => onStrategyChange({ ...strategy, name: e.target.value })}
              className="w-full bg-[#0B0E14] border border-[#1E293B] focus:border-blue-500 rounded-lg px-3 py-1.5 text-xs text-white outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] text-slate-400 mb-1">İşlem Yönü</label>
            <select
              value={strategy.direction}
              onChange={(e) =>
                onStrategyChange({ ...strategy, direction: e.target.value as 'BUY' | 'SELL' })
              }
              className="w-full bg-[#0B0E14] border border-[#1E293B] rounded-lg px-2.5 py-1.5 text-xs text-white outline-none"
            >
              <option value="BUY">AL (BUY)</option>
              <option value="SELL">SAT (SELL)</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] text-slate-400 mb-1">Koşul Mantığı</label>
            <select
              value={strategy.logicOperator}
              onChange={(e) =>
                onStrategyChange({ ...strategy, logicOperator: e.target.value as 'AND' | 'OR' })
              }
              className="w-full bg-[#0B0E14] border border-[#1E293B] rounded-lg px-2.5 py-1.5 text-xs text-white outline-none"
            >
              <option value="AND">VE (Tüm Koşullar)</option>
              <option value="OR">VEYA (Herhangi Biri)</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] text-slate-400 mb-1">Stop-Loss (Pip)</label>
            <input
              type="number"
              min="5"
              value={strategy.stopLossPips}
              onChange={(e) =>
                onStrategyChange({ ...strategy, stopLossPips: Math.max(5, Number(e.target.value)) })
              }
              className="w-full bg-[#0B0E14] border border-[#1E293B] rounded-lg px-2.5 py-1.5 text-xs font-mono-num text-white outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] text-slate-400 mb-1">Take-Profit (Pip)</label>
            <input
              type="number"
              min="5"
              value={strategy.takeProfitPips}
              onChange={(e) =>
                onStrategyChange({
                  ...strategy,
                  takeProfitPips: Math.max(5, Number(e.target.value)),
                })
              }
              className="w-full bg-[#0B0E14] border border-[#1E293B] rounded-lg px-2.5 py-1.5 text-xs font-mono-num text-white outline-none"
            />
          </div>
        </div>

        {/* Conditions List */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-300">Giriş Kuralları</span>
            <button
              type="button"
              onClick={handleAddCondition}
              className="flex items-center gap-1 text-[11px] text-blue-400 hover:text-blue-300 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Koşul Ekle
            </button>
          </div>

          {strategy.conditions.map((cond, idx) => (
            <div
              key={cond.id}
              className="p-2.5 rounded-lg bg-[#0B0E14] border border-[#1E293B] space-y-2"
            >
              <div className="flex items-center justify-between text-[10px] text-slate-500">
                <span>KOŞUL #{idx + 1}</span>
                {strategy.conditions.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveCondition(cond.id)}
                    className="text-slate-500 hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <select
                  value={cond.left}
                  onChange={(e) =>
                    handleUpdateCondition(cond.id, {
                      left: e.target.value as ConditionLeftOperand,
                    })
                  }
                  className="bg-[#111622] border border-[#1E293B] rounded px-2 py-1.5 text-xs text-white outline-none"
                >
                  {LEFT_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>

                <select
                  value={cond.operator}
                  onChange={(e) =>
                    handleUpdateCondition(cond.id, {
                      operator: e.target.value as ConditionOperator,
                    })
                  }
                  className="bg-[#111622] border border-[#1E293B] rounded px-2 py-1.5 text-xs text-white outline-none"
                >
                  {OPERATOR_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>

                <select
                  value={cond.rightType}
                  onChange={(e) =>
                    handleUpdateCondition(cond.id, {
                      rightType: e.target.value as ConditionRightType,
                    })
                  }
                  className="bg-[#111622] border border-[#1E293B] rounded px-2 py-1.5 text-xs text-white outline-none"
                >
                  {RIGHT_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>

                {cond.rightType === 'VALUE' && (
                  <input
                    type="number"
                    step="any"
                    value={cond.rightValue}
                    onChange={(e) =>
                      handleUpdateCondition(cond.id, { rightValue: Number(e.target.value) })
                    }
                    className="bg-[#111622] border border-[#1E293B] rounded px-2 py-1.5 text-xs font-mono-num text-white outline-none"
                  />
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Run Backtest Actions */}
        <div className="flex gap-2 pt-1 mt-auto">
          <button
            type="button"
            onClick={onRunBacktest}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs transition-colors cursor-pointer shadow-lg shadow-blue-600/20"
          >
            <Play className="w-4 h-4" />
            Backtest Çalıştır
          </button>
          {backtestResult && backtestResult.totalTrades > 0 && (
            <button
              type="button"
              onClick={onViewOnChart}
              className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-[#0B0E14] border border-[#1E293B] hover:border-emerald-500/50 text-emerald-400 text-xs font-medium transition-colors cursor-pointer"
            >
              <Eye className="w-4 h-4" />
              Grafikte Gör
            </button>
          )}
        </div>
      </div>

      {/* Right: Backtest Metrics & Equity Curve */}
      <div className="xl:col-span-7 flex flex-col gap-4">
        {!backtestResult ? (
          <div className="flex-1 bg-[#111622] border border-[#1E293B] rounded-xl flex flex-col items-center justify-center p-8 text-center">
            <Activity className="w-10 h-10 text-blue-400/60 mb-3" />
            <h3 className="text-sm font-semibold text-white">Stratejinizi Test Edin</h3>
            <p className="text-xs text-slate-400 max-w-md mt-1">
              Soldaki panelden bir şablon seçin veya kendi teknik indikatör kurallarınızı tanımlayıp{' '}
              <strong className="text-slate-200">Backtest Çalıştır</strong> butonuna tıklayın.
            </p>
          </div>
        ) : (
          <>
            {/* KPI Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-[#111622] border border-[#1E293B] rounded-xl p-3">
                <span className="text-[11px] text-slate-400 block">Kazanma Oranı (Win Rate)</span>
                <span className="text-lg font-bold font-mono-num text-white mt-1 block">
                  %{backtestResult.winRate.toFixed(1)}
                </span>
                <span className="text-[10px] text-slate-500 font-mono-num">
                  {backtestResult.winningTrades}W / {backtestResult.losingTrades}L (
                  {backtestResult.totalTrades} işlem)
                </span>
              </div>

              <div className="bg-[#111622] border border-[#1E293B] rounded-xl p-3">
                <span className="text-[11px] text-slate-400 block">Net Getiri</span>
                <span
                  className={`text-lg font-bold font-mono-num mt-1 flex items-center gap-1 ${
                    backtestResult.netReturnPercent >= 0 ? 'text-[#00C087]' : 'text-[#F6465D]'
                  }`}
                >
                  {backtestResult.netReturnPercent >= 0 ? (
                    <TrendingUp className="w-4 h-4" />
                  ) : (
                    <TrendingDown className="w-4 h-4" />
                  )}
                  {backtestResult.netReturnPercent >= 0 ? '+' : ''}
                  {backtestResult.netReturnPercent.toFixed(2)}%
                </span>
                <span className="text-[10px] text-slate-500 font-mono-num">
                  {backtestResult.netReturnUsd >= 0 ? '+' : ''}$
                  {backtestResult.netReturnUsd.toFixed(2)}
                </span>
              </div>

              <div className="bg-[#111622] border border-[#1E293B] rounded-xl p-3">
                <span className="text-[11px] text-slate-400 block">Maks. Düşüş (Max DD)</span>
                <span className="text-lg font-bold font-mono-num text-[#F6465D] mt-1 block">
                  -%{backtestResult.maxDrawdownPercent.toFixed(2)}
                </span>
                <span className="text-[10px] text-slate-500">Tepe-Dip Sermaye Kaybı</span>
              </div>

              <div className="bg-[#111622] border border-[#1E293B] rounded-xl p-3">
                <span className="text-[11px] text-slate-400 block">Profit Factor</span>
                <span className="text-lg font-bold font-mono-num text-amber-400 mt-1 block">
                  {backtestResult.profitFactor.toFixed(2)}
                </span>
                <span className="text-[10px] text-slate-500 font-mono-num">
                  Beklenti: ${backtestResult.expectancyUsd.toFixed(2)}/işlem
                </span>
              </div>
            </div>

            {/* Equity Curve SVG */}
            <div className="bg-[#111622] border border-[#1E293B] rounded-xl p-4">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-semibold text-slate-300">
                  Sermaye Eğrisi (Equity Curve — Başlangıç $10,000)
                </h3>
                {equitySvg && (
                  <span className="text-[11px] font-mono-num text-slate-400">
                    Min: ${equitySvg.minEq.toFixed(0)} • Maks: ${equitySvg.maxEq.toFixed(0)}
                  </span>
                )}
              </div>

              {equitySvg ? (
                <svg
                  viewBox={`0 0 ${equitySvg.width} ${equitySvg.height}`}
                  className="w-full h-40 bg-[#0B0E14] rounded-lg border border-[#1A2233]"
                >
                  <path
                    d={equitySvg.pathD}
                    fill="none"
                    stroke={equitySvg.isPositive ? '#00C087' : '#F6465D'}
                    strokeWidth="2.2"
                  />
                </svg>
              ) : (
                <p className="text-xs text-slate-500 py-8 text-center">
                  Eğri çizmek için yeterli işlem sinyali oluşmadı.
                </p>
              )}
            </div>

            {/* Backtest Trades Table */}
            <div className="bg-[#111622] border border-[#1E293B] rounded-xl overflow-hidden flex-1">
              <div className="px-4 py-2.5 border-b border-[#1E293B] flex items-center justify-between">
                <h3 className="text-xs font-semibold text-slate-300">
                  Simüle Edilen İşlemler ({backtestResult.trades.length})
                </h3>
              </div>
              <div className="max-h-64 overflow-y-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#0B0E14] text-slate-400 text-[11px] sticky top-0">
                    <tr>
                      <th className="px-3 py-2 font-medium">Tarih</th>
                      <th className="px-3 py-2 font-medium">Yön</th>
                      <th className="px-3 py-2 font-medium">Giriş</th>
                      <th className="px-3 py-2 font-medium">Çıkış</th>
                      <th className="px-3 py-2 font-medium">Kapanış</th>
                      <th className="px-3 py-2 font-medium text-right">Kâr / Zarar</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1A2233] font-mono-num">
                    {backtestResult.trades.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-3 py-6 text-center text-slate-500 font-sans">
                          Seçilen kurallar için geçmiş veride sinyal tetiklenmedi. Koşulları
                          gevşetmeyi deneyin.
                        </td>
                      </tr>
                    ) : (
                      backtestResult.trades.map((t, i) => (
                        <tr key={i} className="hover:bg-[#161C2C]">
                          <td className="px-3 py-2 text-slate-400">
                            {new Date(t.entryTime * 1000).toLocaleString('tr-TR', {
                              month: '2-digit',
                              day: '2-digit',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </td>
                          <td className="px-3 py-2">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                                t.direction === 'BUY'
                                  ? 'bg-emerald-500/15 text-[#00C087]'
                                  : 'bg-rose-500/15 text-[#F6465D]'
                              }`}
                            >
                              {t.direction}
                            </span>
                          </td>
                          <td className="px-3 py-2 text-slate-200">
                            {t.entryPrice.toFixed(meta.decimals)}
                          </td>
                          <td className="px-3 py-2 text-slate-200">
                            {t.exitPrice.toFixed(meta.decimals)}
                          </td>
                          <td className="px-3 py-2 text-slate-400">{t.closeReason}</td>
                          <td
                            className={`px-3 py-2 text-right font-semibold ${
                              t.pnlUsd >= 0 ? 'text-[#00C087]' : 'text-[#F6465D]'
                            }`}
                          >
                            {t.pnlUsd >= 0 ? '+' : ''}${t.pnlUsd.toFixed(2)} (
                            {t.pnlPercent >= 0 ? '+' : ''}
                            {t.pnlPercent.toFixed(2)}%)
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
