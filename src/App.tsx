import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BistScannerPanel } from './components/BistScannerPanel';
import { BottomPanel } from './components/BottomPanel';
import { ChartPanel } from './components/ChartPanel';
import { Header } from './components/Header';
import { LeftSidebar } from './components/LeftSidebar';
import { SignalForecastCard } from './components/SignalForecastCard';
import { StrategyBacktestPanel } from './components/StrategyBacktestPanel';
import { runBacktest } from './quant/backtester';
import {
  calculateOpenPositionPnl,
  calculatePnlUsd,
  calculatePositionRisk,
} from './quant/riskCalculator';
import { generateOneHourForecast, type OneHourForecast } from './quant/signalPredictor';
import { getPairMetadata } from './services/marketDataService';
import { liveApiMarketDataService } from './services/liveApiMarketDataService';
import { marketDataService } from './services/marketDataService';
import type {
  BacktestResult,
  Candle,
  CloseReason,
  IndicatorToggles,
  JournalEntry,
  OpenPosition,
  OrderDirection,
  PairSymbol,
  PriceTick,
  StrategyConfig,
  Timeframe,
} from './types/forex';

const STORAGE_KEY = 'fx_quantlab_paper_state_v1';
const INITIAL_BALANCE = 10_000;

interface PersistedState {
  balance: number;
  dailyRealizedPnl: number;
  dailyMaxLossPercent: number;
  openPositions: OpenPosition[];
  journal: JournalEntry[];
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as PersistedState;
    }
  } catch {
    // ignore corrupted storage
  }
  return {
    balance: INITIAL_BALANCE,
    dailyRealizedPnl: 0,
    dailyMaxLossPercent: 3,
    openPositions: [],
    journal: [
      {
        id: 'sample_1',
        symbol: 'EUR/USD',
        direction: 'BUY',
        lotSize: 0.5,
        entryPrice: 1.0815,
        exitPrice: 1.0855,
        stopLoss: 1.0795,
        takeProfit: 1.0855,
        pnlUsd: 200,
        pnlPercent: 2.0,
        riskRewardRatio: 2.0,
        closeReason: 'TP',
        openedAt: Date.now() - 7200_000,
        closedAt: Date.now() - 3600_000,
        note: 'EMA 200 üzeri RSI 30 dönüşü, plana sadık kalındı.',
      },
    ],
  };
}

