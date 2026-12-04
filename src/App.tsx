import { useCallback, useEffect, useState } from 'react';
import { AdminPortal } from './components/AdminPortal';
import { CatSimulationMode } from './components/CatSimulationMode';
import { DashboardHome } from './components/DashboardHome';
import { LearningMode } from './components/LearningMode';
import { LoginPage } from './components/LoginPage';
import { PortalHeader, type PortalView } from './components/PortalHeader';
import {
  formatPosisiLabel,
  formatTitleCase,
  getSavedAuthSession,
  progressStore,
  saveAuthSession,
} from './services/progressStore';
import type {
  ActiveCatSession,
  CatExamAttempt,
  OptionKey,
  ParticipantProgress,
  Peserta,
  SoalItem,
} from './types/portal';

function isAdminRouteActive(): boolean {
  if (typeof window === 'undefined') return false;
  const path = window.location.pathname.toLowerCase();
  const hash = window.location.hash.toLowerCase();
  return (
    path === '/admin' ||
    path.startsWith('/admin/') ||
    hash === '#admin' ||
    hash === '#/admin' ||
    hash.startsWith('#/admin/')
  );
}

export default function App() {
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(() =>
    isAdminRouteActive()
  );
  const [peserta, setPeserta] = useState<Peserta | null>(() =>
    getSavedAuthSession()
  );
  const [activeView, setActiveView] = useState<PortalView>('dashboard');
  const [progress, setProgress] = useState<ParticipantProgress | null>(() => {
    const saved = getSavedAuthSession();
    return saved
      ? progressStore.getParticipantProgress(saved.no_pendaftaran)
      : null;
  });
  const [activeCatSession, setActiveCatSession] =
    useState<ActiveCatSession | null>(() => {
      const saved = getSavedAuthSession();
      return saved
        ? progressStore.getActiveCatSession(saved.no_pendaftaran)
        : null;
    });
  const [reviewAttempt, setReviewAttempt] = useState<CatExamAttempt | null>(
    null
  );

  useEffect(() => {
    const handleLocationChange = () => {
      setIsAdminRoute(isAdminRouteActive());
    };
    window.addEventListener('popstate', handleLocationChange);
    window.addEventListener('hashchange', handleLocationChange);
    return () => {
      window.removeEventListener('popstate', handleLocationChange);
      window.removeEventListener('hashchange', handleLocationChange);
    };
  }, []);

  const navigateToAdmin = useCallback(() => {
    try {
      window.history.pushState({}, '', '/admin');
    } catch {
      window.location.hash = '#/admin';
    }
    setIsAdminRoute(true);
  }, []);

  const navigateToParticipantPortal = useCallback(() => {
    try {
      window.history.pushState({}, '', '/');
    } catch {
      window.location.hash = '';
    }
    setIsAdminRoute(false);
  }, []);

  useEffect(() => {
    if (!peserta) {
      setProgress(null);
      setActiveCatSession(null);
      setReviewAttempt(null);
      return;
    }
    setProgress(progressStore.getParticipantProgress(peserta.no_pendaftaran));
    setActiveCatSession(
      progressStore.getActiveCatSession(peserta.no_pendaftaran)
    );
  }, [peserta]);

  const handleLoginSuccess = (authenticatedPeserta: Peserta) => {
    saveAuthSession(authenticatedPeserta);
    setPeserta(authenticatedPeserta);
    setActiveView('dashboard');
  };

  const handleLogout = () => {
    saveAuthSession(null);
    setPeserta(null);
    setActiveView('dashboard');
    setReviewAttempt(null);
  };

  const handleSelectLearningAnswer = useCallback(
    (soal: SoalItem, option: OptionKey) => {
      if (!peserta) return;
      const isCorrect = soal.kunci === option;
      const updated = progressStore.saveLearningAnswer(
        peserta.no_pendaftaran,
        soal.id,
        option,
        isCorrect
      );
      setProgress(updated);
    },
    [peserta]
  );

  const handleClearLearningAnswer = useCallback(
    (soalId: number) => {
      if (!peserta) return;
      const updated = progressStore.clearLearningAnswer(
        peserta.no_pendaftaran,
        soalId
      );
      setProgress(updated);
    },
    [peserta]
  );

  const handleResetLearningPacket = useCallback(
    (soalIds: number[]) => {
      if (!peserta) return;
      const updated = progressStore.resetLearningProgress(
        peserta.no_pendaftaran,
        soalIds
      );
      setProgress(updated);
    },
    [peserta]
  );

  const handleLearningQuestionVisited = useCallback(
    (soalId: number) => {
      if (!peserta) return;
      progressStore.saveLastLearningQuestion(peserta.no_pendaftaran, soalId);
    },
    [peserta]
  );

  const handleUpdateActiveCatSession = useCallback(
    (session: ActiveCatSession | null) => {
      if (!peserta) return;
      progressStore.saveActiveCatSession(peserta.no_pendaftaran, session);
      setActiveCatSession(session);
    },
    [peserta]
  );

  const handleFinishCatAttempt = useCallback(
    (attempt: CatExamAttempt) => {
      if (!peserta) return;
      const updated = progressStore.recordCatAttempt(
        peserta.no_pendaftaran,
        attempt
      );
      setProgress(updated);
    },
    [peserta]
  );

  const handleReviewAttemptFromDashboard = useCallback(
    (attempt: CatExamAttempt) => {
      setReviewAttempt(attempt);
      setActiveView('cat');
    },
    []
  );

  const handleClearInitialReview = useCallback(() => {
    setReviewAttempt(null);
  }, []);

  if (isAdminRoute) {
    return (
      <AdminPortal onBackToParticipantPortal={navigateToParticipantPortal} />
    );
  }

  if (!peserta || !progress) {
    return (
      <LoginPage
        onLoginSuccess={handleLoginSuccess}
        onOpenAdminPortal={navigateToAdmin}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8FA] text-[#0F172A]">
      <PortalHeader
        activeView={activeView}
        onNavigate={setActiveView}
        onLogout={handleLogout}
      />

      {/* Compact Participant Identity Bar on Sub-Pages */}
      {activeView !== 'dashboard' && (
        <div className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2.5 sm:px-6 lg:px-8 text-xs text-slate-600">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
              <span className="font-semibold text-[#0F172A]">
                {formatTitleCase(peserta.nama)}
              </span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span className="font-mono text-slate-700 tabular-nums">
                {peserta.no_pendaftaran}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
              <span>{formatPosisiLabel(peserta.posisi)}</span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span>{formatTitleCase(peserta.lokasi_penempatan)}</span>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Container */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {activeView === 'dashboard' && (
          <DashboardHome
            peserta={peserta}
            progress={progress}
            activeCatSession={activeCatSession}
            onStartLearning={() => setActiveView('belajar')}
            onOpenCat={() => setActiveView('cat')}
            onReviewAttempt={handleReviewAttemptFromDashboard}
          />
        )}

        {activeView === 'belajar' && (
          <LearningMode
            peserta={peserta}
            progress={progress}
            onSelectAnswer={handleSelectLearningAnswer}
            onClearAnswer={handleClearLearningAnswer}
            onResetPacket={handleResetLearningPacket}
            onQuestionVisited={handleLearningQuestionVisited}
          />
        )}

        {activeView === 'cat' && (
          <CatSimulationMode
            peserta={peserta}
            progress={progress}
            activeSession={activeCatSession}
            initialReviewAttempt={reviewAttempt}
            onClearInitialReview={handleClearInitialReview}
            onUpdateActiveSession={handleUpdateActiveCatSession}
            onFinishAttempt={handleFinishCatAttempt}
            onBackToDashboard={() => setActiveView('dashboard')}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-auto">
        <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-2 px-4 py-4 sm:px-6 lg:px-8 text-xs text-slate-500">
          <span>Portal Bahan Ajar &amp; Simulasi CAT TPP Kabupaten Subang</span>
          <span>Data progres tersimpan terpisah per nomor pendaftaran peserta</span>
        </div>
      </footer>
    </div>
  );
}
