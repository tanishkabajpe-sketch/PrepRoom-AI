import React from 'react';

interface RadarDatum {
  label: string;
  value: number; // 0 to 100
}

export const RadarChart: React.FC<{ data: RadarDatum[]; size?: number }> = ({ data, size = 270 }) => {
  const cx = size / 2;
  const cy = size / 2;
  const maxR = size * 0.34;
  const levels = [25, 50, 75, 100];
  const angleStep = (Math.PI * 2) / data.length;

  const pointAt = (index: number, value: number) => {
    const angle = angleStep * index - Math.PI / 2;
    const r = (value / 100) * maxR;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    };
  };

  const polygonPoints = data
    .map((d, i) => {
      const p = pointAt(i, d.value);
      return `${p.x},${p.y}`;
    })
    .join(' ');

  return (
    <div className="flex flex-col items-center justify-center">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="overflow-visible">
        {/* Background grid rings */}
        {levels.map((lvl) => {
          const pts = data
            .map((_, i) => {
              const p = pointAt(i, lvl);
              return `${p.x},${p.y}`;
            })
            .join(' ');
          return (
            <polygon
              key={lvl}
              points={pts}
              fill={lvl === 100 ? 'rgba(79,70,229,0.03)' : 'none'}
              stroke="#CBD5E1"
              strokeWidth={lvl === 100 ? 1.2 : 0.8}
              strokeDasharray={lvl === 100 ? undefined : '3 3'}
            />
          );
        })}

        {/* Axis lines */}
        {data.map((_, i) => {
          const outer = pointAt(i, 100);
          return <line key={i} x1={cx} y1={cy} x2={outer.x} y2={outer.y} stroke="#CBD5E1" strokeWidth="0.9" />;
        })}

        {/* Value polygon */}
        <polygon
          points={polygonPoints}
          fill="rgba(79, 70, 229, 0.22)"
          stroke="#4F46E5"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />

        {/* Nodes */}
        {data.map((d, i) => {
          const p = pointAt(i, d.value);
          return (
            <circle key={i} cx={p.x} cy={p.y} r={4.2} fill="#4F46E5" stroke="#ffffff" strokeWidth="1.8" />
          );
        })}

        {/* Labels */}
        {data.map((d, i) => {
          const lbl = pointAt(i, 126);
          return (
            <text
              key={i}
              x={lbl.x}
              y={lbl.y}
              textAnchor="middle"
              dominantBaseline="middle"
              className="fill-slate-600 text-[11px] font-semibold"
            >
              {d.label}
            </text>
          );
        })}
      </svg>
    </div>
  );
};
