import { ADMIN_ACCOUNTS, DEFAULT_PASSING_GRADE } from '../data/admin.js';
import { DATA_PESERTA } from '../data/peserta.js';
import { BANK_SOAL } from '../data/soal.js';
import type {
  ActiveCatSession,
  AdminAccount,
  CatExamAttempt,
  OptionKey,
  ParticipantProgress,
  ParticipantRecapRow,
  PassingStatus,
  Peserta,
  ProgressRepository,
  SoalItem,
} from '../types/portal';

const PROGRESS_KEY_PREFIX = 'tpp_subang_progress_v1:';
const ACTIVE_CAT_KEY_PREFIX = 'tpp_subang_active_cat_v1:';
const AUTH_SESSION_KEY = 'tpp_subang_auth_session_v1';
const ADMIN_SESSION_KEY = 'tpp_subang_admin_session_v1';
const PASSING_GRADE_KEY = 'tpp_subang_passing_grade_v1';

export const ADMIN_LIST: AdminAccount[] = ADMIN_ACCOUNTS as AdminAccount[];
export const PESERTA_LIST: Peserta[] = DATA_PESERTA as Peserta[];
export const SOAL_LIST: SoalItem[] = BANK_SOAL as SoalItem[];

export function normalizeRegistrationKey(noPendaftaran: string): string {
  return noPendaftaran.trim().toUpperCase();
}

export function formatPosisiLabel(posisi: string): string {
  const code = posisi.trim().toUpperCase();
  if (code === 'PD') return 'PD — Pendamping Desa';
  if (code === 'PLD') return 'PLD — Pendamping Lokal Desa';
  if (code === 'TAPM') return 'TAPM — Tenaga Ahli Pemberdayaan Masyarakat';
  return posisi;
}

