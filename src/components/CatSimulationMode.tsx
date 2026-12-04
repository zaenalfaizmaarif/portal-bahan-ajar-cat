import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eraser,
  Eye,
  Flag,
  Grid,
  Play,
  RotateCcw,
  Send,
  X,
  XCircle,
} from 'lucide-react';
import { SOAL_LIST } from '../services/progressStore';
import {
  OPTION_KEYS,
  type ActiveCatSession,
  type CatExamAttempt,
  type OptionKey,
  type ParticipantProgress,
  type Peserta,
  type SoalItem,
} from '../types/portal';

type CatStage = 'setup' | 'running' | 'result' | 'review';
type ReviewFilter = 'all' | 'wrong' | 'correct' | 'unanswered';
type OrderMode = 'random' | 'sequential';

interface ExamPreset {
  id: string;
  label: string;
  description: string;
  questionCount: number;
  durationMinutes: number;
  disabled?: boolean;
  disabledReason?: string;
}

interface CatSimulationModeProps {
  peserta: Peserta;
  progress: ParticipantProgress;
  activeSession: ActiveCatSession | null;
  initialReviewAttempt: CatExamAttempt | null;
  onClearInitialReview: () => void;
  onUpdateActiveSession: (session: ActiveCatSession | null) => void;
  onFinishAttempt: (attempt: CatExamAttempt) => void;
  onBackToDashboard: () => void;
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function formatClock(totalSeconds: number): string {
  const clamped = Math.max(0, totalSeconds);
  const hours = Math.floor(clamped / 3600);
  const minutes = Math.floor((clamped % 3600) / 60);
  const seconds = clamped % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(minutes)}:${pad(seconds)}`;
}

function formatDurationWords(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  if (mins === 0) return `${secs} detik`;
  return `${mins} menit ${secs} detik`;
}

export function CatSimulationMode({
  peserta,
  progress,
  activeSession,
  initialReviewAttempt,
  onClearInitialReview,
  onUpdateActiveSession,
  onFinishAttempt,
  onBackToDashboard,
}: CatSimulationModeProps) {
  const totalBankSoal = SOAL_LIST.length;

  const soalMap = useMemo(() => {
    const map = new Map<number, SoalItem>();
    for (const s of SOAL_LIST) {
      map.set(s.id, s);
    }
    return map;
  }, []);

  // Build adaptive exam presets based on available question bank size
  const examPresets = useMemo<ExamPreset[]>(() => {
    const presets: ExamPreset[] = [];

    if (totalBankSoal < 50) {
      presets.push({
        id: 'all-available',
        label: `Semua Soal Tersedia (${totalBankSoal} Soal)`,
        description:
          'Menyesuaikan jumlah bank soal aktif saat ini untuk simulasi cepat.',
        questionCount: totalBankSoal,
        durationMinutes: Math.max(5, totalBankSoal),
      });

      if (totalBankSoal >= 20) {
        presets.push({
          id: 'quick-10',
          label: 'Latihan Cepat (10 Soal)',
          description: 'Simulasi ringkas berwaktu 10 menit.',
          questionCount: 10,
          durationMinutes: 10,
        });
      }

      presets.push({
        id: 'cat-50',
        label: 'Paket Standar 50 Soal',
        description: 'Otomatis aktif ketika bank soal mencapai minimal 50 soal.',
        questionCount: 50,
        durationMinutes: 45,
        disabled: true,
        disabledReason: `Membutuhkan minimal 50 soal (tersedia ${totalBankSoal})`,
      });

      presets.push({
        id: 'cat-100',
        label: 'Paket Penuh 100 Soal',
        description: 'Simulasi standar ujian CAT penuh (90 menit) saat bank soal ≥ 100.',
        questionCount: 100,
        durationMinutes: 90,
        disabled: true,
        disabledReason: `Membutuhkan minimal 100 soal (tersedia ${totalBankSoal})`,
      });
    } else {
      presets.push({
        id: 'cat-50',
        label: 'Paket Simulasi 50 Soal',
        description: 'Durasi 45 menit · Cocok untuk latihan per paket regulasi.',
        questionCount: 50,
        durationMinutes: 45,
      });

      if (totalBankSoal >= 100) {
        presets.push({
          id: 'cat-100',
          label: 'Simulasi CAT Penuh 100 Soal',
          description: 'Durasi 90 menit · Format ujian komprehensif sesuai standar CAT.',
          questionCount: 100,
          durationMinutes: 90,
        });
      } else {
        presets.push({
          id: 'all-available',
          label: `Semua Soal Tersedia (${totalBankSoal} Soal)`,
          description: `Durasi ${Math.round(totalBankSoal * 0.9)} menit · Seluruh bank soal aktif.`,
          questionCount: totalBankSoal,
          durationMinutes: Math.max(45, Math.round(totalBankSoal * 0.9)),
        });
      }

      presets.push({
        id: 'quick-25',
        label: 'Simulasi Ringkas 25 Soal',
        description: 'Durasi 25 menit · Evaluasi cepat di sela waktu belajar.',
        questionCount: 25,
        durationMinutes: 25,
      });
    }

    return presets;
  }, [totalBankSoal]);

  const firstEnabledPreset =
    examPresets.find((p) => !p.disabled) ?? examPresets[0];

  const [stage, setStage] = useState<CatStage>(() => {
    if (initialReviewAttempt) return 'review';
    if (activeSession) return 'running';
    return 'setup';
  });

  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    firstEnabledPreset?.id ?? 'all-available'
  );
  const [orderMode, setOrderMode] = useState<OrderMode>('random');
  const [selectedPacketSlice, setSelectedPacketSlice] = useState<number>(0);

  const [currentAttempt, setCurrentAttempt] = useState<CatExamAttempt | null>(
    initialReviewAttempt
  );
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>('all');
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showMobileNav, setShowMobileNav] = useState(false);
  const [timeUpNotice, setTimeUpNotice] = useState(false);

  // Sync if user clicked "Tinjau" on a history row from Dashboard
  useEffect(() => {
    if (initialReviewAttempt) {
      setCurrentAttempt(initialReviewAttempt);
      setReviewFilter('all');
      setStage('review');
      onClearInitialReview();
    }
  }, [initialReviewAttempt, onClearInitialReview]);

  // Sync stage when participant switches or active session disappears
  useEffect(() => {
    if (stage === 'running' && !activeSession) {
      setStage('setup');
    }
  }, [activeSession, stage]);

  const activeSessionRef = useRef<ActiveCatSession | null>(activeSession);
  activeSessionRef.current = activeSession;

  const finalizeExam = (sessionToFinish: ActiveCatSession, wasTimeUp = false) => {
    const completedAt = new Date().toISOString();
    let correctCount = 0;
    let wrongCount = 0;
    let unansweredCount = 0;

    for (const qId of sessionToFinish.questionIds) {
      const soal = soalMap.get(qId);
      const userAns = sessionToFinish.answers[qId];
      if (!userAns) {
        unansweredCount += 1;
      } else if (soal && userAns === soal.kunci) {
        correctCount += 1;
      } else {
        wrongCount += 1;
      }
    }

    const totalQuestions = sessionToFinish.questionIds.length;
    const percentage =
      totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
    const durationSeconds = Math.max(
      1,
      sessionToFinish.allocatedSeconds - sessionToFinish.remainingSeconds
    );

    const attempt: CatExamAttempt = {
      id: `cat-${Date.now()}`,
      no_pendaftaran: peserta.no_pendaftaran,
      startedAt: sessionToFinish.startedAt,
      completedAt,
      durationSeconds,
      allocatedSeconds: sessionToFinish.allocatedSeconds,
      questionIds: sessionToFinish.questionIds,
      answers: sessionToFinish.answers,
      flaggedIds: sessionToFinish.flaggedIds,
      totalQuestions,
      correctCount,
      wrongCount,
      unansweredCount,
      score: percentage,
      percentage,
      packetLabel: sessionToFinish.packetLabel,
    };

    onUpdateActiveSession(null);
    onFinishAttempt(attempt);
    setCurrentAttempt(attempt);
    setShowSubmitModal(false);
    setShowMobileNav(false);
    setTimeUpNotice(wasTimeUp);
    setStage('result');
  };

  // Countdown Timer Effect when running
  useEffect(() => {
    if (stage !== 'running' || !activeSession) return;

    const timerId = window.setInterval(() => {
      const latest = activeSessionRef.current;
      if (!latest) return;

      if (latest.remainingSeconds <= 1) {
        window.clearInterval(timerId);
        finalizeExam({ ...latest, remainingSeconds: 0 }, true);
        return;
      }

      onUpdateActiveSession({
        ...latest,
        remainingSeconds: latest.remainingSeconds - 1,
      });
    }, 1000);

    return () => window.clearInterval(timerId);
  }, [stage, Boolean(activeSession)]);

  const selectedPreset =
    examPresets.find((p) => p.id === selectedPresetId && !p.disabled) ??
    firstEnabledPreset;

  // Packets available when user picks sequential 50-soal or 100-soal chunks on large banks
  const sequentialPacketSlices = useMemo(() => {
    if (!selectedPreset || totalBankSoal <= selectedPreset.questionCount) {
      return [];
    }
    const size = selectedPreset.questionCount;
    const count = Math.ceil(totalBankSoal / size);
    return Array.from({ length: count }, (_, idx) => {
      const start = idx * size;
      const end = Math.min(start + size, totalBankSoal);
      return {
        index: idx,
        label: `Paket ${idx + 1} (Soal ${start + 1}–${end})`,
        items: SOAL_LIST.slice(start, end),
      };
    });
  }, [selectedPreset, totalBankSoal]);

  const handleStartExam = () => {
    if (!selectedPreset || totalBankSoal === 0) return;

    let chosenQuestions: SoalItem[] = [];
    let packetLabel = selectedPreset.label;

    if (orderMode === 'sequential' && sequentialPacketSlices.length > 0) {
      const slice =
        sequentialPacketSlices[selectedPacketSlice] ?? sequentialPacketSlices[0];
      chosenQuestions = slice.items;
      packetLabel = `${selectedPreset.questionCount} Soal · ${slice.label}`;
    } else if (orderMode === 'sequential') {
      chosenQuestions = SOAL_LIST.slice(0, selectedPreset.questionCount);
      packetLabel = `${chosenQuestions.length} Soal · Urut`;
    } else {
      chosenQuestions = shuffleArray(SOAL_LIST).slice(
        0,
        selectedPreset.questionCount
      );
      packetLabel = `${chosenQuestions.length} Soal · Acak`;
    }

    const allocatedSeconds = selectedPreset.durationMinutes * 60;
    const newSession: ActiveCatSession = {
      no_pendaftaran: peserta.no_pendaftaran,
      startedAt: new Date().toISOString(),
      allocatedSeconds,
      remainingSeconds: allocatedSeconds,
      questionIds: chosenQuestions.map((s) => s.id),
      answers: {},
      flaggedIds: [],
      currentIndex: 0,
      packetLabel,
    };

    setTimeUpNotice(false);
    onUpdateActiveSession(newSession);
    setStage('running');
  };

  // Running exam helpers
  const updateRunningSession = (
    updater: (session: ActiveCatSession) => ActiveCatSession
  ) => {
    if (!activeSession) return;
    onUpdateActiveSession(updater(activeSession));
  };

  const handleSelectCatOption = (soalId: number, option: OptionKey) => {
    updateRunningSession((session) => ({
      ...session,
      answers: {
        ...session.answers,
        [soalId]: option,
      },
    }));
  };

  const handleClearCatOption = (soalId: number) => {
    updateRunningSession((session) => {
      const nextAnswers = { ...session.answers };
      delete nextAnswers[soalId];
      return {
        ...session,
        answers: nextAnswers,
      };
    });
  };

  const handleToggleFlag = (soalId: number) => {
    updateRunningSession((session) => {
      const exists = session.flaggedIds.includes(soalId);
      return {
        ...session,
        flaggedIds: exists
          ? session.flaggedIds.filter((id) => id !== soalId)
          : [...session.flaggedIds, soalId],
      };
    });
  };

  const handleJumpToIndex = (index: number) => {
    updateRunningSession((session) => ({
      ...session,
      currentIndex: index,
    }));
    setShowMobileNav(false);
  };

  const handleCancelActiveExam = () => {
    onUpdateActiveSession(null);
    setShowCancelModal(false);
    setStage('setup');
  };

  // =========================================================================
  // VIEW 1: SETUP PAGE
  // =========================================================================
  if (stage === 'setup') {
    return (
      <div className="space-y-6">
        <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
            <div>
              <p className="text-xs font-medium text-[#0D6E4E]">
                Mode Simulasi CAT · Ujian Berwaktu
              </p>
              <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#0F172A]">
                Pengaturan Simulasi Ujian
              </h1>
              <p className="mt-1.5 text-sm text-slate-600 max-w-2xl">
                Pilih jumlah soal dan mode urutan untuk memulai simulasi Computer Assisted
                Test. Kunci jawaban dan pembahasan baru akan ditampilkan setelah ujian
                selesai dikumpulkan.
              </p>
            </div>
            <div className="text-xs text-slate-500 tabular-nums shrink-0">
              Bank Soal Aktif:{' '}
              <strong className="font-semibold text-[#0F172A]">
                {totalBankSoal} Soal
              </strong>
            </div>
          </div>

          {activeSession && (
            <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-amber-200 bg-amber-50/70 p-4">
              <div className="flex items-start gap-3">
                <Clock
                  className="h-5 w-5 shrink-0 text-amber-700 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm font-semibold text-amber-950">
                    Anda masih memiliki sesi ujian aktif yang tersimpan
                  </p>
                  <p className="mt-0.5 text-xs text-amber-900 tabular-nums">
                    {activeSession.packetLabel} ·{' '}
                    {Object.keys(activeSession.answers).length}/
                    {activeSession.questionIds.length} terjawab · Sisa waktu{' '}
                    {formatClock(activeSession.remainingSeconds)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setStage('running')}
                  className="rounded-lg bg-amber-700 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-800 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Lanjutkan Ujian
                </button>
                <button
                  type="button"
                  onClick={() => setShowCancelModal(true)}
                  className="rounded-lg border border-amber-300 bg-white px-3 py-2 text-xs font-medium text-amber-900 hover:bg-amber-100 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Batalkan
                </button>
              </div>
            </div>
          )}

          {/* Step 1: Select Question Count Preset */}
          <div className="mt-6">
            <h2 className="font-display text-base font-semibold text-[#0F172A]">
              1. Pilih Jumlah Soal &amp; Durasi
            </h2>
            <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-4">
              {examPresets.map((preset) => {
                const isSelected =
                  !preset.disabled && selectedPreset?.id === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    disabled={preset.disabled}
                    onClick={() => {
                      setSelectedPresetId(preset.id);
                      setSelectedPacketSlice(0);
                    }}
                    className={`flex flex-col items-start justify-between rounded-xl border p-4 sm:p-5 text-left transition-all ${
                      preset.disabled
                        ? 'border-slate-200 bg-slate-50/70 opacity-60 cursor-not-allowed'
                        : isSelected
                          ? 'border-[#0D6E4E] bg-[#0D6E4E]/[0.04] ring-1 ring-[#0D6E4E] cursor-pointer'
                          : 'border-slate-200 bg-white hover:border-slate-300 cursor-pointer'
                    }`}
                  >
                    <div className="w-full flex items-start justify-between gap-3">
                      <span className="font-display text-base font-semibold text-[#0F172A]">
                        {preset.label}
                      </span>
                      <span className="font-mono text-xs font-medium text-slate-600 tabular-nums whitespace-nowrap shrink-0">
                        {preset.durationMinutes} mnt
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {preset.disabled ? preset.disabledReason : preset.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Question Order */}
          <div className="mt-7 pt-6 border-t border-slate-200">
            <h2 className="font-display text-base font-semibold text-[#0F172A]">
              2. Urutan Penyajian Soal
            </h2>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setOrderMode('random')}
                className={`rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                  orderMode === 'random'
                    ? 'border-[#0D6E4E] bg-[#0D6E4E] text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                Acak dari Bank Soal
              </button>
              <button
                type="button"
                onClick={() => setOrderMode('sequential')}
                className={`rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                  orderMode === 'sequential'
                    ? 'border-[#0D6E4E] bg-[#0D6E4E] text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                Urut Berdasarkan Paket
              </button>
            </div>

            {orderMode === 'sequential' && sequentialPacketSlices.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {sequentialPacketSlices.map((slice) => (
                  <button
                    key={slice.index}
                    type="button"
                    onClick={() => setSelectedPacketSlice(slice.index)}
                    className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      selectedPacketSlice === slice.index
                        ? 'border-[#0F172A] bg-[#0F172A] text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    {slice.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Start Action */}
          <div className="mt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-slate-200 pt-6">
            <div className="text-xs sm:text-sm text-slate-600 tabular-nums">
              Ringkasan:{' '}
              <strong className="font-semibold text-[#0F172A]">
                {selectedPreset?.questionCount ?? 0} soal
              </strong>{' '}
              · Durasi{' '}
              <strong className="font-semibold text-[#0F172A]">
                {selectedPreset?.durationMinutes ?? 0} menit
              </strong>{' '}
              · Skala nilai 0–100
            </div>

            <button
              type="button"
              onClick={handleStartExam}
              disabled={!selectedPreset || totalBankSoal === 0}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg bg-[#0D6E4E] px-6 py-3 text-sm font-semibold text-white hover:bg-[#0A573D] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              <span>Mulai Simulasi CAT</span>
            </button>
          </div>
        </section>

        {/* Recent History Quick List */}
        {progress.catHistory.length > 0 && (
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="font-display text-base font-semibold text-[#0F172A]">
              Riwayat Simulasi Terakhir ({progress.catHistory.length})
            </h2>
            <div className="mt-4 divide-y divide-slate-200">
              {progress.catHistory.slice(0, 5).map((attempt) => (
                <div
                  key={attempt.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-3"
                >
                  <div>
                    <p className="text-sm font-medium text-[#0F172A]">
                      {attempt.packetLabel}
                    </p>
                    <p className="text-xs text-slate-500 tabular-nums">
                      Skor <strong className="text-[#0F172A]">{attempt.score}</strong> (
                      {attempt.percentage}%) · {attempt.correctCount} Benar ·{' '}
                      {attempt.wrongCount} Salah · {attempt.unansweredCount} Kosong
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setCurrentAttempt(attempt);
                      setReviewFilter('all');
                      setStage('review');
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D6E4E] hover:text-[#084C35] cursor-pointer self-start sm:self-center"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Tinjau Pembahasan</span>
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Cancel Existing Session Confirmation Modal */}
        {showCancelModal && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
            role="dialog"
            aria-modal="true"
          >
            <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
              <h3 className="font-display text-lg font-semibold text-[#0F172A]">
                Batalkan Sesi Ujian Aktif?
              </h3>
              <p className="mt-2 text-sm text-slate-600">
                Jawaban pada sesi ujian yang sedang berjalan akan dihapus dan tidak
                dicatat dalam riwayat nilai.
              </p>
              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowCancelModal(false)}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Kembali
                </button>
                <button
                  type="button"
                  onClick={handleCancelActiveExam}
                  className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 cursor-pointer"
                >
                  Ya, Batalkan Sesi
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // VIEW 2: ACTIVE RUNNING CAT EXAM
  // =========================================================================
  if (stage === 'running' && activeSession) {
    const currentQuestionId = activeSession.questionIds[activeSession.currentIndex];
    const currentSoal = soalMap.get(currentQuestionId);
    const totalQuestions = activeSession.questionIds.length;
    const answeredCount = Object.keys(activeSession.answers).length;
    const flaggedCount = activeSession.flaggedIds.length;
    const unansweredCount = totalQuestions - answeredCount;
    const isLowTime = activeSession.remainingSeconds <= 120;
    const isCurrentFlagged = activeSession.flaggedIds.includes(currentQuestionId);
    const selectedOption = activeSession.answers[currentQuestionId];

    const renderCatNavigator = () => (
      <div>
        <div className="pb-3 border-b border-slate-200">
          <h3 className="font-display text-sm font-semibold text-[#0F172A]">
            Navigasi Nomor Soal
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
            {activeSession.packetLabel}
          </p>
        </div>

        {/* Status Legend */}
        <div className="mt-3 grid grid-cols-3 gap-2 text-xs text-slate-600 tabular-nums">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#0D6E4E]" aria-hidden="true" />
            <span>Dijawab ({answeredCount})</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-amber-500" aria-hidden="true" />
            <span>Ragu ({flaggedCount})</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-sm border border-slate-300 bg-white"
              aria-hidden="true"
            />
            <span>Belum ({unansweredCount})</span>
          </div>
        </div>

        {/* Question Numbers Grid */}
        <div className="mt-4 grid grid-cols-5 sm:grid-cols-6 lg:grid-cols-5 gap-2 max-h-[340px] overflow-y-auto pr-1">
          {activeSession.questionIds.map((qId, idx) => {
            const isAnswered = Boolean(activeSession.answers[qId]);
            const isFlagged = activeSession.flaggedIds.includes(qId);
            const isCurrent = idx === activeSession.currentIndex;

            let colorClass =
              'border-slate-200 bg-white text-slate-700 hover:border-slate-400';
            if (isFlagged) {
              colorClass =
                'border-amber-500 bg-amber-500 text-white hover:bg-amber-600';
            } else if (isAnswered) {
              colorClass =
                'border-[#0D6E4E] bg-[#0D6E4E] text-white hover:bg-[#0A573D]';
            }

            return (
              <button
                key={qId}
                type="button"
                onClick={() => handleJumpToIndex(idx)}
                aria-label={`Nomor ${idx + 1}${
                  isFlagged
                    ? ', ragu-ragu'
                    : isAnswered
                      ? ', sudah dijawab'
                      : ', belum dijawab'
                }`}
                aria-current={isCurrent ? 'true' : undefined}
                className={`relative h-10 rounded-lg border font-mono text-xs font-semibold tabular-nums transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E4E] ${colorClass} ${
                  isCurrent ? 'ring-2 ring-[#0F172A] ring-offset-2' : ''
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>

        <div className="mt-5 pt-4 border-t border-slate-200">
          <button
            type="button"
            onClick={() => {
              setShowMobileNav(false);
              setShowSubmitModal(true);
            }}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F172A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span>Selesai &amp; Kumpulkan Ujian</span>
          </button>
        </div>
      </div>
    );

