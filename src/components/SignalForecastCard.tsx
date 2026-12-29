import React, { useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  BellOff,
  ChevronDown,
  ChevronUp,
  Clock,
  Minus,
  Sparkles,
  Zap,
} from 'lucide-react';
import type { OneHourForecast } from '../quant/signalPredictor';
import { getPairMetadata } from '../services/marketDataService';

interface SignalForecastCardProps {
  forecast: OneHourForecast | null;
  onApplyToCalculator: (forecast: OneHourForecast) => void;
  alertsEnabled: boolean;
  onToggleAlerts: () => void;
}

export const SignalForecastCard: React.FC<SignalForecastCardProps> = ({
  forecast,
  onApplyToCalculator,
  alertsEnabled,
  onToggleAlerts,
}) => {
  const [expanded, setExpanded] = useState(false);

  if (!forecast) {
    return null;
  }

  const meta = getPairMetadata(forecast.symbol);
  const isBuy = forecast.direction === 'BUY';
  const isSell = forecast.direction === 'SELL';

  const badgeStyle = isBuy
    ? 'bg-emerald-500/15 border-emerald-500/40 text-[#00C087]'
    : isSell
      ? 'bg-rose-500/15 border-rose-500/40 text-[#F6465D]'
      : 'bg-slate-700/30 border-slate-600/40 text-slate-300';

  return (
    <div className="bg-[#111622] border border-[#1E293B] rounded-xl px-3.5 py-2.5 flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        {/* Left: Signal & Time Horizon */}
        <div className="flex items-center gap-3">
          <div
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-bold ${badgeStyle}`}
          >
            {isBuy ? (
              <ArrowUpRight className="w-4 h-4" />
            ) : isSell ? (
              <ArrowDownRight className="w-4 h-4" />
            ) : (
              <Minus className="w-4 h-4" />
            )}
            <span>{forecast.signal}</span>
          </div>

          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
              <Clock className="w-3.5 h-3.5 text-blue-400" />
              <span>1 Saatlik Sinyal ({forecast.targetTimeLabel} hedefi)</span>
            </div>
            <p className="text-[11px] text-slate-400 font-mono-num">
              Olasılık:{' '}
              <strong className="text-slate-200">%{forecast.confidencePercent}</strong> • Beklenen:{' '}
              <strong className={isBuy ? 'text-[#00C087]' : isSell ? 'text-[#F6465D]' : 'text-slate-200'}>
                {forecast.projectedPrice1H.toFixed(meta.decimals)} (
                {forecast.projectedChangePips >= 0 ? '+' : ''}
                {forecast.projectedChangePips.toFixed(1)} pip)
              </strong>
            </p>
          </div>
        </div>

        {/* Right: Apply to Risk Calculator, Alert Toggle & Details */}
        <div className="flex items-center gap-2">
          {forecast.direction !== 'NEUTRAL' && (
            <button
              type="button"
              onClick={() => onApplyToCalculator(forecast)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/40 text-blue-300 text-xs font-medium transition-colors cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5" />
              Sinyali İşleme Aktar
            </button>
          )}

          <button
            type="button"
            onClick={onToggleAlerts}
            title="AL / SAT sinyali değiştiğinde sesli ve masaüstü bildirimi al"
            className={`flex items-center gap-1 px-2 py-1.5 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer ${
              alertsEnabled
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                : 'bg-[#0B0E14] border-[#1E293B] text-slate-400 hover:text-slate-200'
            }`}
          >
            {alertsEnabled ? <Bell className="w-3.5 h-3.5" /> : <BellOff className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{alertsEnabled ? 'Uyarı Açık' : 'Uyarı Kapalı'}</span>
          </button>

          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            className="flex items-center gap-1 px-2 py-1.5 rounded-lg bg-[#0B0E14] border border-[#1E293B] hover:border-slate-600 text-[11px] text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
          >
            <Sparkles className="w-3 h-3 text-amber-400" />
            <span>Analiz</span>
            {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Expandable Multi-Factor Breakdown */}
      {expanded && (
        <div className="pt-2 border-t border-[#1A2233] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {forecast.factors.map((f) => (
            <div
              key={f.name}
              className="bg-[#0B0E14] border border-[#1A2233] rounded-lg p-2 text-[11px]"
            >
              <div className="flex items-center justify-between mb-0.5">
                <span className="font-semibold text-slate-300">{f.name}</span>
                <span
                  className={`font-mono-num font-bold ${
                    f.bias === 'BULLISH'
                      ? 'text-[#00C087]'
                      : f.bias === 'BEARISH'
                        ? 'text-[#F6465D]'
                        : 'text-slate-500'
                  }`}
                >
                  {f.score > 0 ? '+' : ''}
                  {f.score}
                </span>
              </div>
              <p className="text-slate-400 leading-snug">{f.detail}</p>
            </div>
          ))}
          <div className="sm:col-span-2 lg:col-span-4 text-[10px] text-slate-500 flex items-center justify-between">
            <span>
              Not: Bu sinyal EMA, RSI(14), MACD ve ATR göstergelerine dayalı kantitatif olasılık
              modelidir; kesin fiyat garantisi vermez.
            </span>
            <span className="font-mono-num">ATR(14): {forecast.atrPips.toFixed(1)} pip</span>
          </div>
        </div>
      )}
    </div>
  );
};
