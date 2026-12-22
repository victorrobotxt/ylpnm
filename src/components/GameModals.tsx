import React, { useState } from 'react';
import { COLOR_GROUP_META } from '../game/data';
import {
  calculatePlayerNetWorth,
  evaluateBotTrade,
} from '../game/engine';
import { GameCard, GameState, TradeOffer } from '../game/types';
import { TokenArt } from './TokenArt';
import { X, Gavel, ArrowLeftRight, Crown, Play, RotateCcw, Home } from 'lucide-react';

interface CardRevealModalProps {
  card: GameCard;
  playerName: string;
  onAccept: () => void;
}

export const CardRevealModal: React.FC<CardRevealModalProps> = ({
  card,
  playerName,
  onAccept,
}) => {
  const isChance = card.deck === 'chance';
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isChance ? 'Карта Школо' : 'Карта Родителска среща'}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 sm:p-4"
    >
      <div
        className={`animate-card-reveal w-full max-w-md overflow-hidden rounded-t-2xl sm:rounded-2xl border-[3px] shadow-2xl ${
          isChance
            ? 'border-[#c2410c] bg-[#fff7ed] text-[#2a1204]'
            : 'border-[#1d4ed8] bg-[#eff6ff] text-[#0f1f3d]'
        }`}
      >
        <div
          className={`px-5 py-3 text-center font-display text-sm font-bold uppercase tracking-[0.2em] text-white ${
            isChance ? 'bg-[#c2410c]' : 'bg-[#1d4ed8]'
          }`}
        >
          {isChance ? `Школо · Карта #${card.index}` : `Родителска среща · Карта #${card.index}`}
        </div>

        <div className="p-6 text-center space-y-4">
          <div className="text-xs font-semibold opacity-75">За: {playerName}</div>

          {card.image && (
            <div className="mx-auto h-36 w-36 overflow-hidden rounded-xl border-2 border-[#b8860b] shadow-md">
              <img
                src={card.image}
                alt="Г-н Стойчо Стоев"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
          )}

          <h2 className="font-display text-2xl font-bold leading-snug">{card.title}</h2>
          <p className="text-sm leading-relaxed opacity-90">{card.body}</p>

          <button
            type="button"
            onClick={onAccept}
            autoFocus
            className={`mt-2 w-full rounded-xl px-5 py-3 font-display text-base font-bold uppercase tracking-wider text-white shadow-md transition-colors cursor-pointer ${
              isChance
                ? 'bg-[#c2410c] hover:bg-[#9a3412]'
                : 'bg-[#1d4ed8] hover:bg-[#1e40af]'
            }`}
          >
            Приеми картата
          </button>
        </div>
      </div>
    </div>
  );
};

interface AuctionModalProps {
  state: GameState;
  onBid: (bidderId: string, amount: number) => void;
  onPass: (bidderId: string) => void;
}

