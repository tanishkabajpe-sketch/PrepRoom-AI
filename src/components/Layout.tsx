import React, { useState } from 'react';
import {
  Sparkles,
  Lightbulb,
  Menu,
  X,
  Home,
  Sliders,
  Gamepad2,
  Video,
  FileBarChart2,
  RotateCcw,
  AlertCircle,
  CheckCircle2,
  Info,
  WifiOff,
} from 'lucide-react';
import { useSession } from '../context/SessionContext';
import { AppScreen } from '../types';
import { BrandLogo } from './BrandLogo';

const JOURNEY_LINKS: Array<{ id: AppScreen; label: string; shortLabel: string; icon: React.ReactNode }> = [
  { id: 'landing', label: 'Home', shortLabel: 'Home', icon: <Home className="h-3.5 w-3.5" /> },
  { id: 'setup', label: 'Setup', shortLabel: 'Setup', icon: <Sliders className="h-3.5 w-3.5" /> },
  { id: 'warmup', label: 'Warm-up', shortLabel: 'MCQ', icon: <Gamepad2 className="h-3.5 w-3.5" /> },
  { id: 'briefing', label: 'Briefing', shortLabel: 'Brief', icon: <Video className="h-3.5 w-3.5" /> },
  { id: 'room', label: 'AI Room', shortLabel: 'Room', icon: <Sparkles className="h-3.5 w-3.5" /> },
  { id: 'report', label: 'Report', shortLabel: 'Report', icon: <FileBarChart2 className="h-3.5 w-3.5" /> },
  { id: 'retry', label: 'Retry', shortLabel: 'Retry', icon: <RotateCcw className="h-3.5 w-3.5" /> },
];

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { screen, navigate, session, backendOnline, startNewSetup, openDemoReport, toast } = useSession();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isRoom = screen === 'room';
  const credits = session ? session.hintCredits : 1;

  const canNavigateTo = (id: AppScreen) => {
    if (id === 'landing' || id === 'setup') return true;
    if (!session) return false;
    if (id === 'report' || id === 'retry') return Boolean(session.report) || session.status === 'completed';
    return true;
  };

  const handleNavClick = (id: AppScreen) => {
    setMobileMenuOpen(false);
    if (!canNavigateTo(id)) {
      if (id === 'report' || id === 'retry') {
        openDemoReport();
      } else {
        startNewSetup();
      }
      return;
    }
    navigate(id);
  };

  return (
    <div className={`min-h-screen flex flex-col ${isRoom ? 'bg-studio-950 text-slate-100' : 'bg-canvas text-ink'}`}>
      {/* Top Bar (Hidden in immersive desktop room, shown cleanly on standard pages) */}
      {!isRoom && (
        <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-md no-print">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
            <button onClick={() => navigate('landing')} className="focus:outline-none">
              <BrandLogo />
            </button>

            {/* Desktop Journey Stepper */}
            <nav className="hidden lg:flex items-center gap-1 rounded-full border border-slate-200/90 bg-slate-50/80 p-1">
              {JOURNEY_LINKS.slice(1).map((item) => {
                const active = screen === item.id;
                const enabled = canNavigateTo(item.id);
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNavClick(item.id)}
                    className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all ${
                      active
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : enabled
                          ? 'text-slate-600 hover:bg-white hover:text-slate-900'
                          : 'text-slate-400 hover:text-slate-600'
                    }`}
                  >
                    {item.icon}
                    {item.label}
                  </button>
                );
              })}
            </nav>

            {/* Right Status & Wallet */}
            <div className="flex items-center gap-2 sm:gap-3">
              <span
                className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-indigo-200/80 bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700"
                title="Currently using curated sample data. Sarvam STT, TTS, and LLM adapters are ready to connect."
              >
                <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-pulse" />
                Sample Data · Sarvam Ready
              </span>

              <div
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-800"
                title="Hint credits earned in warm-up — spend them inside the Virtual Interview Room."
              >
                <Lightbulb className="h-3.5 w-3.5 text-amber-500 fill-amber-400" />
                <span>{credits}</span>
                <span className="hidden sm:inline font-semibold text-amber-700">Credits</span>
              </div>

              {screen === 'landing' && (
                <button
                  onClick={() => startNewSetup()}
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 active:scale-[0.98]"
                >
                  Start Practice
                </button>
              )}

              <button
                onClick={() => setMobileMenuOpen((v) => !v)}
                className="inline-flex lg:hidden h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                aria-label="Toggle navigation menu"
              >
                {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Mobile Drawer Menu */}
          {mobileMenuOpen && (
            <div className="lg:hidden border-t border-slate-200 bg-white px-4 pb-4 pt-3 shadow-lg">
              <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-[11px] font-semibold text-indigo-700">
                <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
                Sample Data Mode · Sarvam API Ready
              </div>
              <div className="grid grid-cols-2 gap-2">
                {JOURNEY_LINKS.map((item) => {
                  const active = screen === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleNavClick(item.id)}
                      className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                        active
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {item.icon}
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {!backendOnline && (
            <div className="bg-rose-50 border-t border-rose-200 px-4 py-1.5 text-center text-xs font-medium text-rose-700 flex items-center justify-center gap-2">
              <WifiOff className="h-3.5 w-3.5" />
              Node.js API server appears offline (expected at http://localhost:4000). Run <code className="font-mono bg-rose-100 px-1 rounded">npm run dev</code> from project root.
            </div>
          )}
        </header>
      )}

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Subtle Footer on non-room screens */}
      {!isRoom && (
        <footer className="border-t border-slate-200/70 bg-white/60 py-6 no-print">
          <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 text-xs text-slate-500">
            <div className="flex items-center gap-2">
              <span className="font-display font-bold text-slate-700">PrepRoom AI</span>
              <span>•</span>
              <span>Built for college students & job applicants</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[10px] text-slate-600">
                Sample Data Mode
              </span>
              <span>Sarvam Saarika / Bulbul / LLM adapters ready</span>
            </div>
          </div>
        </footer>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm animate-fadeIn no-print">
          <div
            className={`flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-sm font-medium shadow-xl ${
              toast.tone === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : toast.tone === 'error'
                  ? 'border-rose-200 bg-rose-50 text-rose-900'
                  : isRoom
                    ? 'border-indigo-500/40 bg-studio-800 text-slate-100'
                    : 'border-indigo-200 bg-white text-slate-800'
            }`}
          >
            {toast.tone === 'success' && <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />}
            {toast.tone === 'error' && <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />}
            {toast.tone === 'info' && <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />}
            <span>{toast.message}</span>
          </div>
        </div>
      )}
    </div>
  );
};
