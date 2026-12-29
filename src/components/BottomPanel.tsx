import React, { useState } from 'react';
import { BookOpen, Check, Edit3, Layers, XCircle } from 'lucide-react';
import { calculateOpenPositionPnl } from '../quant/riskCalculator';
import { getPairMetadata } from '../services/marketDataService';
import type { JournalEntry, OpenPosition, PairSymbol, PriceTick } from '../types/forex';

interface BottomPanelProps {
  openPositions: OpenPosition[];
  journal: JournalEntry[];
  ticksBySymbol: Record<PairSymbol, PriceTick | null>;
  onClosePosition: (positionId: string) => void;
  onUpdatePositionRisk: (positionId: string, stopLoss: number, takeProfit: number) => void;
  onUpdateNote: (entryId: string, note: string) => void;
}

export const BottomPanel: React.FC<BottomPanelProps> = ({
  openPositions,
  journal,
  ticksBySymbol,
  onClosePosition,
  onUpdatePositionRisk,
  onUpdateNote,
}) => {
  const [activeTab, setActiveTab] = useState<'positions' | 'journal'>('positions');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftNote, setDraftNote] = useState('');
  const [editingPosId, setEditingPosId] = useState<string | null>(null);
  const [draftSl, setDraftSl] = useState('');
  const [draftTp, setDraftTp] = useState('');

  const startEdit = (entry: JournalEntry) => {
    setEditingId(entry.id);
    setDraftNote(entry.note);
  };

  const saveEdit = (id: string) => {
    onUpdateNote(id, draftNote);
    setEditingId(null);
  };

  return (
    <section className="bg-[#111622] border border-[#1E293B] rounded-xl flex flex-col overflow-hidden min-h-[210px] max-h-[280px]">
      {/* Tab Bar */}
      <div className="flex items-center justify-between px-3.5 py-2 border-b border-[#1E293B] bg-[#0F131D]">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('positions')}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              activeTab === 'positions'
                ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            Açık Pozisyonlar
            <span className="px-1.5 py-0.2 rounded-full bg-[#1A2233] text-[10px] font-mono-num text-slate-300">
              {openPositions.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('journal')}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              activeTab === 'journal'
                ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            İşlem Günlüğü (Trade Journal)
            <span className="px-1.5 py-0.2 rounded-full bg-[#1A2233] text-[10px] font-mono-num text-slate-300">
              {journal.length}
            </span>
          </button>
        </div>

        <span className="text-[11px] text-slate-500 hidden sm:inline">
          Paper Trading • Gerçek para riski yoktur
        </span>
      </div>

      {/* Table Content */}
      <div className="flex-1 overflow-auto">
        {activeTab === 'positions' ? (
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0B0E14] text-slate-400 text-[11px] sticky top-0 z-10">
              <tr>
                <th className="px-3.5 py-2 font-medium">Parite</th>
                <th className="px-3.5 py-2 font-medium">Yön</th>
                <th className="px-3.5 py-2 font-medium">Lot</th>
                <th className="px-3.5 py-2 font-medium">Giriş</th>
                <th className="px-3.5 py-2 font-medium">Güncel</th>
                <th className="px-3.5 py-2 font-medium">SL / TP</th>
                <th className="px-3.5 py-2 font-medium">R:R</th>
                <th className="px-3.5 py-2 font-medium text-right">Anlık K/Z</th>
                <th className="px-3.5 py-2 font-medium text-right">İşlem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1A2233] font-mono-num">
              {openPositions.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-slate-500 font-sans">
                    Açık pozisyon bulunmuyor. Sol panelden risk hesaplayıp AL / SAT emri
                    gönderebilirsiniz.
                  </td>
                </tr>
              ) : (
                openPositions.map((pos) => {
                  const meta = getPairMetadata(pos.symbol);
                  const tick = ticksBySymbol[pos.symbol];
                  const currentPrice = tick
                    ? pos.direction === 'BUY'
                      ? tick.bid
                      : tick.ask
                    : pos.entryPrice;
                  const pnl = tick ? calculateOpenPositionPnl(pos, tick.bid, tick.ask) : 0;

                  return (
                    <tr key={pos.id} className="hover:bg-[#161C2C]">
                      <td className="px-3.5 py-2 font-sans font-semibold text-white">
                        {pos.symbol}
                      </td>
                      <td className="px-3.5 py-2">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                            pos.direction === 'BUY'
                              ? 'bg-emerald-500/15 text-[#00C087]'
                              : 'bg-rose-500/15 text-[#F6465D]'
                          }`}
                        >
                          {pos.direction}
                        </span>
                      </td>
                      <td className="px-3.5 py-2 text-slate-200">{pos.lotSize.toFixed(2)}</td>
                      <td className="px-3.5 py-2 text-slate-200">
                        {pos.entryPrice.toFixed(meta.decimals)}
                      </td>
                      <td className="px-3.5 py-2 text-white font-semibold">
                        {currentPrice.toFixed(meta.decimals)}
                      </td>
                      <td className="px-3.5 py-2 text-slate-400">
                        {editingPosId === pos.id ? (
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              step="any"
                              value={draftSl}
                              onChange={(e) => setDraftSl(e.target.value)}
                              className="w-20 bg-[#0B0E14] border border-rose-500 rounded px-1.5 py-0.5 text-[11px] text-rose-300 outline-none"
                              title="Yeni Stop-Loss"
                            />
                            <span>/</span>
                            <input
                              type="number"
                              step="any"
                              value={draftTp}
                              onChange={(e) => setDraftTp(e.target.value)}
                              className="w-20 bg-[#0B0E14] border border-emerald-500 rounded px-1.5 py-0.5 text-[11px] text-emerald-300 outline-none"
                              title="Yeni Take-Profit"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const sl = Number(draftSl);
                                const tp = Number(draftTp);
                                if (sl > 0) {
                                  onUpdatePositionRisk(pos.id, sl, tp > 0 ? tp : 0);
                                }
                                setEditingPosId(null);
                              }}
                              className="p-1 rounded bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 cursor-pointer"
                            >
                              <Check className="w-3 h-3" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingPosId(pos.id);
                              setDraftSl(pos.stopLoss.toFixed(meta.decimals));
                              setDraftTp(
                                pos.takeProfit > 0 ? pos.takeProfit.toFixed(meta.decimals) : ''
                              );
                            }}
                            title="Stop-Loss / Take-Profit düzenle"
                            className="inline-flex items-center gap-1 hover:underline cursor-pointer"
                          >
                            <span className="text-rose-400">
                              {pos.stopLoss.toFixed(meta.decimals)}
                            </span>
                            <span>/</span>
                            <span className="text-emerald-400">
                              {pos.takeProfit > 0 ? pos.takeProfit.toFixed(meta.decimals) : '—'}
                            </span>
                            <Edit3 className="w-2.5 h-2.5 text-slate-500 ml-0.5" />
                          </button>
                        )}
                      </td>
                      <td className="px-3.5 py-2 text-slate-300">
                        1:{pos.riskRewardRatio.toFixed(1)}
                      </td>
                      <td
                        className={`px-3.5 py-2 text-right font-semibold ${
                          pnl >= 0 ? 'text-[#00C087]' : 'text-[#F6465D]'
                        }`}
                      >
                        {pnl >= 0 ? '+' : ''}${pnl.toFixed(2)}
                      </td>
                      <td className="px-3.5 py-2 text-right font-sans">
                        <button
                          type="button"
                          onClick={() => onClosePosition(pos.id)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#1E293B] hover:bg-rose-500/20 hover:text-rose-300 text-slate-300 text-[11px] transition-colors cursor-pointer"
                        >
                          <XCircle className="w-3 h-3" />
                          Kapat
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0B0E14] text-slate-400 text-[11px] sticky top-0 z-10">
              <tr>
                <th className="px-3.5 py-2 font-medium">Kapanış</th>
                <th className="px-3.5 py-2 font-medium">Parite</th>
                <th className="px-3.5 py-2 font-medium">Yön / Lot</th>
                <th className="px-3.5 py-2 font-medium">Giriş → Çıkış</th>
                <th className="px-3.5 py-2 font-medium">Neden</th>
                <th className="px-3.5 py-2 font-medium text-right">Kâr / Zarar</th>
                <th className="px-3.5 py-2 font-medium min-w-[220px]">İşlem Notu</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1A2233] font-mono-num">
              {journal.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500 font-sans">
                    Henüz kapanmış işlem yok. Kapatılan işlemler otomatik olarak buraya kaydedilir.
                  </td>
                </tr>
              ) : (
                journal.map((entry) => {
                  const meta = getPairMetadata(entry.symbol);
                  const isEditing = editingId === entry.id;

                  return (
                    <tr key={entry.id} className="hover:bg-[#161C2C]">
                      <td className="px-3.5 py-2 text-slate-400">
                        {new Date(entry.closedAt).toLocaleString('tr-TR', {
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit',
                        })}
                      </td>
                      <td className="px-3.5 py-2 font-sans font-semibold text-white">
                        {entry.symbol}
                      </td>
                      <td className="px-3.5 py-2">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-semibold mr-1.5 ${
                            entry.direction === 'BUY'
                              ? 'bg-emerald-500/15 text-[#00C087]'
                              : 'bg-rose-500/15 text-[#F6465D]'
                          }`}
                        >
                          {entry.direction}
                        </span>
                        <span className="text-slate-300">{entry.lotSize.toFixed(2)}</span>
                      </td>
                      <td className="px-3.5 py-2 text-slate-200">
                        {entry.entryPrice.toFixed(meta.decimals)} →{' '}
                        {entry.exitPrice.toFixed(meta.decimals)}
                      </td>
                      <td className="px-3.5 py-2">
                        <span className="px-1.5 py-0.5 rounded bg-[#1A2233] text-slate-300 text-[10px]">
                          {entry.closeReason}
                        </span>
                      </td>
                      <td
                        className={`px-3.5 py-2 text-right font-semibold ${
                          entry.pnlUsd >= 0 ? 'text-[#00C087]' : 'text-[#F6465D]'
                        }`}
                      >
                        {entry.pnlUsd >= 0 ? '+' : ''}${entry.pnlUsd.toFixed(2)} (
                        {entry.pnlPercent >= 0 ? '+' : ''}
                        {entry.pnlPercent.toFixed(2)}%)
                      </td>
                      <td className="px-3.5 py-2 font-sans">
                        {isEditing ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={draftNote}
                              onChange={(e) => setDraftNote(e.target.value)}
                              onKeyDown={(e) => e.key === 'Enter' && saveEdit(entry.id)}
                              placeholder="Strateji veya psikoloji notu..."
                              autoFocus
                              className="flex-1 bg-[#0B0E14] border border-blue-500 rounded px-2 py-1 text-xs text-white outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => saveEdit(entry.id)}
                              className="p-1 rounded bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div
                            onClick={() => startEdit(entry)}
                            className="flex items-center justify-between gap-2 text-slate-300 hover:text-white cursor-pointer group"
                          >
                            <span className="truncate max-w-[210px] text-xs">
                              {entry.note || (
                                <span className="text-slate-500 italic">Not ekle...</span>
                              )}
                            </span>
                            <Edit3 className="w-3 h-3 text-slate-500 group-hover:text-blue-400 shrink-0" />
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
};
