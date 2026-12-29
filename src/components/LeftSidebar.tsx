import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Calculator,
  Crosshair,
  Lock,
  Search,
  TrendingUp,
} from 'lucide-react';
import { getAllBistInstruments } from '../services/bistMarketService';
import { getPairMetadata, PAIR_METADATA } from '../services/marketDataService';
import type { OrderDirection, PairSymbol, PriceTick, RiskCalculation } from '../types/forex';

interface LeftSidebarProps {
  selectedSymbol: PairSymbol;
  onSelectSymbol: (symbol: PairSymbol) => void;
  ticksBySymbol: Record<PairSymbol, PriceTick | null>;
  balance: number;
  riskPercent: number;
  onRiskPercentChange: (val: number) => void;
  dailyMaxLossPercent: number;
  onDailyMaxLossChange: (val: number) => void;
  entryPrice: string;
  onEntryPriceChange: (val: string) => void;
  stopLoss: string;
  onStopLossChange: (val: string) => void;
  takeProfit: string;
  onTakeProfitChange: (val: string) => void;
  riskCalc: RiskCalculation;
  onSnapToMarket: (direction: OrderDirection) => void;
  onExecuteOrder: (direction: OrderDirection) => void;
}

const FOREX_SYMBOLS: PairSymbol[] = ['EUR/USD', 'GBP/USD', 'XAU/USD'];

