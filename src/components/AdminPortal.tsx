import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  LogOut,
  MinusCircle,
  RefreshCw,
  Search,
  Shield,
  SlidersHorizontal,
  User,
  X,
  XCircle,
} from 'lucide-react';
import {
  ADMIN_LIST,
  authenticateAdmin,
  buildRecapCsv,
  formatPosisiLabel,
  formatTitleCase,
  getSavedAdminSession,
  getSavedPassingGrade,
  progressStore,
  saveAdminSession,
  savePassingGrade,
} from '../services/progressStore';
import type {
  AdminAccount,
  ParticipantRecapRow,
  PassingStatus,
} from '../types/portal';

interface AdminPortalProps {
  onBackToParticipantPortal: () => void;
}

type StatusFilter = 'ALL' | PassingStatus;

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

export function AdminPortal({ onBackToParticipantPortal }: AdminPortalProps) {
  const [admin, setAdmin] = useState<AdminAccount | null>(() =>
    getSavedAdminSession()
  );

  // Admin Login Form State
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [showDefaultHint, setShowDefaultHint] = useState(false);

  // Admin Dashboard State
  const [passingGrade, setPassingGrade] = useState<number>(() =>
    getSavedPassingGrade()
  );
  const [syncVersion, setSyncVersion] = useState(0);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date>(() => new Date());

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [posisiFilter, setPosisiFilter] = useState<string>('ALL');
  const [kecamatanFilter, setKecamatanFilter] = useState<string>('ALL');

  // Detail modal
  const [selectedRow, setSelectedRow] = useState<ParticipantRecapRow | null>(
    null
  );

  // Live cross-tab sync when a participant submits an exam or practices in another tab
  useEffect(() => {
    const handleStorageChange = () => {
      setSyncVersion((v) => v + 1);
      setLastSyncedAt(new Date());
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const recapRows = useMemo<ParticipantRecapRow[]>(() => {
    void syncVersion;
    return progressStore.getAllParticipantsRecap(passingGrade);
  }, [passingGrade, syncVersion]);

  const kecamatanOptions = useMemo(() => {
    const unique = Array.from(
      new Set(recapRows.map((r) => r.peserta.lokasi_penempatan))
    );
    return unique.sort((a, b) => a.localeCompare(b, 'id'));
  }, [recapRows]);

  const posisiOptions = useMemo(() => {
    const unique = Array.from(new Set(recapRows.map((r) => r.peserta.posisi)));
    return unique.sort((a, b) => a.localeCompare(b, 'id'));
  }, [recapRows]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return recapRows.filter((row) => {
      if (statusFilter !== 'ALL' && row.status !== statusFilter) return false;
      if (posisiFilter !== 'ALL' && row.peserta.posisi !== posisiFilter) {
        return false;
      }
      if (
        kecamatanFilter !== 'ALL' &&
        row.peserta.lokasi_penempatan !== kecamatanFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        row.peserta.nama.toLowerCase().includes(q) ||
        row.peserta.no_pendaftaran.toLowerCase().includes(q) ||
        row.peserta.email.toLowerCase().includes(q) ||
        row.peserta.lokasi_penempatan.toLowerCase().includes(q)
      );
    });
  }, [recapRows, searchQuery, statusFilter, posisiFilter, kecamatanFilter]);

  const summaryStats = useMemo(() => {
    const total = recapRows.length;
    const passed = recapRows.filter((r) => r.status === 'LULUS').length;
    const failed = recapRows.filter((r) => r.status === 'TIDAK_LULUS').length;
    const pending = recapRows.filter((r) => r.status === 'BELUM_UJIAN').length;
    const tested = passed + failed;
    const passRate = tested > 0 ? Math.round((passed / tested) * 100) : 0;
    return { total, passed, failed, pending, tested, passRate };
  }, [recapRows]);

  const handlePassingGradeChange = (value: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(value)));
    setPassingGrade(clamped);
    savePassingGrade(clamped);
  };

  const handleRefresh = () => {
    setSyncVersion((v) => v + 1);
    setLastSyncedAt(new Date());
  };

  const handleDownloadCsv = () => {
    const csvContent = buildRecapCsv(filteredRows, passingGrade);
    const blob = new Blob(['\uFEFF' + csvContent], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.setAttribute(
      'download',
      `rekap-kelulusan-cat-tpp-subang-${dateStamp}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleAdminLogin = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = authenticateAdmin(username, password);
    if (result.error || !result.admin) {
      setLoginError(result.error ?? 'Gagal masuk sebagai admin.');
      return;
    }
    setLoginError(null);
    saveAdminSession(result.admin);
    setAdmin(result.admin);
    setSyncVersion((v) => v + 1);
  };

  const handleAdminLogout = () => {
    saveAdminSession(null);
    setAdmin(null);
    setUsername('');
    setPassword('');
    setSelectedRow(null);
  };

  // =========================================================================
  // ADMIN LOGIN GATE
  // =========================================================================
  if (!admin) {
    const defaultAdmin = ADMIN_LIST[0];
    return (
      <div className="min-h-screen flex flex-col bg-[#F4F6F9] text-[#0F172A]">
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0F172A] text-white">
                <Shield className="h-4 w-4" aria-hidden="true" />
              </div>
              <span className="font-display text-base sm:text-lg font-bold tracking-tight text-[#0F172A] whitespace-nowrap">
                Panel Admin Panitia · TPP Subang
              </span>
            </div>

            <button
              type="button"
              onClick={onBackToParticipantPortal}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-slate-600 hover:text-[#0D6E4E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Portal Peserta</span>
            </button>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center px-4 py-10 sm:px-6">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 sm:p-9">
            <div className="border-b border-slate-200 pb-5">
              <p className="text-xs font-semibold text-[#0D6E4E]">
                Akses Terbatas Panitia Seleksi
              </p>
              <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight text-[#0F172A]">
                Login Admin Rekap CAT
              </h1>
              <p className="mt-1.5 text-sm text-slate-600">
                Masuk untuk memantau peringkat, progres belajar, dan status kelulusan
                seluruh peserta TPP Kabupaten Subang.
              </p>
            </div>

            <form onSubmit={handleAdminLogin} className="mt-6 space-y-5" noValidate>
              {loginError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                >
                  <AlertCircle
                    className="h-4 w-4 shrink-0 mt-0.5 text-red-600"
                    aria-hidden="true"
                  />
                  <span>{loginError}</span>
                </div>
              )}

              <div>
                <label
                  htmlFor="admin-username"
                  className="block text-sm font-medium text-[#0F172A] mb-1.5"
                >
                  Username / Email Admin
                </label>
                <div className="relative">
                  <User
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="admin-username"
                    type="text"
                    autoComplete="username"
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      if (loginError) setLoginError(null);
                    }}
                    placeholder="admin@tppsubang.id"
                    className="w-full h-11 rounded-lg border border-slate-300 bg-white pl-10 pr-4 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0F172A]/15"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-sm font-medium text-[#0F172A] mb-1.5"
                >
                  Kata Sandi Admin
                </label>
                <div className="relative">
                  <KeyRound
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (loginError) setLoginError(null);
                    }}
                    placeholder="Masukkan kata sandi panitia"
                    className="w-full h-11 rounded-lg border border-slate-300 bg-white pl-10 pr-11 text-sm font-mono text-[#0F172A] placeholder:font-sans placeholder:text-slate-400 focus:border-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#0F172A]/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'
                    }
                    className="absolute right-2 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F172A] px-5 text-sm font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <span>Masuk Dashboard Admin</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>

            {defaultAdmin && (
              <div className="mt-6 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setShowDefaultHint((prev) => !prev)}
                  className="flex w-full items-center justify-between text-xs font-medium text-slate-600 hover:text-[#0F172A] cursor-pointer"
                >
                  <span>Info Akun Admin Default (Uji Coba)</span>
                  {showDefaultHint ? (
                    <ChevronUp className="h-4 w-4 text-slate-400" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-slate-400" aria-hidden="true" />
                  )}
                </button>
                {showDefaultHint && (
                  <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700 space-y-2">
                    <p>
                      Username:{' '}
                      <span className="font-mono font-medium text-[#0F172A]">
                        {defaultAdmin.username}
                      </span>
                    </p>
                    <p>
                      Password:{' '}
                      <span className="font-mono font-medium text-[#0F172A]">
                        {defaultAdmin.password}
                      </span>
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setUsername(defaultAdmin.username);
                        setPassword(defaultAdmin.password);
                        setLoginError(null);
                      }}
                      className="mt-1 inline-flex items-center rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] hover:border-[#0D6E4E] hover:text-[#0D6E4E] cursor-pointer"
                    >
                      Isi Kredensial Admin
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </main>
      </div>
    );
  }

  // =========================================================================
  // ADMIN RECAP DASHBOARD
  // =========================================================================
  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8FA] text-[#0F172A]">
      {/* Strict 3-Zone Admin Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-15 max-w-7xl items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6 lg:px-8">
          <span className="font-display text-base sm:text-lg font-bold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0">
            Admin Rekap TPP Subang
          </span>

          <nav
            aria-label="Navigasi admin"
            className="flex items-center gap-5 sm:gap-7"
          >
            <span className="relative py-2 text-xs sm:text-sm font-medium text-[#0D6E4E] whitespace-nowrap shrink-0">
              Rekap Kelulusan
              <span
                aria-hidden="true"
                className="absolute inset-x-0 -bottom-[11px] sm:-bottom-[9px] h-0.5 bg-[#0D6E4E]"
              />
            </span>
            <button
              type="button"
              onClick={onBackToParticipantPortal}
              className="py-2 text-xs sm:text-sm font-medium text-slate-600 hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Portal Peserta
            </button>
          </nav>

          <button
            type="button"
            onClick={handleAdminLogout}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:border-red-200 hover:bg-red-50 hover:text-red-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Keluar</span>
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8 space-y-6">
        {/* Top Summary & Passing Grade Control */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-7">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <p className="text-xs font-medium text-[#0D6E4E]">
                {admin.nama} · {admin.jabatan}
              </p>
              <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#0F172A]">
                Rekap Hasil &amp; Status Kelulusan CAT
              </h1>
              <p className="mt-1.5 text-sm text-slate-600">
                Tersinkron otomatis dengan seluruh progres peserta pada portal ini.
                Diperbarui pukul{' '}
                <span className="font-mono text-slate-700 tabular-nums">
                  {lastSyncedAt.toLocaleTimeString('id-ID', {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  })}
                </span>
                .
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleRefresh}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>Sinkronkan</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadCsv}
                className="inline-flex items-center gap-2 rounded-lg bg-[#0D6E4E] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#0A573D] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Unduh Rekap CSV</span>
              </button>
            </div>
          </div>

          {/* 4-Column KPI Strip */}
          <dl className="mt-7 grid grid-cols-2 lg:grid-cols-4 gap-6 border-t border-slate-200 pt-6 tabular-nums">
            <div>
              <dt className="text-xs text-slate-500">Total Peserta Terdaftar</dt>
              <dd className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#0F172A]">
                {summaryStats.total}
              </dd>
              <p className="mt-1 text-xs text-slate-500">
                {summaryStats.tested} sudah mengikuti simulasi CAT
              </p>
            </div>

            <div>
              <dt className="text-xs text-emerald-700 font-medium">
                Memenuhi Passing Grade (Lulus)
              </dt>
              <dd className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-emerald-700">
                {summaryStats.passed}
              </dd>
              <p className="mt-1 text-xs text-slate-500">
                {summaryStats.tested > 0
                  ? `${summaryStats.passRate}% dari peserta yang ujian`
                  : 'Menunggu hasil ujian peserta'}
              </p>
            </div>

            <div>
              <dt className="text-xs text-red-700 font-medium">
                Di Bawah Passing Grade (Tidak Lulus)
              </dt>
              <dd className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-red-700">
                {summaryStats.failed}
              </dd>
              <p className="mt-1 text-xs text-slate-500">
                Skor tertinggi &lt; {passingGrade}
              </p>
            </div>

            <div>
              <dt className="text-xs text-slate-500">Belum Ujian CAT</dt>
              <dd className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-slate-700">
                {summaryStats.pending}
              </dd>
              <p className="mt-1 text-xs text-slate-500">
                Belum menyelesaikan simulasi berwaktu
              </p>
            </div>
          </dl>

          {/* Passing Grade Threshold Bar */}
          <div className="mt-6 flex flex-col md:flex-row md:items-center justify-between gap-4 border-t border-slate-200 pt-5">
            <div className="flex items-center gap-2.5">
              <SlidersHorizontal
                className="h-4 w-4 text-[#0D6E4E] shrink-0"
                aria-hidden="true"
              />
              <div>
                <label
                  htmlFor="passing-grade-slider"
                  className="text-sm font-semibold text-[#0F172A]"
                >
                  Ambang Batas Kelulusan (Passing Grade):{' '}
                  <span className="font-mono text-[#0D6E4E] tabular-nums">
                    {passingGrade} / 100
                  </span>
                </label>
                <p className="text-xs text-slate-500">
                  Peserta dinyatakan <strong>Lulus</strong> jika skor tertinggi simulasi
                  CAT mencapai minimal {passingGrade}.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 w-full md:w-80">
              <input
                id="passing-grade-slider"
                type="range"
                min={0}
                max={100}
                step={5}
                value={passingGrade}
                onChange={(e) => handlePassingGradeChange(Number(e.target.value))}
                className="flex-1 accent-[#0D6E4E] cursor-pointer"
              />
              <input
                type="number"
                min={0}
                max={100}
                aria-label="Nilai ambang batas kelulusan"
                value={passingGrade}
                onChange={(e) => handlePassingGradeChange(Number(e.target.value))}
                className="w-18 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-center font-mono text-sm font-semibold text-[#0F172A] tabular-nums focus:border-[#0D6E4E] focus:outline-none focus:ring-2 focus:ring-[#0D6E4E]/20"
              />
            </div>
          </div>
        </section>

        {/* Filter & Table Section */}
        <section className="rounded-xl border border-slate-200 bg-white">
          {/* Toolbar */}
          <div className="p-5 border-b border-slate-200 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              {/* Status Filter Tabs */}
              <div
                role="group"
                aria-label="Filter status kelulusan"
                className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1 overflow-x-auto"
              >
                {(
                  [
                    { id: 'ALL', label: `Semua (${summaryStats.total})` },
                    { id: 'LULUS', label: `Lulus (${summaryStats.passed})` },
                    {
                      id: 'TIDAK_LULUS',
                      label: `Tidak Lulus (${summaryStats.failed})`,
                    },
                    {
                      id: 'BELUM_UJIAN',
                      label: `Belum Ujian (${summaryStats.pending})`,
                    },
                  ] as { id: StatusFilter; label: string }[]
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatusFilter(tab.id)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium tabular-nums transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      statusFilter === tab.id
                        ? 'bg-white text-[#0F172A] shadow-xs'
                        : 'text-slate-600 hover:text-[#0F172A]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Search + Dropdown Filters */}
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative flex-1 sm:flex-none sm:w-64">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari nama atau no. pendaftaran..."
                    aria-label="Cari peserta"
                    className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs sm:text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#0D6E4E] focus:outline-none focus:ring-2 focus:ring-[#0D6E4E]/20"
                  />
                </div>

                <select
                  aria-label="Filter posisi"
                  value={posisiFilter}
                  onChange={(e) => setPosisiFilter(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm text-[#0F172A] focus:border-[#0D6E4E] focus:outline-none cursor-pointer"
                >
                  <option value="ALL">Semua Posisi</option>
                  {posisiOptions.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter kecamatan"
                  value={kecamatanFilter}
                  onChange={(e) => setKecamatanFilter(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm text-[#0F172A] focus:border-[#0D6E4E] focus:outline-none cursor-pointer"
                >
                  <option value="ALL">Semua Kecamatan</option>
                  {kecamatanOptions.map((kec) => (
                    <option key={kec} value={kec}>
                      {formatTitleCase(kec)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Data Table */}
          {filteredRows.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-sm font-medium text-[#0F172A]">
                Tidak ada data peserta yang sesuai dengan filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('ALL');
                  setPosisiFilter('ALL');
                  setKecamatanFilter('ALL');
                }}
                className="mt-4 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Reset Filter
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                    <th className="py-3 pl-6 pr-3 w-14">Rank</th>
                    <th className="py-3 px-4">Peserta</th>
                    <th className="py-3 px-4">Posisi &amp; Penempatan</th>
                    <th className="py-3 px-4 text-right">Latihan</th>
                    <th className="py-3 px-4 text-right">Sesi CAT</th>
                    <th className="py-3 px-4 text-right">Skor Tertinggi</th>
                    <th className="py-3 px-4">Status Kelulusan</th>
                    <th className="py-3 pl-4 pr-6 text-right">Riwayat</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {filteredRows.map((row, idx) => (
                    <tr
                      key={row.peserta.no_pendaftaran}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="py-4 pl-6 pr-3 font-mono text-xs font-semibold text-slate-500 tabular-nums">
                        {row.bestScore !== null ? `#${idx + 1}` : '—'}
                      </td>

                      <td className="py-4 px-4">
                        <p className="font-semibold text-[#0F172A]">
                          {formatTitleCase(row.peserta.nama)}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          <span className="font-mono text-slate-700 tabular-nums">
                            {row.peserta.no_pendaftaran}
                          </span>
                          <span className="mx-1.5" aria-hidden="true">
                            ·
                          </span>
                          <span>{row.peserta.email}</span>
                        </p>
                      </td>

                      <td className="py-4 px-4">
                        <p className="font-medium text-[#0F172A]">
                          {row.peserta.posisi}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {formatTitleCase(row.peserta.lokasi_penempatan)}
                        </p>
                      </td>

                      <td className="py-4 px-4 text-right whitespace-nowrap tabular-nums">
                        <span className="font-mono font-medium text-[#0F172A]">
                          {row.learningAnswered}/{row.learningTotal}
                        </span>
                        <p className="text-xs text-slate-500">
                          {row.learningCorrect} benar
                        </p>
                      </td>

                      <td className="py-4 px-4 text-right whitespace-nowrap font-mono text-slate-700 tabular-nums">
                        {row.catAttemptsCount}x
                      </td>

                      <td className="py-4 px-4 text-right whitespace-nowrap tabular-nums">
                        {row.bestScore !== null ? (
                          <div>
                            <span className="font-mono text-base font-bold text-[#0F172A]">
                              {row.bestScore}
                            </span>
                            <p className="text-xs text-slate-500">
                              Terakhir: {row.latestScore}
                            </p>
                          </div>
                        ) : (
                          <span className="font-mono text-slate-400">—</span>
                        )}
                      </td>

                      <td className="py-4 px-4 whitespace-nowrap">
                        {row.status === 'LULUS' && (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                            <CheckCircle2
                              className="h-4 w-4 shrink-0"
                              aria-hidden="true"
                            />
                            <span>Lulus</span>
                          </span>
                        )}
                        {row.status === 'TIDAK_LULUS' && (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700">
                            <XCircle
                              className="h-4 w-4 shrink-0"
                              aria-hidden="true"
                            />
                            <span>Tidak Lulus</span>
                          </span>
                        )}
                        {row.status === 'BELUM_UJIAN' && (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                            <MinusCircle
                              className="h-4 w-4 shrink-0"
                              aria-hidden="true"
                            />
                            <span>Belum Ujian</span>
                          </span>
                        )}
                      </td>

                      <td className="py-4 pl-4 pr-6 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedRow(row)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D6E4E] hover:text-[#084C35] transition-colors cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Detail</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Storage Scope Note */}
        <p className="text-xs text-slate-500 leading-relaxed">
          Catatan sinkronisasi: Saat ini halaman Admin membaca data langsung dari
          penyimpanan lokal browser (<code className="font-mono">localStorage</code>) yang
          sama dengan Portal Peserta (sinkron real-time antar-tab). Untuk sinkronisasi
          lintas perangkat/HP peserta secara online, hubungkan{' '}
          <code className="font-mono">progressStore</code> ke backend Supabase.
        </p>
      </main>

      {/* Participant Detail Modal */}
      {selectedRow && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="detail-peserta-title"
        >
          <div className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-xl border border-slate-200 bg-white shadow-xl overflow-hidden">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
              <div>
                <p className="text-xs font-mono text-slate-500 tabular-nums">
                  {selectedRow.peserta.no_pendaftaran}
                </p>
                <h2
                  id="detail-peserta-title"
                  className="mt-0.5 font-display text-lg font-semibold text-[#0F172A]"
                >
                  {formatTitleCase(selectedRow.peserta.nama)}
                </h2>
                <p className="text-xs text-slate-600">
                  {formatPosisiLabel(selectedRow.peserta.posisi)} ·{' '}
                  {formatTitleCase(selectedRow.peserta.lokasi_penempatan)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRow(null)}
                aria-label="Tutup detail peserta"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5">
              <dl className="grid grid-cols-3 gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4 tabular-nums">
                <div>
                  <dt className="text-xs text-slate-500">Skor Tertinggi</dt>
                  <dd className="mt-0.5 font-mono text-xl font-bold text-[#0F172A]">
                    {selectedRow.bestScore ?? '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Rata-rata Skor</dt>
                  <dd className="mt-0.5 font-mono text-xl font-semibold text-slate-700">
                    {selectedRow.averageScore ?? '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">
                    Status (PG {passingGrade})
                  </dt>
                  <dd className="mt-1 text-sm font-semibold">
                    {selectedRow.status === 'LULUS' && (
                      <span className="text-emerald-700">Lulus</span>
                    )}
                    {selectedRow.status === 'TIDAK_LULUS' && (
                      <span className="text-red-700">Tidak Lulus</span>
                    )}
                    {selectedRow.status === 'BELUM_UJIAN' && (
                      <span className="text-slate-500">Belum Ujian</span>
                    )}
                  </dd>
                </div>
              </dl>

              <div>
                <h3 className="font-display text-sm font-semibold text-[#0F172A]">
                  Riwayat Percobaan Simulasi CAT ({selectedRow.catHistory.length})
                </h3>
                {selectedRow.catHistory.length === 0 ? (
                  <p className="mt-2 text-sm text-slate-500">
                    Peserta ini belum menyelesaikan sesi simulasi CAT berwaktu.
                  </p>
                ) : (
                  <div className="mt-3 divide-y divide-slate-200 rounded-lg border border-slate-200">
                    {selectedRow.catHistory.map((attempt) => {
                      const passedThis = attempt.score >= passingGrade;
                      return (
                        <div
                          key={attempt.id}
                          className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3 text-xs sm:text-sm"
                        >
                          <div>
                            <p className="font-medium text-[#0F172A]">
                              {attempt.packetLabel}
                            </p>
                            <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                              {formatDateTime(attempt.completedAt)} · Durasi{' '}
                              {formatDuration(attempt.durationSeconds)} ·{' '}
                              {attempt.correctCount}B / {attempt.wrongCount}S /{' '}
                              {attempt.unansweredCount}K
                            </p>
                          </div>
                          <div className="flex items-center gap-3 shrink-0 tabular-nums">
                            <span className="font-mono text-base font-bold text-[#0F172A]">
                              {attempt.score}
                            </span>
                            <span
                              className={`text-xs font-semibold ${
                                passedThis ? 'text-emerald-700' : 'text-red-700'
                              }`}
                            >
                              {passedThis ? 'Lulus' : 'Tidak Lulus'}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
