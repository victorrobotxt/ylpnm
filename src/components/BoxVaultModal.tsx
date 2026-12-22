import React, { useState } from 'react';
import {
  BANKNOTES,
  CHANCE_CARDS,
  COMMUNITY_CARDS,
  MAX_PANELS,
  MAX_TABLES,
  TOKENS,
} from '../game/data';
import { BanknoteCard } from './BanknoteCard';
import { CeilingPanelIcon, GlassTableIcon, TokenArt } from './TokenArt';
import { X } from 'lucide-react';

export type VaultTab = 'banknotes' | 'tokens' | 'chance' | 'community';

interface BoxVaultModalProps {
  initialTab?: VaultTab;
  onClose: () => void;
}

export const BoxVaultModal: React.FC<BoxVaultModalProps> = ({
  initialTab = 'banknotes',
  onClose,
}) => {
  const [tab, setTab] = useState<VaultTab>(initialTab);

  const tabs: Array<{ id: VaultTab; label: string }> = [
    { id: 'banknotes', label: 'Банкноти (17а Лева)' },
    { id: 'tokens', label: 'Фигурки и Строеж' },
    { id: 'chance', label: 'Школо (16)' },
    { id: 'community', label: 'Родителска среща (16)' },
  ];

  const royal500 = BANKNOTES.find((b) => b.denomination === 500)!;
  const otherNotes = BANKNOTES.filter((b) => b.denomination !== 500);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Компоненти на кутията Монополи 17а"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 sm:p-6"
      onClick={onClose}
    >
      <div
        className="animate-card-reveal mahogany-frame flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-t-2xl sm:rounded-2xl text-[#f5f0e4]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#d4af37]/25 px-4 py-3.5 sm:px-5 sm:py-4">
          <div className="min-w-0">
            <h2 className="font-display text-xl sm:text-2xl font-bold tracking-wide text-[#fdf8eb] truncate">
              Компонентите на кутията · 17а
            </h2>
            <p className="text-[11px] sm:text-xs text-[#d4c4a8]">
              7 купюра 17а Лева · 8 фигурки · 32 пана · 12 маси · 32 карти
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Затвори кутията"
            className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg bg-white/10 text-[#f5f0e4] hover:bg-white/20 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Interactive Tab Selector (horizontally scrollable on narrow phones) */}
        <div className="flex items-center gap-1.5 overflow-x-auto border-b border-[#d4af37]/20 bg-[#180d07]/60 px-4 py-2 sm:px-5">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`min-h-[40px] rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                tab === t.id
                  ? 'bg-[#d4af37] text-[#1c1206]'
                  : 'text-[#dfd3bc] hover:bg-white/10'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 pb-safe sm:p-5">
          {tab === 'banknotes' && (
            <div className="space-y-5">
              {/* Hero spotlight for 500 лв. Stoycho Stoev */}
              <div className="mx-auto max-w-md">
                <div className="mb-2 text-center text-xs font-semibold uppercase tracking-widest text-[#fde68a]">
                  Кралска банкнота · 500 лв. с лика на г-н Стойчо Стоев 👑
                </div>
                <BanknoteCard note={royal500} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {otherNotes.map((note) => (
                  <BanknoteCard key={note.denomination} note={note} compact />
                ))}
              </div>
            </div>
          )}

          {tab === 'tokens' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {TOKENS.map((t) => (
                  <div
                    key={t.id}
                    className="flex flex-col items-center gap-2 rounded-xl border border-[#d4af37]/25 bg-[#122b21]/80 p-4 text-center"
                  >
                    <TokenArt token={t.id} className="w-16 h-16 drop-shadow-md" />
                    <div className="font-display text-lg font-bold text-[#fdf8eb]">{t.name}</div>
                    <div className="text-xs text-[#c7dcd0]">{t.subtitle}</div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-[#d4af37]/20 pt-5">
                <div className="flex items-center gap-4 rounded-xl border border-[#d4af37]/25 bg-[#122b21]/70 p-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-[#e6efe2]">
                    <CeilingPanelIcon className="w-9 h-9" />
                  </div>
                  <div>
                    <div className="font-display text-lg font-bold">
                      Таванни пана ({MAX_PANELS} бр.)
                    </div>
                    <p className="text-xs text-[#c7dcd0]">
                      Заменят класическите къщички. Слагат се до 4 на имот при притежание на целия цвят.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4 rounded-xl border border-[#d4af37]/25 bg-[#122b21]/70 p-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-[#e0f2fe]">
                    <GlassTableIcon className="w-10 h-10" />
                  </div>
                  <div>
                    <div className="font-display text-lg font-bold">
                      Стъклени маси ({MAX_TABLES} бр.)
                    </div>
                    <p className="text-xs text-[#c7dcd0]">
                      Заменят хотелите. Максимум наем и вечният спомен от ул. Св. Киприян 60!
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'chance' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {CHANCE_CARDS.map((card) => (
                <div
                  key={card.id}
                  className="rounded-xl border-2 border-[#c2410c] bg-[#fff7ed] p-4 text-[#2c1506] shadow-sm"
                >
                  <div className="text-[10px] font-bold uppercase tracking-widest text-[#c2410c]">
                    Школо · Карта #{card.index}
                  </div>
                  <h3 className="mt-1 font-bold text-sm leading-snug">{card.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#5c3018]">{card.body}</p>
                </div>
              ))}
            </div>
          )}

          {tab === 'community' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {COMMUNITY_CARDS.map((card) => (
                <div
                  key={card.id}
                  className="flex items-start justify-between gap-3 rounded-xl border-2 border-[#1d4ed8] bg-[#eff6ff] p-4 text-[#0f1f3d] shadow-sm"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-[10px] font-bold uppercase tracking-widest text-[#1d4ed8]">
                      Родителска среща · Карта #{card.index}
                    </div>
                    <h3 className="mt-1 font-bold text-sm leading-snug">{card.title}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#253c63]">{card.body}</p>
                  </div>
                  {card.image && (
                    <img
                      src={card.image}
                      alt="Г-н Стойчо Стоев"
                      referrerPolicy="no-referrer"
                      className="h-16 w-16 shrink-0 rounded-lg border-2 border-[#b8860b] object-cover"
                    />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