export function formatTitleCase(text: string): string {
  return text
    .toLowerCase()
    .split(' ')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export function authenticatePeserta(username: string, password: string): {
  peserta: Peserta | null;
  error: string | null;
} {
  const cleanUser = username.trim().toLowerCase();
  const cleanPass = password.trim().toLowerCase();

  if (!cleanUser || !cleanPass) {
    return {
      peserta: null,
      error: 'Masukkan Email atau No. Pendaftaran serta kata sandi Anda.',
    };
  }

  const found = PESERTA_LIST.find(
    (p) =>
      p.email.trim().toLowerCase() === cleanUser ||
      p.no_pendaftaran.trim().toLowerCase() === cleanUser
  );

  if (!found) {
    return {
      peserta: null,
      error: 'Akun tidak ditemukan. Periksa kembali Email atau No. Pendaftaran Anda.',
    };
  }

  if (found.no_pendaftaran.trim().toLowerCase() !== cleanPass) {
    return {
      peserta: null,
      error: 'Kata sandi tidak sesuai. Gunakan No. Pendaftaran Anda sebagai kata sandi default.',
    };
  }

  return { peserta: found, error: null };
}

export function getSavedAuthSession(): Peserta | null {
  try {
    const raw = localStorage.getItem(AUTH_SESSION_KEY);
    if (!raw) return null;
    const regKey = normalizeRegistrationKey(raw);
    return (
      PESERTA_LIST.find(
        (p) => normalizeRegistrationKey(p.no_pendaftaran) === regKey
      ) ?? null
    );
  } catch {
    return null;
  }
}

export function saveAuthSession(peserta: Peserta | null): void {
  try {
    if (!peserta) {
      localStorage.removeItem(AUTH_SESSION_KEY);
    } else {
      localStorage.setItem(
        AUTH_SESSION_KEY,
        normalizeRegistrationKey(peserta.no_pendaftaran)
      );
    }
  } catch {
    // Ignore storage quota errors gracefully
  }
}

function createEmptyProgress(noPendaftaran: string): ParticipantProgress {
  return {
    no_pendaftaran: normalizeRegistrationKey(noPendaftaran),
    learningAnswers: {},
    lastLearningQuestionId: null,
    catHistory: [],
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Implementasi berbasis localStorage dengan key unik per `no_pendaftaran`.
 *
 * Panduan Migrasi ke Supabase:
 * Cukup buat class `SupabaseProgressRepository implements ProgressRepository`
 * yang membaca/menulis ke tabel `participant_learning_progress` dan
 * `cat_exam_attempts` berdasarkan kolom `no_pendaftaran`, lalu ekspor instance-nya
 * pada `progressStore` di bawah tanpa perlu mengubah komponen UI.
 */
class LocalStorageProgressRepository implements ProgressRepository {
  private getProgressStorageKey(noPendaftaran: string): string {
    return `${PROGRESS_KEY_PREFIX}${normalizeRegistrationKey(noPendaftaran)}`;
  }

  private getActiveCatStorageKey(noPendaftaran: string): string {
    return `${ACTIVE_CAT_KEY_PREFIX}${normalizeRegistrationKey(noPendaftaran)}`;
  }

  private persistProgress(progress: ParticipantProgress): ParticipantProgress {
    const updated: ParticipantProgress = {
      ...progress,
      updatedAt: new Date().toISOString(),
    };
    try {
      localStorage.setItem(
        this.getProgressStorageKey(updated.no_pendaftaran),
        JSON.stringify(updated)
      );
    } catch {
      // Handle private browsing / storage quota silently
    }
    return updated;
  }

  getParticipantProgress(noPendaftaran: string): ParticipantProgress {
    const key = this.getProgressStorageKey(noPendaftaran);
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return createEmptyProgress(noPendaftaran);
      const parsed = JSON.parse(raw) as Partial<ParticipantProgress>;
      return {
        no_pendaftaran: normalizeRegistrationKey(noPendaftaran),
        learningAnswers: parsed.learningAnswers ?? {},
        lastLearningQuestionId:
          typeof parsed.lastLearningQuestionId === 'number'
            ? parsed.lastLearningQuestionId
            : null,
        catHistory: Array.isArray(parsed.catHistory) ? parsed.catHistory : [],
        updatedAt: parsed.updatedAt ?? new Date().toISOString(),
      };
    } catch {
      return createEmptyProgress(noPendaftaran);
    }
  }

  saveLearningAnswer(
    noPendaftaran: string,
    soalId: number,
    selectedOption: OptionKey,
    isCorrect: boolean
  ): ParticipantProgress {
    const current = this.getParticipantProgress(noPendaftaran);
    const next: ParticipantProgress = {
      ...current,
      lastLearningQuestionId: soalId,
      learningAnswers: {
        ...current.learningAnswers,
        [soalId]: {
          selectedOption,
          isCorrect,
          answeredAt: new Date().toISOString(),
        },
      },
    };
    return this.persistProgress(next);
  }

  clearLearningAnswer(noPendaftaran: string, soalId: number): ParticipantProgress {
    const current = this.getParticipantProgress(noPendaftaran);
    const nextAnswers = { ...current.learningAnswers };
    delete nextAnswers[soalId];
    return this.persistProgress({
      ...current,
      learningAnswers: nextAnswers,
    });
  }

  resetLearningProgress(
    noPendaftaran: string,
    questionIds?: number[]
  ): ParticipantProgress {
    const current = this.getParticipantProgress(noPendaftaran);
    if (!questionIds || questionIds.length === 0) {
      return this.persistProgress({
        ...current,
        learningAnswers: {},
        lastLearningQuestionId: null,
      });
    }
    const nextAnswers = { ...current.learningAnswers };
    for (const id of questionIds) {
      delete nextAnswers[id];
    }
    return this.persistProgress({
      ...current,
      learningAnswers: nextAnswers,
    });
  }

  saveLastLearningQuestion(noPendaftaran: string, soalId: number): void {
    const current = this.getParticipantProgress(noPendaftaran);
    if (current.lastLearningQuestionId === soalId) return;
    this.persistProgress({
      ...current,
      lastLearningQuestionId: soalId,
    });
  }

  recordCatAttempt(
    noPendaftaran: string,
    attempt: CatExamAttempt
  ): ParticipantProgress {
    const current = this.getParticipantProgress(noPendaftaran);
    const nextHistory = [attempt, ...current.catHistory].slice(0, 50);
    return this.persistProgress({
      ...current,
      catHistory: nextHistory,
    });
  }

  getActiveCatSession(noPendaftaran: string): ActiveCatSession | null {
    try {
      const raw = localStorage.getItem(this.getActiveCatStorageKey(noPendaftaran));
      if (!raw) return null;
      return JSON.parse(raw) as ActiveCatSession;
    } catch {
      return null;
    }
  }

  saveActiveCatSession(
    noPendaftaran: string,
    session: ActiveCatSession | null
  ): void {
    const key = this.getActiveCatStorageKey(noPendaftaran);
    try {
      if (!session) {
        localStorage.removeItem(key);
      } else {
        localStorage.setItem(key, JSON.stringify(session));
      }
    } catch {
      // Ignore storage quota errors
    }
  }

  getAllParticipantsRecap(passingGrade: number): ParticipantRecapRow[] {
    const validSoalIds = new Set(SOAL_LIST.map((s) => s.id));
    const totalSoal = SOAL_LIST.length;

    const rows: ParticipantRecapRow[] = PESERTA_LIST.map((peserta) => {
      const progress = this.getParticipantProgress(peserta.no_pendaftaran);
      const answeredEntries = Object.entries(progress.learningAnswers).filter(
        ([id]) => validSoalIds.has(Number(id))
      );
      const learningAnswered = answeredEntries.length;
      const learningCorrect = answeredEntries.filter(
        ([, record]) => record.isCorrect
      ).length;

      const catHistory = progress.catHistory;
      const catAttemptsCount = catHistory.length;
      const latestAttempt = catHistory[0] ?? null;
      const bestScore =
        catAttemptsCount > 0
          ? Math.max(...catHistory.map((item) => item.score))
          : null;
      const latestScore = latestAttempt ? latestAttempt.score : null;
      const averageScore =
        catAttemptsCount > 0
          ? Math.round(
              catHistory.reduce((acc, item) => acc + item.score, 0) /
                catAttemptsCount
            )
          : null;

      let status: PassingStatus = 'BELUM_UJIAN';
      if (bestScore !== null) {
        status = bestScore >= passingGrade ? 'LULUS' : 'TIDAK_LULUS';
      }

      return {
        peserta,
        learningAnswered,
        learningCorrect,
        learningTotal: totalSoal,
        catAttemptsCount,
        bestScore,
        latestScore,
        averageScore,
        latestAttempt,
        catHistory,
        status,
      };
    });

    // Sort by bestScore descending (nulls last), then learning progress, then name
    return rows.sort((a, b) => {
      if (a.bestScore !== null && b.bestScore !== null && a.bestScore !== b.bestScore) {
        return b.bestScore - a.bestScore;
      }
      if (a.bestScore !== null && b.bestScore === null) return -1;
      if (a.bestScore === null && b.bestScore !== null) return 1;
      if (a.learningAnswered !== b.learningAnswered) {
        return b.learningAnswered - a.learningAnswered;
      }
      return a.peserta.nama.localeCompare(b.peserta.nama, 'id');
    });
  }
}

export const progressStore: ProgressRepository =
  new LocalStorageProgressRepository();

export function authenticateAdmin(username: string, password: string): {
  admin: AdminAccount | null;
  error: string | null;
} {
  const cleanUser = username.trim().toLowerCase();
  const cleanPass = password.trim();

  if (!cleanUser || !cleanPass) {
    return {
      admin: null,
      error: 'Masukkan username dan kata sandi admin panitia.',
    };
  }

  const found = ADMIN_LIST.find(
    (a) =>
      a.username.trim().toLowerCase() === cleanUser ||
      a.id.trim().toLowerCase() === cleanUser
  );

  if (!found || found.password !== cleanPass) {
    return {
      admin: null,
      error: 'Username atau kata sandi admin tidak valid.',
    };
  }

  return { admin: found, error: null };
}

export function getSavedAdminSession(): AdminAccount | null {
  try {
    const raw = localStorage.getItem(ADMIN_SESSION_KEY);
    if (!raw) return null;
    return ADMIN_LIST.find((a) => a.id === raw) ?? null;
  } catch {
    return null;
  }
}

export function saveAdminSession(admin: AdminAccount | null): void {
  try {
    if (!admin) {
      localStorage.removeItem(ADMIN_SESSION_KEY);
    } else {
      localStorage.setItem(ADMIN_SESSION_KEY, admin.id);
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function getSavedPassingGrade(): number {
  try {
    const raw = localStorage.getItem(PASSING_GRADE_KEY);
    if (!raw) return DEFAULT_PASSING_GRADE;
    const parsed = Number(raw);
    if (Number.isNaN(parsed) || parsed < 0 || parsed > 100) {
      return DEFAULT_PASSING_GRADE;
    }
    return Math.round(parsed);
  } catch {
    return DEFAULT_PASSING_GRADE;
  }
}

export function savePassingGrade(grade: number): void {
  const clamped = Math.max(0, Math.min(100, Math.round(grade)));
  try {
    localStorage.setItem(PASSING_GRADE_KEY, String(clamped));
  } catch {
    // Ignore storage quota errors
  }
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildRecapCsv(
  rows: ParticipantRecapRow[],
  passingGrade: number
): string {
  const headers = [
    'Peringkat',
    'No. Pendaftaran',
    'Nama Peserta',
    'Email',
    'Posisi',
    'Lokasi Penempatan',
    'Progres Belajar',
    'Jumlah Ujian CAT',
    'Skor Tertinggi',
    'Skor Terakhir',
    'Rata-rata Skor',
    `Ambang Batas (${passingGrade})`,
    'Status Kelulusan',
  ];

  const lines = rows.map((row, index) => {
    const statusLabel =
      row.status === 'LULUS'
        ? 'LULUS'
        : row.status === 'TIDAK_LULUS'
          ? 'TIDAK LULUS'
          : 'BELUM UJIAN';

    return [
      row.bestScore !== null ? index + 1 : '-',
      row.peserta.no_pendaftaran,
      row.peserta.nama,
      row.peserta.email,
      row.peserta.posisi,
      row.peserta.lokasi_penempatan,
      `${row.learningAnswered}/${row.learningTotal}`,
      row.catAttemptsCount,
      row.bestScore ?? '-',
      row.latestScore ?? '-',
      row.averageScore ?? '-',
      passingGrade,
      statusLabel,
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return [headers.map(escapeCsvCell).join(','), ...lines].join('\n');
}
