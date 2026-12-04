import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  FileCheck2,
  Hash,
  KeyRound,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import {
  authenticatePeserta,
  formatTitleCase,
  PESERTA_LIST,
  SOAL_LIST,
} from '../services/progressStore';
import type { Peserta } from '../types/portal';

interface LoginPageProps {
  onLoginSuccess: (peserta: Peserta) => void;
  onOpenAdminPortal?: () => void;
}

type IdentifierTab = 'reg' | 'email';

export function LoginPage({
  onLoginSuccess,
  onOpenAdminPortal,
}: LoginPageProps) {
  const [identifierTab, setIdentifierTab] = useState<IdentifierTab>('reg');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showSampleAccounts, setShowSampleAccounts] = useState(false);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = authenticatePeserta(username, password);
    if (result.error || !result.peserta) {
      setErrorMessage(
        result.error ?? 'Verifikasi gagal. Periksa kembali kredensial peserta Anda.'
      );
      return;
    }
    setErrorMessage(null);
    onLoginSuccess(result.peserta);
  };

  const handlePrefillAccount = (peserta: Peserta, mode: IdentifierTab) => {
    setIdentifierTab(mode);
    setUsername(mode === 'email' ? peserta.email : peserta.no_pendaftaran);
    setPassword(peserta.no_pendaftaran);
    setErrorMessage(null);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6F9] text-[#0F172A]">
      {/* Minimal Official Exam Portal Top Bar */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0D6E4E] text-white">
              <FileCheck2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <span className="font-display text-base sm:text-lg font-bold tracking-tight text-[#0F172A] whitespace-nowrap truncate">
              CAT TPP Kabupaten Subang
            </span>
          </div>

          <div className="hidden sm:flex items-center gap-3 text-xs text-slate-500 whitespace-nowrap shrink-0">
            <span>Sistem Bahan Ajar &amp; Ujian Berbasis Komputer</span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="font-mono text-slate-700 tabular-nums">
              {SOAL_LIST.length} Soal Aktif
            </span>
          </div>
        </div>
      </header>

      {/* Main Centered Exam Workstation Grid */}
      <main className="flex-1 flex items-center justify-center px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          {/* Left Panel: Exam Briefing & Rules Desk */}
          <section
            aria-labelledby="exam-briefing-title"
            className="lg:col-span-5 relative overflow-hidden rounded-2xl bg-[#0B3527] text-white p-7 sm:p-9 flex flex-col justify-between"
          >
            {/* Subtle Architectural Grid Pattern */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-[0.07]"
              style={{
                backgroundImage:
                  'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
                backgroundSize: '36px 36px',
              }}
            />

            <div className="relative z-10">
              <p className="text-xs font-medium tracking-wide text-emerald-200/90">
                Tenaga Pendamping Profesional · Kabupaten Subang
              </p>
              <h1
                id="exam-briefing-title"
                className="mt-2.5 font-display text-2xl sm:text-3xl font-semibold leading-[1.18] tracking-tight text-white [text-wrap:balance]"
              >
                Portal Bahan Ajar &amp; Simulasi CAT
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-emerald-50/80">
                Masuk ke ruang ujian untuk mengakses paket latihan regulasi desa serta
                simulasi Computer Assisted Test berwaktu secara mandiri.
              </p>

              {/* Structured Numbered Exam Guidelines */}
              <ol className="mt-8 space-y-5 border-t border-white/12 pt-7">
                <li className="flex items-start gap-3.5">
                  <span className="font-mono text-xs font-semibold text-emerald-300 mt-0.5 tabular-nums">
                    01.
                  </span>
                  <div>
                    <h2 className="text-sm font-semibold text-white">
                      Autentikasi Identitas Peserta
                    </h2>
                    <p className="mt-0.5 text-xs leading-relaxed text-emerald-100/75">
                      Gunakan Nomor Pendaftaran atau Email terdaftar sebagai username,
                      dengan Nomor Pendaftaran sebagai kata sandi default.
                    </p>
                  </div>
                </li>

                <li className="flex items-start gap-3.5">
                  <span className="font-mono text-xs font-semibold text-emerald-300 mt-0.5 tabular-nums">
                    02.
                  </span>
                  <div>
                    <h2 className="text-sm font-semibold text-white">
                      Mode Belajar &amp; Ujian CAT Berwaktu
                    </h2>
                    <p className="mt-0.5 text-xs leading-relaxed text-emerald-100/75">
                      Tersedia latihan mandiri per 50 soal dengan pembahasan langsung
                      serta simulasi CAT lengkap dengan timer dan penanda ragu-ragu.
                    </p>
                  </div>
                </li>

                <li className="flex items-start gap-3.5">
                  <span className="font-mono text-xs font-semibold text-emerald-300 mt-0.5 tabular-nums">
                    03.
                  </span>
                  <div>
                    <h2 className="text-sm font-semibold text-white">
                      Rekam Progres Terpisah per Akun
                    </h2>
                    <p className="mt-0.5 text-xs leading-relaxed text-emerald-100/75">
                      Progres belajar dan riwayat skor disimpan terpisah berdasarkan
                      Nomor Pendaftaran masing-masing peserta.
                    </p>
                  </div>
                </li>
              </ol>
            </div>

            {/* Bottom Exam Specifications Strip */}
            <dl className="relative z-10 mt-8 grid grid-cols-3 gap-4 border-t border-white/12 pt-5 tabular-nums">
              <div>
                <dt className="text-[11px] text-emerald-200/75">Bank Soal</dt>
                <dd className="mt-0.5 font-mono text-base font-semibold text-white">
                  {SOAL_LIST.length} Soal
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-emerald-200/75">Peserta</dt>
                <dd className="mt-0.5 font-mono text-base font-semibold text-white">
                  {PESERTA_LIST.length} Akun
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-emerald-200/75">Tipe Soal</dt>
                <dd className="mt-0.5 font-mono text-base font-semibold text-white">
                  PG A–E
                </dd>
              </div>
            </dl>
          </section>

          {/* Right Panel: Exam Participant Sign-In Terminal */}
          <section
            aria-labelledby="participant-login-title"
            className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 sm:p-9 lg:p-10 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-6">
                <div>
                  <p className="text-xs font-semibold text-[#0D6E4E]">
                    Verifikasi Peserta Ujian
                  </p>
                  <h2
                    id="participant-login-title"
                    className="mt-1 font-display text-2xl sm:text-[1.75rem] font-semibold tracking-tight text-[#0F172A]"
                  >
                    Masuk ke Ruang Ujian
                  </h2>
                  <p className="mt-1.5 text-sm text-slate-600">
                    Masukkan identitas peserta sesuai data pendaftaran TPP Kabupaten Subang.
                  </p>
                </div>
                <div className="hidden sm:flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-[#0D6E4E]">
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                </div>
              </div>

              {/* Interactive Login Method Switcher */}
              <div className="mt-6">
                <div
                  role="tablist"
                  aria-label="Pilih metode pengisian username"
                  className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={identifierTab === 'reg'}
                    onClick={() => setIdentifierTab('reg')}
                    className={`flex items-center justify-center gap-2 rounded-md py-2 px-3 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      identifierTab === 'reg'
                        ? 'bg-white text-[#0F172A] shadow-xs'
                        : 'text-slate-600 hover:text-[#0F172A]'
                    }`}
                  >
                    <Hash className="h-4 w-4" aria-hidden="true" />
                    <span>No. Pendaftaran</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={identifierTab === 'email'}
                    onClick={() => setIdentifierTab('email')}
                    className={`flex items-center justify-center gap-2 rounded-md py-2 px-3 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      identifierTab === 'email'
                        ? 'bg-white text-[#0F172A] shadow-xs'
                        : 'text-slate-600 hover:text-[#0F172A]'
                    }`}
                  >
                    <Mail className="h-4 w-4" aria-hidden="true" />
                    <span>Alamat Email</span>
                  </button>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
                {errorMessage && (
                  <div
                    role="alert"
                    className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                  >
                    <AlertCircle
                      className="h-4 w-4 shrink-0 mt-0.5 text-red-600"
                      aria-hidden="true"
                    />
                    <span>{errorMessage}</span>
                  </div>
                )}

                {/* Username Field */}
                <div>
                  <label
                    htmlFor="exam-username"
                    className="block text-sm font-medium text-[#0F172A] mb-1.5"
                  >
                    {identifierTab === 'reg'
                      ? 'Nomor Pendaftaran Peserta'
                      : 'Alamat Email Terdaftar'}
                  </label>
                  <div className="relative">
                    {identifierTab === 'reg' ? (
                      <Hash
                        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                        aria-hidden="true"
                      />
                    ) : (
                      <Mail
                        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                        aria-hidden="true"
                      />
                    )}
                    <input
                      id="exam-username"
                      type={identifierTab === 'email' ? 'email' : 'text'}
                      autoComplete="username"
                      value={username}
                      onChange={(e) => {
                        setUsername(e.target.value);
                        if (errorMessage) setErrorMessage(null);
                      }}
                      placeholder={
                        identifierTab === 'reg'
                          ? 'Contoh: TPP2027PB-B02314/04'
                          : 'Contoh: ahyarhoerulumam@gmail.com'
                      }
                      className={`w-full h-12 rounded-lg border border-slate-300 bg-white pl-10 pr-4 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#0D6E4E] focus:outline-none focus:ring-2 focus:ring-[#0D6E4E]/20 transition-colors ${
                        identifierTab === 'reg'
                          ? 'font-mono placeholder:font-sans'
                          : 'font-sans'
                      }`}
                    />
                  </div>
                </div>

                {/* Password Field */}
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label
                      htmlFor="exam-password"
                      className="block text-sm font-medium text-[#0F172A]"
                    >
                      Kata Sandi / Token Peserta
                    </label>
                    <span className="text-xs text-slate-500">
                      Default: No. Pendaftaran
                    </span>
                  </div>
                  <div className="relative">
                    <KeyRound
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      id="exam-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (errorMessage) setErrorMessage(null);
                      }}
                      placeholder="Masukkan Nomor Pendaftaran Anda"
                      className="w-full h-12 rounded-lg border border-slate-300 bg-white pl-10 pr-12 text-sm font-mono text-[#0F172A] placeholder:font-sans placeholder:text-slate-400 focus:border-[#0D6E4E] focus:outline-none focus:ring-2 focus:ring-[#0D6E4E]/20 transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'
                      }
                      className="absolute right-2 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E4E] cursor-pointer"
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
                  className="w-full h-12 inline-flex items-center justify-center gap-2 rounded-lg bg-[#0D6E4E] px-6 text-sm font-semibold text-white hover:bg-[#0A573D] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E4E] focus-visible:ring-offset-2 transition-all cursor-pointer"
                >
                  <span>Verifikasi &amp; Masuk Ruang Ujian</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </form>
            </div>

            {/* Collapsible Sample Participant Roster */}
            <div className="mt-8 border-t border-slate-200 pt-5">
              <button
                type="button"
                onClick={() => setShowSampleAccounts((prev) => !prev)}
                aria-expanded={showSampleAccounts}
                className="flex w-full items-center justify-between py-1 text-left text-xs sm:text-sm font-medium text-slate-600 hover:text-[#0D6E4E] transition-colors cursor-pointer"
              >
                <span>Daftar Akun Peserta Uji Coba ({PESERTA_LIST.length})</span>
                {showSampleAccounts ? (
                  <ChevronUp className="h-4 w-4 text-slate-400" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-slate-400" aria-hidden="true" />
                )}
              </button>

              {showSampleAccounts && (
                <div className="mt-3 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-slate-50/60 overflow-hidden">
                  {PESERTA_LIST.map((peserta) => (
                    <div
                      key={peserta.no_pendaftaran}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-4 py-3 hover:bg-white transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#0F172A] truncate">
                          {formatTitleCase(peserta.nama)}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500 truncate">
                          <span className="font-mono text-slate-700 tabular-nums">
                            {peserta.no_pendaftaran}
                          </span>
                          <span className="mx-1.5" aria-hidden="true">
                            ·
                          </span>
                          <span>{peserta.posisi}</span>
                          <span className="mx-1.5" aria-hidden="true">
                            ·
                          </span>
                          <span>{formatTitleCase(peserta.lokasi_penempatan)}</span>
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handlePrefillAccount(peserta, 'reg')}
                          className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-[#0D6E4E] hover:text-[#0D6E4E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Isi No. Reg
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePrefillAccount(peserta, 'email')}
                          className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-[#0D6E4E] hover:text-[#0D6E4E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Isi Email
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      </main>

      {/* Quiet Institutional Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col sm:flex-row items-center justify-between gap-2 px-4 py-4 sm:px-6 lg:px-8 text-xs text-slate-500">
          <span>Portal Bahan Ajar &amp; Simulasi CAT · TPP Kabupaten Subang</span>
          <div className="flex items-center gap-3">
            <span>Gunakan Nomor Pendaftaran atau Email terdaftar</span>
            {onOpenAdminPortal && (
              <>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <button
                  type="button"
                  onClick={onOpenAdminPortal}
                  className="font-medium text-slate-700 hover:text-[#0D6E4E] underline underline-offset-4 transition-colors cursor-pointer"
                >
                  Portal Admin Panitia
                </button>
              </>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
