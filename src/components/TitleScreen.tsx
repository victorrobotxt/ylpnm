import React, { useState } from 'react';
import {
  BANKNOTES,
  PLAYER_COLORS,
  TOKENS,
} from '../game/data';
import { GameRulesConfig, PlayerConfig, TokenId } from '../game/types';
import { BanknoteCard } from './BanknoteCard';
import { CeilingPanelIcon, GlassTableIcon, TokenArt } from './TokenArt';
import { Plus, Trash2, Bot, User, Play, RotateCcw, PackageOpen } from 'lucide-react';

interface TitleScreenProps {
  initialPlayers: PlayerConfig[];
  initialRules: GameRulesConfig;
  hasSavedGame: boolean;
  onStartNewGame: (players: PlayerConfig[], rules: GameRulesConfig) => void;
  onResumeSavedGame: () => void;
  onOpenVault: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  initialPlayers,
  initialRules,
  hasSavedGame,
  onStartNewGame,
  onResumeSavedGame,
  onOpenVault,
}) => {
  const [players, setPlayers] = useState<PlayerConfig[]>(initialPlayers);
  const [rules, setRules] = useState<GameRulesConfig>(initialRules);

  const royalNote = BANKNOTES.find((n) => n.denomination === 500)!;
  const note100 = BANKNOTES.find((n) => n.denomination === 100)!;

  const updatePlayer = (idx: number, patch: Partial<PlayerConfig>) => {
    setPlayers((prev) => prev.map((p, i) => (i === idx ? { ...p, ...patch } : p)));
  };

  const addPlayer = () => {
    if (players.length >= 6) return;
    const usedTokens = new Set(players.map((p) => p.token));
    const nextToken = TOKENS.find((t) => !usedTokens.has(t.id))?.id ?? 'karuca';
    const nextIndex = players.length;
    setPlayers((prev) => [
      ...prev,
      {
        id: `p${Date.now()}`,
        name: `Играч ${nextIndex + 1}`,
        token: nextToken,
        isBot: true,
        color: PLAYER_COLORS[nextIndex % PLAYER_COLORS.length],
      },
    ]);
  };

  const removePlayer = (idx: number) => {
    if (players.length <= 2) return;
    setPlayers((prev) => prev.filter((_, i) => i !== idx));
  };

  const cycleToken = (idx: number) => {
    const usedByOthers = new Set(players.filter((_, i) => i !== idx).map((p) => p.token));
    const currentIdx = TOKENS.findIndex((t) => t.id === players[idx].token);
    for (let step = 1; step <= TOKENS.length; step++) {
      const candidate = TOKENS[(currentIdx + step) % TOKENS.length].id as TokenId;
      if (!usedByOthers.has(candidate)) {
        updatePlayer(idx, { token: candidate });
        return;
      }
    }
  };

  const handleStart = () => {
    const cleaned = players.map((p, i) => ({
      ...p,
      name: p.name.trim() || `Играч ${i + 1}`,
    }));
    onStartNewGame(cleaned, rules);
  };

  return (
    <main className="tabletop-felt relative flex min-h-[100dvh] w-full flex-col justify-between overflow-x-hidden px-4 py-5 pb-safe sm:px-10 sm:py-8">
      <div className="mx-auto grid w-full max-w-[1260px] flex-1 grid-cols-1 items-center gap-6 lg:gap-8 lg:grid-cols-12">
        {/* Left / Centerpiece Collector Showcase */}
        <section className="flex flex-col items-start gap-4 sm:gap-6 lg:col-span-7">
          {/* Bespoke Inline SVG Title Crest */}
          <div className="w-full max-w-xl">
            <svg
              viewBox="0 0 540 124"
              className="w-full h-auto drop-shadow-[0_12px_28px_rgba(0,0,0,0.45)]"
              role="img"
              aria-label="Монополи 17а — СМГ Едишън"
            >
              <defs>
                <linearGradient id="brassStroke" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#F9E394" />
                  <stop offset="50%" stopColor="#D4AF37" />
                  <stop offset="100%" stopColor="#8E6914" />
                </linearGradient>
              </defs>
              <rect
                x="6"
                y="8"
                width="528"
                height="108"
                rx="10"
                fill="#B91C1C"
                stroke="url(#brassStroke)"
                strokeWidth="4"
              />
              <rect
                x="14"
                y="16"
                width="512"
                height="92"
                rx="6"
                fill="none"
                stroke="#FDE68A"
                strokeWidth="1.2"
                strokeOpacity="0.55"
              />
              <text
                x="270"
                y="74"
                textAnchor="middle"
                fill="#FDFBF5"
                fontFamily="Oswald, sans-serif"
                fontWeight="700"
                fontSize="54"
                letterSpacing="4"
              >
                МОНОПОЛИ 17а
              </text>
              <text
                x="270"
                y="98"
                textAnchor="middle"
                fill="#FDE68A"
                fontFamily="Manrope, sans-serif"
                fontWeight="700"
                fontSize="13"
                letterSpacing="3.5"
              >
                СМГ 12а · 40 РЕАЛНИ МЕСТА · 32 КАРТИ · 17а ЛЕВА
              </text>
            </svg>
          </div>

          {/* Fanned Collector Banknotes Spotlight (featuring 500 лв. Stoycho Stoev) */}
          <div className="relative flex w-full max-w-xl flex-col sm:flex-row items-stretch sm:items-center gap-4">
            <div className="relative z-10 w-full sm:w-[356px] shrink-0 transition-transform duration-200 hover:-translate-y-1">
              <BanknoteCard note={royalNote} />
            </div>
            <div className="relative z-0 hidden sm:block w-[224px] -ml-6 rotate-3 opacity-95 transition-transform duration-200 hover:rotate-0">
              <BanknoteCard note={note100} compact />
            </div>
          </div>

          {/* 8 Custom Tokens & Buildings Showcase */}
          <div className="w-full max-w-xl space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#d6e5dc]">
              <span className="font-semibold text-[#f5f0e4]">
                8 колекционерски фигурки
              </span>
              <span className="inline-flex items-center gap-2.5 text-[#cbdcd1]">
                <span className="inline-flex items-center gap-1">
                  <CeilingPanelIcon className="w-3.5 h-3.5" /> 32 пана
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <GlassTableIcon className="w-4 h-4" /> 12 маси
                </span>
              </span>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5 sm:gap-2">
              {TOKENS.map((t) => (
                <div
                  key={t.id}
                  title={`${t.name} — ${t.subtitle}`}
                  className="flex flex-col items-center gap-1 rounded-lg bg-[#0a2219]/70 p-2 text-center border border-[#d4af37]/20"
                >
                  <TokenArt token={t.id} className="w-8 h-8 sm:w-9 sm:h-9" />
                  <span className="text-[10px] font-medium leading-tight text-[#e2ece5] line-clamp-1">
                    {t.shortLabel}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Right Setup Mahogany Panel */}
        <section className="mahogany-frame rounded-2xl p-4 sm:p-6 text-[#f5f0e4] lg:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#d4af37]/20">
            <div className="min-w-0">
              <h1 className="font-display text-2xl font-bold tracking-wide text-[#fdf8eb]">
                Настройка на масата
              </h1>
              <p className="text-xs text-[#d4c4a8]">
                2–6 играчи · 1 500 лв. · Старт 8а клас
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenVault}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#d4af37]/40 bg-[#d4af37]/10 px-3.5 py-2 text-xs font-semibold text-[#f7de8a] hover:bg-[#d4af37]/20 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <PackageOpen className="w-4 h-4" />
              Кутия и банкноти
            </button>
          </div>

          {/* Player rows */}
          <div className="mt-4 space-y-2.5">
            {players.map((p, idx) => {
              const tokenDef = TOKENS.find((t) => t.id === p.token)!;
              return (
                <div
                  key={p.id}
                  className="flex items-center gap-2 rounded-xl bg-[#160c07]/70 px-2.5 py-2 border border-[#d4af37]/15"
                >
                  <button
                    type="button"
                    onClick={() => cycleToken(idx)}
                    aria-label={`Смени фигурката на ${p.name} (текуща: ${tokenDef.name})`}
                    title={`Кликни за смяна: ${tokenDef.name}`}
                    className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full p-0.5 transition-transform hover:scale-105 cursor-pointer"
                    style={{ backgroundColor: p.color }}
                  >
                    <TokenArt token={p.token} className="w-9 h-9" />
                  </button>

                  <input
                    type="text"
                    value={p.name}
                    onChange={(e) => updatePlayer(idx, { name: e.target.value })}
                    aria-label={`Име на играч ${idx + 1}`}
                    maxLength={22}
                    className="min-h-[44px] min-w-0 flex-1 rounded-lg bg-[#2a190f] px-3 py-2 text-sm font-medium text-[#fdf8eb] placeholder-[#9c8970] border border-[#d4af37]/20 focus:border-[#d4af37] focus:outline-none"
                  />

                  <button
                    type="button"
                    onClick={() => updatePlayer(idx, { isBot: !p.isBot })}
                    aria-label={`Превключи ${p.name} между Човек и Бот`}
                    className={`inline-flex min-h-[44px] items-center gap-1 rounded-lg px-3 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      p.isBot
                        ? 'bg-[#334155] text-[#e2e8f0] hover:bg-[#475569]'
                        : 'bg-[#166534] text-[#ecfdf5] hover:bg-[#15803d]'
                    }`}
                  >
                    {p.isBot ? <Bot className="w-3.5 h-3.5" /> : <User className="w-3.5 h-3.5" />}
                    {p.isBot ? 'Бот' : 'Човек'}
                  </button>

                  {players.length > 2 && (
                    <button
                      type="button"
                      onClick={() => removePlayer(idx)}
                      aria-label={`Премахни ${p.name}`}
                      className="flex min-h-[44px] min-w-[40px] items-center justify-center rounded-lg text-[#c7a78e] hover:bg-red-950/60 hover:text-red-300 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              );
            })}

            {players.length < 6 && (
              <button
                type="button"
                onClick={addPlayer}
                className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#d4af37]/35 py-2.5 text-xs font-semibold text-[#ebd396] hover:bg-[#d4af37]/10 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Добави играч ({players.length}/6)
              </button>
            )}
          </div>

          {/* House Rules Toggles */}
          <div className="mt-4 space-y-1 border-t border-[#d4af37]/20 pt-3 text-xs">
            <label className="flex min-h-[44px] items-center justify-between gap-3 cursor-pointer">
              <span className="text-[#e7dcc5]">
                Поле #35: <strong className="text-[#fde68a]">{rules.useBibiAudi ? 'Аудито на Биби' : 'Такси за 10 души'}</strong>
              </span>
              <input
                type="checkbox"
                checked={rules.useBibiAudi}
                onChange={(e) => setRules((r) => ({ ...r, useBibiAudi: e.target.checked }))}
                className="h-5 w-5 accent-[#d4af37] cursor-pointer shrink-0"
              />
            </label>
            <label className="flex min-h-[44px] items-center justify-between gap-3 cursor-pointer">
              <span className="text-[#e7dcc5]">
                Каса на Паркинга на Сточна гара (глоби → джакпот)
              </span>
              <input
                type="checkbox"
                checked={rules.freeParkingJackpot}
                onChange={(e) =>
                  setRules((r) => ({ ...r, freeParkingJackpot: e.target.checked }))
                }
                className="h-5 w-5 accent-[#d4af37] cursor-pointer shrink-0"
              />
            </label>
          </div>

          {/* Primary Start CTA */}
          <div className="mt-4 flex flex-col gap-2.5">
            <button
              type="button"
              data-start="true"
              onClick={handleStart}
              className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#d4af37] px-5 py-3.5 font-display text-lg font-bold tracking-wider uppercase text-[#1c1206] shadow-[0_6px_18px_rgba(212,175,55,0.35)] hover:bg-[#e3c04f] active:scale-[0.99] transition-all cursor-pointer"
            >
              <Play className="w-5 h-5 fill-current" />
              Започни играта
            </button>

            {hasSavedGame && (
              <button
                type="button"
                onClick={onResumeSavedGame}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[#d4af37]/40 bg-[#143d2d] px-4 py-2.5 text-sm font-semibold text-[#f5f0e4] hover:bg-[#1a4f3b] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Продължи запазената партия
              </button>
            )}
          </div>
        </section>
      </div>

      {/* Flat borderless control hint in bottom safe margin */}
      <footer className="mx-auto mt-5 hidden sm:block w-full max-w-[1260px] text-center text-xs text-[#9cb8aa]">
        Enter / Space Започни или хвърли зарове · Клик на поле за Нотариален акт · P Пауза · M Звук
      </footer>
    </main>
  );
};
