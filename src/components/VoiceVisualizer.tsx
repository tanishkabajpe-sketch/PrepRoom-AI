import React from 'react';

interface VoiceVisualizerProps {
  active: boolean;
  colorClass?: string;
  bars?: number;
  heightClass?: string;
}

export const VoiceVisualizer: React.FC<VoiceVisualizerProps> = ({
  active,
  colorClass = 'bg-indigo-400',
  bars = 7,
  heightClass = 'h-6',
}) => {
  return (
    <div className={`flex items-center justify-center gap-1 ${heightClass}`} aria-hidden="true">
      {Array.from({ length: bars }).map((_, idx) => (
        <span
          key={idx}
          className={`w-1 rounded-full transition-all duration-300 ${colorClass} ${
            active ? 'h-full animate-eq' : 'h-1.5 opacity-40'
          }`}
          style={{
            animationDelay: `${idx * 0.11}s`,
            animationDuration: `${0.68 + (idx % 3) * 0.16}s`,
          }}
        />
      ))}
    </div>
  );
};
