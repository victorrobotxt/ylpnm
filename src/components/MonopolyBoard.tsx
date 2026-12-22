import React from 'react';
import { COLOR_GROUP_META, MAX_PANELS, MAX_TABLES } from '../game/data';
import { getBankSupply } from '../game/engine';
import { BoardTile, GameState } from '../game/types';
import { DiceTray } from './DiceTray';
import { CeilingPanelIcon, GlassTableIcon, TokenArt } from './TokenArt';

interface MonopolyBoardProps {
  state: GameState;
  diceRolling: boolean;
  zoomed?: boolean;
  onSelectTile: (tileId: number) => void;
  onOpenVaultTab: (tab: 'banknotes' | 'tokens' | 'chance' | 'community') => void;
}

type Side = 'bottom' | 'left' | 'top' | 'right' | 'corner';

function getGridPlacement(tileId: number): {
  col: number;
  row: number;
  side: Side;
} {
  // 1-indexed CSS grid (11x11)
  if (tileId === 0) return { col: 11, row: 11, side: 'corner' };
  if (tileId >= 1 && tileId <= 9) return { col: 11 - tileId, row: 11, side: 'bottom' };
  if (tileId === 10) return { col: 1, row: 11, side: 'corner' };
  if (tileId >= 11 && tileId <= 19) return { col: 1, row: 11 - (tileId - 10), side: 'left' };
  if (tileId === 20) return { col: 1, row: 1, side: 'corner' };
  if (tileId >= 21 && tileId <= 29) return { col: 1 + (tileId - 20), row: 1, side: 'top' };
  if (tileId === 30) return { col: 11, row: 1, side: 'corner' };
  return { col: 11, row: 1 + (tileId - 30), side: 'right' };
}

function getSpecialGlyph(tile: BoardTile): string {
  switch (tile.type) {
    case 'chance':
      return '?';
    case 'community':
      return '✉';
    case 'transport':
      if (tile.id === 5) return '🛞';
      if (tile.id === 15) return '🚆';
      if (tile.id === 25) return '🚗';
      return '🚕';
    case 'utility':
      return tile.id === 12 ? '🥃' : '🥪';
    case 'tax':
      return '💸';
    default:
      return '';
  }
}

