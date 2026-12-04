export type OptionKey = 'A' | 'B' | 'C' | 'D' | 'E';

export const OPTION_KEYS: OptionKey[] = ['A', 'B', 'C', 'D', 'E'];

export interface Peserta {
  no_pendaftaran: string;
  nama: string;
  email: string;
  posisi: string;
  lokasi_penempatan: string;
  status: string;
}

export interface SoalItem {
  id: number;
  soal: string;
  opsi: Record<OptionKey, string>;
  kunci: OptionKey;
  pembahasan: string;
}

export interface LearningAnswerRecord {
  selectedOption: OptionKey;
  isCorrect: boolean;
  answeredAt: string;
}

export interface CatExamAttempt {
  id: string;
  no_pendaftaran: string;
  startedAt: string;
  completedAt: string;
  durationSeconds: number;
  allocatedSeconds: number;
  questionIds: number[];
  answers: Record<number, OptionKey>;
  flaggedIds: number[];
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  score: number; // Skala 0-100
  percentage: number; // 0-100
  packetLabel: string;
}

export interface ParticipantProgress {
  no_pendaftaran: string;
  /** Keyed by soal.id -> jawaban latihan mandiri */
  learningAnswers: Record<number, LearningAnswerRecord>;
  /** Last active question ID in learning mode */
  lastLearningQuestionId: number | null;
  /** Riwayat hasil Simulasi CAT (terbaru di indeks 0) */
  catHistory: CatExamAttempt[];
  updatedAt: string;
}

export interface ActiveCatSession {
  no_pendaftaran: string;
  startedAt: string;
  allocatedSeconds: number;
  remainingSeconds: number;
  questionIds: number[];
  answers: Record<number, OptionKey>;
  flaggedIds: number[];
  currentIndex: number;
  packetLabel: string;
}

export interface AdminAccount {
  id: string;
  nama: string;
  username: string;
  password: string;
  jabatan: string;
}

export type PassingStatus = 'LULUS' | 'TIDAK_LULUS' | 'BELUM_UJIAN';

export interface ParticipantRecapRow {
  peserta: Peserta;
  learningAnswered: number;
  learningCorrect: number;
  learningTotal: number;
  catAttemptsCount: number;
  bestScore: number | null;
  latestScore: number | null;
  averageScore: number | null;
  latestAttempt: CatExamAttempt | null;
  catHistory: CatExamAttempt[];
  status: PassingStatus;
}

export interface ProgressRepository {
  getParticipantProgress(noPendaftaran: string): ParticipantProgress;
  saveLearningAnswer(
    noPendaftaran: string,
    soalId: number,
    selectedOption: OptionKey,
    isCorrect: boolean
  ): ParticipantProgress;
  clearLearningAnswer(noPendaftaran: string, soalId: number): ParticipantProgress;
  resetLearningProgress(noPendaftaran: string, questionIds?: number[]): ParticipantProgress;
  saveLastLearningQuestion(noPendaftaran: string, soalId: number): void;
  recordCatAttempt(noPendaftaran: string, attempt: CatExamAttempt): ParticipantProgress;
  getActiveCatSession(noPendaftaran: string): ActiveCatSession | null;
  saveActiveCatSession(noPendaftaran: string, session: ActiveCatSession | null): void;
  getAllParticipantsRecap(passingGrade: number): ParticipantRecapRow[];
}