export function App() {
  const [activeView, setActiveView] = useState<'terminal' | 'backtest' | 'bist'>('terminal');
  const [dataSource, setDataSource] = useState<'mock' | 'live'>('live');
  const [selectedSymbol, setSelectedSymbol] = useState<PairSymbol>('EUR/USD');
  const [timeframe, setTimeframe] = useState<Timeframe>('1H');
  const [candles, setCandles] = useState<Candle[]>([]);

  const activeBroker = dataSource === 'live' ? liveApiMarketDataService : marketDataService;
  const [liveProviderLabel, setLiveProviderLabel] = useState<string>('Canlı Piyasa Bağlanıyor...');

  useEffect(() => {
    if (dataSource !== 'live') return;
    return liveApiMarketDataService.onStatusChange((_state, label) => {
      setLiveProviderLabel(label);
    });
  }, [dataSource]);

  const [ticksBySymbol, setTicksBySymbol] = useState<Record<PairSymbol, PriceTick | null>>({
    'EUR/USD': null,
    'GBP/USD': null,
    'XAU/USD': null,
  });

  const [indicators, setIndicators] = useState<IndicatorToggles>({
    ema20: true,
    ema50: true,
    ema200: true,
    rsi14: true,
    macd: false,
  });

  // Paper Trading Account State (localStorage + Electron userData disk)
  const [persisted, setPersisted] = useState<PersistedState>(loadInitialState);
  const [stateHydrated, setStateHydrated] = useState<boolean>(
    () => !window.electronMarketApi?.loadState
  );
  const slTpReadyRef = useRef<boolean>(false);

  // Startup grace period (3s) so initial stale/fallback ticks never falsely close restored positions
  useEffect(() => {
    const timer = window.setTimeout(() => {
      slTpReadyRef.current = true;
    }, 3000);
    return () => window.clearTimeout(timer);
  }, []);

  // Load persisted state from Electron userData on startup if available
  useEffect(() => {
    if (!window.electronMarketApi?.loadState) return;
    window.electronMarketApi
      .loadState()
      .then((diskState) => {
        if (diskState && typeof diskState === 'object' && 'balance' in diskState) {
          setPersisted(diskState as PersistedState);
        }
      })
      .finally(() => setStateHydrated(true));
  }, []);

  useEffect(() => {
    if (!stateHydrated) return;
    const serialized = JSON.stringify(persisted);
    localStorage.setItem(STORAGE_KEY, serialized);
    if (window.electronMarketApi?.saveState) {
      void window.electronMarketApi.saveState(persisted);
    }
  }, [persisted, stateHydrated]);

  useEffect(() => {
    const flush = () => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted));
      if (window.electronMarketApi?.saveState) {
        void window.electronMarketApi.saveState(persisted);
      }
    };
    window.addEventListener('pagehide', flush);
    window.addEventListener('beforeunload', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      window.removeEventListener('beforeunload', flush);
    };
  }, [persisted]);

  // Risk Calculator Form State
  const [riskPercent, setRiskPercent] = useState<number>(1.5);
  const [entryPrice, setEntryPrice] = useState<string>('1.08420');
  const [stopLoss, setStopLoss] = useState<string>('1.08170');
  const [takeProfit, setTakeProfit] = useState<string>('1.08920');

  // Strategy & Backtest State
  const [strategy, setStrategy] = useState<StrategyConfig>({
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
  });
  const [backtestResult, setBacktestResult] = useState<BacktestResult | null>(null);
  const [showBacktestMarkers, setShowBacktestMarkers] = useState<boolean>(false);

  // Helper to pre-fill entry/SL/TP when switching symbols
  const populateDefaultPrices = useCallback((sym: PairSymbol, midPrice: number) => {
    const meta = getPairMetadata(sym);
    const slOffset =
      meta.market === 'BIST'
        ? midPrice * 0.03
        : (sym === 'XAU/USD' ? 250 : 25) * meta.pipSize;
    const tpOffset =
      meta.market === 'BIST'
        ? midPrice * 0.06
        : (sym === 'XAU/USD' ? 500 : 50) * meta.pipSize;
    setEntryPrice(midPrice.toFixed(meta.decimals));
    setStopLoss((midPrice - slOffset).toFixed(meta.decimals));
    setTakeProfit((midPrice + tpOffset).toFixed(meta.decimals));
  }, []);

  // Load historical candles when symbol, timeframe, or dataSource changes
  useEffect(() => {
    let active = true;
    activeBroker.getHistoricalCandles(selectedSymbol, timeframe, 450).then((data) => {
      if (!active) return;
      setCandles(data);
      const last = data[data.length - 1];
      if (last) {
        populateDefaultPrices(selectedSymbol, last.close);
      }
    });
    return () => {
      active = false;
    };
  }, [activeBroker, selectedSymbol, timeframe, populateDefaultPrices]);

  // Subscribe to live ticks for Forex pairs + active selectedSymbol
  useEffect(() => {
    const unsubs: (() => void)[] = [];
    const symbols = Array.from(new Set<PairSymbol>(['EUR/USD', 'GBP/USD', 'XAU/USD', selectedSymbol]));

    for (const sym of symbols) {
      const unsub = activeBroker.subscribeTicks(
        sym,
        (tick, updatedCandle) => {
          setTicksBySymbol((prev) => ({ ...prev, [sym]: tick }));
          if (sym === selectedSymbol) {
            setCandles((prev) => {
              if (prev.length === 0) return prev;
              const last = prev[prev.length - 1];
              if (updatedCandle.time === last.time) {
                return [...prev.slice(0, -1), updatedCandle];
              }
              return [...prev, updatedCandle];
            });
          }
        },
        timeframe
      );
      unsubs.push(unsub);
    }

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [activeBroker, selectedSymbol, timeframe]);

  // Auto-check SL / TP triggers on open positions when ticks update
  useEffect(() => {
    if (!slTpReadyRef.current || persisted.openPositions.length === 0) return;

    const triggered: { pos: OpenPosition; exitPrice: number; reason: CloseReason }[] = [];
    for (const pos of persisted.openPositions) {
      const tick = ticksBySymbol[pos.symbol];
      if (!tick) continue;

      if (pos.direction === 'BUY') {
        if (tick.bid <= pos.stopLoss) {
          triggered.push({ pos, exitPrice: pos.stopLoss, reason: 'SL' });
        } else if (pos.takeProfit > 0 && tick.bid >= pos.takeProfit) {
          triggered.push({ pos, exitPrice: pos.takeProfit, reason: 'TP' });
        }
      } else {
        if (tick.ask >= pos.stopLoss) {
          triggered.push({ pos, exitPrice: pos.stopLoss, reason: 'SL' });
        } else if (pos.takeProfit > 0 && tick.ask <= pos.takeProfit) {
          triggered.push({ pos, exitPrice: pos.takeProfit, reason: 'TP' });
        }
      }
    }

    if (triggered.length > 0) {
      setPersisted((prev) => {
        let nextBalance = prev.balance;
        let nextDailyPnl = prev.dailyRealizedPnl;
        const closedIds = new Set(triggered.map((t) => t.pos.id));
        const newEntries: JournalEntry[] = triggered.map(({ pos, exitPrice, reason }) => {
          const pnlUsd = calculatePnlUsd(
            pos.symbol,
            pos.direction,
            pos.entryPrice,
            exitPrice,
            pos.lotSize
          );
          const pnlPercent = (pnlUsd / Math.max(1, nextBalance)) * 100;
          nextBalance += pnlUsd;
          nextDailyPnl += pnlUsd;
          return {
            id: `j_${pos.id}`,
            symbol: pos.symbol,
            direction: pos.direction,
            lotSize: pos.lotSize,
            entryPrice: pos.entryPrice,
            exitPrice,
            stopLoss: pos.stopLoss,
            takeProfit: pos.takeProfit,
            pnlUsd,
            pnlPercent,
            riskRewardRatio: pos.riskRewardRatio,
            closeReason: reason,
            openedAt: pos.openedAt,
            closedAt: Date.now(),
            note: reason === 'TP' ? 'Hedef (TP) gerçekleşti.' : 'Stop-Loss tetiklendi.',
          };
        });

        return {
          ...prev,
          balance: nextBalance,
          dailyRealizedPnl: nextDailyPnl,
          openPositions: prev.openPositions.filter((p) => !closedIds.has(p.id)),
          journal: [...newEntries, ...prev.journal],
        };
      });
    }
  }, [ticksBySymbol, persisted.openPositions]);

  const riskCalc = useMemo(
    () =>
      calculatePositionRisk({
        balance: persisted.balance,
        riskPercent,
        entryPrice: Number(entryPrice) || 0,
        stopLoss: Number(stopLoss) || 0,
        takeProfit: Number(takeProfit) || 0,
        symbol: selectedSymbol,
        dailyRealizedPnl: persisted.dailyRealizedPnl,
        dailyMaxLossPercent: persisted.dailyMaxLossPercent,
      }),
    [
      persisted.balance,
      persisted.dailyRealizedPnl,
      persisted.dailyMaxLossPercent,
      riskPercent,
      entryPrice,
      stopLoss,
      takeProfit,
      selectedSymbol,
    ]
  );

  const equity = useMemo(() => {
    const unrealized = persisted.openPositions.reduce((sum, pos) => {
      const tick = ticksBySymbol[pos.symbol];
      if (!tick) return sum;
      return sum + calculateOpenPositionPnl(pos, tick.bid, tick.ask);
    }, 0);
    return persisted.balance + unrealized;
  }, [persisted.balance, persisted.openPositions, ticksBySymbol]);

  const handleSnapToMarket = (direction: OrderDirection) => {
    const meta = getPairMetadata(selectedSymbol);
    const tick = ticksBySymbol[selectedSymbol];
    const mid = tick?.mid ?? candles[candles.length - 1]?.close ?? meta.basePrice;
    const entry = direction === 'BUY' ? (tick?.ask ?? mid) : (tick?.bid ?? mid);
    const slOffset =
      meta.market === 'BIST'
        ? entry * 0.03
        : (selectedSymbol === 'XAU/USD' ? 250 : 25) * meta.pipSize;
    const tpOffset =
      meta.market === 'BIST'
        ? entry * 0.06
        : (selectedSymbol === 'XAU/USD' ? 500 : 50) * meta.pipSize;

    setEntryPrice(entry.toFixed(meta.decimals));
    if (direction === 'BUY') {
      setStopLoss((entry - slOffset).toFixed(meta.decimals));
      setTakeProfit((entry + tpOffset).toFixed(meta.decimals));
    } else {
      setStopLoss((entry + slOffset).toFixed(meta.decimals));
      setTakeProfit((entry - tpOffset).toFixed(meta.decimals));
    }
  };

  const oneHourForecast = useMemo(
    () => generateOneHourForecast(candles, selectedSymbol),
    [candles, selectedSymbol]
  );

  const [alertsEnabled, setAlertsEnabled] = useState<boolean>(true);
  const [signalToast, setSignalToast] = useState<{
    symbol: PairSymbol;
    signal: string;
    confidence: number;
    direction: 'BUY' | 'SELL';
  } | null>(null);
  const lastAlertKeyRef = useRef<string>('');

  const playSignalChime = useCallback((direction: 'BUY' | 'SELL') => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const now = ctx.currentTime;
      if (direction === 'BUY') {
        osc.frequency.setValueAtTime(523.25, now); // C5
        osc.frequency.setValueAtTime(659.25, now + 0.12); // E5
      } else {
        osc.frequency.setValueAtTime(440, now); // A4
        osc.frequency.setValueAtTime(349.23, now + 0.12); // F4
      }
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.36);
    } catch {
      // ignore audio autoplay restrictions
    }
  }, []);

  useEffect(() => {
    if (!alertsEnabled || !oneHourForecast || oneHourForecast.direction === 'NEUTRAL') {
      return;
    }
    const key = `${oneHourForecast.symbol}_${oneHourForecast.signal}`;
    if (lastAlertKeyRef.current === key) return;
    lastAlertKeyRef.current = key;

    playSignalChime(oneHourForecast.direction);
    setSignalToast({
      symbol: oneHourForecast.symbol,
      signal: oneHourForecast.signal,
      confidence: oneHourForecast.confidencePercent,
      direction: oneHourForecast.direction,
    });

    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      new Notification(`FX QuantLab — ${oneHourForecast.symbol} ${oneHourForecast.signal}`, {
        body: `1 Saatlik Öngörü: %${oneHourForecast.confidencePercent} olasılık (${oneHourForecast.targetTimeLabel} hedefi)`,
      });
    }

    const t = window.setTimeout(() => setSignalToast(null), 6000);
    return () => window.clearTimeout(t);
  }, [alertsEnabled, oneHourForecast, playSignalChime]);

  const handleToggleAlerts = () => {
    setAlertsEnabled((prev) => {
      const next = !prev;
      if (next && typeof Notification !== 'undefined' && Notification.permission === 'default') {
        void Notification.requestPermission();
      }
      return next;
    });
  };

  const handleApplyForecast = (forecast: OneHourForecast) => {
    const meta = getPairMetadata(forecast.symbol);
    const tick = ticksBySymbol[forecast.symbol];
    const entry =
      forecast.direction === 'BUY'
        ? (tick?.ask ?? forecast.currentPrice)
        : (tick?.bid ?? forecast.currentPrice);
    setEntryPrice(entry.toFixed(meta.decimals));
    setStopLoss(forecast.suggestedSL.toFixed(meta.decimals));
    setTakeProfit(forecast.suggestedTP.toFixed(meta.decimals));
  };

  const handleExecuteOrder = (direction: OrderDirection) => {
    if (riskCalc.isDisciplineLocked || riskCalc.direction !== direction) return;

    const newPos: OpenPosition = {
      id: `pos_${Date.now()}`,
      symbol: selectedSymbol,
      direction,
      lotSize: riskCalc.lotSize,
      entryPrice: Number(entryPrice),
      stopLoss: Number(stopLoss),
      takeProfit: Number(takeProfit) || 0,
      openedAt: Date.now(),
      riskRewardRatio: riskCalc.riskRewardRatio,
      riskAmountUsd: riskCalc.riskAmountUsd,
    };

    setPersisted((prev) => ({
      ...prev,
      openPositions: [newPos, ...prev.openPositions],
    }));
  };

  const handleClosePosition = (positionId: string) => {
    const pos = persisted.openPositions.find((p) => p.id === positionId);
    if (!pos) return;

    const tick = ticksBySymbol[pos.symbol];
    const exitPrice = tick
      ? pos.direction === 'BUY'
        ? tick.bid
        : tick.ask
      : pos.entryPrice;

    const pnlUsd = calculatePnlUsd(
      pos.symbol,
      pos.direction,
      pos.entryPrice,
      exitPrice,
      pos.lotSize
    );
    const pnlPercent = (pnlUsd / Math.max(1, persisted.balance)) * 100;

    const entry: JournalEntry = {
      id: `j_${pos.id}`,
      symbol: pos.symbol,
      direction: pos.direction,
      lotSize: pos.lotSize,
      entryPrice: pos.entryPrice,
      exitPrice,
      stopLoss: pos.stopLoss,
      takeProfit: pos.takeProfit,
      pnlUsd,
      pnlPercent,
      riskRewardRatio: pos.riskRewardRatio,
      closeReason: 'MANUEL',
      openedAt: pos.openedAt,
      closedAt: Date.now(),
      note: '',
    };

    setPersisted((prev) => ({
      ...prev,
      balance: prev.balance + pnlUsd,
      dailyRealizedPnl: prev.dailyRealizedPnl + pnlUsd,
      openPositions: prev.openPositions.filter((p) => p.id !== positionId),
      journal: [entry, ...prev.journal],
    }));
  };

  const handleUpdateNote = (entryId: string, note: string) => {
    setPersisted((prev) => ({
      ...prev,
      journal: prev.journal.map((j) => (j.id === entryId ? { ...j, note } : j)),
    }));
  };

  const handleUpdatePositionRisk = (positionId: string, newSl: number, newTp: number) => {
    setPersisted((prev) => ({
      ...prev,
      openPositions: prev.openPositions.map((p) => {
        if (p.id !== positionId) return p;
        const slDist = Math.abs(p.entryPrice - newSl);
        const tpDist = newTp > 0 ? Math.abs(newTp - p.entryPrice) : 0;
        const rr = slDist > 0 && tpDist > 0 ? tpDist / slDist : p.riskRewardRatio;
        return { ...p, stopLoss: newSl, takeProfit: newTp, riskRewardRatio: rr };
      }),
    }));
  };

  const handleResetAccount = () => {
    setPersisted({
      balance: INITIAL_BALANCE,
      dailyRealizedPnl: 0,
      dailyMaxLossPercent: persisted.dailyMaxLossPercent,
      openPositions: [],
      journal: [],
    });
  };

  const handleToggleIndicator = (key: keyof IndicatorToggles) => {
    setIndicators((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleRunBacktest = () => {
    const res = runBacktest(candles, selectedSymbol, strategy, INITIAL_BALANCE);
    setBacktestResult(res);
    setShowBacktestMarkers(true);
  };

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-[#0B0E14] text-[#E2E8F0] lg:overflow-hidden">
      <Header
        activeView={activeView}
        onViewChange={setActiveView}
        dataSource={dataSource}
        onToggleDataSource={() => setDataSource((s) => (s === 'live' ? 'mock' : 'live'))}
        onOpenTradingView={() => {
          if (window.electronMarketApi?.openTradingView) {
            void window.electronMarketApi.openTradingView(selectedSymbol);
          } else {
            const tvMap: Record<PairSymbol, string> = {
              'EUR/USD': 'FX:EURUSD',
              'GBP/USD': 'FX:GBPUSD',
              'XAU/USD': 'OANDA:XAUUSD',
            };
            window.open(
              `https://www.tradingview.com/chart/?symbol=${encodeURIComponent(tvMap[selectedSymbol])}`,
              '_blank',
              'noopener,noreferrer'
            );
          }
        }}
        balance={persisted.balance}
        equity={equity}
        dailyRealizedPnl={persisted.dailyRealizedPnl}
        dailyMaxLossPercent={persisted.dailyMaxLossPercent}
        isDisciplineLocked={riskCalc.isDisciplineLocked}
        providerName={dataSource === 'live' ? liveProviderLabel : marketDataService.providerName}
        onResetAccount={handleResetAccount}
      />

      {activeView === 'terminal' ? (
        <main className="flex-1 flex flex-col lg:flex-row gap-3 p-3 overflow-y-auto lg:overflow-hidden">
          <LeftSidebar
            selectedSymbol={selectedSymbol}
            onSelectSymbol={setSelectedSymbol}
            ticksBySymbol={ticksBySymbol}
            balance={persisted.balance}
            riskPercent={riskPercent}
            onRiskPercentChange={setRiskPercent}
            dailyMaxLossPercent={persisted.dailyMaxLossPercent}
            onDailyMaxLossChange={(val) =>
              setPersisted((prev) => ({ ...prev, dailyMaxLossPercent: val }))
            }
            entryPrice={entryPrice}
            onEntryPriceChange={setEntryPrice}
            stopLoss={stopLoss}
            onStopLossChange={setStopLoss}
            takeProfit={takeProfit}
            onTakeProfitChange={setTakeProfit}
            riskCalc={riskCalc}
            onSnapToMarket={handleSnapToMarket}
            onExecuteOrder={handleExecuteOrder}
          />

          <div className="flex-1 flex flex-col gap-3 min-w-0">
            <SignalForecastCard
              forecast={oneHourForecast}
              onApplyToCalculator={handleApplyForecast}
              alertsEnabled={alertsEnabled}
              onToggleAlerts={handleToggleAlerts}
            />

            {signalToast && (
              <div
                className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl border shadow-2xl backdrop-blur-md flex items-center gap-3 animate-bounce ${
                  signalToast.direction === 'BUY'
                    ? 'bg-emerald-950/90 border-emerald-500/50 text-emerald-200'
                    : 'bg-rose-950/90 border-rose-500/50 text-rose-200'
                }`}
              >
                <span className="text-xs font-bold">
                  {signalToast.symbol} — {signalToast.signal} (%{signalToast.confidence})
                </span>
                <button
                  type="button"
                  onClick={() => setSignalToast(null)}
                  className="text-[11px] opacity-70 hover:opacity-100 cursor-pointer"
                >
                  Kapat
                </button>
              </div>
            )}

            <div className="flex-1 min-h-[360px]">
              <ChartPanel
                symbol={selectedSymbol}
                timeframe={timeframe}
                onTimeframeChange={setTimeframe}
                candles={candles}
                tick={ticksBySymbol[selectedSymbol]}
                indicators={indicators}
                onToggleIndicator={handleToggleIndicator}
                backtestTrades={backtestResult?.trades}
                showBacktestMarkers={showBacktestMarkers}
                onToggleBacktestMarkers={() => setShowBacktestMarkers((s) => !s)}
                entryPrice={Number(entryPrice) || undefined}
                stopLoss={Number(stopLoss) || undefined}
                takeProfit={Number(takeProfit) || undefined}
              />
            </div>

            <BottomPanel
              openPositions={persisted.openPositions}
              journal={persisted.journal}
              ticksBySymbol={ticksBySymbol}
              onClosePosition={handleClosePosition}
              onUpdatePositionRisk={handleUpdatePositionRisk}
              onUpdateNote={handleUpdateNote}
            />
          </div>
        </main>
      ) : activeView === 'backtest' ? (
        <StrategyBacktestPanel
          symbol={selectedSymbol}
          timeframe={timeframe}
          candles={candles}
          strategy={strategy}
          onStrategyChange={setStrategy}
          backtestResult={backtestResult}
          onRunBacktest={handleRunBacktest}
          onViewOnChart={() => {
            setShowBacktestMarkers(true);
            setActiveView('terminal');
          }}
        />
      ) : (
        <BistScannerPanel
          onOpenInTerminal={(sym) => {
            setSelectedSymbol(sym);
            setActiveView('terminal');
          }}
          onOpenTradingViewSymbol={(tvSymbol) => {
            if (window.electronMarketApi?.openTradingView) {
              void window.electronMarketApi.openTradingView(tvSymbol);
            } else {
              window.open(
                `https://www.tradingview.com/chart/?symbol=${encodeURIComponent(tvSymbol)}`,
                '_blank',
                'noopener,noreferrer'
              );
            }
          }}
        />
      )}
    </div>
  );
}

export default App;