export const LeftSidebar: React.FC<LeftSidebarProps> = ({
  selectedSymbol,
  onSelectSymbol,
  ticksBySymbol,
  balance,
  riskPercent,
  onRiskPercentChange,
  dailyMaxLossPercent,
  onDailyMaxLossChange,
  entryPrice,
  onEntryPriceChange,
  stopLoss,
  onStopLossChange,
  takeProfit,
  onTakeProfitChange,
  riskCalc,
  onSnapToMarket,
  onExecuteOrder,
}) => {
  const selectedMeta = getPairMetadata(selectedSymbol);
  const [marketTab, setMarketTab] = useState<'FOREX' | 'BIST'>(
    selectedMeta.market === 'BIST' ? 'BIST' : 'FOREX'
  );
  const [bistSearch, setBistSearch] = useState('');

  const allBist = useMemo(() => getAllBistInstruments(), []);
  const filteredBist = useMemo(() => {
    const q = bistSearch.trim().toUpperCase();
    if (!q) return allBist.slice(0, 40);
    return allBist
      .filter((b) => b.code.includes(q) || b.name.toUpperCase().includes(q))
      .slice(0, 50);
  }, [allBist, bistSearch]);

  const dailyLossProgress = Math.min(
    100,
    dailyMaxLossPercent > 0 ? (riskCalc.dailyLossPercent / dailyMaxLossPercent) * 100 : 0
  );

  const isBist = selectedMeta.market === 'BIST';

  return (
    <aside className="w-full lg:w-[320px] xl:w-[340px] shrink-0 flex flex-col gap-3 overflow-y-auto pr-0.5">
      {/* Market & Instrument Selector */}
      <section className="bg-[#111622] border border-[#1E293B] rounded-xl p-3">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-blue-400" />
            Piyasalar
          </h2>
          <div className="flex items-center bg-[#0B0E14] p-0.5 rounded-lg border border-[#1E293B]">
            <button
              type="button"
              onClick={() => {
                setMarketTab('FOREX');
                if (isBist) onSelectSymbol('EUR/USD');
              }}
              className={`px-2 py-0.5 text-[10px] font-semibold rounded-md transition-colors cursor-pointer ${
                marketTab === 'FOREX'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Forex & Altın
            </button>
            <button
              type="button"
              onClick={() => {
                setMarketTab('BIST');
                if (!isBist) onSelectSymbol('THYAO.IS');
              }}
              className={`px-2 py-0.5 text-[10px] font-semibold rounded-md transition-colors cursor-pointer ${
                marketTab === 'BIST'
                  ? 'bg-amber-500 text-[#0B0E14]'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              BIST ({allBist.length})
            </button>
          </div>
        </div>

        {marketTab === 'FOREX' ? (
          <div className="flex flex-col gap-1.5">
            {FOREX_SYMBOLS.map((sym) => {
              const meta = PAIR_METADATA[sym];
              const tick = ticksBySymbol[sym];
              const isSelected = sym === selectedSymbol;
              const isPositive = (tick?.changePct24h ?? 0) >= 0;

              return (
                <button
                  key={sym}
                  onClick={() => onSelectSymbol(sym)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border text-left transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-blue-600/15 border-blue-500/50 shadow-sm'
                      : 'bg-[#0B0E14] border-[#1E293B] hover:border-slate-700'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-white">{sym}</span>
                      {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />}
                    </div>
                    <span className="text-[10px] text-slate-500">{meta.name}</span>
                  </div>

                  <div className="text-right font-mono-num">
                    <div className="text-xs font-semibold text-white">
                      {tick ? tick.mid.toFixed(meta.decimals) : meta.basePrice.toFixed(meta.decimals)}
                    </div>
                    <div
                      className={`text-[10px] font-medium ${
                        isPositive ? 'text-[#00C087]' : 'text-[#F6465D]'
                      }`}
                    >
                      {isPositive ? '+' : ''}
                      {(tick?.changePct24h ?? 0).toFixed(2)}%
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={bistSearch}
                onChange={(e) => setBistSearch(e.target.value)}
                placeholder="BIST Hisse, Endeks veya Fon ara (THYAO, XU100)..."
                className="w-full bg-[#0B0E14] border border-[#1E293B] focus:border-amber-500 rounded-lg pl-8 pr-2.5 py-1.5 text-xs text-white outline-none"
              />
            </div>

            <div className="flex flex-col gap-1 max-h-[168px] overflow-y-auto pr-0.5">
              {filteredBist.map((item) => {
                const tick = ticksBySymbol[item.symbol];
                const isSelected = item.symbol === selectedSymbol;
                const isPositive = (tick?.changePct24h ?? 0) >= 0;

                return (
                  <button
                    key={item.symbol}
                    onClick={() => onSelectSymbol(item.symbol)}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg border text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-amber-500/15 border-amber-500/50'
                        : 'bg-[#0B0E14] border-[#1E293B] hover:border-slate-700'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-white">{item.code}</span>
                        <span
                          className={`text-[9px] px-1 py-0.2 rounded font-semibold ${
                            item.type === 'ENDEKS'
                              ? 'bg-amber-500/20 text-amber-300'
                              : item.type === 'FON'
                                ? 'bg-purple-500/20 text-purple-300'
                                : 'bg-blue-500/20 text-blue-300'
                          }`}
                        >
                          {item.type}
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-500 block truncate max-w-[165px]">
                        {item.name}
                      </span>
                    </div>

                    <div className="text-right font-mono-num shrink-0">
                      <div className="text-xs font-semibold text-white">
                        ₺{(tick?.mid ?? item.basePrice).toFixed(2)}
                      </div>
                      {tick && (
                        <div
                          className={`text-[10px] font-medium ${
                            isPositive ? 'text-[#00C087]' : 'text-[#F6465D]'
                          }`}
                        >
                          {isPositive ? '+' : ''}
                          {tick.changePct24h.toFixed(2)}%
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Smart Risk Management & Position Size Calculator */}
      <section className="bg-[#111622] border border-[#1E293B] rounded-xl p-3.5 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Calculator className="w-3.5 h-3.5 text-amber-400" />
            {isBist ? 'Risk & Pay Hesaplayıcı' : 'Akıllı Risk & Lot Hesaplayıcı'}
          </h2>
          <span className="text-[11px] font-mono-num text-slate-400">
            ${balance.toLocaleString('en-US', { maximumFractionDigits: 0 })}
          </span>
        </div>

        {/* Discipline Lock Alert */}
        {riskCalc.isDisciplineLocked && (
          <div className="p-2.5 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs flex items-start gap-2">
            <Lock className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
            <div>
              <p className="font-semibold text-rose-200">Disiplin Kilidi Aktif!</p>
              <p className="text-[11px] text-rose-300/90 mt-0.5 leading-relaxed">
                Günlük kayıp (%{riskCalc.dailyLossPercent.toFixed(2)}) maksimum limite (%
                {dailyMaxLossPercent}) ulaştı. Yeni işlem açımı kilitlendi.
              </p>
            </div>
          </div>
        )}

        {/* Risk % & Daily Max Loss */}
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] text-slate-400 mb-1">İşlem Riski (%)</label>
            <div className="flex items-center gap-1">
              <input
                type="number"
                step="0.25"
                min="0.1"
                max="10"
                value={riskPercent}
                onChange={(e) => onRiskPercentChange(Math.max(0.1, Number(e.target.value)))}
                className="w-full bg-[#0B0E14] border border-[#1E293B] focus:border-blue-500 rounded-lg px-2.5 py-1.5 text-xs font-mono-num text-white outline-none"
              />
            </div>
            <div className="flex gap-1 mt-1">
              {[0.5, 1, 1.5, 2].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onRiskPercentChange(preset)}
                  className={`flex-1 py-0.5 text-[10px] rounded border cursor-pointer transition-colors ${
                    riskPercent === preset
                      ? 'bg-blue-600/25 border-blue-500/50 text-blue-300'
                      : 'bg-[#0B0E14] border-[#1E293B] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  %{preset}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[11px] text-slate-400 mb-1">Günlük Maks. Kayıp (%)</label>
            <input
              type="number"
              step="0.5"
              min="0.5"
              max="20"
              value={dailyMaxLossPercent}
              onChange={(e) => onDailyMaxLossChange(Math.max(0.5, Number(e.target.value)))}
              className="w-full bg-[#0B0E14] border border-[#1E293B] focus:border-blue-500 rounded-lg px-2.5 py-1.5 text-xs font-mono-num text-white outline-none"
            />
            <div className="mt-1.5">
              <div className="flex justify-between text-[10px] text-slate-500 mb-0.5 font-mono-num">
                <span>Kullanılan</span>
                <span>%{riskCalc.dailyLossPercent.toFixed(2)}</span>
              </div>
              <div className="h-1.5 w-full bg-[#0B0E14] rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all ${
                    riskCalc.isDisciplineLocked
                      ? 'bg-rose-500'
                      : dailyLossProgress > 65
                        ? 'bg-amber-500'
                        : 'bg-[#00C087]'
                  }`}
                  style={{ width: `${dailyLossProgress}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Entry, SL, TP Inputs */}
        <div className="space-y-2">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[11px] text-slate-400">Giriş Fiyatı (Entry)</label>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => onSnapToMarket('BUY')}
                  className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-[#00C087] hover:bg-emerald-500/20 flex items-center gap-0.5 cursor-pointer"
                >
                  <Crosshair className="w-2.5 h-2.5" />
                  AL Kurulumu
                </button>
                <button
                  type="button"
                  onClick={() => onSnapToMarket('SELL')}
                  className="text-[10px] px-1.5 py-0.5 rounded bg-rose-500/10 text-[#F6465D] hover:bg-rose-500/20 flex items-center gap-0.5 cursor-pointer"
                >
                  <Crosshair className="w-2.5 h-2.5" />
                  SAT Kurulumu
                </button>
              </div>
            </div>
            <input
              type="number"
              step="any"
              value={entryPrice}
              onChange={(e) => onEntryPriceChange(e.target.value)}
              className="w-full bg-[#0B0E14] border border-[#1E293B] focus:border-blue-500 rounded-lg px-2.5 py-1.5 text-xs font-mono-num text-white outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] text-rose-400 mb-1">Stop-Loss (SL)</label>
              <input
                type="number"
                step="any"
                value={stopLoss}
                onChange={(e) => onStopLossChange(e.target.value)}
                className="w-full bg-[#0B0E14] border border-[#1E293B] focus:border-rose-500 rounded-lg px-2.5 py-1.5 text-xs font-mono-num text-white outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] text-emerald-400 mb-1">Take-Profit (TP)</label>
              <input
                type="number"
                step="any"
                value={takeProfit}
                onChange={(e) => onTakeProfitChange(e.target.value)}
                className="w-full bg-[#0B0E14] border border-[#1E293B] focus:border-emerald-500 rounded-lg px-2.5 py-1.5 text-xs font-mono-num text-white outline-none"
              />
            </div>
          </div>
        </div>

        {/* Calculated Output Summary */}
        <div className="bg-[#0B0E14] border border-[#1E293B] rounded-lg p-2.5 space-y-2">
          {riskCalc.validationError ? (
            <div className="flex items-center gap-1.5 text-[11px] text-amber-400">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>{riskCalc.validationError}</span>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-slate-400">
                  {isBist ? 'Önerilen Miktar' : 'Önerilen Lot'}
                </span>
                <span className="text-sm font-bold font-mono-num text-white">
                  {isBist ? `${Math.round(riskCalc.lotSize)} Adet` : `${riskCalc.lotSize.toFixed(2)} Lot`}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1.5 border-t border-[#1A2233] text-[11px] font-mono-num">
                <div>
                  <span className="text-slate-500 block text-[10px]">Risk / Ödül (R:R)</span>
                  <span
                    className={`font-semibold ${
                      riskCalc.riskRewardRatio >= 2
                        ? 'text-[#00C087]'
                        : riskCalc.riskRewardRatio >= 1
                          ? 'text-amber-400'
                          : 'text-[#F6465D]'
                    }`}
                  >
                    1 : {riskCalc.riskRewardRatio.toFixed(2)}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-slate-500 block text-[10px]">SL Mesafesi</span>
                  <span className="text-slate-200 font-semibold">
                    {isBist
                      ? `₺${(riskCalc.stopDistancePips * 0.01).toFixed(2)}`
                      : `${riskCalc.stopDistancePips.toFixed(1)} pip`}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px]">Risk Tutarı</span>
                  <span className="text-[#F6465D] font-semibold">
                    -${riskCalc.riskAmountUsd.toFixed(2)}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-slate-500 block text-[10px]">Hedef Kâr</span>
                  <span className="text-[#00C087] font-semibold">
                    +${riskCalc.rewardAmountUsd.toFixed(2)}
                  </span>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Paper Trading Execution Buttons */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            disabled={riskCalc.isDisciplineLocked || riskCalc.direction !== 'BUY'}
            onClick={() => onExecuteOrder('BUY')}
            className="flex items-center justify-center gap-1.5 py-2.5 rounded-lg font-semibold text-xs transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed bg-[#00C087] hover:bg-[#00a875] text-[#051811] shadow-lg shadow-emerald-500/10"
          >
            <ArrowUpRight className="w-4 h-4" />
            AL (BUY)
          </button>
          <button
            type="button"
            disabled={riskCalc.isDisciplineLocked || riskCalc.direction !== 'SELL'}
            onClick={() => onExecuteOrder('SELL')}
            className="flex items-center justify-center gap-1.5 py-2.5 rounded-lg font-semibold text-xs transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed bg-[#F6465D] hover:bg-[#dc354b] text-white shadow-lg shadow-rose-500/10"
          >
            <ArrowDownRight className="w-4 h-4" />
            SAT (SELL)
          </button>
        </div>
      </section>
    </aside>
  );
};