export const AuctionModal: React.FC<AuctionModalProps> = ({ state, onBid, onPass }) => {
  const auction = state.auction;
  if (!auction) return null;

  const tile = state.tiles[auction.tileId];
  const colorMeta = tile.colorGroup ? COLOR_GROUP_META[tile.colorGroup] : null;
  const currentBidderId = auction.activeBidderIds[auction.currentBidderIndex];
  const currentBidder = state.players.find((p) => p.id === currentBidderId)!;
  const highestBidder = auction.highestBidderId
    ? state.players.find((p) => p.id === auction.highestBidderId)
    : null;
  const minNextBid = Math.max(10, auction.highestBid + 10);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Търг за ${tile.name}`}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 sm:p-4"
    >
      <div className="animate-card-reveal mahogany-frame w-full max-w-md overflow-hidden rounded-t-2xl sm:rounded-2xl pb-safe text-[#f5f0e4]">
        <div
          className="px-5 py-3.5 text-center"
          style={{
            backgroundColor: colorMeta ? colorMeta.hex : '#1f2937',
            color: colorMeta ? colorMeta.textHex : '#ffffff',
          }}
        >
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest opacity-85">
            <Gavel className="w-3.5 h-3.5" /> Търг
          </div>
          <h2 className="mt-0.5 font-display text-2xl font-bold">{tile.name}</h2>
          <div className="text-xs opacity-85 font-mono-num">Пазарна цена: {tile.price} лв.</div>
        </div>

        <div className="p-5 space-y-4">
          <div className="rounded-xl bg-[#122b21]/80 p-3.5 text-center border border-[#d4af37]/25">
            <div className="text-xs text-[#b8d4c4]">Текуща най-висока оферта</div>
            <div className="mt-1 font-mono-num text-3xl font-bold text-[#fde68a]">
              {auction.highestBid} лв.
            </div>
            <div className="mt-0.5 text-xs text-[#d6e5dc]">
              {highestBidder ? `Води: ${highestBidder.name}` : 'Все още няма оферта'}
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg bg-[#160c07]/70 px-3 py-2.5 text-sm">
            <span className="inline-flex items-center gap-2 font-semibold">
              <TokenArt token={currentBidder.token} className="w-6 h-6" />
              На ред: {currentBidder.name}
            </span>
            <span className="font-mono-num text-xs text-[#fde68a]">
              Баланс: {currentBidder.money} лв.
            </span>
          </div>

          {!currentBidder.isBot ? (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={currentBidder.money < minNextBid}
                  onClick={() => onBid(currentBidder.id, minNextBid)}
                  className="rounded-xl bg-[#d4af37] px-4 py-2.5 font-display text-sm font-bold uppercase text-[#1c1206] hover:bg-[#e3c04f] disabled:opacity-40 cursor-pointer"
                >
                  Заложи {minNextBid} лв.
                </button>
                <button
                  type="button"
                  disabled={currentBidder.money < minNextBid + 40}
                  onClick={() => onBid(currentBidder.id, minNextBid + 40)}
                  className="rounded-xl bg-[#166534] px-4 py-2.5 font-display text-sm font-bold uppercase text-white hover:bg-[#15803d] disabled:opacity-40 cursor-pointer"
                >
                  Заложи {minNextBid + 40} лв.
                </button>
              </div>
              <button
                type="button"
                onClick={() => onPass(currentBidder.id)}
                className="w-full rounded-xl border border-[#d4af37]/30 bg-white/5 py-2.5 text-xs font-semibold text-[#e7dcc5] hover:bg-white/10 cursor-pointer"
              >
                Пас (откажи се от търга)
              </button>
            </div>
          ) : (
            <p className="text-center text-xs text-[#d4c4a8]">
              {currentBidder.name} обмисля оферта…
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

interface TradeModalProps {
  state: GameState;
  fromPlayerId: string;
  onClose: () => void;
  onExecuteTrade: (offer: TradeOffer) => void;
}

export const TradeModal: React.FC<TradeModalProps> = ({
  state,
  fromPlayerId,
  onClose,
  onExecuteTrade,
}) => {
  const fromPlayer = state.players.find((p) => p.id === fromPlayerId)!;
  const partners = state.players.filter((p) => p.id !== fromPlayerId && !p.bankrupt);
  const [targetId, setTargetId] = useState<string>(partners[0]?.id ?? '');
  const [offerCash, setOfferCash] = useState<number>(0);
  const [requestCash, setRequestCash] = useState<number>(0);
  const [offerTiles, setOfferTiles] = useState<number[]>([]);
  const [requestTiles, setRequestTiles] = useState<number[]>([]);
  const [feedback, setFeedback] = useState<string>('');

  const targetPlayer = partners.find((p) => p.id === targetId);

  const tradeableTiles = (ownerId: string) =>
    Object.entries(state.ownership)
      .filter(([, own]) => own.ownerId === ownerId)
      .map(([idStr]) => state.tiles[Number(idStr)])
      .filter((tile) => {
        if (!tile) return false;
        if (tile.colorGroup) {
          const groupIds = COLOR_GROUP_META[tile.colorGroup].tileIds;
          if (groupIds.some((id) => (state.ownership[id]?.panels ?? 0) > 0 || state.ownership[id]?.hasTable)) {
            return false;
          }
        }
        return true;
      });

  const myTiles = tradeableTiles(fromPlayerId);
  const partnerTiles = targetPlayer ? tradeableTiles(targetPlayer.id) : [];

  const toggleId = (list: number[], setList: (v: number[]) => void, id: number) => {
    setList(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
    setFeedback('');
  };

  const handleSubmit = () => {
    if (!targetPlayer) return;
    const offer: TradeOffer = {
      fromPlayerId,
      toPlayerId: targetPlayer.id,
      offerCash: Math.max(0, Math.min(fromPlayer.money, Math.floor(offerCash))),
      requestCash: Math.max(0, Math.min(targetPlayer.money, Math.floor(requestCash))),
      offerTileIds: offerTiles,
      requestTileIds: requestTiles,
      offerJailCards: 0,
      requestJailCards: 0,
    };
    const isEmpty =
      offer.offerCash === 0 &&
      offer.requestCash === 0 &&
      offer.offerTileIds.length === 0 &&
      offer.requestTileIds.length === 0;
    if (isEmpty) {
      setFeedback('Избери поне един имот или сума за сделката.');
      return;
    }
    if (targetPlayer.isBot) {
      const accepted = evaluateBotTrade(state, offer);
      if (!accepted) {
        setFeedback(`${targetPlayer.name} отказа офертата — предложи повече или по-равностойна размяна.`);
        return;
      }
    }
    onExecuteTrade(offer);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Сделка между играчи"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 sm:p-4"
      onClick={onClose}
    >
      <div
        className="animate-card-reveal mahogany-frame flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl sm:rounded-2xl pb-safe text-[#f5f0e4]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#d4af37]/25 px-5 py-4">
          <div className="flex items-center gap-2">
            <ArrowLeftRight className="w-5 h-5 text-[#fde68a]" />
            <h2 className="font-display text-xl font-bold">Размяна на имоти и пари</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Затвори сделката"
            className="rounded-lg bg-white/10 p-1.5 hover:bg-white/20 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div className="flex items-center gap-3 text-sm">
            <label htmlFor="trade-partner" className="text-[#d4c4a8]">
              Сделка с:
            </label>
            <select
              id="trade-partner"
              value={targetId}
              onChange={(e) => {
                setTargetId(e.target.value);
                setRequestTiles([]);
                setFeedback('');
              }}
              className="rounded-lg bg-[#2a190f] px-3 py-1.5 text-sm font-semibold text-[#fdf8eb] border border-[#d4af37]/30"
            >
              {partners.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.money} лв.)
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* You Give */}
            <div className="rounded-xl border border-[#d4af37]/20 bg-[#122b21]/60 p-3.5 space-y-3">
              <div className="font-semibold text-sm text-[#fde68a]">
                Ти даваш ({fromPlayer.name})
              </div>
              <label className="block text-xs text-[#d6e5dc]">
                Пари (макс {fromPlayer.money} лв.):
                <input
                  type="number"
                  min={0}
                  max={fromPlayer.money}
                  step={10}
                  value={offerCash}
                  onChange={(e) => setOfferCash(Number(e.target.value))}
                  className="mt-1 w-full rounded bg-[#0c1f17] px-2.5 py-1.5 font-mono-num text-sm text-white border border-[#d4af37]/25"
                />
              </label>
              <div className="space-y-1 max-h-40 overflow-y-auto">
                {myTiles.length === 0 ? (
                  <p className="text-xs text-[#9cb8aa]">Нямаш имоти за размяна.</p>
                ) : (
                  myTiles.map((t) => (
                    <label key={t.id} className="flex items-center gap-2 text-xs cursor-pointer py-0.5">
                      <input
                        type="checkbox"
                        checked={offerTiles.includes(t.id)}
                        onChange={() => toggleId(offerTiles, setOfferTiles, t.id)}
                        className="accent-[#d4af37]"
                      />
                      <span className="truncate">{t.shortName}</span>
                    </label>
                  ))
                )}
              </div>
            </div>

            {/* You Receive */}
            <div className="rounded-xl border border-[#d4af37]/20 bg-[#122b21]/60 p-3.5 space-y-3">
              <div className="font-semibold text-sm text-[#86efac]">
                Ти получаваш ({targetPlayer?.name ?? '—'})
              </div>
              <label className="block text-xs text-[#d6e5dc]">
                Пари (макс {targetPlayer?.money ?? 0} лв.):
                <input
                  type="number"
                  min={0}
                  max={targetPlayer?.money ?? 0}
                  step={10}
                  value={requestCash}
                  onChange={(e) => setRequestCash(Number(e.target.value))}
                  className="mt-1 w-full rounded bg-[#0c1f17] px-2.5 py-1.5 font-mono-num text-sm text-white border border-[#d4af37]/25"
                />
              </label>
              <div className="space-y-1 max-h-40 overflow-y-auto">
                {partnerTiles.length === 0 ? (
                  <p className="text-xs text-[#9cb8aa]">Партньорът няма имоти за размяна.</p>
                ) : (
                  partnerTiles.map((t) => (
                    <label key={t.id} className="flex items-center gap-2 text-xs cursor-pointer py-0.5">
                      <input
                        type="checkbox"
                        checked={requestTiles.includes(t.id)}
                        onChange={() => toggleId(requestTiles, setRequestTiles, t.id)}
                        className="accent-[#d4af37]"
                      />
                      <span className="truncate">{t.shortName}</span>
                    </label>
                  ))
                )}
              </div>
            </div>
          </div>

          {feedback && <p className="text-xs font-semibold text-amber-300 text-center">{feedback}</p>}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-white/20 px-4 py-2 text-xs font-semibold hover:bg-white/10 cursor-pointer"
            >
              Отказ
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              className="rounded-lg bg-[#d4af37] px-5 py-2 font-display text-sm font-bold uppercase text-[#1c1206] hover:bg-[#e3c04f] cursor-pointer"
            >
              Предложи сделката
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface PauseModalProps {
  turnNumber: number;
  activePlayerName: string;
  onResume: () => void;
  onRestart: () => void;
  onReturnToTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  turnNumber,
  activePlayerName,
  onResume,
  onRestart,
  onReturnToTitle,
}) => (
  <div
    role="dialog"
    aria-modal="true"
    aria-label="Играта е на пауза"
    className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
  >
    <div className="animate-card-reveal mahogany-frame w-full max-w-sm rounded-2xl p-6 text-center text-[#f5f0e4] space-y-5">
      <div>
        <h2 className="font-display text-3xl font-bold tracking-wide text-[#fdf8eb]">Пауза</h2>
        <p className="mt-1 text-xs text-[#d4c4a8]">
          Ход #{turnNumber} · На ред: {activePlayerName}
        </p>
      </div>

      <div className="flex flex-col gap-2.5">
        <button
          type="button"
          onClick={onResume}
          autoFocus
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#d4af37] px-4 py-3 font-display text-base font-bold uppercase text-[#1c1206] hover:bg-[#e3c04f] cursor-pointer"
        >
          <Play className="w-4 h-4 fill-current" />
          Продължи
        </button>
        <button
          type="button"
          onClick={onRestart}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#d4af37]/35 bg-[#122b21] px-4 py-2.5 text-sm font-semibold hover:bg-[#193b2e] cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          Нова партия
        </button>
        <button
          type="button"
          onClick={onReturnToTitle}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold hover:bg-white/10 cursor-pointer"
        >
          <Home className="w-4 h-4" />
          Към началния екран
        </button>
      </div>
    </div>
  </div>
);

interface VictoryModalProps {
  state: GameState;
  onPlayAgain: () => void;
  onReturnToTitle: () => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  state,
  onPlayAgain,
  onReturnToTitle,
}) => {
  const winner = state.players.find((p) => p.id === state.winnerId) ?? state.players[0];
  const ownedCount = Object.values(state.ownership).filter((o) => o.ownerId === winner.id).length;
  const netWorth = calculatePlayerNetWorth(state, winner.id);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Победа в Монополи 17а"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
    >
      <div className="animate-card-reveal mahogany-frame w-full max-w-md rounded-2xl p-6 text-center text-[#f5f0e4] space-y-5">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#d4af37]/20 border-2 border-[#d4af37]">
          <Crown className="w-9 h-9 text-[#fde68a]" />
        </div>

        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.2em] text-[#fde68a]">
            Абсолютен монополист на 17а
          </div>
          <h2 className="mt-1 font-display text-3xl font-bold">{winner.name}</h2>
          <p className="mt-1 font-editorial italic text-base text-[#d4c4a8]">
            „Всички деца са прекрасни!“ — ти завърши {winner.grade}а клас като господар на СМГ и Св. Киприян 60!
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#122b21]/80 p-3 border border-[#d4af37]/25">
          <div>
            <div className="text-[11px] text-[#a7c7b5]">Състояние</div>
            <div className="font-mono-num text-lg font-bold text-[#fde68a]">{netWorth} лв.</div>
          </div>
          <div>
            <div className="text-[11px] text-[#a7c7b5]">Имоти</div>
            <div className="font-mono-num text-lg font-bold">{ownedCount}</div>
          </div>
          <div>
            <div className="text-[11px] text-[#a7c7b5]">Ходове</div>
            <div className="font-mono-num text-lg font-bold">{state.turnNumber}</div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            data-start="true"
            onClick={onPlayAgain}
            className="w-full rounded-xl bg-[#d4af37] px-5 py-3 font-display text-base font-bold uppercase text-[#1c1206] hover:bg-[#e3c04f] cursor-pointer"
          >
            Играй отново
          </button>
          <button
            type="button"
            onClick={onReturnToTitle}
            className="w-full rounded-xl border border-white/20 bg-white/5 px-5 py-2.5 text-sm font-semibold hover:bg-white/10 cursor-pointer"
          >
            Начален екран
          </button>
        </div>
      </div>
    </div>
  );
};
