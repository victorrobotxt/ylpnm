import React from 'react';
import { TokenId } from '../game/types';

interface TokenArtProps {
  token: TokenId;
  className?: string;
}

export const TokenArt: React.FC<TokenArtProps> = ({ token, className = 'w-8 h-8' }) => {
  switch (token) {
    case 'sparky':
      // Jack Russell Terrier: white coat, warm chestnut ear & eye patch, folded terrier ears, happy snout
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="22" fill="#FFF7EB" stroke="#7A441F" strokeWidth="2" />
          {/* Left chestnut terrier ear (folded forward) */}
          <path
            d="M11 19 C9 12, 16 10, 20 15 L15 23 Z"
            fill="#A85723"
            stroke="#3B1D0B"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* Right chestnut terrier ear */}
          <path
            d="M37 19 C39 12, 32 10, 28 15 L33 23 Z"
            fill="#A85723"
            stroke="#3B1D0B"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* White terrier head */}
          <path
            d="M14 18 C14 12, 34 12, 34 18 C35 25, 32 34, 24 35 C16 34, 13 25, 14 18 Z"
            fill="#FFFFFF"
            stroke="#3B1D0B"
            strokeWidth="1.8"
          />
          {/* Classic Jack Russell brown patch over left eye */}
          <ellipse cx="19" cy="21.5" rx="4.6" ry="4.1" fill="#B86228" />
          {/* Eyes */}
          <circle cx="19" cy="21.5" r="1.8" fill="#1C1410" />
          <circle cx="19.6" cy="20.9" r="0.6" fill="#FFFFFF" />
          <circle cx="29" cy="21.5" r="1.8" fill="#1C1410" />
          <circle cx="29.6" cy="20.9" r="0.6" fill="#FFFFFF" />
          {/* Muzzle & button nose */}
          <ellipse cx="24" cy="27.5" rx="5.5" ry="4" fill="#F9EFE3" />
          <path
            d="M21.4 26.2 Q24 24.8 26.6 26.2 Q24 29.2 21.4 26.2 Z"
            fill="#231915"
          />
          {/* Happy mouth & tiny red collar */}
          <path d="M24 28.6 L24 30.6 M21.5 30.2 Q24 32.5 26.5 30.2" fill="none" stroke="#3B1D0B" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M16 34.8 Q24 38 32 34.8" fill="none" stroke="#C82828" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="24" cy="37.2" r="2" fill="#E5B82E" stroke="#6B4F08" strokeWidth="0.9" />
        </svg>
      );

    case 'goldRolex':
      // Real 18k Gold Rolex Day-Date / Datejust with fluted gold bezel, crown at 12, emerald dial
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFF2A6" />
              <stop offset="45%" stopColor="#E4B835" />
              <stop offset="100%" stopColor="#9A6E10" />
            </linearGradient>
          </defs>
          {/* Gold bracelet top & bottom */}
          <rect x="17" y="4" width="14" height="9" rx="2" fill="url(#goldGrad)" stroke="#5E4106" strokeWidth="1.4" />
          <line x1="21.5" y1="4.5" x2="21.5" y2="12.5" stroke="#7A550A" strokeWidth="1" />
          <line x1="26.5" y1="4.5" x2="26.5" y2="12.5" stroke="#7A550A" strokeWidth="1" />
          <rect x="17" y="35" width="14" height="9" rx="2" fill="url(#goldGrad)" stroke="#5E4106" strokeWidth="1.4" />
          <line x1="21.5" y1="35.5" x2="21.5" y2="43.5" stroke="#7A550A" strokeWidth="1" />
          <line x1="26.5" y1="35.5" x2="26.5" y2="43.5" stroke="#7A550A" strokeWidth="1" />
          {/* Winding crown */}
          <rect x="36.5" y="21.5" width="4" height="5" rx="1.2" fill="url(#goldGrad)" stroke="#5E4106" strokeWidth="1.2" />
          {/* Fluted 18k gold case */}
          <circle cx="24" cy="24" r="13.5" fill="url(#goldGrad)" stroke="#5E4106" strokeWidth="1.6" />
          <circle cx="24" cy="24" r="11.2" fill="none" stroke="#FFF4B8" strokeWidth="1.4" strokeDasharray="2 1.8" />
          {/* Deep emerald dial */}
          <circle cx="24" cy="24" r="9.6" fill="#0E5135" stroke="#6E4E09" strokeWidth="1" />
          {/* Tiny 5-point gold crown at 12 */}
          <path d="M21.8 18 L22.4 16 L23.4 17.2 L24 15.6 L24.6 17.2 L25.6 16 L26.2 18 Z" fill="#F6D565" />
          {/* Cyclops date window at 3 */}
          <rect x="28.6" y="22.6" width="3.2" height="2.8" rx="0.6" fill="#FDF8E4" stroke="#E4B835" strokeWidth="0.6" />
          {/* Hour & minute hands */}
          <line x1="24" y1="24" x2="24" y2="18.6" stroke="#FCE588" strokeWidth="1.7" strokeLinecap="round" />
          <line x1="24" y1="24" x2="28.2" y2="27.2" stroke="#FCE588" strokeWidth="1.3" strokeLinecap="round" />
          <circle cx="24" cy="24" r="1.4" fill="#FFF3B0" />
        </svg>
      );

    case 'karuca':
      // Wooden cart from 12a graduation with big spoked wheels
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="22" fill="#F8EFE2" stroke="#6D3F1E" strokeWidth="2" />
          {/* Cart shafts */}
          <line x1="34" y1="26" x2="43" y2="23" stroke="#5A3114" strokeWidth="2.4" strokeLinecap="round" />
          {/* Cart wooden body */}
          <path d="M10 17 L35 17 L33 28 L12 28 Z" fill="#A9642D" stroke="#4D290E" strokeWidth="1.8" strokeLinejoin="round" />
          <line x1="17" y1="17" x2="17" y2="28" stroke="#4D290E" strokeWidth="1.3" />
          <line x1="24" y1="17" x2="24" y2="28" stroke="#4D290E" strokeWidth="1.3" />
          <line x1="30" y1="17" x2="30" y2="28" stroke="#4D290E" strokeWidth="1.3" />
          {/* Little 12a flag */}
          <line x1="12" y1="17" x2="12" y2="9.5" stroke="#4D290E" strokeWidth="1.5" />
          <path d="M12 10 L21 12.2 L12 14.5 Z" fill="#C92A2A" />
          {/* Two spoked wooden wheels */}
          <circle cx="16" cy="32" r="6" fill="#D59A5B" stroke="#4D290E" strokeWidth="2" />
          <circle cx="16" cy="32" r="1.5" fill="#4D290E" />
          <line x1="16" y1="26.5" x2="16" y2="37.5" stroke="#4D290E" strokeWidth="1.1" />
          <line x1="10.5" y1="32" x2="21.5" y2="32" stroke="#4D290E" strokeWidth="1.1" />
          <circle cx="31" cy="32" r="6" fill="#D59A5B" stroke="#4D290E" strokeWidth="2" />
          <circle cx="31" cy="32" r="1.5" fill="#4D290E" />
          <line x1="31" y1="26.5" x2="31" y2="37.5" stroke="#4D290E" strokeWidth="1.1" />
          <line x1="25.5" y1="32" x2="36.5" y2="32" stroke="#4D290E" strokeWidth="1.1" />
        </svg>
      );

    case 'chessKnight':
      // Sculpted brass/ivory chess knight (Косьо)
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="22" fill="#1F2937" stroke="#D4AF37" strokeWidth="2" />
          <path
            d="M15 37 L33 37 L32 33 L16 33 Z"
            fill="#E7C55D"
            stroke="#543D08"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M17 33 C17 26, 20 23, 21 21 C18 22, 15 23, 13.5 21.5 C12.5 20.5, 13.5 18, 16.5 15.5 C18.5 13.5, 20 11, 21.5 9 C24.5 9.5, 26.5 11.5, 28 13.5 C31 17.5, 31.5 25, 31 33 Z"
            fill="#F3D67B"
            stroke="#543D08"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <circle cx="20.5" cy="15.8" r="1.3" fill="#2A1D06" />
          <path d="M25 13 C28 17, 28.5 23, 28 30" fill="none" stroke="#9B7113" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );

    case 'penguin':
      // Tuxedo penguin ("Госпожичке")
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="22" fill="#E3F2FD" stroke="#1E3A5F" strokeWidth="2" />
          {/* Feet */}
          <ellipse cx="19" cy="38.5" rx="4" ry="2.1" fill="#F59E0B" stroke="#92400E" strokeWidth="1.1" />
          <ellipse cx="29" cy="38.5" rx="4" ry="2.1" fill="#F59E0B" stroke="#92400E" strokeWidth="1.1" />
          {/* Body */}
          <ellipse cx="24" cy="25" rx="11.5" ry="14" fill="#182230" stroke="#0B111A" strokeWidth="1.5" />
          {/* Flippers */}
          <path d="M13 21 C9 25, 10 31, 14 31" fill="#182230" stroke="#0B111A" strokeWidth="1.4" />
          <path d="M35 21 C39 25, 38 31, 34 31" fill="#182230" stroke="#0B111A" strokeWidth="1.4" />
          {/* White belly & face */}
          <ellipse cx="24" cy="27.5" rx="7.6" ry="10" fill="#FFFFFF" />
          <circle cx="20.2" cy="18.2" r="3" fill="#FFFFFF" />
          <circle cx="27.8" cy="18.2" r="3" fill="#FFFFFF" />
          <circle cx="20.5" cy="18.2" r="1.4" fill="#111827" />
          <circle cx="27.5" cy="18.2" r="1.4" fill="#111827" />
          {/* Orange beak */}
          <path d="M21 20.5 L27 20.5 L24 24.4 Z" fill="#F59E0B" stroke="#92400E" strokeWidth="1" strokeLinejoin="round" />
        </svg>
      );

    case 'butterKnife':
      // Silver butter knife (for cutting tomatoes in Villa Ilchev!)
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="22" fill="#F3F4F6" stroke="#475569" strokeWidth="2" />
          <g transform="rotate(-42 24 24)">
            {/* Rounded wide butter-knife blade */}
            <path
              d="M20 7 C20 5, 28 5, 28 11 L28 24 L21 24 L21 10 C21 8.5, 20 8, 20 7 Z"
              fill="#E2E8F0"
              stroke="#334155"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <line x1="25.5" y1="8.5" x2="25.5" y2="22" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
            {/* Collar */}
            <rect x="20.5" y="24" width="8" height="2.6" rx="1" fill="#94A3B8" stroke="#334155" strokeWidth="1.2" />
            {/* Wooden/silver handle */}
            <rect x="21.5" y="26.6" width="6" height="14.5" rx="3" fill="#64748B" stroke="#1E293B" strokeWidth="1.5" />
            <circle cx="24.5" cy="31" r="1" fill="#CBD5E1" />
            <circle cx="24.5" cy="36.5" r="1" fill="#CBD5E1" />
          </g>
        </svg>
      );

    case 'alaskaVodka':
      // Frosty "Аляска" Vodka bottle
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="22" fill="#E0F2FE" stroke="#0369A1" strokeWidth="2" />
          {/* Cap */}
          <rect x="21" y="7" width="6" height="4.5" rx="1" fill="#0284C7" stroke="#0C4A6E" strokeWidth="1.3" />
          {/* Bottle neck & body */}
          <path
            d="M21.5 11.5 L26.5 11.5 L27 16.5 C29.5 18, 31 20, 31 23 L31 38.5 C31 40, 29.8 41, 28.2 41 L19.8 41 C18.2 41, 17 40, 17 38.5 L17 23 C17 20, 18.5 18, 21 16.5 Z"
            fill="#F0F9FF"
            stroke="#0C4A6E"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* Blue icy label */}
          <rect x="18.2" y="23" width="11.6" height="11.5" rx="1.2" fill="#0284C7" />
          {/* Snowflake / Mountain peak */}
          <path d="M19.8 31 L22.6 26.5 L24.5 29.2 L26 27.4 L28.2 31 Z" fill="#E0F2FE" />
          <line x1="20" y1="33" x2="28" y2="33" stroke="#BAE6FD" strokeWidth="1.2" />
        </svg>
      );

    case 'hookah':
      // Ornate Maharani Hookah
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="22" fill="#FDF2F8" stroke="#9D174D" strokeWidth="2" />
          {/* Hose curve */}
          <path
            d="M26 24 C35 23, 38 30, 34 36 C32 39, 36 40, 38 35"
            fill="none"
            stroke="#9D174D"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          {/* Bowl & tray */}
          <path d="M19 10 L27 10 L25.5 14 L20.5 14 Z" fill="#B91C1C" stroke="#4C0519" strokeWidth="1.3" />
          <line x1="17" y1="15.5" x2="29" y2="15.5" stroke="#D97706" strokeWidth="2.2" strokeLinecap="round" />
          {/* Brass stem */}
          <rect x="21.4" y="15.5" width="3.2" height="11.5" fill="#EAB308" stroke="#713F12" strokeWidth="1.2" />
          {/* Crimson glass base */}
          <path
            d="M20.5 27 L25.5 27 L30.5 38 C31 39.5, 29.8 40.5, 28 40.5 L18 40.5 C16.2 40.5, 15 39.5, 15.5 38 Z"
            fill="#E11D48"
            stroke="#4C0519"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M19 36 L27 36" stroke="#FDA4AF" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
  }
};

export const CeilingPanelIcon: React.FC<{ className?: string }> = ({ className = 'w-3 h-3' }) => (
  <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
    <rect x="1.5" y="2.5" width="13" height="11" rx="1.2" fill="#F8FAFC" stroke="#1E293B" strokeWidth="1.5" />
    <line x1="1.5" y1="8" x2="14.5" y2="8" stroke="#94A3B8" strokeWidth="0.9" />
    <line x1="8" y1="2.5" x2="8" y2="13.5" stroke="#94A3B8" strokeWidth="0.9" />
  </svg>
);

export const GlassTableIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 20 20" className={className} aria-hidden="true">
    <polygon points="3,5 17,5 19,10 1,10" fill="#67E8F9" stroke="#0E7490" strokeWidth="1.4" strokeLinejoin="round" />
    <line x1="5" y1="6.5" x2="12" y2="6.5" stroke="#ECFEFF" strokeWidth="1.2" strokeLinecap="round" />
    <line x1="3.5" y1="10" x2="3.5" y2="16.5" stroke="#1E293B" strokeWidth="1.8" strokeLinecap="round" />
    <line x1="16.5" y1="10" x2="16.5" y2="16.5" stroke="#1E293B" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);
