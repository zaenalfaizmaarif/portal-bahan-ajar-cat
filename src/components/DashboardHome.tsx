import { ArrowRight, BookOpen, Clock, Eye, RotateCcw } from 'lucide-react';
import {
  formatPosisiLabel,
  formatTitleCase,
  SOAL_LIST,
} from '../services/progressStore';
import type {
  ActiveCatSession,
  CatExamAttempt,
  ParticipantProgress,
  Peserta,
} from '../types/portal';

interface DashboardHomeProps {
  peserta: Peserta;
  progress: ParticipantProgress;
  activeCatSession: ActiveCatSession | null;
  onStartLearning: () => void;
  onOpenCat: () => void;
  onReviewAttempt: (attempt: CatExamAttempt) => void;
}

function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins === 0) return `${secs} dtk`;
  return `${mins} mnt ${secs} dtk`;
}

export function DashboardHome({
  peserta,
  progress,
  activeCatSession,
  onStartLearning,
  onOpenCat,
  onReviewAttempt,
}: DashboardHomeProps) {
  const totalBankSoal = SOAL_LIST.length;
  const totalPackets = Math.max(1, Math.ceil(totalBankSoal / 50));

  const validSoalIds = new Set(SOAL_LIST.map((s) => s.id));
  const answeredEntries = Object.entries(progress.learningAnswers).filter(([id]) =>
    validSoalIds.has(Number(id))
  );
  const answeredCount = answeredEntries.length;
  const correctLearningCount = answeredEntries.filter(
    ([, record]) => record.isCorrect
  ).length;
  const learningAccuracy =
    answeredCount > 0 ? Math.round((correctLearningCount / answeredCount) * 100) : 0;
  const learningCompletion =
    totalBankSoal > 0 ? Math.round((answeredCount / totalBankSoal) * 100) : 0;

  const totalAttempts = progress.catHistory.length;
  const bestScore =
    totalAttempts > 0
      ? Math.max(...progress.catHistory.map((item) => item.score))
      : null;
  const averageScore =
    totalAttempts > 0
      ? Math.round(
          progress.catHistory.reduce((acc, item) => acc + item.score, 0) /
            totalAttempts
        )
      : null;

  return (
    <div className="space-y-8">
      {/* Participant Profile Header Section */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-medium text-[#0D6E4E]">
              Profil Peserta Terverifikasi
            </p>
            <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#0F172A] [text-wrap:balance]">
              {formatTitleCase(peserta.nama)}
            </h1>
            <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-600">
              <span className="font-mono font-medium text-[#0F172A] tabular-nums">
                {peserta.no_pendaftaran}
              </span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span>{peserta.email}</span>
            </div>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 border-t border-slate-200 pt-4 lg:border-t-0 lg:border-l lg:pl-8 lg:pt-0">
            <div>
              <dt className="text-xs text-slate-500">Posisi Dilamar</dt>
              <dd className="mt-0.5 text-sm font-semibold text-[#0F172A]">
                {formatPosisiLabel(peserta.posisi)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Lokasi Penempatan</dt>
              <dd className="mt-0.5 text-sm font-semibold text-[#0F172A]">
                {formatTitleCase(peserta.lokasi_penempatan)}
              </dd>
            </div>
          </dl>
        </div>

        {/* 4-column Tabular Progress Summary Strip */}
        <div className="mt-7 grid grid-cols-2 lg:grid-cols-4 gap-6 border-t border-slate-200 pt-6">
          <div>
            <p className="text-xs text-slate-500">Progres Latihan Mandiri</p>
            <p className="mt-1 font-display text-2xl font-semibold text-[#0F172A] tabular-nums">
              {answeredCount}
              <span className="text-base font-normal text-slate-400">
                {' '}
                / {totalBankSoal}
              </span>
            </p>
            <p className="mt-1 text-xs text-slate-500 tabular-nums">
              {learningCompletion}% bank soal dipelajari
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-500">Ketepatan Belajar</p>
            <p className="mt-1 font-display text-2xl font-semibold text-[#0F172A] tabular-nums">
              {answeredCount > 0 ? `${learningAccuracy}%` : '—'}
            </p>
            <p className="mt-1 text-xs text-slate-500 tabular-nums">
              {answeredCount > 0
                ? `${correctLearningCount} benar dari ${answeredCount} terjawab`
                : 'Belum ada jawaban latihan'}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-500">Skor CAT Tertinggi</p>
            <p className="mt-1 font-display text-2xl font-semibold text-[#0D6E4E] tabular-nums">
              {bestScore !== null ? bestScore : '—'}
            </p>
            <p className="mt-1 text-xs text-slate-500 tabular-nums">
              {averageScore !== null
                ? `Rata-rata skor ${averageScore} (${totalAttempts} sesi)`
                : 'Belum pernah mengikuti simulasi'}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-500">Bank Soal Tersedia</p>
            <p className="mt-1 font-display text-2xl font-semibold text-[#0F172A] tabular-nums">
              {totalBankSoal} Soal
            </p>
            <p className="mt-1 text-xs text-slate-500 tabular-nums">
              Terbagi dalam {totalPackets} paket (per 50 soal)
            </p>
          </div>
        </div>
      </section>

      {/* Two Primary Mode Launchers */}
      <section aria-labelledby="pilih-mode-heading">
        <div className="mb-4 flex items-baseline justify-between gap-4">
          <h2
            id="pilih-mode-heading"
            className="font-display text-lg sm:text-xl font-semibold text-[#0F172A]"
          >
            Pilih Mode Pembelajaran
          </h2>
          <p className="text-xs text-slate-500 hidden sm:block">
            Progres tersimpan otomatis untuk akun {peserta.no_pendaftaran}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
          {/* Mode Belajar */}
          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 sm:p-7">
            <div>
              <div className="flex items-center justify-between gap-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#0D6E4E]/10 text-[#0D6E4E]">
                  <BookOpen className="h-5 w-5" aria-hidden="true" />
                </div>
                <span className="text-xs font-medium text-slate-500 tabular-nums">
                  {totalPackets} Paket · Tanpa Batas Waktu
                </span>
              </div>

              <h3 className="mt-5 font-display text-xl font-semibold text-[#0F172A]">
                Mode Belajar (Latihan Mandiri)
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Pelajari soal pilihan ganda (A–E) secara terstruktur per 50 soal dengan
                pencarian kata kunci, indikator benar/salah seketika, serta pembahasan
                regulasi langsung setelah memilih jawaban.
              </p>

              {/* Subtle Linear Progress Bar */}
              <div className="mt-5">
                <div className="flex items-center justify-between text-xs text-slate-600 tabular-nums mb-1.5">
                  <span>Cakupan Materi</span>
                  <span className="font-medium text-[#0F172A]">{learningCompletion}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-[#0D6E4E] transition-all duration-300"
                    style={{ width: `${learningCompletion}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="mt-7 pt-5 border-t border-slate-100">
              <button
                type="button"
                onClick={onStartLearning}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg bg-[#0D6E4E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0A573D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E4E] focus-visible:ring-offset-2 transition-colors cursor-pointer"
              >
                <span>
                  {answeredCount > 0 ? 'Lanjutkan Mode Belajar' : 'Mulai Mode Belajar'}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Mode Simulasi CAT */}
          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 sm:p-7">
            <div>
              <div className="flex items-center justify-between gap-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-700 border border-amber-200/70">
                  <Clock className="h-5 w-5" aria-hidden="true" />
                </div>
                <span className="text-xs font-medium text-slate-500">
                  {activeCatSession
                    ? '1 Sesi Ujian Sedang Berlangsung'
                    : 'Timer Hitung Mundur · Penanda Ragu-ragu'}
                </span>
              </div>

              <h3 className="mt-5 font-display text-xl font-semibold text-[#0F172A]">
                Mode Simulasi CAT (Ujian Berwaktu)
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Uji ketangkasan menghadapi ujian resmi dengan pengatur waktu mundur,
                panel navigasi nomor soal (terjawab, ragu-ragu, kosong), kalkulasi skor
                otomatis, dan halaman tinjauan pembahasan pascaujian.
              </p>

              {activeCatSession && (
                <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
                  <p className="font-semibold">Sesi ujian tersimpan ditemukan</p>
                  <p className="mt-0.5 tabular-nums text-amber-800">
                    {activeCatSession.packetLabel} ·{' '}
                    {Object.keys(activeCatSession.answers).length} dari{' '}
                    {activeCatSession.questionIds.length} soal terjawab · Sisa waktu{' '}
                    {formatDuration(activeCatSession.remainingSeconds)}
                  </p>
                </div>
              )}
            </div>

            <div className="mt-7 pt-5 border-t border-slate-100">
              <button
                type="button"
                onClick={onOpenCat}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg border border-[#0F172A] bg-[#0F172A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A] focus-visible:ring-offset-2 transition-colors cursor-pointer"
              >
                {activeCatSession ? (
                  <>
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    <span>Lanjutkan Simulasi CAT</span>
                  </>
                ) : (
                  <>
                    <span>Buka Simulasi CAT</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Riwayat Nilai Simulasi CAT */}
      <section aria-labelledby="riwayat-cat-heading" className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 px-6 py-4">
          <div>
            <h2
              id="riwayat-cat-heading"
              className="font-display text-lg font-semibold text-[#0F172A]"
            >
              Riwayat Simulasi CAT
            </h2>
            <p className="text-xs text-slate-500">
              Rekam jejak hasil ujian khusus akun {peserta.no_pendaftaran}
            </p>
          </div>
          {totalAttempts > 0 && (
            <span className="text-xs font-medium text-slate-500 tabular-nums">
              Menampilkan {progress.catHistory.length} sesi terakhir
            </span>
          )}
        </div>

        {totalAttempts === 0 ? (
          <div className="px-6 py-10 text-center">
            <p className="text-sm font-medium text-[#0F172A]">
              Belum ada riwayat simulasi CAT
            </p>
            <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">
              Mulai simulasi ujian berwaktu untuk melihat skor akhir, persentase ketepatan,
              dan menyimpan riwayat evaluasi Anda.
            </p>
            <button
              type="button"
              onClick={onOpenCat}
              className="mt-5 inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-[#0F172A] hover:border-[#0D6E4E] hover:text-[#0D6E4E] transition-colors cursor-pointer"
            >
              <span>Mulai Simulasi Pertama</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 pl-6 pr-4">Waktu Selesai</th>
                  <th className="py-3 px-4">Paket Ujian</th>
                  <th className="py-3 px-4 text-right">Benar / Salah / Kosong</th>
                  <th className="py-3 px-4 text-right">Durasi</th>
                  <th className="py-3 px-4 text-right">Skor</th>
                  <th className="py-3 pl-4 pr-6 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {progress.catHistory.map((attempt) => (
                  <tr
                    key={attempt.id}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="py-3.5 pl-6 pr-4 whitespace-nowrap text-slate-600 tabular-nums">
                      {formatDateTime(attempt.completedAt)}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-[#0F172A]">
                      {attempt.packetLabel}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap tabular-nums">
                      <span className="font-medium text-emerald-700">
                        {attempt.correctCount}B
                      </span>
                      <span className="mx-1 text-slate-300">/</span>
                      <span className="font-medium text-red-700">
                        {attempt.wrongCount}S
                      </span>
                      <span className="mx-1 text-slate-300">/</span>
                      <span className="text-slate-500">{attempt.unansweredCount}K</span>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap text-slate-600 tabular-nums">
                      {formatDuration(attempt.durationSeconds)}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap font-mono font-semibold text-[#0F172A] tabular-nums">
                      {attempt.score} ({attempt.percentage}%)
                    </td>
                    <td className="py-3.5 pl-4 pr-6 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onReviewAttempt(attempt)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D6E4E] hover:text-[#084C35] transition-colors cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Tinjau</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
