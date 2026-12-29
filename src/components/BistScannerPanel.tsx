import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ExternalLink,
  Flame,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { evaluateBistBreakout, type BistScanResult } from '../quant/bistScanner';
import {
  fetchBistInstrumentData,
  fetchTefasFundsScan,
  getAllBistInstruments,
  type BistInstrument,
} from '../services/bistMarketService';

interface BistScannerPanelProps {
  onOpenTradingViewSymbol: (tvSymbol: string) => void;
  onOpenInTerminal?: (symbol: string) => void;
}

type FilterMode = 'ALL' | 'HIGH_SCORE' | 'HISSE' | 'FON' | 'MOVERS';

export const BistScannerPanel: React.FC<BistScannerPanelProps> = ({
  onOpenTradingViewSymbol,
  onOpenInTerminal,
}) => {
  const [instruments, setInstruments] = useState<BistInstrument[]>(() => getAllBistInstruments());
  const [results, setResults] = useState<BistScanResult[]>([]);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [scanProgress, setScanProgress] = useState<number>(0);
  const [filterMode, setFilterMode] = useState<FilterMode>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [customCode, setCustomCode] = useState<string>('');
  const [lastScanTime, setLastScanTime] = useState<string>('');

  const runScan = useCallback(async (list: BistInstrument[]) => {
    setIsScanning(true);
    setScanProgress(0);

    // Fetch TEFAS funds in parallel at the start
    const tefasPromise = fetchTefasFundsScan();
    const batchSize = 18;
    const collected: BistScanResult[] = [];

    const tefasResults = await tefasPromise;
    collected.push(...tefasResults);
    setResults(
      [...collected].sort(
        (a, b) => b.breakoutScore - a.breakoutScore || b.dailyChangePct - a.dailyChangePct
      )
    );

    for (let i = 0; i < list.length; i += batchSize) {
      const batch = list.slice(i, i + batchSize);
      const batchData = await Promise.all(batch.map((item) => fetchBistInstrumentData(item)));
      for (const itemData of batchData) {
        collected.push(evaluateBistBreakout(itemData));
      }
      setScanProgress(Math.min(list.length, i + batch.length));
      // Stream partial results every batch so UI updates live
      setResults(
        [...collected].sort(
          (a, b) => b.breakoutScore - a.breakoutScore || b.dailyChangePct - a.dailyChangePct
        )
      );
    }

    setLastScanTime(
      new Date().toLocaleTimeString('tr-TR', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    );
    setIsScanning(false);
  }, []);

  useEffect(() => {
    void runScan(instruments);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAddCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customCode.trim().toUpperCase().replace('.IS', '');
    if (!cleaned) return;
    if (instruments.some((ins) => ins.code === cleaned)) {
      setSearchQuery(cleaned);
      setCustomCode('');
      return;
    }

    const newIns: BistInstrument = {
      symbol: `${cleaned}.IS`,
      code: cleaned,
      name: `${cleaned} (Özel)`,
      type: 'HISSE',
      sector: 'Özel Takip',
      basePrice: 50,
    };
    const nextList = [newIns, ...instruments];
    setInstruments(nextList);
    setCustomCode('');
    const fetched = await fetchBistInstrumentData(newIns);
    const evaluated = evaluateBistBreakout(fetched);
    setResults((prev) =>
      [evaluated, ...prev].sort(
        (a, b) => b.breakoutScore - a.breakoutScore || b.dailyChangePct - a.dailyChangePct
      )
    );
  };

  const filteredResults = useMemo(() => {
    const q = searchQuery.trim().toUpperCase();
    return results.filter((r) => {
      if (q && !r.code.includes(q) && !r.name.toUpperCase().includes(q)) return false;
      if (filterMode === 'HIGH_SCORE') return r.breakoutScore >= 65;
      if (filterMode === 'HISSE') return r.type === 'HISSE';
      if (filterMode === 'FON') return r.type === 'FON';
      if (filterMode === 'MOVERS') return r.dailyChangePct >= 3;
      return true;
    });
  }, [results, filterMode, searchQuery]);

  const topCandidate = results[0];
  const hotCount = results.filter((r) => r.breakoutScore >= 72).length;
  const liveCount = results.filter((r) => r.isLive).length;

  return (
    <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
      {/* Header & Controls */}
      <div className="bg-[#111622] border border-[#1E293B] rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Flame className="w-4 h-4 text-amber-400" />
            Borsa İstanbul (BIST) +%10 Tavan & Momentum Tarayıcı
          </h2>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Hacim patlaması (RVOL), EMA 20/50 kırılımı, RSI(14) ve gün içi alıcı gücüne göre
            yüksek yükseliş potansiyelli hisse ve fonları sıralar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <form onSubmit={handleAddCustom} className="flex items-center gap-1.5">
            <input
              type="text"
              value={customCode}
              onChange={(e) => setCustomCode(e.target.value)}
              placeholder="Hisse/Fon ekle (ör. OBAMS)"
              className="bg-[#0B0E14] border border-[#1E293B] focus:border-blue-500 rounded-lg px-2.5 py-1.5 text-xs text-white outline-none w-44"
            />
            <button
              type="submit"
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1A2233] hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Ekle
            </button>
          </form>

          <button
            type="button"
            disabled={isScanning}
            onClick={() => void runScan(instruments)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-xs font-semibold text-white cursor-pointer shadow-lg shadow-blue-600/20"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
            {isScanning
              ? `Taranıyor (${scanProgress}/${instruments.length})`
              : 'Tümünü Tara'}
          </button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-[#111622] border border-[#1E293B] rounded-xl p-3">
          <span className="text-[11px] text-slate-400 block">Taranan Hisse & Fon</span>
          <span className="text-lg font-bold font-mono-num text-white mt-0.5 block">
            {results.length} Adet
          </span>
          <span className="text-[10px] text-slate-500">
            {lastScanTime ? `Son tarama: ${lastScanTime}` : 'Tarama başlatılıyor...'}
          </span>
        </div>

        <div className="bg-[#111622] border border-[#1E293B] rounded-xl p-3">
          <span className="text-[11px] text-slate-400 block">Tavan Adayı (Skor ≥ 72)</span>
          <span className="text-lg font-bold font-mono-num text-[#00C087] mt-0.5 block">
            {hotCount} Aday
          </span>
          <span className="text-[10px] text-slate-500">Yüksek +%10 ivme sinyali</span>
        </div>

        <div className="bg-[#111622] border border-[#1E293B] rounded-xl p-3">
          <span className="text-[11px] text-slate-400 block">En Güçlü Aday</span>
          {topCandidate ? (
            <>
              <span className="text-lg font-bold font-mono-num text-amber-400 mt-0.5 flex items-center gap-1.5">
                {topCandidate.code}
                <span className="text-xs text-[#00C087]">
                  ({topCandidate.dailyChangePct >= 0 ? '+' : ''}
                  {topCandidate.dailyChangePct.toFixed(2)}%)
                </span>
              </span>
              <span className="text-[10px] text-slate-500">
                Skor: {topCandidate.breakoutScore}/100 • RVOL: {topCandidate.rvol.toFixed(1)}x
              </span>
            </>
          ) : (
            <span className="text-sm text-slate-500 mt-1 block">—</span>
          )}
        </div>

        <div className="bg-[#111622] border border-[#1E293B] rounded-xl p-3">
          <span className="text-[11px] text-slate-400 block">BIST Veri Kaynağı</span>
          <span className="text-sm font-bold text-white mt-1 block">
            {liveCount > 0 ? `Canlı BIST (${liveCount}/${results.length})` : 'Simülasyon Modu'}
          </span>
          <span className="text-[10px] text-slate-500">
            {liveCount > 0
              ? 'Yahoo Finance (.IS) anlık verisi'
              : 'Çevrimdışı / hafta sonu yedeği'}
          </span>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'ALL', label: 'Tümü' },
              { id: 'HIGH_SCORE', label: 'Yüksek Potansiyel (65+)' },
              { id: 'HISSE', label: 'Hisse Senetleri' },
              { id: 'FON', label: 'Fonlar (BYF)' },
              { id: 'MOVERS', label: '+%3 Üstü Hareketliler' },
            ] as { id: FilterMode; label: string }[]
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilterMode(f.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                filterMode === f.id
                  ? 'bg-blue-600/20 border-blue-500/40 text-blue-300'
                  : 'bg-[#111622] border-[#1E293B] text-slate-400 hover:text-slate-200'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Kod veya şirket ara..."
            className="bg-[#111622] border border-[#1E293B] focus:border-blue-500 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white outline-none w-52"
          />
        </div>
      </div>

      {/* Ranked Scanner Table */}
      <div className="bg-[#111622] border border-[#1E293B] rounded-xl overflow-hidden flex-1 min-h-[340px]">
        <div className="overflow-x-auto max-h-[520px]">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0B0E14] text-slate-400 text-[11px] sticky top-0 z-10">
              <tr>
                <th className="px-3.5 py-2.5 font-medium">Kod / Varlık</th>
                <th className="px-3.5 py-2.5 font-medium">Fiyat (₺)</th>
                <th className="px-3.5 py-2.5 font-medium">Günlük %</th>
                <th className="px-3.5 py-2.5 font-medium">Tavan (+%10 ₺)</th>
                <th className="px-3.5 py-2.5 font-medium text-rose-400">Stop-Loss (₺)</th>
                <th className="px-3.5 py-2.5 font-medium">Hacim (RVOL)</th>
                <th className="px-3.5 py-2.5 font-medium">RSI (14)</th>
                <th className="px-3.5 py-2.5 font-medium">+%10 Potansiyel</th>
                <th className="px-3.5 py-2.5 font-medium">Sinyal Gerekçesi</th>
                <th className="px-3.5 py-2.5 font-medium text-right">Grafik</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1A2233] font-mono-num">
              {filteredResults.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-slate-500 font-sans">
                    {isScanning
                      ? 'BIST hisseleri ve fonları taranıyor...'
                      : 'Seçilen filtreye uygun sonuç bulunamadı.'}
                  </td>
                </tr>
              ) : (
                filteredResults.slice(0, 200).map((item) => (
                  <tr key={item.symbol} className="hover:bg-[#161C2C]">
                    <td className="px-3.5 py-2.5 font-sans">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white">{item.code}</span>
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${
                            item.type === 'ENDEKS'
                              ? 'bg-amber-500/15 text-amber-300'
                              : item.type === 'FON'
                                ? 'bg-purple-500/15 text-purple-300'
                                : 'bg-blue-500/15 text-blue-300'
                          }`}
                        >
                          {item.type}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-400 block truncate max-w-[180px]">
                        {item.name}
                      </span>
                    </td>

                    <td className="px-3.5 py-2.5 text-white font-semibold">
                      {item.symbol.startsWith('TEFAS:') ? (
                        <span className="text-[11px] text-purple-300">TEFAS</span>
                      ) : (
                        `₺${item.currentPrice.toFixed(2)}`
                      )}
                    </td>

                    <td
                      className={`px-3.5 py-2.5 font-semibold ${
                        item.dailyChangePct >= 0 ? 'text-[#00C087]' : 'text-[#F6465D]'
                      }`}
                    >
                      {item.dailyChangePct >= 0 ? '+' : ''}
                      {item.dailyChangePct.toFixed(2)}%
                    </td>

                    <td className="px-3.5 py-2.5">
                      {item.symbol.startsWith('TEFAS:') ? (
                        <span className="text-[10px] text-slate-500">Günlük Değerleme</span>
                      ) : (
                        <>
                          <span className="text-slate-200 block">₺{item.tavanPrice.toFixed(2)}</span>
                          <span className="text-[10px] text-slate-500">
                            Kalan: %{item.distanceToTavanPct.toFixed(1)}
                          </span>
                        </>
                      )}
                    </td>

                    <td className="px-3.5 py-2.5">
                      {item.symbol.startsWith('TEFAS:') ? (
                        <span className="text-rose-400 font-semibold block">
                          -%{item.stopLossPct.toFixed(1)}
                        </span>
                      ) : (
                        <>
                          <span className="text-rose-400 font-semibold block">
                            ₺{item.stopLossPrice.toFixed(2)}
                          </span>
                          <span className="text-[10px] text-slate-500">
                            -%{item.stopLossPct.toFixed(1)}
                          </span>
                        </>
                      )}
                    </td>

                    <td className="px-3.5 py-2.5">
                      <span
                        className={`font-semibold ${
                          item.rvol >= 2
                            ? 'text-amber-400'
                            : item.rvol >= 1.4
                              ? 'text-[#00C087]'
                              : 'text-slate-400'
                        }`}
                      >
                        {item.rvol.toFixed(2)}x
                      </span>
                    </td>

                    <td className="px-3.5 py-2.5 text-slate-300">{item.rsi14.toFixed(1)}</td>

                    <td className="px-3.5 py-2.5 font-sans">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-1.5 bg-[#0B0E14] rounded-full overflow-hidden">
                          <div
                            className={`h-full ${
                              item.breakoutScore >= 72
                                ? 'bg-[#00C087]'
                                : item.breakoutScore >= 55
                                  ? 'bg-amber-400'
                                  : 'bg-slate-500'
                            }`}
                            style={{ width: `${item.breakoutScore}%` }}
                          />
                        </div>
                        <span className="font-mono-num font-bold text-white">
                          {item.breakoutScore}
                        </span>
                      </div>
                      <span
                        className={`text-[10px] font-semibold mt-0.5 inline-flex items-center gap-1 ${
                          item.breakoutScore >= 72
                            ? 'text-[#00C087]'
                            : item.breakoutScore >= 55
                              ? 'text-amber-400'
                              : 'text-slate-500'
                        }`}
                      >
                        {item.breakoutScore >= 72 && <TrendingUp className="w-3 h-3" />}
                        {item.signalLabel}
                      </span>
                    </td>

                    <td className="px-3.5 py-2.5 font-sans text-[11px] text-slate-300 max-w-[230px]">
                      {item.reasons.join(' • ')}
                    </td>

                    <td className="px-3.5 py-2.5 text-right font-sans">
                      <div className="inline-flex items-center gap-1">
                        {onOpenInTerminal && !item.symbol.startsWith('TEFAS:') && (
                          <button
                            type="button"
                            onClick={() => onOpenInTerminal(item.symbol)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-500/15 border border-amber-500/40 hover:bg-amber-500/25 text-amber-300 text-[11px] font-medium cursor-pointer"
                          >
                            Terminal
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onOpenTradingViewSymbol(`BIST:${item.code}`)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#0B0E14] border border-[#1E293B] hover:border-blue-500/50 text-blue-300 text-[11px] cursor-pointer"
                        >
                          <ExternalLink className="w-3 h-3" />
                          TV
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Disclaimer */}
      <div className="flex items-center gap-2 text-[11px] text-slate-500 px-1">
        <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
        <span>
          Not: Tarayıcı, teknik momentum ve hacim patlaması (RVOL) verilerine göre olası +%10
          (tavan) adaylarını öne çıkarır; kesin tavan veya getiri garantisi vermez.
        </span>
      </div>
    </div>
  );
};
