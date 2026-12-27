import React from 'react';

export const BrandLogo: React.FC<{ dark?: boolean; compact?: boolean }> = ({ dark = false, compact = false }) => {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 via-violet-600 to-indigo-700 shadow-sm ring-1 ring-white/20">
        <svg viewBox="0 0 24 24" className="h-5 w-5 text-white" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3Z" />
          <path d="M19 10v1a7 7 0 0 1-14 0v-1" />
          <line x1="12" y1="18" x2="12" y2="21" />
        </svg>
        <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-teal-400 ring-2 ring-white" />
      </div>
      {!compact && (
        <div className="flex flex-col leading-none">
          <span className={`font-display text-base font-extrabold tracking-tight ${dark ? 'text-white' : 'text-slate-900'}`}>
            PrepRoom <span className={dark ? 'text-indigo-400' : 'text-indigo-600'}>AI</span>
          </span>
          <span className={`text-[10px] font-medium tracking-wide ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
            Student Interview Studio
          </span>
        </div>
      )}
    </div>
  );
};
