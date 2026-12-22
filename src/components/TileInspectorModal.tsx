import React from 'react';
import { COLOR_GROUP_META } from '../game/data';
import {
  canBuildOnTile,
  canMortgageTile,
  canSellOnTile,
  getUnmortgageCost,
  ownsFullColorGroup,
} from '../game/engine';
import { GameState } from '../game/types';
import { CeilingPanelIcon, GlassTableIcon, TokenArt } from './TokenArt';
import { X, Hammer, ArrowDownCircle, Landmark } from 'lucide-react';

interface TileInspectorModalProps {
  state: GameState;
  tileId: number;
  onClose: () => void;
  onBuild: (tileId: number) => void;
  onSell: (tileId: number) => void;
  onMortgage: (tileId: number) => void;
  onUnmortgage: (tileId: number) => void;
}

export const TileInspectorModal: React.FC<TileInspectorModalProps> = ({
  state,
  tileId,
  onClose,
  onBuild,
  onSell,
  onMortgage,
  onUnmortgage,
}) => {
  const tile = state.tiles[tileId];
  if (!tile) return null;

  const own = state.ownership[tileId];
  const owner = own ? state.players.find((p) => p.id === own.ownerId) : null;
  const activePlayer = state.players[state.currentPlayerIndex];
  const isOwnedByActiveHuman =
    own && activePlayer && !activePlayer.isBot && own.ownerId === activePlayer.id;

  const colorMeta = tile.colorGroup ? COLOR_GROUP_META[tile.colorGroup] : null;
  const buildCheck = isOwnedByActiveHuman
    ? canBuildOnTile(state, activePlayer.id, tileId)
    : { allowed: false };
  const sellCheck = isOwnedByActiveHuman
    ? canSellOnTile(state, activePlayer.id, tileId)
    : { allowed: false };
  const canMort = isOwnedByActiveHuman ? canMortgageTile(state, activePlayer.id, tileId) : false;
  const unmortCost = getUnmortgageCost(tile);
  const canUnmort = Boolean(
    isOwnedByActiveHuman && own?.mortgaged && activePlayer.money >= unmortCost
  );

  const hasMonopoly =
    owner && tile.colorGroup ? ownsFullColorGroup(state.ownership, owner.id, tile) : false;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Нотариален акт: ${tile.name}`}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 sm:p-4"
      onClick={onClose}
    >
      <div
        className="animate-card-reveal relative flex max-h-[88dvh] w-full max-w-md flex-col overflow-hidden rounded-t-2xl sm:rounded-xl border-2 border-[#1f2923] bg-[#faf8f0] text-[#17211c] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Classic Title Deed Header */}
        <div
          className="relative shrink-0 px-5 py-4 text-center border-b-2 border-[#1f2923]"
          style={{
            backgroundColor: colorMeta
              ? colorMeta.hex
              : tile.type === 'transport'
              ? '#1e293b'
              : tile.type === 'utility'
              ? '#0f766e'
              : '#143d2d',
            color: colorMeta ? colorMeta.textHex : '#fdfbf5',
          }}
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Затвори нотариалния акт"
            className="absolute top-2.5 right-2.5 flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg bg-black/20 text-current hover:bg-black/35 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="text-[11px] font-semibold uppercase tracking-[0.18em] opacity-85">
            {colorMeta
              ? `Нотариален акт · ${colorMeta.nameBg} · #${tile.id}`
              : `Поле #${tile.id}`}
          </div>
          <h2 className="mt-1 px-8 font-display text-2xl font-bold leading-tight">
            {tile.name}
          </h2>
        </div>

        <div className="overflow-y-auto p-5 pb-safe space-y-4">
          {/* Lore description */}
          <p className="font-editorial text-base italic leading-relaxed text-[#2c3b33] text-center">
            {tile.description}
          </p>

          {/* Owner bar */}
          {(tile.price ?? 0) > 0 && (
            <div className="flex items-center justify-between border-y border-[#d6d1c0] py-2.5 text-sm">
              <span className="text-[#516058]">
                Цена: <strong className="font-mono-num text-[#17211c]">{tile.price} лв.</strong>
              </span>
              {owner ? (
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <TokenArt token={owner.token} className="w-5 h-5" />
                  <span>{owner.name}</span>
                  {own?.mortgaged && <span className="text-red-700 font-bold">(Ипотекиран)</span>}
                </span>
              ) : (
                <span className="font-semibold text-[#15803d]">Свободен имот</span>
              )}
            </div>
          )}

          {/* Property Rent Schedule */}
          {tile.type === 'property' && tile.rents && (
            <div className="space-y-1.5 text-sm">
              <div className="flex items-center justify-between">
                <span>Базов наем</span>
                <span className="font-mono-num font-bold">{tile.rents[0]} лв.</span>
              </div>
              <div className="flex items-center justify-between text-[#15803d]">
                <span>С пълен цвят (монопол)</span>
                <span className="font-mono-num font-bold">
                  {tile.rents[0] * 2} лв.{hasMonopoly ? ' ✓' : ''}
                </span>
              </div>
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className={`flex items-center justify-between rounded px-2 py-0.5 ${
                    own && !own.hasTable && own.panels === n
                      ? 'bg-[#e7f3e8] font-bold text-[#14532d]'
                      : ''
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <CeilingPanelIcon className="w-3.5 h-3.5" />
                    С {n} {n === 1 ? 'таванно пано' : 'таванни пана'}
                  </span>
                  <span className="font-mono-num font-bold">{tile.rents![n]} лв.</span>
                </div>
              ))}
              <div
                className={`flex items-center justify-between rounded px-2 py-1 ${
                  own?.hasTable ? 'bg-[#e0f2fe] font-bold text-[#0c4a6e]' : ''
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <GlassTableIcon className="w-4 h-4" />
                  Със Стъклена маса (макс)
                </span>
                <span className="font-mono-num font-bold">{tile.rents[5]} лв.</span>
              </div>
              <div className="flex items-center justify-between border-t border-[#d6d1c0] pt-2 text-xs text-[#516058]">
                <span>Цена за 1 Таванно пано / Стъклена маса</span>
                <span className="font-mono-num font-bold text-[#17211c]">{tile.houseCost} лв.</span>
              </div>
              <div className="flex items-center justify-between text-xs text-[#516058]">
                <span>Ипотечна стойност (откуп +10%)</span>
                <span className="font-mono-num font-bold text-[#17211c]">
                  {tile.mortgage} лв. / {unmortCost} лв.
                </span>
              </div>
            </div>
          )}

          {/* Transport Rent Schedule */}
          {tile.type === 'transport' && (
            <div className="space-y-1.5 text-sm">
              {[
                [1, 25],
                [2, 50],
                [3, 100],
                [4, 200],
              ].map(([count, rent]) => (
                <div key={count} className="flex items-center justify-between">
                  <span>При {count} притежавани транспорта</span>
                  <span className="font-mono-num font-bold">{rent} лв.</span>
                </div>
              ))}
              <div className="flex items-center justify-between border-t border-[#d6d1c0] pt-2 text-xs text-[#516058]">
                <span>Ипотечна стойност</span>
                <span className="font-mono-num font-bold text-[#17211c]">{tile.mortgage} лв.</span>
              </div>
            </div>
          )}

          {/* Utility Rent Schedule */}
          {tile.type === 'utility' && (
            <div className="space-y-1.5 text-sm">
              <div className="flex items-center justify-between">
                <span>При 1 комунална услуга</span>
                <span className="font-mono-num font-bold">4× сбора на заровете</span>
              </div>
              <div className="flex items-center justify-between">
                <span>При двете (Alcohol & Tabakoff + Лафката)</span>
                <span className="font-mono-num font-bold">10× сбора на заровете</span>
              </div>
              <div className="flex items-center justify-between border-t border-[#d6d1c0] pt-2 text-xs text-[#516058]">
                <span>Ипотечна стойност</span>
                <span className="font-mono-num font-bold text-[#17211c]">{tile.mortgage} лв.</span>
              </div>
            </div>
          )}

          {/* Live Management Controls for Active Human Owner */}
          {isOwnedByActiveHuman && (
            <div className="space-y-2 border-t border-[#d6d1c0] pt-3">
              {tile.type === 'property' && (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={!buildCheck.allowed}
                    onClick={() => onBuild(tileId)}
                    title={buildCheck.reason}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-[#15803d] px-3 py-2 text-xs font-bold text-white hover:bg-[#166534] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <Hammer className="w-3.5 h-3.5" />
                    {own?.panels === 4 ? 'Стъклена маса' : '+ Таванно пано'}
                  </button>
                  <button
                    type="button"
                    disabled={!sellCheck.allowed}
                    onClick={() => onSell(tileId)}
                    title={sellCheck.reason}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[#b45309] bg-[#fffbeb] px-3 py-2 text-xs font-bold text-[#92400e] hover:bg-[#fef3c7] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <ArrowDownCircle className="w-3.5 h-3.5" />
                    Продай строеж
                  </button>
                </div>
              )}

              {!own?.mortgaged ? (
                <button
                  type="button"
                  disabled={!canMort}
                  onClick={() => onMortgage(tileId)}
                  className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg border border-[#991b1b] bg-[#fef2f2] px-3 py-2 text-xs font-bold text-[#991b1b] hover:bg-[#fee2e2] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <Landmark className="w-3.5 h-3.5" />
                  Ипотекирай (+{tile.mortgage} лв.)
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!canUnmort}
                  onClick={() => onUnmortgage(tileId)}
                  className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg bg-[#1d4ed8] px-3 py-2 text-xs font-bold text-white hover:bg-[#1e40af] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <Landmark className="w-3.5 h-3.5" />
                  Откупи ипотеката (-{unmortCost} лв.)
                </button>
              )}

              {!buildCheck.allowed && tile.type === 'property' && buildCheck.reason && (
                <p className="text-[11px] text-center text-[#64748b]">{buildCheck.reason}</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
