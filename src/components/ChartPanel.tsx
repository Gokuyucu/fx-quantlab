import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  HistogramSeries,
  LineSeries,
  createChart,
  createSeriesMarkers,
  type IChartApi,
  type ISeriesApi,
  type SeriesMarker,
  type Time,
} from 'lightweight-charts';
import { Activity, BarChart2, Layers, TrendingUp } from 'lucide-react';
import { calculateEMA, calculateMACD, calculateRSI } from '../quant/indicators';
import { getPairMetadata } from '../services/marketDataService';
import type {
  BacktestTrade,
  Candle,
  IndicatorToggles,
  PairSymbol,
  PriceTick,
  Timeframe,
} from '../types/forex';

interface ChartPanelProps {
  symbol: PairSymbol;
  timeframe: Timeframe;
  onTimeframeChange: (tf: Timeframe) => void;
  candles: Candle[];
  tick: PriceTick | null;
  indicators: IndicatorToggles;
  onToggleIndicator: (key: keyof IndicatorToggles) => void;
  backtestTrades?: BacktestTrade[];
  showBacktestMarkers?: boolean;
  onToggleBacktestMarkers?: () => void;
  entryPrice?: number;
  stopLoss?: number;
  takeProfit?: number;
}

const TIMEFRAMES: Timeframe[] = ['15m', '1H', '4H', '1D'];

