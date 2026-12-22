import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  COLOR_GROUP_META,
  DEFAULT_PLAYERS,
  JAIL_FINE,
} from './game/data';
import {
  buildStructure,
  buyProperty,
  createInitialState,
  declareBankruptcy,
  endTurn,
  executeTrade,
  mortgageProperty,
  passAuctionBid,
  payJailFine,
  placeAuctionBid,
  resolvePendingCard,
  rollDice,
  sellStructure,
  settleDebt,
  startAuction,
  stepBotAction,
  unmortgageProperty,
  useJailCard,
} from './game/engine';
import { soundFx } from './game/sound';
import { clearGameState, loadGameState, saveGameState } from './game/storage';
import { GameRulesConfig, GameState, PlayerConfig, TradeOffer } from './game/types';
import { BoxVaultModal, VaultTab } from './components/BoxVaultModal';
import {
  AuctionModal,
  CardRevealModal,
  PauseModal,
  TradeModal,
  VictoryModal,
} from './components/GameModals';
import { MonopolyBoard } from './components/MonopolyBoard';
import { TileInspectorModal } from './components/TileInspectorModal';
import { TitleScreen } from './components/TitleScreen';
import { TokenArt } from './components/TokenArt';
import {
  ArrowLeftRight,
  Building2,
  Dices,
  Gamepad2,
  Gavel,
  KeyRound,
  PackageOpen,
  Pause,
  ScrollText,
  ShoppingBag,
  SkipForward,
  Skull,
  Users,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

type ScreenState = 'title' | 'playing' | 'paused' | 'gameover';
type MobileTab = 'turn' | 'properties' | 'players' | 'log';

export default function App() {
  const autostart = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  }, []);

  const [savedSnapshot, setSavedSnapshot] = useState<GameState | null>(() => loadGameState());
  const [lastSetup, setLastSetup] = useState<{ players: PlayerConfig[]; rules: GameRulesConfig }>({
    players: DEFAULT_PLAYERS,
    rules: { useBibiAudi: false, freeParkingJackpot: true },
  });

  const [screen, setScreen] = useState<ScreenState>(() => (autostart ? 'playing' : 'title'));
  const [gameState, setGameState] = useState<GameState>(() =>
    createInitialState(DEFAULT_PLAYERS, { useBibiAudi: false, freeParkingJackpot: true })
  );

  const [diceRolling, setDiceRolling] = useState(false);
  const [muted, setMuted] = useState(false);
  const [selectedTileId, setSelectedTileId] = useState<number | null>(null);
  const [vaultTab, setVaultTab] = useState<VaultTab | null>(null);
  const [tradeOpen, setTradeOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState<MobileTab>('turn');
  const [boardZoomed, setBoardZoomed] = useState(false);

  const diceTimerRef = useRef<number | null>(null);

  // Sync game state machine to document.body.dataset.state
  useEffect(() => {
    const effective: ScreenState =
      screen === 'playing' && gameState.phase === 'gameOver' ? 'gameover' : screen;
    document.body.dataset.state = effective;
  }, [screen, gameState.phase]);

  // Auto-save whenever active game state changes
  useEffect(() => {
    if (screen === 'playing' || screen === 'paused') {
      saveGameState(gameState);
      setSavedSnapshot(gameState);
    }
    if (gameState.phase === 'gameOver' && screen === 'playing') {
      soundFx.victory();
      clearGameState();
      setSavedSnapshot(null);
      setScreen('gameover');
    }
  }, [gameState, screen]);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundFx.muted = next;
      return next;
    });
  }, []);

  const startNewGame = useCallback((players: PlayerConfig[], rules: GameRulesConfig) => {
    const fresh = createInitialState(players, rules);
    setLastSetup({ players, rules });
    setGameState(fresh);
    setSelectedTileId(null);
    setVaultTab(null);
    setTradeOpen(false);
    setScreen('playing');
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }, []);

  const resumeSavedGame = useCallback(() => {
    if (!savedSnapshot) return;
    setGameState(savedSnapshot);
    setSelectedTileId(null);
    setVaultTab(null);
    setTradeOpen(false);
    setScreen('playing');
  }, [savedSnapshot]);

  const triggerDiceRoll = useCallback(() => {
    if (screen !== 'playing' || diceRolling) return;
    setGameState((curr) => {
      const active = curr.players[curr.currentPlayerIndex];
      if (!active || active.isBot || curr.phase !== 'awaitingRoll') return curr;
      soundFx.diceRoll();
      setDiceRolling(true);
      if (diceTimerRef.current) window.clearTimeout(diceTimerRef.current);
      diceTimerRef.current = window.setTimeout(() => {
        setDiceRolling(false);
      }, 400);
      const next = rollDice(curr);
      if (next.players[curr.currentPlayerIndex]?.inJail && !curr.players[curr.currentPlayerIndex]?.inJail) {
        soundFx.jail();
      } else if (next.pending?.kind === 'cardReveal') {
        soundFx.cardFlip();
      }
      return next;
    });
  }, [screen, diceRolling]);

  // Bot automation loop (only while actively playing and no blocking vault/inspector modal is open)
  useEffect(() => {
    if (screen !== 'playing' || gameState.phase === 'gameOver') return;
    const active = gameState.players[gameState.currentPlayerIndex];
    const auctionBotTurn =
      gameState.phase === 'auction' &&
      gameState.auction &&
      gameState.players.find(
        (p) => p.id === gameState.auction!.activeBidderIds[gameState.auction!.currentBidderIndex]
      )?.isBot;

    const isBotTurn = Boolean(auctionBotTurn || (gameState.phase !== 'auction' && active?.isBot));
    if (!isBotTurn) return;

    const delay = gameState.pending?.kind === 'cardReveal' ? 1150 : 680;
    const timer = window.setTimeout(() => {
      setGameState((curr) => {
        if (curr.phase === 'awaitingRoll' && !curr.players[curr.currentPlayerIndex]?.inJail) {
          soundFx.diceRoll();
          setDiceRolling(true);
          if (diceTimerRef.current) window.clearTimeout(diceTimerRef.current);
          diceTimerRef.current = window.setTimeout(() => setDiceRolling(false), 360);
        }
        return stepBotAction(curr);
      });
    }, delay);

    return () => window.clearTimeout(timer);
  }, [screen, gameState]);

  // Global keyboard shortcuts (Enter/Space on Title, Space to roll, P/Esc to pause, M to mute)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT');
      if (inInput) return;

      if (screen === 'title' && !vaultTab && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        startNewGame(lastSetup.players, lastSetup.rules);
        return;
      }

      if (e.key === 'm' || e.key === 'M' || e.key === 'м' || e.key === 'М') {
        toggleMute();
        return;
      }

      if (e.key === 'Escape') {
        if (selectedTileId !== null) {
          setSelectedTileId(null);
          return;
        }
        if (vaultTab !== null) {
          setVaultTab(null);
          return;
        }
        if (tradeOpen) {
          setTradeOpen(false);
          return;
        }
        if (screen === 'playing') {
          setScreen('paused');
        } else if (screen === 'paused') {
          setScreen('playing');
        }
        return;
      }

      if ((e.key === 'p' || e.key === 'P' || e.key === 'п' || e.key === 'П') && (screen === 'playing' || screen === 'paused')) {
        setScreen((s) => (s === 'playing' ? 'paused' : 'playing'));
        return;
      }

      if (screen === 'playing' && e.key === ' ' && !selectedTileId && !vaultTab && !tradeOpen) {
        const active = gameState.players[gameState.currentPlayerIndex];
        if (active && !active.isBot && gameState.phase === 'awaitingRoll') {
          e.preventDefault();
          triggerDiceRoll();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    screen,
    vaultTab,
    selectedTileId,
    tradeOpen,
    lastSetup,
    startNewGame,
    toggleMute,
    gameState,
    triggerDiceRoll,
  ]);

  const activePlayer = gameState.players[gameState.currentPlayerIndex];
  const isHumanActive = Boolean(activePlayer && !activePlayer.isBot);
  const currentTile = activePlayer ? gameState.tiles[activePlayer.position] : null;

  const handleBuy = () => {
    soundFx.cashPay();
    setGameState((curr) => buyProperty(curr));
  };

  const handleStartAuction = () => {
    setGameState((curr) => startAuction(curr));
  };

  const handleAcceptCard = () => {
    soundFx.cardFlip();
    setGameState((curr) => resolvePendingCard(curr));
  };

  const handlePayJail = () => {
    soundFx.cashPay();
    setGameState((curr) => payJailFine(curr));
  };

  const handleUseJailCard = () => {
    soundFx.cashGain();
    setGameState((curr) => useJailCard(curr));
  };

  const handleEndTurn = () => {
    setGameState((curr) => endTurn(curr));
  };

  const handleBuild = (tileId: number) => {
    soundFx.build();
    setGameState((curr) => buildStructure(curr, activePlayer.id, tileId));
  };

  const handleSell = (tileId: number) => {
    soundFx.cashGain();
    setGameState((curr) => sellStructure(curr, activePlayer.id, tileId));
  };

  const handleMortgage = (tileId: number) => {
    soundFx.cashGain();
    setGameState((curr) => mortgageProperty(curr, activePlayer.id, tileId));
  };

  const handleUnmortgage = (tileId: number) => {
    soundFx.cashPay();
    setGameState((curr) => unmortgageProperty(curr, activePlayer.id, tileId));
  };

  const handleTradeExecute = (offer: TradeOffer) => {
    soundFx.cashGain();
    setGameState((curr) => executeTrade(curr, offer));
  };

  const handleSettleDebt = () => {
    soundFx.cashPay();
    setGameState((curr) => settleDebt(curr));
  };

  const handleBankrupt = () => {
    soundFx.jail();
    setGameState((curr) => declareBankruptcy(curr));
  };

  if (screen === 'title') {
    return (
      <>
        <TitleScreen
          initialPlayers={lastSetup.players}
          initialRules={lastSetup.rules}
          hasSavedGame={Boolean(savedSnapshot && savedSnapshot.phase !== 'gameOver')}
          onStartNewGame={startNewGame}
          onResumeSavedGame={resumeSavedGame}
          onOpenVault={() => setVaultTab('banknotes')}
        />
        {vaultTab && <BoxVaultModal initialTab={vaultTab} onClose={() => setVaultTab(null)} />}
      </>
    );
  }

  const buyTile =
    gameState.pending?.kind === 'buyOrAuction' && gameState.pending.tileId !== undefined
      ? gameState.tiles[gameState.pending.tileId]
      : null;

  const myOwnedTiles = activePlayer
    ? Object.entries(gameState.ownership)
        .filter(([, own]) => own.ownerId === activePlayer.id)
        .map(([idStr]) => gameState.tiles[Number(idStr)])
    : [];

  return (
    <div className="tabletop-felt flex min-h-[100dvh] w-full flex-col lg:h-screen lg:flex-row lg:overflow-hidden">
      {/* Compact Mobile Top App Bar (< lg only) */}
      <div className="mahogany-frame sticky top-0 z-30 flex lg:hidden items-center justify-between gap-2 border-b border-[#d4af37]/30 px-3 py-1.5 text-[#f5f0e4]">
        <div className="min-w-0">
          <div className="font-display text-base font-bold leading-none tracking-wide text-[#fdf8eb]">
            МОНОПОЛИ 17а
          </div>
          <div className="mt-0.5 text-[11px] text-[#d4c4a8] font-mono-num">
            Ход #{gameState.turnNumber} · {activePlayer.grade}а клас
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setBoardZoomed((z) => !z)}
            aria-label={boardZoomed ? 'Намали дъската до цял изглед' : 'Увеличи дъската за по-лесно четене'}
            className={`inline-flex min-h-[44px] items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold cursor-pointer whitespace-nowrap ${
              boardZoomed
                ? 'border-[#d4af37] bg-[#d4af37] text-[#1c1206]'
                : 'border-[#d4af37]/35 bg-[#d4af37]/12 text-[#fde68a]'
            }`}
          >
            {boardZoomed ? <ZoomOut className="w-4 h-4" /> : <ZoomIn className="w-4 h-4" />}
            {boardZoomed ? '1×' : 'Увеличи'}
          </button>

          <button
            type="button"
            onClick={() => setVaultTab('banknotes')}
            aria-label="Отвори кутията и банкнотите 17а Лева"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[#d4af37]/35 bg-[#d4af37]/12 text-[#fde68a] cursor-pointer"
          >
            <PackageOpen className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? 'Включи звука' : 'Заглуши звука'}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-white/15 bg-white/5 cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setScreen('paused')}
            aria-label="Пауза"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-white/15 bg-white/5 cursor-pointer"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Tabletop Board Viewport */}
      <main
        className={`flex flex-1 items-center p-2 sm:p-3 ${
          boardZoomed
            ? 'overflow-auto justify-start lg:justify-center lg:overflow-hidden'
            : 'justify-center overflow-hidden'
        }`}
      >
        <MonopolyBoard
          state={gameState}
          diceRolling={diceRolling}
          zoomed={boardZoomed}
          onSelectTile={(id) => setSelectedTileId(id)}
          onOpenVaultTab={(tab) => setVaultTab(tab)}
        />
      </main>

      {/* Right Unified Tabletop Control Dock (Desktop) / Thumb-Zone Tabbed Dock (Mobile) */}
      <aside
        aria-label="Контролен панел на играта"
        className="mahogany-frame flex w-full shrink-0 flex-col border-t-2 lg:border-t-0 lg:border-l-2 border-[#d4af37]/30 text-[#f5f0e4] pb-safe lg:pb-0 lg:h-screen lg:w-[368px]"
      >
        {/* Desktop Utility Bar (lg+ only) */}
        <div className="hidden lg:flex items-center justify-between gap-2 border-b border-[#d4af37]/20 px-4 py-3">
          <div className="min-w-0">
            <div className="font-display text-lg font-bold leading-none tracking-wide text-[#fdf8eb]">
              МОНОПОЛИ 17а
            </div>
            <div className="mt-0.5 text-[11px] text-[#d4c4a8] font-mono-num">
              Ход #{gameState.turnNumber} · {activePlayer.grade}а клас
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                setVaultTab('banknotes');
              }}
              aria-label="Отвори кутията и банкнотите 17а Лева"
              title="Кутия, банкноти и карти"
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#d4af37]/35 bg-[#d4af37]/12 px-2.5 text-xs font-semibold text-[#fde68a] hover:bg-[#d4af37]/22 cursor-pointer whitespace-nowrap"
            >
              <PackageOpen className="w-4 h-4" />
              Кутия
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                toggleMute();
              }}
              aria-label={muted ? 'Включи звука' : 'Заглуши звука'}
              title={muted ? 'Включи звука [M]' : 'Заглуши звука [M]'}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/5 hover:bg-white/15 cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                setScreen('paused');
              }}
              aria-label="Пауза"
              title="Пауза [P]"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/5 hover:bg-white/15 cursor-pointer"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mobile Segmented Tab Bar (< lg only) */}
        <nav
          aria-label="Навигация на мобилния панел"
          className="grid grid-cols-4 gap-1 border-b border-[#d4af37]/20 bg-[#180d07]/75 p-1.5 lg:hidden"
        >
          {(
            [
              { id: 'turn', label: 'Ход', icon: Gamepad2 },
              { id: 'properties', label: `Имоти (${myOwnedTiles.length})`, icon: Building2 },
              { id: 'players', label: 'Играчи', icon: Users },
              { id: 'log', label: 'Дневник', icon: ScrollText },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setMobileTab(id)}
              className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-lg px-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                mobileTab === id
                  ? 'bg-[#d4af37] text-[#1c1206]'
                  : 'text-[#dfd3bc] hover:bg-white/10'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="truncate max-w-full">{label}</span>
            </button>
          ))}
        </nav>

        {/* Active Turn Action Card (always shown on Desktop, shown on 'turn' tab on Mobile) */}
        <section
          className={`${
            mobileTab === 'turn' ? 'block' : 'hidden lg:block'
          } border-b border-[#d4af37]/20 bg-[#122b21]/70 p-3.5 sm:p-4 space-y-3`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className="shrink-0 rounded-full p-0.5 shadow"
                style={{ backgroundColor: activePlayer.color }}
              >
                <TokenArt token={activePlayer.token} className="w-9 h-9" />
              </div>
              <div className="min-w-0">
                <div className="truncate font-bold text-sm text-[#fdf8eb]">
                  {activePlayer.name}
                </div>
                <div className="truncate text-xs text-[#b5d2c1]">
                  {activePlayer.inJail
                    ? `В Затвора (опит ${activePlayer.jailTurns}/3)`
                    : currentTile?.name}
                </div>
              </div>
            </div>
            <div className="shrink-0 text-right">
              <div className="font-mono-num text-xl font-bold leading-none text-[#fde68a]">
                {activePlayer.money} лв.
              </div>
              <div className="mt-0.5 text-[11px] text-[#a7c7b5]">{activePlayer.grade}а клас</div>
            </div>
          </div>

          {/* Primary Action Area */}
          {!isHumanActive ? (
            <div className="rounded-xl border border-[#d4af37]/25 bg-[#0b1f17]/80 px-3 py-3 text-center text-xs text-[#d6e5dc]">
              {activePlayer.name} играе своя ход…
            </div>
          ) : gameState.phase === 'awaitingRoll' ? (
            <div className="space-y-2">
              <button
                type="button"
                onClick={triggerDiceRoll}
                disabled={diceRolling}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#d4af37] px-4 py-3 font-display text-base font-bold uppercase tracking-wider text-[#1c1206] shadow-md hover:bg-[#e3c04f] active:scale-[0.99] transition-all cursor-pointer"
              >
                <Dices className="w-5 h-5" />
                {activePlayer.inJail
                  ? 'Опитай чифт за излизане'
                  : gameState.canRollAgain
                  ? 'Хвърли отново (Чифт!)'
                  : 'Хвърли заровете'}
              </button>

              {activePlayer.inJail && (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={activePlayer.money < JAIL_FINE}
                    onClick={handlePayJail}
                    className="min-h-[44px] rounded-lg border border-[#d4af37]/40 bg-[#1a3e30] px-3 py-2 text-xs font-semibold text-[#fdf8eb] hover:bg-[#22503e] disabled:opacity-40 cursor-pointer"
                  >
                    Плати {JAIL_FINE} лв.
                  </button>
                  <button
                    type="button"
                    disabled={activePlayer.getOutOfJailCards <= 0}
                    onClick={handleUseJailCard}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-lg border border-[#d4af37]/40 bg-[#1a3e30] px-3 py-2 text-xs font-semibold text-[#fdf8eb] hover:bg-[#22503e] disabled:opacity-40 cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    Карта ({activePlayer.getOutOfJailCards})
                  </button>
                </div>
              )}
            </div>
          ) : gameState.pending?.kind === 'buyOrAuction' && buyTile ? (
            <div className="space-y-2.5 rounded-xl border border-[#d4af37]/35 bg-[#0c2119] p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-[#a7c7b5]">Свободен имот</div>
                  <div className="font-bold text-sm leading-snug text-[#fdf8eb]">
                    {buyTile.name}
                  </div>
                </div>
                <div className="shrink-0 font-mono-num text-base font-bold text-[#fde68a]">
                  {buyTile.price} лв.
                </div>
              </div>
              <p className="font-editorial italic text-xs text-[#cde0d4] leading-snug">
                {buyTile.description}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={activePlayer.money < (buyTile.price ?? 0)}
                  onClick={handleBuy}
                  className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl bg-[#16a34a] px-3 py-2.5 font-display text-sm font-bold uppercase text-white hover:bg-[#15803d] disabled:opacity-40 cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" />
                  Купи ({buyTile.price} лв.)
                </button>
                <button
                  type="button"
                  onClick={handleStartAuction}
                  className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-[#d4af37]/40 bg-white/5 px-3 py-2.5 font-display text-sm font-bold uppercase text-[#fde68a] hover:bg-white/10 cursor-pointer"
                >
                  <Gavel className="w-4 h-4" />
                  На търг
                </button>
              </div>
            </div>
          ) : gameState.pending?.kind === 'debt' ? (
            <div className="space-y-2 rounded-xl border border-red-500/50 bg-red-950/50 p-3">
              <div className="text-xs font-bold text-red-200">
                Недостиг на пари: дължиш {gameState.pending.debtAmount} лв.
              </div>
              <p className="text-[11px] text-red-100/85">
                Отвори свой имот (от таб „Имоти“ или дъската), за да продадеш пана или да го ипотекираш.
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={activePlayer.money < (gameState.pending.debtAmount ?? 0)}
                  onClick={handleSettleDebt}
                  className="min-h-[44px] rounded-lg bg-[#d4af37] px-3 py-2 text-xs font-bold text-[#1c1206] disabled:opacity-40 cursor-pointer"
                >
                  Плати дълга
                </button>
                <button
                  type="button"
                  onClick={handleBankrupt}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-lg bg-red-700 px-3 py-2 text-xs font-bold text-white hover:bg-red-600 cursor-pointer"
                >
                  <Skull className="w-3.5 h-3.5" />
                  Обяви фалит
                </button>
              </div>
            </div>
          ) : gameState.phase === 'turnEnd' ? (
            <button
              type="button"
              onClick={handleEndTurn}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#d4af37] px-4 py-3 font-display text-base font-bold uppercase tracking-wider text-[#1c1206] hover:bg-[#e3c04f] cursor-pointer"
            >
              <SkipForward className="w-5 h-5" />
              Край на хода
            </button>
          ) : null}

          {/* Secondary Utility Actions for Active Human */}
          {isHumanActive && gameState.phase !== 'auction' && (
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => setTradeOpen(true)}
                className="inline-flex min-h-[44px] lg:min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#d4af37]/30 bg-white/5 px-3 py-1.5 text-xs font-semibold text-[#e7dcc5] hover:bg-white/10 cursor-pointer"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                Сделка / Размяна
              </button>
              {currentTile && (
                <button
                  type="button"
                  onClick={() => setSelectedTileId(currentTile.id)}
                  className="min-h-[44px] lg:min-h-[36px] rounded-lg border border-[#d4af37]/30 bg-white/5 px-3 py-1.5 text-xs font-semibold text-[#e7dcc5] hover:bg-white/10 cursor-pointer whitespace-nowrap"
                >
                  Текущо поле
                </button>
              )}
            </div>
          )}
        </section>

        {/* Mobile Owned Properties Easy-Tap Manager (< lg, 'properties' tab only) */}
        <section
          className={`${
            mobileTab === 'properties' ? 'block' : 'hidden'
          } lg:hidden px-4 py-3 space-y-2 max-h-[300px] overflow-y-auto`}
        >
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#d4c4a8]">
            Имотите на {activePlayer.name} ({myOwnedTiles.length})
          </div>
          {myOwnedTiles.length === 0 ? (
            <p className="rounded-xl bg-[#170d08]/55 px-3 py-4 text-center text-xs text-[#cbbca3]">
              Все още нямаш имоти. Хвърли заровете и купи първото си място от 17а — или натисни „Увеличи“, за да разгледаш полетата на дъската.
            </p>
          ) : (
            <div className="space-y-1.5">
              {myOwnedTiles.map((t) => {
                const own = gameState.ownership[t.id];
                const barColor = t.colorGroup
                  ? COLOR_GROUP_META[t.colorGroup].hex
                  : t.type === 'transport'
                  ? '#64748b'
                  : '#0f766e';
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedTileId(t.id)}
                    className="flex min-h-[48px] w-full items-center justify-between gap-2 rounded-xl bg-[#170d08]/70 px-3 py-2 text-left border border-[#d4af37]/20 hover:bg-[#23140c] cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="h-7 w-2.5 shrink-0 rounded-sm"
                        style={{ backgroundColor: barColor }}
                      />
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-[#fdf8eb]">{t.name}</div>
                        <div className="text-[11px] text-[#b5d2c1]">
                          {own?.mortgaged
                            ? 'Ипотекиран'
                            : own?.hasTable
                            ? 'Стъклена маса'
                            : own && own.panels > 0
                            ? `${own.panels} таванни пана`
                            : 'Натисни за строеж / ипотека'}
                        </div>
                      </div>
                    </div>
                    <span className="shrink-0 font-mono-num text-xs font-bold text-[#fde68a]">
                      {t.price} лв.
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Players Roster (always shown on Desktop, shown on 'players' tab on Mobile) */}
        <section
          className={`${
            mobileTab === 'players' ? 'block' : 'hidden lg:block'
          } border-b border-[#d4af37]/20 px-4 py-3 space-y-2`}
        >
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#d4c4a8]">
            Играчи ({gameState.players.filter((p) => !p.bankrupt).length} активни)
          </div>
          <div className="space-y-1.5">
            {gameState.players.map((p, idx) => {
              const isTurn = idx === gameState.currentPlayerIndex && !p.bankrupt;
              const ownedTiles = Object.entries(gameState.ownership)
                .filter(([, own]) => own.ownerId === p.id)
                .map(([idStr]) => gameState.tiles[Number(idStr)]);

              return (
                <div
                  key={p.id}
                  className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs transition-colors ${
                    p.bankrupt
                      ? 'bg-black/25 opacity-45 line-through'
                      : isTurn
                      ? 'bg-[#1a3f30] ring-1 ring-[#d4af37]/70'
                      : 'bg-[#170d08]/55'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div
                      className="shrink-0 rounded-full p-0.5"
                      style={{ backgroundColor: p.color }}
                    >
                      <TokenArt token={p.token} className="w-6 h-6" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate font-semibold text-[#fdf8eb]">{p.name}</span>
                        <span className="font-mono-num text-[10px] text-[#a7c7b5]">{p.grade}а</span>
                        {p.inJail && (
                          <span className="text-[10px] font-bold text-amber-400">ЗАТВОР</span>
                        )}
                      </div>
                      {/* Owned color dots */}
                      {ownedTiles.length > 0 && (
                        <div className="mt-0.5 flex flex-wrap items-center gap-1">
                          {ownedTiles.map((t) => (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => setSelectedTileId(t.id)}
                              title={t.name}
                              aria-label={`Имот ${t.shortName} на ${p.name}`}
                              className="h-2.5 w-3 rounded-[2px] border border-black/40 cursor-pointer hover:scale-125 transition-transform"
                              style={{
                                backgroundColor: t.colorGroup
                                  ? COLOR_GROUP_META[t.colorGroup].hex
                                  : t.type === 'transport'
                                  ? '#94a3b8'
                                  : '#14b8a6',
                                opacity: gameState.ownership[t.id]?.mortgaged ? 0.35 : 1,
                              }}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="shrink-0 text-right font-mono-num font-bold text-[#fde68a]">
                    {p.bankrupt ? 'Фалит' : `${p.money} лв.`}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Compact Turn Chronicle (always shown on Desktop, shown on 'log' tab on Mobile) */}
        <section
          className={`${
            mobileTab === 'log' ? 'flex' : 'hidden lg:flex'
          } min-h-[140px] max-h-[260px] lg:max-h-none flex-1 flex-col overflow-hidden px-4 py-3`}
        >
          <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#d4c4a8]">
            Дневник на партията
          </div>
          <ol className="flex-1 space-y-1.5 overflow-y-auto pr-1 text-xs leading-snug">
            {gameState.logs.map((entry) => (
              <li
                key={entry.id}
                className={
                  entry.tone === 'positive'
                    ? 'text-[#86efac]'
                    : entry.tone === 'negative'
                    ? 'text-[#fca5a5]'
                    : entry.tone === 'special'
                    ? 'text-[#fde68a]'
                    : 'text-[#d9d1c2]'
                }
              >
                <span className="font-mono-num text-[10px] opacity-55 mr-1.5">#{entry.turn}</span>
                {entry.text}
              </li>
            ))}
          </ol>
        </section>
      </aside>

      {/* Modals */}
      {selectedTileId !== null && (
        <TileInspectorModal
          state={gameState}
          tileId={selectedTileId}
          onClose={() => setSelectedTileId(null)}
          onBuild={handleBuild}
          onSell={handleSell}
          onMortgage={handleMortgage}
          onUnmortgage={handleUnmortgage}
        />
      )}

      {gameState.pending?.kind === 'cardReveal' &&
        gameState.pending.card &&
        isHumanActive && (
          <CardRevealModal
            card={gameState.pending.card}
            playerName={activePlayer.name}
            onAccept={handleAcceptCard}
          />
        )}

      {gameState.phase === 'auction' && gameState.auction && (
        <AuctionModal
          state={gameState}
          onBid={(bidderId, amount) => {
            soundFx.cashPay();
            setGameState((curr) => placeAuctionBid(curr, bidderId, amount));
          }}
          onPass={(bidderId) => setGameState((curr) => passAuctionBid(curr, bidderId))}
        />
      )}

      {tradeOpen && isHumanActive && (
        <TradeModal
          state={gameState}
          fromPlayerId={activePlayer.id}
          onClose={() => setTradeOpen(false)}
          onExecuteTrade={handleTradeExecute}
        />
      )}

      {vaultTab && <BoxVaultModal initialTab={vaultTab} onClose={() => setVaultTab(null)} />}

      {screen === 'paused' && (
        <PauseModal
          turnNumber={gameState.turnNumber}
          activePlayerName={activePlayer.name}
          onResume={() => setScreen('playing')}
          onRestart={() => startNewGame(lastSetup.players, lastSetup.rules)}
          onReturnToTitle={() => setScreen('title')}
        />
      )}

      {screen === 'gameover' && (
        <VictoryModal
          state={gameState}
          onPlayAgain={() => startNewGame(lastSetup.players, lastSetup.rules)}
          onReturnToTitle={() => setScreen('title')}
        />
      )}
    </div>
  );
}
