import React from 'react';
import {
  Activity,
  Cpu,
  ExternalLink,
  Flame,
  FlaskConical,
  LayoutDashboard,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';

interface HeaderProps {
  activeView: 'terminal' | 'backtest' | 'bist';
  onViewChange: (view: 'terminal' | 'backtest' | 'bist') => void;
  dataSource: 'mock' | 'live';
  onToggleDataSource: () => void;
  onOpenTradingView: () => void;
  balance: number;
  equity: number;
  dailyRealizedPnl: number;
  dailyMaxLossPercent: number;
  isDisciplineLocked: boolean;
  providerName: string;
  onResetAccount: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeView,
  onViewChange,
  dataSource,
  onToggleDataSource,
  onOpenTradingView,
  balance,
  equity,
  dailyRealizedPnl,
  dailyMaxLossPercent,
  isDisciplineLocked,
  providerName,
  onResetAccount,
}) => {
  const unrealizedPnl = equity - balance;

  return (
    <header className="min-h-14 py-2 lg:py-0 lg:h-14 px-3 lg:px-4 bg-[#111622] border-b border-[#1E293B] flex flex-wrap items-center justify-between gap-2 lg:gap-4 shrink-0">
      {/* Brand & Feed Status */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
            <Cpu className="w-4 h-4 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-bold text-white tracking-tight">FX QuantLab</h1>
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-400 border border-blue-500/25">
                PAPER
              </span>
            </div>
            <p className="text-[10px] text-slate-400 hidden sm:flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#00C087] animate-pulse" />
              {providerName}
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="flex items-center bg-[#0B0E14] p-1 rounded-lg border border-[#1E293B]">
          <button
            onClick={() => onViewChange('terminal')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              activeView === 'terminal'
                ? 'bg-[#1E293B] text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            Terminal
          </button>
          <button
            onClick={() => onViewChange('backtest')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              activeView === 'backtest'
                ? 'bg-[#1E293B] text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <FlaskConical className="w-3.5 h-3.5" />
            Strateji & Backtest
          </button>
          <button
            onClick={() => onViewChange('bist')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              activeView === 'bist'
                ? 'bg-[#1E293B] text-amber-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Flame className="w-3.5 h-3.5 text-amber-400" />
            BIST %10 Tarayıcı
          </button>
        </nav>
      </div>

      {/* Account Metrics & Discipline Lock */}
      <div className="flex items-center gap-3">
        <div className="hidden lg:flex items-center gap-5 font-mono-num text-xs">
          <div>
            <span className="text-[10px] text-slate-500 block uppercase">Bakiye</span>
            <span className="text-slate-200 font-semibold">
              ${balance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
          <div>
            <span className="text-[10px] text-slate-500 block uppercase">Varlık (Equity)</span>
            <span className="text-white font-semibold">
              ${equity.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
          <div>
            <span className="text-[10px] text-slate-500 block uppercase">Açık K/Z</span>
            <span
              className={`font-semibold ${
                unrealizedPnl >= 0 ? 'text-[#00C087]' : 'text-[#F6465D]'
              }`}
            >
              {unrealizedPnl >= 0 ? '+' : ''}${unrealizedPnl.toFixed(2)}
            </span>
          </div>
          <div>
            <span className="text-[10px] text-slate-500 block uppercase">Günlük K/Z</span>
            <span
              className={`font-semibold ${
                dailyRealizedPnl >= 0 ? 'text-[#00C087]' : 'text-[#F6465D]'
              }`}
            >
              {dailyRealizedPnl >= 0 ? '+' : ''}${dailyRealizedPnl.toFixed(2)}
            </span>
          </div>
        </div>

        {/* TradingView Account Window Button */}
        <button
          onClick={onOpenTradingView}
          title="TradingView hesabınızı ve grafiğinizi ayrı pencerede açın"
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#0B0E14] border border-[#1E293B] hover:border-blue-500/50 text-xs font-medium text-blue-300 hover:text-blue-200 transition-colors cursor-pointer"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">TradingView</span>
        </button>

        {/* Data Source Toggle */}
        <button
          onClick={onToggleDataSource}
          title="Veri kaynağını Simülasyon ve Canlı Piyasa API arasında değiştir"
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
            dataSource === 'live'
              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
              : 'bg-[#0B0E14] border-[#1E293B] text-slate-300 hover:border-slate-600'
          }`}
        >
          <Activity className="w-3.5 h-3.5" />
          <span>{dataSource === 'live' ? 'Canlı API' : 'Simülasyon'}</span>
        </button>

        {/* Discipline Lock Badge */}
        <div
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium ${
            isDisciplineLocked
              ? 'bg-rose-500/15 border-rose-500/40 text-rose-400 animate-pulse'
              : 'bg-emerald-500/10 border-emerald-500/25 text-emerald-400'
          }`}
          title={`Günlük maksimum kayıp limiti: %${dailyMaxLossPercent}`}
        >
          {isDisciplineLocked ? (
            <>
              <ShieldAlert className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Disiplin Kilidi Aktif</span>
            </>
          ) : (
            <>
              <ShieldCheck className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Risk Limiti Normal</span>
            </>
          )}
        </div>

        <button
          onClick={onResetAccount}
          title="Sanal Hesabı ($10,000) ve Günlük Limiti Sıfırla"
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#0B0E14] border border-[#1E293B] hover:border-slate-600 text-xs text-slate-300 hover:text-white transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Sıfırla</span>
        </button>
      </div>
    </header>
  );
};