export const ChartPanel: React.FC<ChartPanelProps> = ({
  symbol,
  timeframe,
  onTimeframeChange,
  candles,
  tick,
  indicators,
  onToggleIndicator,
  backtestTrades = [],
  showBacktestMarkers = false,
  onToggleBacktestMarkers,
  entryPrice,
  stopLoss,
  takeProfit,
}) => {
  const meta = getPairMetadata(symbol);
  const mainContainerRef = useRef<HTMLDivElement>(null);
  const rsiContainerRef = useRef<HTMLDivElement>(null);
  const macdContainerRef = useRef<HTMLDivElement>(null);

  const mainChartRef = useRef<IChartApi | null>(null);
  const rsiChartRef = useRef<IChartApi | null>(null);
  const macdChartRef = useRef<IChartApi | null>(null);

  const candleSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const entryLineRef = useRef<ReturnType<ISeriesApi<'Candlestick'>['createPriceLine']> | null>(null);
  const slLineRef = useRef<ReturnType<ISeriesApi<'Candlestick'>['createPriceLine']> | null>(null);
  const tpLineRef = useRef<ReturnType<ISeriesApi<'Candlestick'>['createPriceLine']> | null>(null);
  const ema20SeriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const ema50SeriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const ema200SeriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const rsiSeriesRef = useRef<ISeriesApi<'Line'> | null>(null);
  const macdLineRef = useRef<ISeriesApi<'Line'> | null>(null);
  const macdSignalRef = useRef<ISeriesApi<'Line'> | null>(null);
  const macdHistRef = useRef<ISeriesApi<'Histogram'> | null>(null);
  const markersPluginRef = useRef<ReturnType<typeof createSeriesMarkers<Time>> | null>(null);

  const [hoveredCandle, setHoveredCandle] = useState<Candle | null>(null);

  const ema20Data = useMemo(() => calculateEMA(candles, 20), [candles]);
  const ema50Data = useMemo(() => calculateEMA(candles, 50), [candles]);
  const ema200Data = useMemo(() => calculateEMA(candles, 200), [candles]);
  const rsiData = useMemo(() => calculateRSI(candles, 14), [candles]);
  const macdData = useMemo(() => calculateMACD(candles, 12, 26, 9), [candles]);

  // Initialize Main Candlestick + EMA Chart
  useEffect(() => {
    const container = mainContainerRef.current;
    if (!container) return;

    const chart = createChart(container, {
      layout: {
        background: { type: ColorType.Solid, color: '#0F131D' },
        textColor: '#94A3B8',
        fontFamily: "'JetBrains Mono', monospace",
        fontSize: 11,
      },
      grid: {
        vertLines: { color: '#1A2233' },
        horzLines: { color: '#1A2233' },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { color: '#3B82F6', width: 1, style: 2, labelBackgroundColor: '#1E293B' },
        horzLine: { color: '#3B82F6', width: 1, style: 2, labelBackgroundColor: '#1E293B' },
      },
      rightPriceScale: {
        borderColor: '#1E293B',
        scaleMargins: { top: 0.08, bottom: 0.08 },
      },
      timeScale: {
        borderColor: '#1E293B',
        timeVisible: true,
        secondsVisible: false,
      },
      autoSize: true,
    });

    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: '#00C087',
      downColor: '#F6465D',
      borderUpColor: '#00C087',
      borderDownColor: '#F6465D',
      wickUpColor: '#00C087',
      wickDownColor: '#F6465D',
      priceFormat: {
        type: 'price',
        precision: meta.decimals,
        minMove: meta.pipSize / 10,
      },
    });

    const ema20Series = chart.addSeries(LineSeries, {
      color: '#3B82F6',
      lineWidth: 1,
      priceLineVisible: false,
      lastValueVisible: false,
    });

    const ema50Series = chart.addSeries(LineSeries, {
      color: '#F59E0B',
      lineWidth: 1,
      priceLineVisible: false,
      lastValueVisible: false,
    });

    const ema200Series = chart.addSeries(LineSeries, {
      color: '#A855F7',
      lineWidth: 2,
      priceLineVisible: false,
      lastValueVisible: false,
    });

    markersPluginRef.current = createSeriesMarkers(candleSeries, []);

    chart.subscribeCrosshairMove((param) => {
      if (!param.time || !param.seriesData) {
        setHoveredCandle(null);
        return;
      }
      const data = param.seriesData.get(candleSeries) as
        | { open: number; high: number; low: number; close: number; time: number }
        | undefined;
      if (data) {
        setHoveredCandle({
          time: Number(data.time),
          open: data.open,
          high: data.high,
          low: data.low,
          close: data.close,
          volume: 0,
        });
      }
    });

    mainChartRef.current = chart;
    candleSeriesRef.current = candleSeries;
    ema20SeriesRef.current = ema20Series;
    ema50SeriesRef.current = ema50Series;
    ema200SeriesRef.current = ema200Series;

    return () => {
      markersPluginRef.current = null;
      chart.remove();
      mainChartRef.current = null;
    };
  }, [meta.decimals, meta.pipSize]);

  // Update Main Chart Data & EMA Visibility
  useEffect(() => {
    if (!candleSeriesRef.current) return;
    candleSeriesRef.current.setData(
      candles.map((c) => ({
        time: c.time as Time,
        open: c.open,
        high: c.high,
        low: c.low,
        close: c.close,
      }))
    );

    ema20SeriesRef.current?.setData(
      indicators.ema20 ? ema20Data.map((d) => ({ time: d.time as Time, value: d.value })) : []
    );
    ema50SeriesRef.current?.setData(
      indicators.ema50 ? ema50Data.map((d) => ({ time: d.time as Time, value: d.value })) : []
    );
    ema200SeriesRef.current?.setData(
      indicators.ema200 ? ema200Data.map((d) => ({ time: d.time as Time, value: d.value })) : []
    );
  }, [candles, ema20Data, ema50Data, ema200Data, indicators.ema20, indicators.ema50, indicators.ema200]);

  // Update Backtest Markers on Main Chart
  useEffect(() => {
    if (!markersPluginRef.current) return;
    if (!showBacktestMarkers || backtestTrades.length === 0) {
      markersPluginRef.current.setMarkers([]);
      return;
    }

    const markers: SeriesMarker<Time>[] = [];
    for (const t of backtestTrades) {
      markers.push({
        time: t.entryTime as Time,
        position: t.direction === 'BUY' ? 'belowBar' : 'aboveBar',
        color: t.direction === 'BUY' ? '#00C087' : '#F6465D',
        shape: t.direction === 'BUY' ? 'arrowUp' : 'arrowDown',
        text: t.direction,
      });
      markers.push({
        time: t.exitTime as Time,
        position: t.direction === 'BUY' ? 'aboveBar' : 'belowBar',
        color: t.outcome === 'WIN' ? '#10B981' : '#EF4444',
        shape: 'circle',
        text: t.closeReason,
      });
    }
    markers.sort((a, b) => Number(a.time) - Number(b.time));
    markersPluginRef.current.setMarkers(markers);
  }, [backtestTrades, showBacktestMarkers]);

  // Draw Entry, Stop-Loss, and Take-Profit Price Lines on Main Chart
  useEffect(() => {
    const series = candleSeriesRef.current;
    if (!series) return;

    if (entryLineRef.current) {
      series.removePriceLine(entryLineRef.current);
      entryLineRef.current = null;
    }
    if (slLineRef.current) {
      series.removePriceLine(slLineRef.current);
      slLineRef.current = null;
    }
    if (tpLineRef.current) {
      series.removePriceLine(tpLineRef.current);
      tpLineRef.current = null;
    }

    if (entryPrice && entryPrice > 0) {
      entryLineRef.current = series.createPriceLine({
        price: entryPrice,
        color: '#3B82F6',
        lineWidth: 1,
        lineStyle: 2,
        axisLabelVisible: true,
        title: 'Giriş',
      });
    }
    if (stopLoss && stopLoss > 0) {
      slLineRef.current = series.createPriceLine({
        price: stopLoss,
        color: '#F6465D',
        lineWidth: 2,
        lineStyle: 2,
        axisLabelVisible: true,
        title: 'Stop-Loss',
      });
    }
    if (takeProfit && takeProfit > 0) {
      tpLineRef.current = series.createPriceLine({
        price: takeProfit,
        color: '#00C087',
        lineWidth: 2,
        lineStyle: 2,
        axisLabelVisible: true,
        title: 'Take-Profit',
      });
    }
  }, [entryPrice, stopLoss, takeProfit, meta.decimals, meta.pipSize]);

  // Initialize & Sync RSI Chart
  useEffect(() => {
    if (!indicators.rsi14) {
      rsiChartRef.current?.remove();
      rsiChartRef.current = null;
      rsiSeriesRef.current = null;
      return;
    }
    const container = rsiContainerRef.current;
    if (!container) return;

    const chart = createChart(container, {
      layout: {
        background: { type: ColorType.Solid, color: '#0F131D' },
        textColor: '#94A3B8',
        fontFamily: "'JetBrains Mono', monospace",
        fontSize: 10,
      },
      grid: {
        vertLines: { color: '#1A2233' },
        horzLines: { color: '#1A2233' },
      },
      rightPriceScale: {
        borderColor: '#1E293B',
        scaleMargins: { top: 0.1, bottom: 0.1 },
      },
      timeScale: {
        borderColor: '#1E293B',
        timeVisible: true,
        visible: !indicators.macd,
      },
      autoSize: true,
    });

    const rsiSeries = chart.addSeries(LineSeries, {
      color: '#38BDF8',
      lineWidth: 2,
      priceLineVisible: false,
    });

    rsiSeries.createPriceLine({
      price: 70,
      color: 'rgba(246, 70, 93, 0.5)',
      lineWidth: 1,
      lineStyle: 2,
      axisLabelVisible: true,
      title: '70',
    });

    rsiSeries.createPriceLine({
      price: 30,
      color: 'rgba(0, 192, 135, 0.5)',
      lineWidth: 1,
      lineStyle: 2,
      axisLabelVisible: true,
      title: '30',
    });

    rsiChartRef.current = chart;
    rsiSeriesRef.current = rsiSeries;

    // Sync timeScale with main chart
    const mainChart = mainChartRef.current;
    if (mainChart) {
      const range = mainChart.timeScale().getVisibleLogicalRange();
      if (range) chart.timeScale().setVisibleLogicalRange(range);
      mainChart.timeScale().subscribeVisibleLogicalRangeChange((r) => {
        if (r && rsiChartRef.current) {
          rsiChartRef.current.timeScale().setVisibleLogicalRange(r);
        }
      });
    }

    return () => {
      chart.remove();
      rsiChartRef.current = null;
      rsiSeriesRef.current = null;
    };
  }, [indicators.rsi14, indicators.macd]);

  useEffect(() => {
    if (indicators.rsi14 && rsiSeriesRef.current) {
      rsiSeriesRef.current.setData(
        rsiData.map((d) => ({ time: d.time as Time, value: d.value }))
      );
    }
  }, [rsiData, indicators.rsi14]);

  // Initialize & Sync MACD Chart
  useEffect(() => {
    if (!indicators.macd) {
      macdChartRef.current?.remove();
      macdChartRef.current = null;
      macdLineRef.current = null;
      macdSignalRef.current = null;
      macdHistRef.current = null;
      return;
    }
    const container = macdContainerRef.current;
    if (!container) return;

    const chart = createChart(container, {
      layout: {
        background: { type: ColorType.Solid, color: '#0F131D' },
        textColor: '#94A3B8',
        fontFamily: "'JetBrains Mono', monospace",
        fontSize: 10,
      },
      grid: {
        vertLines: { color: '#1A2233' },
        horzLines: { color: '#1A2233' },
      },
      rightPriceScale: {
        borderColor: '#1E293B',
        scaleMargins: { top: 0.12, bottom: 0.12 },
      },
      timeScale: {
        borderColor: '#1E293B',
        timeVisible: true,
      },
      autoSize: true,
    });

    const histSeries = chart.addSeries(HistogramSeries, {
      priceLineVisible: false,
      lastValueVisible: false,
    });
    const macdLine = chart.addSeries(LineSeries, {
      color: '#3B82F6',
      lineWidth: 1,
      priceLineVisible: false,
      lastValueVisible: false,
    });
    const signalLine = chart.addSeries(LineSeries, {
      color: '#F59E0B',
      lineWidth: 1,
      priceLineVisible: false,
      lastValueVisible: false,
    });

    macdChartRef.current = chart;
    macdHistRef.current = histSeries;
    macdLineRef.current = macdLine;
    macdSignalRef.current = signalLine;

    const mainChart = mainChartRef.current;
    if (mainChart) {
      const range = mainChart.timeScale().getVisibleLogicalRange();
      if (range) chart.timeScale().setVisibleLogicalRange(range);
      mainChart.timeScale().subscribeVisibleLogicalRangeChange((r) => {
        if (r && macdChartRef.current) {
          macdChartRef.current.timeScale().setVisibleLogicalRange(r);
        }
      });
    }

    return () => {
      chart.remove();
      macdChartRef.current = null;
    };
  }, [indicators.macd]);

  useEffect(() => {
    if (!indicators.macd || !macdHistRef.current || !macdLineRef.current || !macdSignalRef.current) {
      return;
    }
    macdHistRef.current.setData(
      macdData.map((d) => ({
        time: d.time as Time,
        value: d.histogram,
        color: d.histogram >= 0 ? 'rgba(0, 192, 135, 0.55)' : 'rgba(246, 70, 93, 0.55)',
      }))
    );
    macdLineRef.current.setData(
      macdData.map((d) => ({ time: d.time as Time, value: d.macd }))
    );
    macdSignalRef.current.setData(
      macdData.map((d) => ({ time: d.time as Time, value: d.signal }))
    );
  }, [macdData, indicators.macd]);

  const latestCandle = candles[candles.length - 1];
  const displayCandle = hoveredCandle ?? latestCandle;
  const latestRsi = rsiData[rsiData.length - 1]?.value;
  const latestMacd = macdData[macdData.length - 1];

  return (
    <div className="flex flex-col h-full bg-[#0F131D] border border-[#1E293B] rounded-xl overflow-hidden">
      {/* Chart Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 bg-[#111622] border-b border-[#1E293B]">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-white tracking-tight">{symbol}</span>
            <span className="text-[11px] px-1.5 py-0.5 rounded bg-[#1A2233] text-slate-400">
              {meta.name}
            </span>
          </div>

          {tick && (
            <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-[#1E293B] font-mono-num text-xs">
              <span className="text-slate-400">BID</span>
              <span className="text-white font-semibold">{tick.bid.toFixed(meta.decimals)}</span>
              <span className="text-slate-500">/</span>
              <span className="text-slate-400">ASK</span>
              <span className="text-white font-semibold">{tick.ask.toFixed(meta.decimals)}</span>
              <span
                className={`px-1.5 py-0.5 rounded text-[11px] font-medium ${
                  tick.changePct24h >= 0
                    ? 'bg-emerald-500/15 text-[#00C087]'
                    : 'bg-rose-500/15 text-[#F6465D]'
                }`}
              >
                {tick.changePct24h >= 0 ? '+' : ''}
                {tick.changePct24h.toFixed(2)}%
              </span>
            </div>
          )}
        </div>

        {/* Timeframe & Indicator Toggles */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-[#0B0E14] p-0.5 rounded-lg border border-[#1E293B]">
            {TIMEFRAMES.map((tf) => (
              <button
                key={tf}
                onClick={() => onTimeframeChange(tf)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  timeframe === tf
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>

          <div className="h-4 w-px bg-[#1E293B] hidden md:block" />

          <div className="flex flex-wrap items-center gap-1">
            <button
              onClick={() => onToggleIndicator('ema20')}
              className={`px-2 py-1 text-[11px] font-medium rounded-md border transition-colors cursor-pointer flex items-center gap-1 ${
                indicators.ema20
                  ? 'bg-blue-500/15 border-blue-500/40 text-blue-400'
                  : 'bg-[#0B0E14] border-[#1E293B] text-slate-400 hover:text-slate-200'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-[#3B82F6]" />
              EMA 20
            </button>
            <button
              onClick={() => onToggleIndicator('ema50')}
              className={`px-2 py-1 text-[11px] font-medium rounded-md border transition-colors cursor-pointer flex items-center gap-1 ${
                indicators.ema50
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-400'
                  : 'bg-[#0B0E14] border-[#1E293B] text-slate-400 hover:text-slate-200'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-[#F59E0B]" />
              EMA 50
            </button>
            <button
              onClick={() => onToggleIndicator('ema200')}
              className={`px-2 py-1 text-[11px] font-medium rounded-md border transition-colors cursor-pointer flex items-center gap-1 ${
                indicators.ema200
                  ? 'bg-purple-500/15 border-purple-500/40 text-purple-400'
                  : 'bg-[#0B0E14] border-[#1E293B] text-slate-400 hover:text-slate-200'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-[#A855F7]" />
              EMA 200
            </button>
            <button
              onClick={() => onToggleIndicator('rsi14')}
              className={`px-2 py-1 text-[11px] font-medium rounded-md border transition-colors cursor-pointer flex items-center gap-1 ${
                indicators.rsi14
                  ? 'bg-sky-500/15 border-sky-500/40 text-sky-400'
                  : 'bg-[#0B0E14] border-[#1E293B] text-slate-400 hover:text-slate-200'
              }`}
            >
              <Activity className="w-3 h-3" />
              RSI (14)
            </button>
            <button
              onClick={() => onToggleIndicator('macd')}
              className={`px-2 py-1 text-[11px] font-medium rounded-md border transition-colors cursor-pointer flex items-center gap-1 ${
                indicators.macd
                  ? 'bg-indigo-500/15 border-indigo-500/40 text-indigo-300'
                  : 'bg-[#0B0E14] border-[#1E293B] text-slate-400 hover:text-slate-200'
              }`}
            >
              <BarChart2 className="w-3 h-3" />
              MACD
            </button>

            {backtestTrades.length > 0 && onToggleBacktestMarkers && (
              <button
                onClick={onToggleBacktestMarkers}
                className={`px-2 py-1 text-[11px] font-medium rounded-md border transition-colors cursor-pointer flex items-center gap-1 ${
                  showBacktestMarkers
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                    : 'bg-[#0B0E14] border-[#1E293B] text-slate-400 hover:text-slate-200'
                }`}
              >
                <TrendingUp className="w-3 h-3" />
                Backtest İşaretleri
              </button>
            )}
          </div>
        </div>
      </div>

      {/* OHLCV Info Strip */}
      {displayCandle && (
        <div className="flex flex-wrap items-center gap-3 px-3.5 py-1.5 bg-[#0D111A] border-b border-[#1A2233] text-[11px] font-mono-num text-slate-400">
          <span className="flex items-center gap-1 text-slate-500">
            <Layers className="w-3 h-3" />
            OHLC
          </span>
          <span>
            O: <strong className="text-slate-200">{displayCandle.open.toFixed(meta.decimals)}</strong>
          </span>
          <span>
            H: <strong className="text-[#00C087]">{displayCandle.high.toFixed(meta.decimals)}</strong>
          </span>
          <span>
            L: <strong className="text-[#F6465D]">{displayCandle.low.toFixed(meta.decimals)}</strong>
          </span>
          <span>
            C: <strong className="text-white">{displayCandle.close.toFixed(meta.decimals)}</strong>
          </span>
          {indicators.rsi14 && latestRsi !== undefined && (
            <span className="ml-auto">
              RSI(14):{' '}
              <strong
                className={
                  latestRsi < 30
                    ? 'text-[#00C087]'
                    : latestRsi > 70
                      ? 'text-[#F6465D]'
                      : 'text-sky-400'
                }
              >
                {latestRsi.toFixed(2)}
              </strong>
            </span>
          )}
          {indicators.macd && latestMacd && (
            <span>
              MACD:{' '}
              <strong className={latestMacd.histogram >= 0 ? 'text-[#00C087]' : 'text-[#F6465D]'}>
                {latestMacd.macd.toFixed(meta.decimals)}
              </strong>
            </span>
          )}
        </div>
      )}

      {/* Charts Area */}
      <div className="flex-1 flex flex-col min-h-[380px]">
        <div ref={mainContainerRef} className="flex-1 min-h-[240px] w-full relative" />
        {indicators.rsi14 && (
          <div className="h-[115px] border-t border-[#1E293B] relative">
            <span className="absolute top-1 left-2 z-10 text-[10px] font-mono-num text-sky-400/80 pointer-events-none">
              RSI (14)
            </span>
            <div ref={rsiContainerRef} className="w-full h-full" />
          </div>
        )}
        {indicators.macd && (
          <div className="h-[125px] border-t border-[#1E293B] relative">
            <span className="absolute top-1 left-2 z-10 text-[10px] font-mono-num text-indigo-300/80 pointer-events-none">
              MACD (12, 26, 9)
            </span>
            <div ref={macdContainerRef} className="w-full h-full" />
          </div>
        )}
      </div>
    </div>
  );
};
