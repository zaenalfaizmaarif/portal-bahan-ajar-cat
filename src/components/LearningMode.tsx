import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Grid,
  RotateCcw,
  Search,
  X,
  XCircle,
} from 'lucide-react';
import { SOAL_LIST } from '../services/progressStore';
import {
  OPTION_KEYS,
  type OptionKey,
  type ParticipantProgress,
  type Peserta,
  type SoalItem,
} from '../types/portal';

const PACKET_SIZE = 50;

interface LearningModeProps {
  peserta: Peserta;
  progress: ParticipantProgress;
  onSelectAnswer: (soal: SoalItem, option: OptionKey) => void;
  onClearAnswer: (soalId: number) => void;
  onResetPacket: (soalIds: number[]) => void;
  onQuestionVisited: (soalId: number) => void;
}

type StatusFilter = 'all' | 'unanswered' | 'correct' | 'wrong';

interface PacketOption {
  index: number; // -1 = Semua Soal, 0..N = Paket ke-(index+1)
  label: string;
  rangeLabel: string;
  items: SoalItem[];
}

export function LearningMode({
  peserta,
  progress,
  onSelectAnswer,
  onClearAnswer,
  onResetPacket,
  onQuestionVisited,
}: LearningModeProps) {
  const packets = useMemo<PacketOption[]>(() => {
    const total = SOAL_LIST.length;
    const count = Math.max(1, Math.ceil(total / PACKET_SIZE));
    const list: PacketOption[] = [
      {
        index: -1,
        label: 'Semua Soal',
        rangeLabel: `1–${total}`,
        items: SOAL_LIST,
      },
    ];
    for (let i = 0; i < count; i += 1) {
      const start = i * PACKET_SIZE;
      const end = Math.min(start + PACKET_SIZE, total);
      list.push({
        index: i,
        label: `Paket ${i + 1}`,
        rangeLabel: `${start + 1}–${end}`,
        items: SOAL_LIST.slice(start, end),
      });
    }
    return list;
  }, []);

  // Default to Paket 1 (index 0) so the 50-question packet grouping is active immediately
  const [selectedPacketIndex, setSelectedPacketIndex] = useState<number>(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [activeQuestionId, setActiveQuestionId] = useState<number>(() => {
    if (
      progress.lastLearningQuestionId !== null &&
      SOAL_LIST.some((s) => s.id === progress.lastLearningQuestionId)
    ) {
      return progress.lastLearningQuestionId;
    }
    return SOAL_LIST[0]?.id ?? 1;
  });
  const [showMobileNavigator, setShowMobileNavigator] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  // Sync activeQuestionId if participant changes
  useEffect(() => {
    if (
      progress.lastLearningQuestionId !== null &&
      SOAL_LIST.some((s) => s.id === progress.lastLearningQuestionId)
    ) {
      setActiveQuestionId(progress.lastLearningQuestionId);
    } else if (SOAL_LIST[0]) {
      setActiveQuestionId(SOAL_LIST[0].id);
    }
  }, [peserta.no_pendaftaran]);

  const currentPacket =
    packets.find((p) => p.index === selectedPacketIndex) ?? packets[0];

  const filteredQuestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return currentPacket.items.filter((item) => {
      const record = progress.learningAnswers[item.id];
      if (statusFilter === 'unanswered' && record) return false;
      if (statusFilter === 'correct' && (!record || !record.isCorrect)) return false;
      if (statusFilter === 'wrong' && (!record || record.isCorrect)) return false;

      if (!q) return true;
      const inSoal = item.soal.toLowerCase().includes(q);
      const inPembahasan = item.pembahasan.toLowerCase().includes(q);
      const inId = String(item.id) === q || `#${item.id}` === q;
      const inOptions = OPTION_KEYS.some((key) =>
        item.opsi[key].toLowerCase().includes(q)
      );
      return inSoal || inPembahasan || inId || inOptions;
    });
  }, [currentPacket.items, progress.learningAnswers, searchQuery, statusFilter]);

  const activeIndexInFiltered = useMemo(() => {
    const idx = filteredQuestions.findIndex((s) => s.id === activeQuestionId);
    return idx >= 0 ? idx : 0;
  }, [filteredQuestions, activeQuestionId]);

  const activeQuestion: SoalItem | undefined =
    filteredQuestions[activeIndexInFiltered];

  useEffect(() => {
    if (activeQuestion && activeQuestion.id !== activeQuestionId) {
      setActiveQuestionId(activeQuestion.id);
    }
  }, [activeQuestion, activeQuestionId]);

  useEffect(() => {
    if (activeQuestion) {
      onQuestionVisited(activeQuestion.id);
    }
  }, [activeQuestion?.id]);

  // Packet statistics
  const packetStats = useMemo(() => {
    let answered = 0;
    let correct = 0;
    let wrong = 0;
    for (const item of currentPacket.items) {
      const rec = progress.learningAnswers[item.id];
      if (rec) {
        answered += 1;
        if (rec.isCorrect) correct += 1;
        else wrong += 1;
      }
    }
    return {
      total: currentPacket.items.length,
      answered,
      correct,
      wrong,
      unanswered: currentPacket.items.length - answered,
    };
  }, [currentPacket.items, progress.learningAnswers]);

  const currentRecord = activeQuestion
    ? progress.learningAnswers[activeQuestion.id]
    : undefined;

  const handleGoToQuestion = (soalId: number) => {
    setActiveQuestionId(soalId);
    setShowMobileNavigator(false);
  };

  const handlePrev = () => {
    if (activeIndexInFiltered > 0) {
      setActiveQuestionId(filteredQuestions[activeIndexInFiltered - 1].id);
    }
  };

  const handleNext = () => {
    if (activeIndexInFiltered < filteredQuestions.length - 1) {
      setActiveQuestionId(filteredQuestions[activeIndexInFiltered + 1].id);
    }
  };

  const handleConfirmResetPacket = () => {
    onResetPacket(currentPacket.items.map((item) => item.id));
    setShowResetConfirm(false);
  };

  const renderNavigatorGrid = () => (
    <div>
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200">
        <div>
          <h3 className="font-display text-sm font-semibold text-[#0F172A]">
            Navigasi Soal
          </h3>
          <p className="text-xs text-slate-500 tabular-nums">
            {currentPacket.label} ({currentPacket.rangeLabel}) · {filteredQuestions.length}{' '}
            ditampilkan
          </p>
        </div>
        {packetStats.answered > 0 && (
          <button
            type="button"
            onClick={() => setShowResetConfirm(true)}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-600 hover:bg-red-50 hover:text-red-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
        )}
      </div>

      {/* Legend */}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600 tabular-nums">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-emerald-600" aria-hidden="true" />
          Benar ({packetStats.correct})
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-red-600" aria-hidden="true" />
          Salah ({packetStats.wrong})
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="h-2.5 w-2.5 rounded-sm border border-slate-300 bg-white"
            aria-hidden="true"
          />
          Belum ({packetStats.unanswered})
        </span>
      </div>

      {/* Number Grid */}
      {filteredQuestions.length === 0 ? (
        <p className="mt-5 text-xs text-slate-500">
          Tidak ada soal yang sesuai dengan filter atau kata kunci saat ini.
        </p>
      ) : (
        <div className="mt-4 grid grid-cols-5 sm:grid-cols-6 lg:grid-cols-5 gap-2 max-h-[340px] overflow-y-auto pr-1">
          {filteredQuestions.map((item) => {
            const rec = progress.learningAnswers[item.id];
            const isCurrent = activeQuestion?.id === item.id;
            let stateClasses =
              'border-slate-200 bg-white text-slate-700 hover:border-slate-400';
            if (rec?.isCorrect) {
              stateClasses =
                'border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700';
            } else if (rec && !rec.isCorrect) {
              stateClasses =
                'border-red-600 bg-red-600 text-white hover:bg-red-700';
            }

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleGoToQuestion(item.id)}
                aria-label={`Soal nomor ${item.id}${
                  rec ? (rec.isCorrect ? ', benar' : ', salah') : ', belum dijawab'
                }`}
                aria-current={isCurrent ? 'true' : undefined}
                className={`h-10 rounded-lg border text-xs font-mono font-semibold tabular-nums transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E4E] ${stateClasses} ${
                  isCurrent
                    ? 'ring-2 ring-[#0F172A] ring-offset-2'
                    : ''
                }`}
              >
                {item.id}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Top Toolbar: Packet Grouping + Search + Status Filter */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[#0D6E4E]">
              Mode Belajar · Latihan Mandiri
            </p>
            <h1 className="mt-1 font-display text-xl sm:text-2xl font-semibold text-[#0F172A]">
              Bahan Ajar &amp; Latihan Soal TPP
            </h1>
          </div>
          <div className="text-xs sm:text-sm text-slate-600 tabular-nums">
            Terjawab <strong className="font-semibold text-[#0F172A]">{packetStats.answered}</strong> /{' '}
            {packetStats.total} soal pada {currentPacket.label}
          </div>
        </div>

        {/* Packet Selector (per 50 soal) */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-t border-slate-100 pt-4">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0">
            {packets.map((pkt) => {
              const isSelected = pkt.index === selectedPacketIndex;
              return (
                <button
                  key={pkt.index}
                  type="button"
                  onClick={() => {
                    setSelectedPacketIndex(pkt.index);
                    if (pkt.items[0]) setActiveQuestionId(pkt.items[0].id);
                  }}
                  className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? 'bg-[#0D6E4E] text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-slate-100'
                  }`}
                >
                  {pkt.label}{' '}
                  <span
                    className={`font-mono tabular-nums ${
                      isSelected ? 'text-emerald-100' : 'text-slate-500'
                    }`}
                  >
                    ({pkt.rangeLabel})
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search Input */}
          <div className="relative w-full lg:w-80 shrink-0">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari kata kunci, regulasi, atau nomor..."
              aria-label="Cari soal berdasarkan kata kunci"
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-9 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#0D6E4E] focus:outline-none focus:ring-2 focus:ring-[#0D6E4E]/20"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Hapus pencarian"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Status Segmented Filter + Mobile Map Button */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="group"
            aria-label="Filter status pengerjaan soal"
            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1"
          >
            {(
              [
                { id: 'all', label: 'Semua' },
                { id: 'unanswered', label: 'Belum' },
                { id: 'correct', label: 'Benar' },
                { id: 'wrong', label: 'Salah' },
              ] as { id: StatusFilter; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === tab.id
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowMobileNavigator(true)}
            className="lg:hidden inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-[#0F172A] hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Grid className="h-4 w-4 text-slate-600" aria-hidden="true" />
            <span className="tabular-nums">
              Peta Soal ({packetStats.answered}/{packetStats.total})
            </span>
          </button>
        </div>
      </section>

      {/* Main Two-Column Study Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Active Question & Explanation */}
        <div className="lg:col-span-8">
          {!activeQuestion ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 sm:p-12 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
                <BookOpen className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="mt-4 font-display text-lg font-semibold text-[#0F172A]">
                Soal tidak ditemukan
              </h2>
              <p className="mt-1.5 text-sm text-slate-500 max-w-md mx-auto">
                Tidak ada soal yang cocok dengan kata kunci &ldquo;{searchQuery}&rdquo; atau
                filter status yang dipilih pada {currentPacket.label}.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="rounded-lg bg-[#0D6E4E] px-4 py-2 text-sm font-medium text-white hover:bg-[#0A573D] transition-colors cursor-pointer"
                  >
                    Hapus Kata Kunci
                  </button>
                )}
                {(statusFilter !== 'all' || selectedPacketIndex !== -1) && (
                  <button
                    type="button"
                    onClick={() => {
                      setStatusFilter('all');
                      setSelectedPacketIndex(-1);
                    }}
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    Tampilkan Semua Soal
                  </button>
                )}
              </div>
            </div>
          ) : (
            <article className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
              {/* Question Metadata Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
                <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-500 tabular-nums">
                  <span className="font-mono font-semibold text-[#0F172A]">
                    Soal #{activeQuestion.id}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Urutan {activeIndexInFiltered + 1} dari {filteredQuestions.length}
                  </span>
                </div>

                {currentRecord && (
                  <button
                    type="button"
                    onClick={() => onClearAnswer(activeQuestion.id)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#0D6E4E] transition-colors cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Ulangi Soal Ini</span>
                  </button>
                )}
              </div>

              {/* Question Stem */}
              <h2 className="mt-6 text-base sm:text-lg font-medium leading-relaxed text-[#0F172A]">
                {activeQuestion.soal}
              </h2>

              {/* Multiple-Choice Options A–E */}
              <div className="mt-6 space-y-3" role="radiogroup" aria-label="Pilihan jawaban">
                {OPTION_KEYS.map((optionKey) => {
                  const optionText = activeQuestion.opsi[optionKey];
                  const isAnswered = Boolean(currentRecord);
                  const isSelected = currentRecord?.selectedOption === optionKey;
                  const isCorrectKey = activeQuestion.kunci === optionKey;

                  let containerClass =
                    'border-slate-200 bg-white hover:border-[#0D6E4E]/60 hover:bg-slate-50/70 text-[#0F172A]';
                  let letterClass =
                    'border-slate-300 bg-slate-50 text-slate-700';
                  let statusLabel: string | null = null;

                  if (isAnswered) {
                    if (isCorrectKey) {
                      containerClass =
                        'border-emerald-500 bg-emerald-50/70 text-emerald-950';
                      letterClass =
                        'border-emerald-600 bg-emerald-600 text-white';
                      statusLabel = isSelected ? 'Jawaban Anda · Benar' : 'Kunci Jawaban';
                    } else if (isSelected && !isCorrectKey) {
                      containerClass = 'border-red-400 bg-red-50/70 text-red-950';
                      letterClass = 'border-red-600 bg-red-600 text-white';
                      statusLabel = 'Jawaban Anda · Salah';
                    } else {
                      containerClass =
                        'border-slate-200 bg-white/70 text-slate-500';
                      letterClass = 'border-slate-200 bg-slate-50 text-slate-400';
                    }
                  }

                  return (
                    <button
                      key={optionKey}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => onSelectAnswer(activeQuestion, optionKey)}
                      className={`w-full flex items-start gap-3.5 rounded-xl border p-4 text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E4E] ${containerClass}`}
                    >
                      <span
                        className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border font-mono text-xs font-semibold transition-colors ${letterClass}`}
                      >
                        {optionKey}
                      </span>

                      <div className="flex-1 min-w-0">
                        <span className="block text-sm sm:text-[15px] leading-relaxed">
                          {optionText}
                        </span>
                        {statusLabel && (
                          <span
                            className={`mt-1.5 inline-flex items-center gap-1 text-xs font-semibold ${
                              isCorrectKey ? 'text-emerald-700' : 'text-red-700'
                            }`}
                          >
                            {isCorrectKey ? (
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            <span>{statusLabel}</span>
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Instant Feedback & Pembahasan Box */}
              {currentRecord && (
                <div
                  role="status"
                  className={`mt-6 rounded-xl border p-5 ${
                    currentRecord.isCorrect
                      ? 'border-emerald-200 bg-emerald-50/60'
                      : 'border-red-200 bg-red-50/50'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    {currentRecord.isCorrect ? (
                      <CheckCircle2
                        className="h-5 w-5 shrink-0 text-emerald-700"
                        aria-hidden="true"
                      />
                    ) : (
                      <XCircle
                        className="h-5 w-5 shrink-0 text-red-700"
                        aria-hidden="true"
                      />
                    )}
                    <h3
                      className={`font-display text-base font-semibold ${
                        currentRecord.isCorrect ? 'text-emerald-900' : 'text-red-900'
                      }`}
                    >
                      {currentRecord.isCorrect
                        ? 'Jawaban Benar'
                        : `Jawaban Salah · Kunci yang benar adalah ${activeQuestion.kunci}`}
                    </h3>
                  </div>

                  <div className="mt-3 pt-3 border-t border-slate-900/10">
                    <p className="text-xs font-semibold text-slate-700">Pembahasan</p>
                    <p className="mt-1 text-sm leading-relaxed text-slate-800">
                      {activeQuestion.pembahasan}
                    </p>
                  </div>
                </div>
              )}

              {/* Bottom Navigation Buttons */}
              <div className="mt-8 flex items-center justify-between gap-3 border-t border-slate-200 pt-5">
                <button
                  type="button"
                  onClick={handlePrev}
                  disabled={activeIndexInFiltered === 0}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Sebelumnya</span>
                </button>

                <button
                  type="button"
                  onClick={handleNext}
                  disabled={activeIndexInFiltered >= filteredQuestions.length - 1}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#0D6E4E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0A573D] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>Selanjutnya</span>
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </article>
          )}
        </div>

        {/* Right: Desktop Question Navigator Panel */}
        <aside className="hidden lg:block lg:col-span-4 sticky top-20 rounded-xl border border-slate-200 bg-white p-5">
          {renderNavigatorGrid()}
        </aside>
      </div>

      {/* Mobile Question Navigator Modal */}
      {showMobileNavigator && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 p-4 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Peta nomor soal"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-end">
              <button
                type="button"
                onClick={() => setShowMobileNavigator(false)}
                aria-label="Tutup peta soal"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            {renderNavigatorGrid()}
          </div>
        </div>
      )}

      {/* In-App Reset Confirmation Modal */}
      {showResetConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-modal-title"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h3
                  id="reset-modal-title"
                  className="font-display text-lg font-semibold text-[#0F172A]"
                >
                  Reset Progres {currentPacket.label}?
                </h3>
                <p className="mt-1 text-sm text-slate-600 leading-relaxed">
                  Seluruh jawaban latihan pada {currentPacket.label} ({currentPacket.rangeLabel})
                  untuk akun <span className="font-mono">{peserta.no_pendaftaran}</span> akan
                  dihapus agar Anda dapat berlatih kembali dari awal.
                </p>
              </div>
            </div>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmResetPacket}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 transition-colors cursor-pointer"
              >
                Ya, Reset Progres
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