export const MonopolyBoard: React.FC<MonopolyBoardProps> = ({
  state,
  diceRolling,
  zoomed = false,
  onSelectTile,
  onOpenVaultTab,
}) => {
  const currentPlayer = state.players[state.currentPlayerIndex];
  const supply = getBankSupply(state.ownership);

  const renderTile = (tile: BoardTile) => {
    const { col, row, side } = getGridPlacement(tile.id);
    const own = state.ownership[tile.id];
    const owner = own ? state.players.find((p) => p.id === own.ownerId) : null;
    const playersHere = state.players.filter((p) => !p.bankrupt && p.position === tile.id);
    const isCurrentPos = currentPlayer && !currentPlayer.bankrupt && currentPlayer.position === tile.id;
    const colorMeta = tile.colorGroup ? COLOR_GROUP_META[tile.colorGroup] : null;

    const isCorner = side === 'corner';
    const isHorizontalEdge = side === 'bottom' || side === 'top';

    const tileFlexDirection =
      side === 'bottom'
        ? 'flex-col'
        : side === 'top'
        ? 'flex-col-reverse'
        : side === 'left'
        ? 'flex-row-reverse'
        : side === 'right'
        ? 'flex-row'
        : 'flex-col';

    const colorStripSizeClass = isHorizontalEdge
      ? side === 'bottom'
        ? 'w-full h-[21%] shrink-0 border-b border-[#1c2620]'
        : 'w-full h-[21%] shrink-0 border-t border-[#1c2620]'
      : side === 'left'
      ? 'h-full w-[21%] shrink-0 border-l border-[#1c2620]'
      : 'h-full w-[21%] shrink-0 border-r border-[#1c2620]';

    return (
      <button
        key={tile.id}
        type="button"
        onClick={() => onSelectTile(tile.id)}
        aria-label={`${tile.name}${tile.price ? `, ${tile.price} лв.` : ''}`}
        style={{
          gridColumn: col,
          gridRow: row,
        }}
        className={`group relative flex ${tileFlexDirection} items-stretch overflow-hidden border-[0.5px] border-[#26332b] text-[#141d18] transition-colors focus-visible:z-30 focus-visible:outline-2 focus-visible:outline-[#d4af37] ${
          own?.mortgaged
            ? 'bg-[#cfd5cc]'
            : tile.type === 'chance'
            ? 'bg-[#f6ecd6]'
            : tile.type === 'community'
            ? 'bg-[#e1ecf2]'
            : tile.type === 'tax'
            ? 'bg-[#f5e3e0]'
            : 'bg-[#eef4ea]'
        } hover:bg-[#fcfef9] hover:z-20 cursor-pointer select-none ${
          isCurrentPos ? 'ring-2 ring-inset ring-[#d4af37] z-10' : ''
        }`}
      >
        {/* Color bar as a real flex child so text NEVER overlaps it */}
        {colorMeta && (
          <div
            className={`flex items-center justify-center gap-0.5 ${colorStripSizeClass}`}
            style={{ backgroundColor: colorMeta.hex }}
          >
            {own?.hasTable ? (
              <GlassTableIcon className="w-3 h-3 sm:w-3.5 sm:h-3.5 drop-shadow-sm" />
            ) : own && own.panels > 0 ? (
              <div
                className={`flex items-center justify-center gap-[1px] ${
                  isHorizontalEdge ? 'flex-row' : 'flex-col'
                }`}
              >
                {Array.from({ length: own.panels }).map((_, i) => (
                  <CeilingPanelIcon key={i} className="w-2 h-2 sm:w-2.5 sm:h-2.5" />
                ))}
              </div>
            ) : null}
          </div>
        )}

        {/* Owner indicator corner dot */}
        {owner && (
          <span
            title={`Собственик: ${owner.name}`}
            className="absolute z-10 w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full border border-white shadow-sm"
            style={{
              backgroundColor: owner.color,
              bottom: side === 'top' ? '24%' : '2px',
              right: side === 'left' ? '24%' : '2px',
            }}
          />
        )}

        {/* Corner Tile Layout */}
        {isCorner ? (
          <div className="flex h-full w-full flex-col items-center justify-between p-0.5 sm:p-1.5 text-center">
            {tile.id === 0 && (
              <>
                <span className="font-display text-[7px] sm:text-[10px] font-bold tracking-wider text-[#b91c1c] leading-none">
                  +200 лв.
                </span>
                <span className="font-display text-[8px] sm:text-[13px] font-bold leading-none text-[#141d18]">
                  15 СЕПТ.
                </span>
                <span className="text-[7px] sm:text-[9px] font-semibold text-[#1e6040] leading-none">
                  8а→17а
                </span>
              </>
            )}
            {tile.id === 10 && (
              <>
                <span className="hidden sm:inline font-display text-[9px] font-semibold uppercase tracking-wide text-[#4b5563]">
                  На посещение
                </span>
                <div className="my-auto rounded border border-[#7c2d12] bg-[#ea580c]/15 px-1 py-0.5 text-center">
                  <div className="font-display text-[8px] sm:text-[11px] font-bold leading-none text-[#9a3412]">
                    ЗАТВОР
                  </div>
                  <div className="hidden sm:block text-[8px] font-semibold text-[#7c2d12]">
                    Кикнат 56×
                  </div>
                </div>
                <span className="hidden sm:inline text-[8px] text-[#4b5563]">Софийски ц-н</span>
              </>
            )}
            {tile.id === 20 && (
              <>
                <span className="hidden sm:inline font-display text-[9px] font-bold uppercase text-[#1e6040]">
                  Безплатен
                </span>
                <span className="my-auto font-display text-[8px] sm:text-[12px] font-bold leading-tight text-[#141d18]">
                  СТОЧНА ГАРА
                </span>
                <span className="text-[7px] sm:text-[9px] font-mono-num font-bold text-[#9a3412] leading-none">
                  {state.rules.freeParkingJackpot && state.freeParkingPot > 0
                    ? `${state.freeParkingPot}лв`
                    : 'Паркинг'}
                </span>
              </>
            )}
            {tile.id === 30 && (
              <>
                <span className="hidden sm:inline font-display text-[9px] font-bold uppercase text-[#b91c1c]">
                  Отиди в затвора
                </span>
                <span className="my-auto font-display text-[7.5px] sm:text-[11px] font-bold leading-tight text-[#7f1d1d]">
                  ДИРЕКТОРЪТ
                </span>
                <span className="hidden sm:inline text-[8px] font-semibold text-[#4b5563]">
                  Антоан Тонев
                </span>
              </>
            )}
          </div>
        ) : (
          /* Standard Edge Tile Body */
          <div className="flex flex-1 min-h-0 min-w-0 flex-col items-center justify-between p-0.5 sm:p-1 text-center leading-tight">
            <span
              className={`w-full break-words font-semibold tracking-[-0.02em] text-[#141d18] ${
                zoomed
                  ? 'text-[8.5px] leading-[1.1] line-clamp-3'
                  : 'hidden sm:line-clamp-3 sm:block sm:text-[8.5px] lg:text-[9px] leading-[1.12]'
              }`}
            >
              {tile.shortName}
            </span>

            {!colorMeta && (
              <span
                className={`my-auto leading-none ${
                  tile.type === 'chance'
                    ? 'font-display text-sm sm:text-xl font-bold text-[#c2410c]'
                    : tile.type === 'community'
                    ? 'text-xs sm:text-base text-[#1d4ed8]'
                    : 'text-[11px] sm:text-sm'
                }`}
                aria-hidden="true"
              >
                {getSpecialGlyph(tile)}
              </span>
            )}

            {tile.price ? (
              <span
                className={`font-mono-num font-bold text-[#27382e] leading-none ${
                  zoomed
                    ? 'text-[8.5px]'
                    : 'my-auto sm:my-0 text-[7px] sm:text-[8.5px]'
                }`}
              >
                {own?.mortgaged ? 'ИП.' : `${tile.price}${zoomed ? ' лв.' : ''}`}
                {!zoomed && <span className="hidden sm:inline"> лв.</span>}
              </span>
            ) : tile.taxAmount ? (
              <span className="font-mono-num text-[7px] sm:text-[8.5px] font-bold text-[#b91c1c] leading-none">
                -{tile.taxAmount}
                <span className={zoomed ? 'inline' : 'hidden sm:inline'}> лв.</span>
              </span>
            ) : (
              <span
                className={`text-[7px] sm:text-[8px] font-semibold uppercase tracking-wide text-[#475569] ${
                  zoomed ? 'block' : 'hidden sm:block'
                }`}
              >
                Карта
              </span>
            )}
          </div>
        )}

        {/* Players standing on this tile */}
        {playersHere.length > 0 && (
          <div className="pointer-events-none absolute inset-0 z-20 flex flex-wrap items-center justify-center gap-0.5 p-0.5">
            {playersHere.map((p) => {
              const isActive = currentPlayer?.id === p.id;
              return (
                <div
                  key={p.id}
                  className={`rounded-full p-[1.5px] shadow-[0_2px_6px_rgba(0,0,0,0.45)] transition-transform ${
                    isActive ? 'animate-token-hop ring-2 ring-[#facc15] scale-110 z-30' : ''
                  }`}
                  style={{ backgroundColor: p.color }}
                >
                  <TokenArt
                    token={p.token}
                    className={
                      playersHere.length > 2
                        ? 'w-3.5 h-3.5 sm:w-5 sm:h-5'
                        : zoomed
                        ? 'w-6 h-6'
                        : 'w-4 h-4 sm:w-6 sm:h-6 lg:w-7 lg:h-7'
                    }
                  />
                </div>
              );
            })}
          </div>
        )}
      </button>
    );
  };

  return (
    <div
      data-testid="monopoly-board"
      className={`mahogany-frame relative aspect-square rounded-xl p-1.5 sm:p-2.5 ${
        zoomed
          ? 'w-[640px] shrink-0'
          : 'w-full max-w-[min(calc(100vw-16px),520px)] lg:max-w-[min(calc(100vh-20px),calc(100vw-388px),880px)]'
      }`}
    >
      <div
        className="board-parchment relative grid h-full w-full overflow-hidden rounded-md border-2 border-[#1b241f]"
        style={{
          gridTemplateColumns: '1.52fr repeat(9, 1fr) 1.52fr',
          gridTemplateRows: '1.52fr repeat(9, 1fr) 1.52fr',
        }}
      >
        {/* All 40 perimeter tiles */}
        {state.tiles.map(renderTile)}

        {/* Board Center Showcase (9x9 interior) */}
        <div
          className="relative flex flex-col items-center justify-between overflow-hidden border border-[#26332b] p-2 sm:p-5"
          style={{
            gridColumn: '2 / 11',
            gridRow: '2 / 11',
            background:
              'radial-gradient(circle at 50% 45%, #edf5e8 0%, #dce8d6 68%, #cfe0c8 100%)',
          }}
        >
          {/* Decorative inner brass border */}
          <div className="pointer-events-none absolute inset-1.5 sm:inset-2.5 rounded border border-[#1f3b2e]/15" />

          {/* Top row inside center: Roditelska Sreshta Deck + Bank Supply */}
          <div className="relative z-10 flex w-full items-start justify-between gap-1.5">
            <button
              type="button"
              onClick={() => onOpenVaultTab('community')}
              aria-label="Прегледай тестето Родителска среща (16 карти)"
              className="group flex flex-col items-start rounded-md sm:rounded-lg border-[1.5px] sm:border-2 border-[#1d4ed8] bg-[#eff6ff] px-1.5 py-1 sm:px-2.5 sm:py-2 text-left shadow-sm transition-transform hover:-translate-y-0.5 cursor-pointer"
            >
              <span className="font-display text-[8.5px] sm:text-xs font-bold tracking-wider text-[#1e3a8a] leading-none">
                РОДИТЕЛСКА
              </span>
              <span className="hidden sm:inline text-[10px] text-[#3b5998] mt-0.5">
                16 карти · Преглед
              </span>
            </button>

            <div className="hidden sm:flex flex-col items-end text-right text-[#1e3328]">
              <div className="flex items-center gap-2 text-xs font-semibold">
                <span className="inline-flex items-center gap-1 font-mono-num">
                  <CeilingPanelIcon className="w-3.5 h-3.5" />
                  {supply.panelsRemaining}/{MAX_PANELS} пана
                </span>
                <span aria-hidden="true" className="opacity-40">
                  ·
                </span>
                <span className="inline-flex items-center gap-1 font-mono-num">
                  <GlassTableIcon className="w-4 h-4" />
                  {supply.tablesRemaining}/{MAX_TABLES} маси
                </span>
              </div>
              {state.rules.freeParkingJackpot && (
                <div className="mt-0.5 text-[11px] text-[#7c2d12] font-mono-num">
                  Каса Сточна гара: {state.freeParkingPot} лв.
                </div>
              )}
            </div>

            {/* Compact mobile supply pill */}
            <div className="flex sm:hidden items-center gap-1.5 text-[9px] font-mono-num font-bold text-[#1e3328]">
              <span className="inline-flex items-center gap-0.5">
                <CeilingPanelIcon className="w-2.5 h-2.5" />
                {supply.panelsRemaining}
              </span>
              <span className="inline-flex items-center gap-0.5">
                <GlassTableIcon className="w-3 h-3" />
                {supply.tablesRemaining}
              </span>
            </div>
          </div>

          {/* Center Emblem + Dice Tray */}
          <div className="relative z-10 flex flex-col items-center justify-center gap-1.5 sm:gap-4 my-auto text-center">
            <div className="relative -rotate-2 sm:-rotate-3 rounded-md border-2 sm:border-[3px] border-[#1c2420] bg-[#c52222] px-3 py-1 sm:px-8 sm:py-3 shadow-[0_6px_16px_rgba(0,0,0,0.22)]">
              <div className="font-display text-base sm:text-4xl lg:text-[42px] font-bold leading-none tracking-[0.06em] text-[#fdfbf5] drop-shadow-[0_2px_0_rgba(0,0,0,0.4)]">
                МОНОПОЛИ 17а
              </div>
              <div className="mt-0.5 sm:mt-1 flex items-center justify-center gap-1.5 text-[8px] sm:text-xs font-semibold tracking-[0.16em] uppercase text-[#fde68a]">
                <span>СМГ 12а</span>
                <span aria-hidden="true">·</span>
                <span>17а Лева</span>
              </div>
            </div>

            {/* Active Turn & Dice Readout */}
            <div className="flex flex-col items-center gap-1 sm:gap-2 rounded-lg sm:rounded-xl border border-[#1f3b2e]/20 bg-white/80 px-2.5 py-1.5 sm:px-4 sm:py-2.5 shadow-sm">
              <div className="flex items-center gap-1.5 text-[10px] sm:text-sm font-bold text-[#14241c]">
                <TokenArt token={currentPlayer.token} className="w-4 h-4 sm:w-6 sm:h-6" />
                <span className="max-w-[96px] sm:max-w-none truncate">{currentPlayer.name}</span>
                <span aria-hidden="true" className="text-[#64748b]">
                  ·
                </span>
                <span className="font-mono-num text-[#15803d]">{currentPlayer.grade}а</span>
              </div>
              <DiceTray dice={state.lastDice} rolling={diceRolling} compact />
            </div>
          </div>

          {/* Bottom row inside center: Hint + Shkolo Deck */}
          <div className="relative z-10 flex w-full items-end justify-between gap-2">
            <div className="hidden sm:block max-w-[190px] text-[11px] leading-snug text-[#2f4539]">
              Кликни върху всяко поле на дъската, за да отвориш нотариалния акт, строежа или ипотеката.
            </div>

            <button
              type="button"
              onClick={() => onOpenVaultTab('chance')}
              aria-label="Прегледай тестето Школо (16 карти)"
              className="group ml-auto flex flex-col items-end rounded-md sm:rounded-lg border-[1.5px] sm:border-2 border-[#c2410c] bg-[#fff7ed] px-1.5 py-1 sm:px-2.5 sm:py-2 text-right shadow-sm transition-transform hover:-translate-y-0.5 cursor-pointer"
            >
              <span className="font-display text-[8.5px] sm:text-xs font-bold tracking-wider text-[#9a3412] leading-none">
                ШКОЛО
              </span>
              <span className="hidden sm:inline text-[10px] text-[#c2410c] mt-0.5">
                16 карти · Преглед
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
