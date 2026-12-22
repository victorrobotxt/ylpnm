import React from 'react';

interface DiceTrayProps {
  dice: [number, number] | null;
  rolling: boolean;
  compact?: boolean;
}

const PIP_LAYOUTS: Record<number, Array<[number, number]>> = {
  1: [[50, 50]],
  2: [
    [28, 28],
    [72, 72],
  ],
  3: [
    [28, 28],
    [50, 50],
    [72, 72],
  ],
  4: [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ],
  5: [
    [28, 28],
    [72, 28],
    [50, 50],
    [28, 72],
    [72, 72],
  ],
  6: [
    [28, 24],
    [72, 24],
    [28, 50],
    [72, 50],
    [28, 76],
    [72, 76],
  ],
};

const DieFace: React.FC<{ value: number; sizeClass: string; rolling: boolean }> = ({
  value,
  sizeClass,
  rolling,
}) => {
  const pips = PIP_LAYOUTS[value] ?? PIP_LAYOUTS[1];
  return (
    <div
      className={`${sizeClass} rounded-lg bg-[#fcfaf2] border-2 border-[#c6b999] shadow-[0_4px_10px_rgba(0,0,0,0.35),inset_0_-2px_0_rgba(160,145,112,0.45)] flex items-center justify-center ${
        rolling ? 'animate-dice-tumble' : ''
      }`}
    >
      <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
        {pips.map(([cx, cy], idx) => (
          <circle
            key={idx}
            cx={cx}
            cy={cy}
            r="9.5"
            fill={value === 1 ? '#B91C1C' : '#1E293B'}
          />
        ))}
      </svg>
    </div>
  );
};

export const DiceTray: React.FC<DiceTrayProps> = ({ dice, rolling, compact = false }) => {
  const [d1, d2] = dice ?? [6, 6];
  const isDouble = dice !== null && d1 === d2;
  const sizeClass = compact ? 'w-9 h-9' : 'w-12 h-12';

  return (
    <div className="flex flex-col items-center gap-1" aria-label={dice ? `Зарове: ${d1} и ${d2}` : 'Зарове'}>
      <div className="flex items-center gap-2.5">
        <DieFace value={d1} sizeClass={sizeClass} rolling={rolling} />
        <DieFace value={d2} sizeClass={sizeClass} rolling={rolling} />
      </div>
      {dice && (
        <div className="text-[11px] font-mono-num font-bold text-[#1f3b2e]">
          {d1 + d2}
          {isDouble ? ' · ЧИФТ!' : ''}
        </div>
      )}
    </div>
  );
};
