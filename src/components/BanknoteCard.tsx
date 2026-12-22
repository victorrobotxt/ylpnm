import React, { useState } from 'react';
import { BanknoteSpec } from '../game/types';

interface BanknoteCardProps {
  note: BanknoteSpec;
  compact?: boolean;
  className?: string;
}

export const BanknoteCard: React.FC<BanknoteCardProps> = ({
  note,
  compact = false,
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);
  const isRoyal500 = note.denomination === 500;

  return (
    <div
      className={`relative overflow-hidden rounded-lg select-none shadow-md ${className}`}
      style={{
        backgroundColor: note.colorBg,
        border: `2px solid ${note.colorBorder}`,
        color: note.colorInk,
      }}
    >
      {/* Inner engraved guilloché border */}
      <div
        className={`relative rounded-[4px] ${compact ? 'm-1 p-2' : 'm-1.5 p-3'}`}
        style={{
          border: `1.5px dashed ${note.colorBorder}`,
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono-num font-bold leading-none text-sm">
            {note.denomination}
          </span>
          <span className="font-display text-[10px] tracking-[0.14em] uppercase opacity-75">
            БАНКА НА 17а · ЛЕВА
          </span>
          <span className="font-mono-num font-bold leading-none text-sm">
            {note.denomination}
          </span>
        </div>

        <div
          className={`flex items-center justify-between gap-3 ${compact ? 'my-1.5' : 'my-2.5'}`}
        >
          <div className="min-w-0 flex-1">
            <div
              className={`font-display font-bold leading-none tracking-tight ${
                compact ? 'text-2xl' : 'text-3xl'
              }`}
            >
              {note.denomination}{' '}
              <span className={compact ? 'text-sm' : 'text-lg'}>лв.</span>
            </div>
            <p
              className={`mt-1 font-editorial italic leading-snug opacity-90 ${
                compact ? 'text-xs line-clamp-1' : 'text-sm'
              }`}
            >
              {note.subtitle}
            </p>
          </div>

          {note.featuredImage && !imgError ? (
            <div
              className={`shrink-0 overflow-hidden rounded-full border-2 shadow-inner bg-[#fbf0cc] ${
                compact ? 'h-14 w-14' : 'h-20 w-20'
              }`}
              style={{ borderColor: note.colorBorder }}
            >
              <img
                src={note.featuredImage}
                alt="Гравиран портрет на г-н Стойчо Стоев на банкнотата от 500 лв."
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="h-full w-full object-cover scale-[1.15]"
              />
            </div>
          ) : (
            <div
              className={`shrink-0 flex items-center justify-center rounded-full border font-display font-bold ${
                compact ? 'h-10 w-10 text-xs' : 'h-12 w-12 text-sm'
              }`}
              style={{
                borderColor: note.colorBorder,
                backgroundColor: 'rgba(255,255,255,0.45)',
              }}
            >
              {isRoyal500 ? '👑' : '17а'}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between text-[10px] opacity-70">
          <span className="font-mono-num">СМГ-12А-{String(note.denomination).padStart(3, '0')}</span>
          <span>{isRoyal500 ? 'КРАЛСКА ЕМИСИЯ' : 'ЕМИСИЯ 17а'}</span>
        </div>
      </div>
    </div>
  );
};