    return (
      <div className="space-y-5">
        {/* Exam Top Status Strip (Non-sticky to preserve mobile viewport space) */}
        <section className="rounded-xl border border-slate-200 bg-white px-5 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="font-display text-base font-semibold text-[#0F172A] tabular-nums">
              Soal {activeSession.currentIndex + 1} dari {totalQuestions}
            </span>
            <span className="text-xs text-slate-500 tabular-nums">
              Terjawab {answeredCount} · Ragu-ragu {flaggedCount} · Kosong{' '}
              {unansweredCount}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {/* Countdown Timer */}
            <div
              role="timer"
              aria-live="off"
              className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 font-mono text-sm font-semibold tabular-nums ${
                isLowTime
                  ? 'border-red-300 bg-red-50 text-red-700'
                  : 'border-slate-200 bg-slate-50 text-[#0F172A]'
              }`}
            >
              <Clock className="h-4 w-4" aria-hidden="true" />
              <span>{formatClock(activeSession.remainingSeconds)}</span>
              {isLowTime && (
                <span className="font-sans text-xs font-semibold">
                  · Waktu Hampir Habis
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowMobileNav(true)}
              className="lg:hidden inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-[#0F172A] cursor-pointer"
            >
              <Grid className="h-4 w-4" aria-hidden="true" />
              <span>Peta</span>
            </button>
          </div>
        </section>

        {/* Main Exam Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Question Card */}
          <div className="lg:col-span-8">
            {currentSoal ? (
              <article className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
                  <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums">
                    Nomor Ujian {activeSession.currentIndex + 1} · ID Bank Soal #
                    {currentSoal.id}
                  </span>

                  <div className="flex items-center gap-2">
                    {selectedOption && (
                      <button
                        type="button"
                        onClick={() => handleClearCatOption(currentSoal.id)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer"
                      >
                        <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Hapus Pilihan</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleToggleFlag(currentSoal.id)}
                      aria-pressed={isCurrentFlagged}
                      className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        isCurrentFlagged
                          ? 'border-amber-500 bg-amber-50 text-amber-800'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-amber-400 hover:text-amber-700'
                      }`}
                    >
                      <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {isCurrentFlagged ? 'Ditandai Ragu-ragu' : 'Tandai Ragu-ragu'}
                      </span>
                    </button>
                  </div>
                </div>

                <h2 className="mt-6 text-base sm:text-lg font-medium leading-relaxed text-[#0F172A]">
                  {currentSoal.soal}
                </h2>

                <div
                  className="mt-6 space-y-3"
                  role="radiogroup"
                  aria-label="Pilihan jawaban ujian CAT"
                >
                  {OPTION_KEYS.map((optionKey) => {
                    const isSelected = selectedOption === optionKey;
                    return (
                      <button
                        key={optionKey}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() =>
                          handleSelectCatOption(currentSoal.id, optionKey)
                        }
                        className={`w-full flex items-start gap-3.5 rounded-xl border p-4 text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E4E] ${
                          isSelected
                            ? 'border-[#0D6E4E] bg-[#0D6E4E]/[0.06] text-[#0F172A]'
                            : 'border-slate-200 bg-white text-[#0F172A] hover:border-slate-300 hover:bg-slate-50/70'
                        }`}
                      >
                        <span
                          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border font-mono text-xs font-semibold transition-colors ${
                            isSelected
                              ? 'border-[#0D6E4E] bg-[#0D6E4E] text-white'
                              : 'border-slate-300 bg-slate-50 text-slate-700'
                          }`}
                        >
                          {optionKey}
                        </span>
                        <span className="text-sm sm:text-[15px] leading-relaxed">
                          {currentSoal.opsi[optionKey]}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Prev / Next / Finish Controls */}
                <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5">
                  <button
                    type="button"
                    disabled={activeSession.currentIndex === 0}
                    onClick={() =>
                      handleJumpToIndex(activeSession.currentIndex - 1)
                    }
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    <span>Sebelumnya</span>
                  </button>

                  {activeSession.currentIndex < totalQuestions - 1 ? (
                    <button
                      type="button"
                      onClick={() =>
                        handleJumpToIndex(activeSession.currentIndex + 1)
                      }
                      className="inline-flex items-center gap-2 rounded-lg bg-[#0D6E4E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0A573D] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <span>Selanjutnya</span>
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowSubmitModal(true)}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#0F172A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Send className="h-4 w-4" aria-hidden="true" />
                      <span>Selesai Ujian</span>
                    </button>
                  )}
                </div>
              </article>
            ) : null}
          </div>

          {/* Desktop Navigator Sidebar */}
          <aside className="hidden lg:block lg:col-span-4 sticky top-20 rounded-xl border border-slate-200 bg-white p-5">
            {renderCatNavigator()}
          </aside>
        </div>

        {/* Mobile Question Map Sheet */}
        {showMobileNav && (
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 p-4 lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Navigasi nomor soal CAT"
          >
            <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-5 shadow-xl">
              <div className="mb-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowMobileNav(false)}
                  aria-label="Tutup peta soal"
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
              {renderCatNavigator()}
            </div>
          </div>
        )}

        {/* Submit Confirmation Modal */}
        {showSubmitModal && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="submit-cat-title"
          >
            <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
                  <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h3
                    id="submit-cat-title"
                    className="font-display text-lg font-semibold text-[#0F172A]"
                  >
                    Kumpulkan Jawaban Ujian?
                  </h3>
                  <p className="mt-1 text-sm text-slate-600 leading-relaxed">
                    Setelah dikumpulkan, jawaban tidak dapat diubah lagi dan skor akhir
                    akan langsung dihitung.
                  </p>
                </div>
              </div>

              <dl className="mt-5 grid grid-cols-3 gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-center tabular-nums">
                <div>
                  <dt className="text-xs text-slate-500">Dijawab</dt>
                  <dd className="mt-0.5 font-mono text-lg font-semibold text-[#0D6E4E]">
                    {answeredCount}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Ragu-ragu</dt>
                  <dd className="mt-0.5 font-mono text-lg font-semibold text-amber-600">
                    {flaggedCount}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Kosong</dt>
                  <dd className="mt-0.5 font-mono text-lg font-semibold text-slate-700">
                    {unansweredCount}
                  </dd>
                </div>
              </dl>

              {(unansweredCount > 0 || flaggedCount > 0) && (
                <p className="mt-3 text-xs text-amber-800">
                  Masih terdapat{' '}
                  {unansweredCount > 0 ? `${unansweredCount} soal belum dijawab` : ''}
                  {unansweredCount > 0 && flaggedCount > 0 ? ' dan ' : ''}
                  {flaggedCount > 0 ? `${flaggedCount} soal ditandai ragu-ragu` : ''}.
                </p>
              )}

              <div className="mt-6 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowSubmitModal(false)}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Periksa Kembali
                </button>
                <button
                  type="button"
                  onClick={() => finalizeExam(activeSession, false)}
                  className="rounded-lg bg-[#0D6E4E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0A573D] cursor-pointer"
                >
                  Ya, Kumpulkan
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // VIEW 3: EXAM RESULT SUMMARY
  // =========================================================================
  if (stage === 'result' && currentAttempt) {
    const isPassedBenchmark = currentAttempt.percentage >= 70;
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-10">
          {timeUpNotice && (
            <div className="mb-6 flex items-center gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <AlertCircle className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
              <span>
                Waktu ujian telah berakhir. Seluruh jawaban Anda dikumpulkan secara
                otomatis.
              </span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 border-b border-slate-200 pb-7">
            <div>
              <p className="text-xs font-medium text-[#0D6E4E]">
                Hasil Simulasi CAT · {currentAttempt.packetLabel}
              </p>
              <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-semibold text-[#0F172A]">
                {isPassedBenchmark
                  ? 'Capaian Evaluasi Sangat Baik'
                  : 'Evaluasi Selesai — Terus Berlatih'}
              </h1>
              <p className="mt-1.5 text-sm text-slate-600">
                Waktu pengerjaan {formatDurationWords(currentAttempt.durationSeconds)} ·
                Tersimpan pada akun{' '}
                <span className="font-mono text-[#0F172A]">
                  {peserta.no_pendaftaran}
                </span>
              </p>
            </div>

            <div className="sm:text-right">
              <p className="text-xs text-slate-500">Skor Akhir</p>
              <p className="font-display text-5xl font-bold tracking-tight text-[#0D6E4E] tabular-nums">
                {currentAttempt.score}
              </p>
              <p className="text-xs text-slate-500 tabular-nums">
                Persentase Benar {currentAttempt.percentage}%
              </p>
            </div>
          </div>

          {/* Breakdown Grid */}
          <dl className="mt-7 grid grid-cols-2 sm:grid-cols-4 gap-5 tabular-nums">
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
              <dt className="text-xs text-slate-500">Total Soal</dt>
              <dd className="mt-1 font-display text-2xl font-semibold text-[#0F172A]">
                {currentAttempt.totalQuestions}
              </dd>
            </div>
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-4">
              <dt className="text-xs text-emerald-800">Jawaban Benar</dt>
              <dd className="mt-1 font-display text-2xl font-semibold text-emerald-700">
                {currentAttempt.correctCount}
              </dd>
            </div>
            <div className="rounded-lg border border-red-200 bg-red-50/50 p-4">
              <dt className="text-xs text-red-800">Jawaban Salah</dt>
              <dd className="mt-1 font-display text-2xl font-semibold text-red-700">
                {currentAttempt.wrongCount}
              </dd>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
              <dt className="text-xs text-slate-500">Tidak Dijawab</dt>
              <dd className="mt-1 font-display text-2xl font-semibold text-slate-700">
                {currentAttempt.unansweredCount}
              </dd>
            </div>
          </dl>

          {/* Accuracy Progress Bar */}
          <div className="mt-6">
            <div className="flex items-center justify-between text-xs text-slate-600 tabular-nums mb-1.5">
              <span>Persentase Ketepatan</span>
              <span className="font-semibold text-[#0F172A]">
                {currentAttempt.percentage}%
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-[#0D6E4E]"
                style={{ width: `${currentAttempt.percentage}%` }}
              />
            </div>
          </div>

          {/* Primary Actions */}
          <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-slate-200 pt-6">
            <button
              type="button"
              onClick={() => {
                setReviewFilter('all');
                setStage('review');
              }}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0D6E4E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0A573D] transition-colors cursor-pointer"
            >
              <Eye className="h-4 w-4" aria-hidden="true" />
              <span>Tinjau Pembahasan</span>
            </button>

            <button
              type="button"
              onClick={() => setStage('setup')}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-[#0F172A] hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Simulasi Baru</span>
            </button>

            <button
              type="button"
              onClick={onBackToDashboard}
              className="inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium text-slate-600 hover:text-[#0F172A] transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Kembali ke Ringkasan</span>
            </button>
          </div>
        </section>
      </div>
    );
  }

  // =========================================================================
  // VIEW 4: POST-EXAM DISCUSSION REVIEW
  // =========================================================================
  if (stage === 'review' && currentAttempt) {
    const reviewRows = currentAttempt.questionIds
      .map((qId, idx) => {
        const soal = soalMap.get(qId);
        if (!soal) return null;
        const userAnswer = currentAttempt.answers[qId];
        const status: 'correct' | 'wrong' | 'unanswered' = !userAnswer
          ? 'unanswered'
          : userAnswer === soal.kunci
            ? 'correct'
            : 'wrong';
        return {
          examNumber: idx + 1,
          soal,
          userAnswer,
          status,
          wasFlagged: currentAttempt.flaggedIds.includes(qId),
        };
      })
      .filter((row): row is NonNullable<typeof row> => row !== null);

    const visibleRows = reviewRows.filter((row) =>
      reviewFilter === 'all' ? true : row.status === reviewFilter
    );

    return (
      <div className="space-y-6">
        {/* Review Header */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <button
                type="button"
                onClick={() => setStage('result')}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0D6E4E] hover:text-[#084C35] cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Kembali ke Ringkasan Skor</span>
              </button>
              <h1 className="mt-2 font-display text-xl sm:text-2xl font-semibold text-[#0F172A]">
                Tinjauan Pembahasan · {currentAttempt.packetLabel}
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-slate-600 tabular-nums">
                Skor <strong className="text-[#0F172A]">{currentAttempt.score}</strong> (
                {currentAttempt.percentage}%) · {currentAttempt.correctCount} Benar ·{' '}
                {currentAttempt.wrongCount} Salah · {currentAttempt.unansweredCount} Tidak
                Dijawab
              </p>
            </div>

            <div
              role="group"
              aria-label="Filter tinjauan soal"
              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1 self-start sm:self-center"
            >
              {(
                [
                  { id: 'all', label: `Semua (${reviewRows.length})` },
                  { id: 'wrong', label: `Salah (${currentAttempt.wrongCount})` },
                  { id: 'correct', label: `Benar (${currentAttempt.correctCount})` },
                  {
                    id: 'unanswered',
                    label: `Kosong (${currentAttempt.unansweredCount})`,
                  },
                ] as { id: ReviewFilter; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setReviewFilter(tab.id)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium tabular-nums transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    reviewFilter === tab.id
                      ? 'bg-white text-[#0F172A] shadow-xs'
                      : 'text-slate-600 hover:text-[#0F172A]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Review Question List */}
        {visibleRows.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
            <p className="text-sm font-medium text-[#0F172A]">
              Tidak ada soal pada kategori filter ini.
            </p>
            <button
              type="button"
              onClick={() => setReviewFilter('all')}
              className="mt-4 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Tampilkan Semua Soal
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            {visibleRows.map(({ examNumber, soal, userAnswer, status, wasFlagged }) => (
              <article
                key={soal.id}
                className="rounded-xl border border-slate-200 bg-white p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3.5">
                  <div className="flex items-center gap-2 text-xs text-slate-500 tabular-nums">
                    <span className="font-mono font-semibold text-[#0F172A]">
                      No. {examNumber}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>ID Bank Soal #{soal.id}</span>
                    {wasFlagged && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-amber-700 font-medium">
                          Sempat Ditandai Ragu-ragu
                        </span>
                      </>
                    )}
                  </div>

                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold">
                    {status === 'correct' && (
                      <>
                        <CheckCircle2
                          className="h-4 w-4 text-emerald-700"
                          aria-hidden="true"
                        />
                        <span className="text-emerald-700">Benar</span>
                      </>
                    )}
                    {status === 'wrong' && (
                      <>
                        <XCircle className="h-4 w-4 text-red-700" aria-hidden="true" />
                        <span className="text-red-700">
                          Salah (Jawaban Anda: {userAnswer} · Kunci: {soal.kunci})
                        </span>
                      </>
                    )}
                    {status === 'unanswered' && (
                      <>
                        <AlertCircle
                          className="h-4 w-4 text-slate-500"
                          aria-hidden="true"
                        />
                        <span className="text-slate-600">
                          Tidak Dijawab (Kunci: {soal.kunci})
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <h2 className="mt-4 text-base font-medium leading-relaxed text-[#0F172A]">
                  {soal.soal}
                </h2>

                <div className="mt-4 space-y-2">
                  {OPTION_KEYS.map((key) => {
                    const isKey = soal.kunci === key;
                    const isUser = userAnswer === key;
                    let rowClass = 'border-slate-200 bg-white text-slate-600';
                    if (isKey) {
                      rowClass =
                        'border-emerald-300 bg-emerald-50/70 text-emerald-950 font-medium';
                    } else if (isUser && !isKey) {
                      rowClass = 'border-red-300 bg-red-50/70 text-red-950';
                    }

                    return (
                      <div
                        key={key}
                        className={`flex items-start gap-3 rounded-lg border px-3.5 py-2.5 text-sm ${rowClass}`}
                      >
                        <span className="font-mono text-xs font-semibold mt-0.5">
                          {key}.
                        </span>
                        <span className="flex-1">{soal.opsi[key]}</span>
                        {isKey && (
                          <span className="text-xs font-semibold text-emerald-700 shrink-0">
                            Kunci
                          </span>
                        )}
                        {isUser && !isKey && (
                          <span className="text-xs font-semibold text-red-700 shrink-0">
                            Pilihan Anda
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50/80 p-4">
                  <p className="text-xs font-semibold text-slate-700">Pembahasan</p>
                  <p className="mt-1 text-sm leading-relaxed text-slate-700">
                    {soal.pembahasan}
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    );
  }

  return null;
}
