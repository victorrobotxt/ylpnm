import {
  ALL_CARDS_BY_ID,
  CHANCE_CARDS,
  COLOR_GROUP_META,
  COMMUNITY_CARDS,
  GO_SALARY,
  JAIL_FINE,
  MAX_PANELS,
  MAX_TABLES,
  STARTING_MONEY,
  buildBoardTiles,
} from './data';
import {
  BoardTile,
  GameCard,
  GameRulesConfig,
  GameState,
  LogEntry,
  PlayerConfig,
  PlayerState,
  PropertyOwnership,
  TradeOffer,
} from './types';

function shuffleIds(ids: string[], rng: () => number): string[] {
  const arr = [...ids];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function addLog(
  state: GameState,
  text: string,
  tone: LogEntry['tone'] = 'neutral',
  playerId?: string
): GameState {
  const entry: LogEntry = {
    id: state.nextLogId,
    turn: state.turnNumber,
    playerId,
    text,
    tone,
  };
  return {
    ...state,
    nextLogId: state.nextLogId + 1,
    logs: [entry, ...state.logs].slice(0, 60),
  };
}

export function createInitialState(
  playerConfigs: PlayerConfig[],
  rules: GameRulesConfig = { useBibiAudi: false, freeParkingJackpot: true },
  rng: () => number = Math.random
): GameState {
  const tiles = buildBoardTiles(rules.useBibiAudi);
  const players: PlayerState[] = playerConfigs.map((cfg) => ({
    ...cfg,
    money: STARTING_MONEY,
    position: 0,
    grade: 8,
    inJail: false,
    jailTurns: 0,
    getOutOfJailCards: 0,
    bankrupt: false,
  }));

  const initial: GameState = {
    rules,
    tiles,
    players,
    ownership: {},
    currentPlayerIndex: 0,
    turnNumber: 1,
    phase: 'awaitingRoll',
    lastDice: null,
    doublesCount: 0,
    canRollAgain: false,
    freeParkingPot: 0,
    chanceDeck: shuffleIds(
      CHANCE_CARDS.map((c) => c.id),
      rng
    ),
    communityDeck: shuffleIds(
      COMMUNITY_CARDS.map((c) => c.id),
      rng
    ),
    pending: null,
    auction: null,
    winnerId: null,
    logs: [],
    nextLogId: 1,
  };

  return addLog(
    initial,
    `Начало на учебната година! ${players[0].name} хвърля пръв от 15 СЕПТЕМВРИ (8а).`,
    'special',
    players[0].id
  );
}

export function getBankSupply(ownership: Record<number, PropertyOwnership>): {
  panelsRemaining: number;
  tablesRemaining: number;
} {
  let panelsUsed = 0;
  let tablesUsed = 0;
  for (const own of Object.values(ownership)) {
    if (own.hasTable) {
      tablesUsed += 1;
    } else {
      panelsUsed += own.panels;
    }
  }
  return {
    panelsRemaining: Math.max(0, MAX_PANELS - panelsUsed),
    tablesRemaining: Math.max(0, MAX_TABLES - tablesUsed),
  };
}

export function ownsFullColorGroup(
  ownership: Record<number, PropertyOwnership>,
  playerId: string,
  tile: BoardTile
): boolean {
  if (!tile.colorGroup) return false;
  const groupTileIds = COLOR_GROUP_META[tile.colorGroup].tileIds;
  return groupTileIds.every((id) => ownership[id]?.ownerId === playerId);
}

export function calculateRent(
  state: GameState,
  tileId: number,
  diceTotal: number
): number {
  const tile = state.tiles[tileId];
  const own = state.ownership[tileId];
  if (!tile || !own || own.mortgaged) return 0;

  if (tile.type === 'property' && tile.rents) {
    if (own.hasTable) return tile.rents[5];
    if (own.panels > 0) return tile.rents[own.panels];
    const hasMonopoly = ownsFullColorGroup(state.ownership, own.ownerId, tile);
    return hasMonopoly ? tile.rents[0] * 2 : tile.rents[0];
  }

  if (tile.type === 'transport') {
    const ownedTransports = state.tiles.filter(
      (t) => t.type === 'transport' && state.ownership[t.id]?.ownerId === own.ownerId && !state.ownership[t.id]?.mortgaged
    ).length;
    const rentTable = [0, 25, 50, 100, 200];
    return rentTable[Math.min(4, ownedTransports)] ?? 25;
  }

  if (tile.type === 'utility') {
    const ownedUtilities = state.tiles.filter(
      (t) => t.type === 'utility' && state.ownership[t.id]?.ownerId === own.ownerId && !state.ownership[t.id]?.mortgaged
    ).length;
    return diceTotal * (ownedUtilities >= 2 ? 10 : 4);
  }

  return 0;
}

export function calculatePlayerNetWorth(state: GameState, playerId: string): number {
  const player = state.players.find((p) => p.id === playerId);
  if (!player || player.bankrupt) return 0;
  let total = player.money;
  for (const [idStr, own] of Object.entries(state.ownership)) {
    if (own.ownerId !== playerId) continue;
    const tile = state.tiles[Number(idStr)];
    if (!tile) continue;
    total += own.mortgaged ? tile.mortgage ?? 0 : tile.price ?? 0;
    if (tile.houseCost) {
      total += own.hasTable ? tile.houseCost * 5 : own.panels * tile.houseCost;
    }
  }
  return total;
}

export function canBuildOnTile(
  state: GameState,
  playerId: string,
  tileId: number
): { allowed: boolean; reason?: string } {
  const tile = state.tiles[tileId];
  const own = state.ownership[tileId];
  const player = state.players.find((p) => p.id === playerId);
  if (!tile || tile.type !== 'property' || !tile.colorGroup || !tile.houseCost) {
    return { allowed: false, reason: 'Не може да се строи тук.' };
  }
  if (!own || own.ownerId !== playerId) {
    return { allowed: false, reason: 'Не притежаваш този имот.' };
  }
  if (!player || player.bankrupt) {
    return { allowed: false, reason: 'Неактивен играч.' };
  }
  if (!ownsFullColorGroup(state.ownership, playerId, tile)) {
    return { allowed: false, reason: 'Нужен е целият цвят (монопол).' };
  }
  const groupIds = COLOR_GROUP_META[tile.colorGroup].tileIds;
  if (groupIds.some((id) => state.ownership[id]?.mortgaged)) {
    return { allowed: false, reason: 'Има ипотекиран имот в групата.' };
  }
  if (own.hasTable) {
    return { allowed: false, reason: 'Вече има Стъклена маса (макс).' };
  }
  if (player.money < tile.houseCost) {
    return { allowed: false, reason: `Нужни са ${tile.houseCost} лв.` };
  }

  const level = own.hasTable ? 5 : own.panels;
  const minGroupLevel = Math.min(
    ...groupIds.map((id) => {
      const o = state.ownership[id];
      return o.hasTable ? 5 : o.panels;
    })
  );
  if (level > minGroupLevel) {
    return { allowed: false, reason: 'Строй равномерно по целия цвят.' };
  }

  const supply = getBankSupply(state.ownership);
  if (level === 4 && supply.tablesRemaining <= 0) {
    return { allowed: false, reason: 'Няма свободни Стъклени маси в банката (12 макс).' };
  }
  if (level < 4 && supply.panelsRemaining <= 0) {
    return { allowed: false, reason: 'Няма свободни Таванни пана в банката (32 макс).' };
  }

  return { allowed: true };
}

export function canSellOnTile(
  state: GameState,
  playerId: string,
  tileId: number
): { allowed: boolean; reason?: string } {
  const tile = state.tiles[tileId];
  const own = state.ownership[tileId];
  if (!tile || tile.type !== 'property' || !tile.colorGroup || !own || own.ownerId !== playerId) {
    return { allowed: false, reason: 'Няма постройки за продажба.' };
  }
  const level = own.hasTable ? 5 : own.panels;
  if (level === 0) {
    return { allowed: false, reason: 'Няма таванни пана или стъклена маса.' };
  }
  const groupIds = COLOR_GROUP_META[tile.colorGroup].tileIds;
  const maxGroupLevel = Math.max(
    ...groupIds.map((id) => {
      const o = state.ownership[id];
      return o.hasTable ? 5 : o.panels;
    })
  );
  if (level < maxGroupLevel) {
    return { allowed: false, reason: 'Продавай равномерно от най-развития имот.' };
  }
  if (own.hasTable) {
    const supply = getBankSupply(state.ownership);
    if (supply.panelsRemaining < 4) {
      return { allowed: false, reason: 'Банката няма 4 свободни таванни пана за размяна.' };
    }
  }
  return { allowed: true };
}

export function buildStructure(state: GameState, playerId: string, tileId: number): GameState {
  const check = canBuildOnTile(state, playerId, tileId);
  if (!check.allowed) return state;

  const tile = state.tiles[tileId];
  const cost = tile.houseCost!;
  const own = state.ownership[tileId];
  const upgradingToTable = own.panels === 4;

  const nextOwn: PropertyOwnership = upgradingToTable
    ? { ...own, panels: 0, hasTable: true }
    : { ...own, panels: own.panels + 1 };

  const players = state.players.map((p) =>
    p.id === playerId ? { ...p, money: p.money - cost } : p
  );
  const player = players.find((p) => p.id === playerId)!;

  let next: GameState = {
    ...state,
    players,
    ownership: { ...state.ownership, [tileId]: nextOwn },
  };
  next = addLog(
    next,
    upgradingToTable
      ? `${player.name} постави Стъклена маса в ${tile.shortName} (-${cost} лв.).`
      : `${player.name} сложи Таванно пано #${nextOwn.panels} в ${tile.shortName} (-${cost} лв.).`,
    'special',
    playerId
  );
  return next;
}

export function sellStructure(state: GameState, playerId: string, tileId: number): GameState {
  const check = canSellOnTile(state, playerId, tileId);
  if (!check.allowed) return state;

  const tile = state.tiles[tileId];
  const refund = Math.floor((tile.houseCost ?? 0) / 2);
  const own = state.ownership[tileId];
  const sellingTable = own.hasTable;

  const nextOwn: PropertyOwnership = sellingTable
    ? { ...own, hasTable: false, panels: 4 }
    : { ...own, panels: Math.max(0, own.panels - 1) };

  const players = state.players.map((p) =>
    p.id === playerId ? { ...p, money: p.money + refund } : p
  );
  const player = players.find((p) => p.id === playerId)!;

  let next: GameState = {
    ...state,
    players,
    ownership: { ...state.ownership, [tileId]: nextOwn },
  };
  next = addLog(
    next,
    sellingTable
      ? `${player.name} продаде Стъклена маса от ${tile.shortName} (+${refund} лв.).`
      : `${player.name} продаде Таванно пано от ${tile.shortName} (+${refund} лв.).`,
    'neutral',
    playerId
  );
  return next;
}

export function canMortgageTile(state: GameState, playerId: string, tileId: number): boolean {
  const tile = state.tiles[tileId];
  const own = state.ownership[tileId];
  if (!tile || !own || own.ownerId !== playerId || own.mortgaged) return false;
  if (tile.colorGroup) {
    const groupIds = COLOR_GROUP_META[tile.colorGroup].tileIds;
    if (groupIds.some((id) => (state.ownership[id]?.panels ?? 0) > 0 || state.ownership[id]?.hasTable)) {
      return false;
    }
  }
  return true;
}

export function mortgageProperty(state: GameState, playerId: string, tileId: number): GameState {
  if (!canMortgageTile(state, playerId, tileId)) return state;
  const tile = state.tiles[tileId];
  const value = tile.mortgage ?? Math.floor((tile.price ?? 0) / 2);
  const players = state.players.map((p) =>
    p.id === playerId ? { ...p, money: p.money + value } : p
  );
  const player = players.find((p) => p.id === playerId)!;
  let next: GameState = {
    ...state,
    players,
    ownership: {
      ...state.ownership,
      [tileId]: { ...state.ownership[tileId], mortgaged: true },
    },
  };
  next = addLog(
    next,
    `${player.name} ипотекира ${tile.shortName} (+${value} лв.).`,
    'neutral',
    playerId
  );
  return next;
}

export function getUnmortgageCost(tile: BoardTile): number {
  const base = tile.mortgage ?? Math.floor((tile.price ?? 0) / 2);
  return Math.ceil(base * 1.1);
}

export function unmortgageProperty(state: GameState, playerId: string, tileId: number): GameState {
  const tile = state.tiles[tileId];
  const own = state.ownership[tileId];
  const player = state.players.find((p) => p.id === playerId);
  if (!tile || !own || own.ownerId !== playerId || !own.mortgaged || !player) return state;
  const cost = getUnmortgageCost(tile);
  if (player.money < cost) return state;

  const players = state.players.map((p) =>
    p.id === playerId ? { ...p, money: p.money - cost } : p
  );
  let next: GameState = {
    ...state,
    players,
    ownership: {
      ...state.ownership,
      [tileId]: { ...own, mortgaged: false },
    },
  };
  next = addLog(
    next,
    `${player.name} откупи ипотеката на ${tile.shortName} (-${cost} лв.).`,
    'neutral',
    playerId
  );
  return next;
}

function sendPlayerToJail(state: GameState, playerId: string, reasonText: string): GameState {
  const players = state.players.map((p) =>
    p.id === playerId ? { ...p, position: 10, inJail: true, jailTurns: 0 } : p
  );
  let next: GameState = {
    ...state,
    players,
    doublesCount: 0,
    canRollAgain: false,
    pending: null,
    phase: 'turnEnd',
  };
  next = addLog(next, reasonText, 'negative', playerId);
  return next;
}

function chargePlayer(
  state: GameState,
  payerId: string,
  amount: number,
  creditorId: string | null,
  reason: string,
  toFreeParking = false
): GameState {
  if (amount <= 0) return state;
  const payer = state.players.find((p) => p.id === payerId);
  if (!payer) return state;

  if (payer.money >= amount) {
    const players = state.players.map((p) => {
      if (p.id === payerId) return { ...p, money: p.money - amount };
      if (creditorId && p.id === creditorId) return { ...p, money: p.money + amount };
      return p;
    });
    const freeParkingPot =
      toFreeParking && state.rules.freeParkingJackpot
        ? state.freeParkingPot + amount
        : state.freeParkingPot;

    let next: GameState = {
      ...state,
      players,
      freeParkingPot,
    };
    const creditorName = creditorId
      ? state.players.find((p) => p.id === creditorId)?.name ?? 'Играч'
      : 'Банката';
    next = addLog(
      next,
      `${payer.name} плати ${amount} лв. на ${creditorName} (${reason}).`,
      'negative',
      payerId
    );
    return next;
  }

  // Player cannot currently afford — enter debt resolution state so they can mortgage/sell or declare bankruptcy
  let next: GameState = {
    ...state,
    phase: 'awaitingDecision',
    pending: {
      kind: 'debt',
      debtAmount: amount,
      creditorId,
      reason,
    },
  };
  next = addLog(
    next,
    `${payer.name} дължи ${amount} лв. (${reason}), но има само ${payer.money} лв. Ипотекирай имоти или обяви фалит!`,
    'negative',
    payerId
  );
  return next;
}

export function settleDebt(state: GameState): GameState {
  if (state.pending?.kind !== 'debt' || !state.pending.debtAmount) return state;
  const current = state.players[state.currentPlayerIndex];
  const amount = state.pending.debtAmount;
  if (current.money < amount) return state;

  const creditorId = state.pending.creditorId ?? null;
  const reason = state.pending.reason ?? 'дълг';
  const paid = chargePlayer(state, current.id, amount, creditorId, reason, creditorId === null);
  return {
    ...paid,
    pending: null,
    phase: paid.canRollAgain && !current.inJail ? 'awaitingRoll' : 'turnEnd',
  };
}

function advancePlayerPosition(
  state: GameState,
  playerId: string,
  newPos: number,
  collectGoIfPassed: boolean
): GameState {
  const player = state.players.find((p) => p.id === playerId)!;
  const passedGo = collectGoIfPassed && (newPos < player.position || newPos === 0);
  const players = state.players.map((p) => {
    if (p.id !== playerId) return p;
    return {
      ...p,
      position: newPos,
      money: passedGo ? p.money + GO_SALARY : p.money,
      grade: passedGo ? p.grade + 1 : p.grade,
    };
  });

  let next: GameState = { ...state, players };
  if (passedGo) {
    const updated = players.find((p) => p.id === playerId)!;
    next = addLog(
      next,
      `${updated.name} мина през 15 СЕПТЕМВРИ → вече е ${updated.grade}а клас и взе +${GO_SALARY} лв.!`,
      'positive',
      playerId
    );
  }
  return next;
}

function drawCard(state: GameState, deck: 'chance' | 'community'): GameState {
  const deckList = deck === 'chance' ? state.chanceDeck : state.communityDeck;
  const [cardId, ...rest] = deckList;
  const card = ALL_CARDS_BY_ID[cardId];
  const rotatedDeck = [...rest, cardId];

  const next: GameState = {
    ...state,
    chanceDeck: deck === 'chance' ? rotatedDeck : state.chanceDeck,
    communityDeck: deck === 'community' ? rotatedDeck : state.communityDeck,
    phase: 'awaitingDecision',
    pending: {
      kind: 'cardReveal',
      card,
    },
  };
  const current = state.players[state.currentPlayerIndex];
  const deckLabel = deck === 'chance' ? 'Школо' : 'Родителска среща';
  return addLog(next, `${current.name} изтегли „${deckLabel}“: ${card.title}`, 'special', current.id);
}

function resolveTileLanding(state: GameState, diceTotal: number): GameState {
  const player = state.players[state.currentPlayerIndex];
  const tile = state.tiles[player.position];

  if (!tile) return { ...state, phase: 'turnEnd' };

  if (tile.type === 'go') {
    return {
      ...state,
      phase: state.canRollAgain ? 'awaitingRoll' : 'turnEnd',
    };
  }

  if (tile.type === 'jail') {
    const next = addLog(
      state,
      `${player.name} е само на посещение в Софийския централен затвор (при Затворничката).`,
      'neutral',
      player.id
    );
    return { ...next, phase: next.canRollAgain ? 'awaitingRoll' : 'turnEnd' };
  }

  if (tile.type === 'freeParking') {
    if (state.rules.freeParkingJackpot && state.freeParkingPot > 0) {
      const pot = state.freeParkingPot;
      const players = state.players.map((p) =>
        p.id === player.id ? { ...p, money: p.money + pot } : p
      );
      const next = addLog(
        { ...state, players, freeParkingPot: 0 },
        `${player.name} паркира на Сточна гара, спаси двигателя и прибра ${pot} лв. от касата!`,
        'positive',
        player.id
      );
      return { ...next, phase: next.canRollAgain ? 'awaitingRoll' : 'turnEnd' };
    }
    const next = addLog(
      state,
      `${player.name} спря на Паркинга на Сточна гара — засега двигателят е на място.`,
      'neutral',
      player.id
    );
    return { ...next, phase: next.canRollAgain ? 'awaitingRoll' : 'turnEnd' };
  }

  if (tile.type === 'goToJail') {
    return sendPlayerToJail(
      state,
      player.id,
      `${player.name} беше извикан при директора Антоан Тонев и кикнат директно в Затвора!`
    );
  }

  if (tile.type === 'tax') {
    const amount = tile.taxAmount ?? 100;
    const charged = chargePlayer(state, player.id, amount, null, tile.shortName, true);
    if (charged.pending?.kind === 'debt') return charged;
    return {
      ...charged,
      phase: charged.canRollAgain ? 'awaitingRoll' : 'turnEnd',
    };
  }

  if (tile.type === 'chance') {
    return drawCard(state, 'chance');
  }

  if (tile.type === 'community') {
    return drawCard(state, 'community');
  }

  // Buyable tiles: property, transport, utility
  const own = state.ownership[tile.id];
  if (!own) {
    return {
      ...state,
      phase: 'awaitingDecision',
      pending: {
        kind: 'buyOrAuction',
        tileId: tile.id,
      },
    };
  }

  if (own.ownerId === player.id) {
    const next = addLog(
      state,
      `${player.name} стъпи на своя имот ${tile.shortName}.`,
      'neutral',
      player.id
    );
    return { ...next, phase: next.canRollAgain ? 'awaitingRoll' : 'turnEnd' };
  }

  if (own.mortgaged) {
    const next = addLog(
      state,
      `${tile.shortName} е ипотекиран — ${player.name} не плаща наем.`,
      'neutral',
      player.id
    );
    return { ...next, phase: next.canRollAgain ? 'awaitingRoll' : 'turnEnd' };
  }

  const rent = calculateRent(state, tile.id, diceTotal);
  const charged = chargePlayer(
    state,
    player.id,
    rent,
    own.ownerId,
    `наем за ${tile.shortName}`,
    false
  );
  if (charged.pending?.kind === 'debt') return charged;
  return {
    ...charged,
    phase: charged.canRollAgain ? 'awaitingRoll' : 'turnEnd',
  };
}

export function resolvePendingCard(state: GameState): GameState {
  if (state.pending?.kind !== 'cardReveal' || !state.pending.card) return state;
  const card: GameCard = state.pending.card;
  const player = state.players[state.currentPlayerIndex];
  const diceTotal = state.lastDice ? state.lastDice[0] + state.lastDice[1] : 7;

  let next: GameState = { ...state, pending: null };
  const eff = card.effect;

  switch (eff.kind) {
    case 'collect': {
      next = {
        ...next,
        players: next.players.map((p) =>
          p.id === player.id ? { ...p, money: p.money + eff.amount } : p
        ),
      };
      next = addLog(next, `${player.name} получи +${eff.amount} лв.`, 'positive', player.id);
      return { ...next, phase: next.canRollAgain ? 'awaitingRoll' : 'turnEnd' };
    }
    case 'pay': {
      next = chargePlayer(next, player.id, eff.amount, null, card.title, true);
      if (next.pending?.kind === 'debt') return next;
      return { ...next, phase: next.canRollAgain ? 'awaitingRoll' : 'turnEnd' };
    }
    case 'collectFromEach': {
      let collected = 0;
      const players = next.players.map((p) => {
        if (p.id === player.id || p.bankrupt) return p;
        const paid = Math.min(p.money, eff.amount);
        collected += paid;
        return { ...p, money: p.money - paid };
      });
      next = {
        ...next,
        players: players.map((p) =>
          p.id === player.id ? { ...p, money: p.money + collected } : p
        ),
      };
      next = addLog(
        next,
        `${player.name} събра общо +${collected} лв. от останалите играчи.`,
        'positive',
        player.id
      );
      return { ...next, phase: next.canRollAgain ? 'awaitingRoll' : 'turnEnd' };
    }
    case 'payEach': {
      const others = next.players.filter((p) => p.id !== player.id && !p.bankrupt);
      const total = others.length * eff.amount;
      if (player.money < total) {
        return chargePlayer(next, player.id, total, null, card.title, false);
      }
      const players = next.players.map((p) => {
        if (p.id === player.id) return { ...p, money: p.money - total };
        if (!p.bankrupt) return { ...p, money: p.money + eff.amount };
        return p;
      });
      next = addLog(
        { ...next, players },
        `${player.name} почерпи всички с по ${eff.amount} лв. (общо -${total} лв.).`,
        'negative',
        player.id
      );
      return { ...next, phase: next.canRollAgain ? 'awaitingRoll' : 'turnEnd' };
    }
    case 'getOutOfJail': {
      next = {
        ...next,
        players: next.players.map((p) =>
          p.id === player.id ? { ...p, getOutOfJailCards: p.getOutOfJailCards + 1 } : p
        ),
      };
      next = addLog(
        next,
        `${player.name} запази карта за излизане от затвора (${eff.label}).`,
        'positive',
        player.id
      );
      return { ...next, phase: next.canRollAgain ? 'awaitingRoll' : 'turnEnd' };
    }
    case 'goToJail': {
      return sendPlayerToJail(next, player.id, `${player.name} отива директно в Затвора!`);
    }
    case 'repairs': {
      let panels = 0;
      let tables = 0;
      for (const own of Object.values(next.ownership)) {
        if (own.ownerId !== player.id) continue;
        if (own.hasTable) tables += 1;
        else panels += own.panels;
      }
      const total = panels * eff.perPanel + tables * eff.perTable;
      if (total === 0) {
        next = addLog(
          next,
          `${player.name} няма таванни пана или стъклени маси — ремонтът е 0 лв.!`,
          'positive',
          player.id
        );
        return { ...next, phase: next.canRollAgain ? 'awaitingRoll' : 'turnEnd' };
      }
      next = chargePlayer(
        next,
        player.id,
        total,
        null,
        `ремонт (${panels} пана × ${eff.perPanel} + ${tables} маси × ${eff.perTable})`,
        true
      );
      if (next.pending?.kind === 'debt') return next;
      return { ...next, phase: next.canRollAgain ? 'awaitingRoll' : 'turnEnd' };
    }
    case 'moveTo': {
      next = advancePlayerPosition(next, player.id, eff.tileId, eff.passGoBonus);
      if (eff.extraFine && eff.extraFine > 0) {
        next = chargePlayer(next, player.id, eff.extraFine, null, 'глоба / пътна помощ', true);
        if (next.pending?.kind === 'debt') return next;
      }
      if (eff.tileId === 0 || eff.tileId === 20) {
        return { ...next, phase: next.canRollAgain ? 'awaitingRoll' : 'turnEnd' };
      }
      return resolveTileLanding(next, diceTotal);
    }
    case 'moveRelative': {
      const targetPos = (player.position + eff.delta + 40) % 40;
      next = {
        ...next,
        players: next.players.map((p) =>
          p.id === player.id ? { ...p, position: targetPos } : p
        ),
      };
      next = addLog(
        next,
        `${player.name} се върна до ${next.tiles[targetPos].shortName}.`,
        'neutral',
        player.id
      );
      return resolveTileLanding(next, diceTotal);
    }
  }
}

export function rollDice(
  state: GameState,
  fixedDice?: [number, number],
  rng: () => number = Math.random
): GameState {
  if (state.phase !== 'awaitingRoll' || state.winnerId) return state;
  const player = state.players[state.currentPlayerIndex];
  if (!player || player.bankrupt) return state;

  const d1 = fixedDice ? fixedDice[0] : Math.floor(rng() * 6) + 1;
  const d2 = fixedDice ? fixedDice[1] : Math.floor(rng() * 6) + 1;
  const total = d1 + d2;
  const isDouble = d1 === d2;

  let next: GameState = {
    ...state,
    lastDice: [d1, d2],
  };

  if (player.inJail) {
    if (isDouble) {
      const freedPlayers = next.players.map((p) =>
        p.id === player.id ? { ...p, inJail: false, jailTurns: 0 } : p
      );
      next = addLog(
        { ...next, players: freedPlayers, doublesCount: 0, canRollAgain: false },
        `${player.name} хвърли чифт (${d1}+${d2}) и излезе от Затвора!`,
        'positive',
        player.id
      );
      const newPos = (10 + total) % 40;
      next = advancePlayerPosition(next, player.id, newPos, false);
      return resolveTileLanding(next, total);
    }

    const turns = player.jailTurns + 1;
    if (turns >= 3) {
      // Forced 50 лв. fine on 3rd failed roll, then move
      const freedPlayers = next.players.map((p) =>
        p.id === player.id ? { ...p, inJail: false, jailTurns: 0 } : p
      );
      next = { ...next, players: freedPlayers, canRollAgain: false };
      next = chargePlayer(next, player.id, JAIL_FINE, null, 'гаранция след 3 опита в Затвора', true);
      if (next.pending?.kind === 'debt') return next;
      const newPos = (10 + total) % 40;
      next = advancePlayerPosition(next, player.id, newPos, false);
      return resolveTileLanding(next, total);
    }

    const updatedPlayers = next.players.map((p) =>
      p.id === player.id ? { ...p, jailTurns: turns } : p
    );
    next = addLog(
      { ...next, players: updatedPlayers, canRollAgain: false, phase: 'turnEnd' },
      `${player.name} хвърли ${d1}+${d2} (опит ${turns}/3) и остава кикнат в Затвора.`,
      'neutral',
      player.id
    );
    return next;
  }

  const newDoublesCount = isDouble ? state.doublesCount + 1 : 0;
  if (newDoublesCount >= 3) {
    return sendPlayerToJail(
      next,
      player.id,
      `${player.name} хвърли 3 поредни чифта (${d1}+${d2}) и беше кикнат в Затвора!`
    );
  }

  next = {
    ...next,
    doublesCount: newDoublesCount,
    canRollAgain: isDouble,
  };
  next = addLog(
    next,
    `${player.name} хвърли ${d1} + ${d2} = ${total}${isDouble ? ' (Чифт!)' : ''}.`,
    'neutral',
    player.id
  );

  const newPos = (player.position + total) % 40;
  next = advancePlayerPosition(next, player.id, newPos, true);
  return resolveTileLanding(next, total);
}

export function payJailFine(state: GameState): GameState {
  if (state.phase !== 'awaitingRoll') return state;
  const player = state.players[state.currentPlayerIndex];
  if (!player || !player.inJail || player.money < JAIL_FINE) return state;

  const players = state.players.map((p) =>
    p.id === player.id ? { ...p, money: p.money - JAIL_FINE, inJail: false, jailTurns: 0 } : p
  );
  const freeParkingPot = state.rules.freeParkingJackpot
    ? state.freeParkingPot + JAIL_FINE
    : state.freeParkingPot;

  return addLog(
    { ...state, players, freeParkingPot },
    `${player.name} плати ${JAIL_FINE} лв. гаранция и се върна в групата! Сега хвърли заровете.`,
    'positive',
    player.id
  );
}

export function useJailCard(state: GameState): GameState {
  if (state.phase !== 'awaitingRoll') return state;
  const player = state.players[state.currentPlayerIndex];
  if (!player || !player.inJail || player.getOutOfJailCards <= 0) return state;

  const players = state.players.map((p) =>
    p.id === player.id
      ? { ...p, getOutOfJailCards: p.getOutOfJailCards - 1, inJail: false, jailTurns: 0 }
      : p
  );

  return addLog(
    { ...state, players },
    `${player.name} използва карта за излизане от Затвора! Сега хвърли заровете.`,
    'positive',
    player.id
  );
}

export function buyProperty(state: GameState): GameState {
  if (state.pending?.kind !== 'buyOrAuction' || state.pending.tileId === undefined) return state;
  const tile = state.tiles[state.pending.tileId];
  const player = state.players[state.currentPlayerIndex];
  const price = tile.price ?? 0;

  if (!player || player.money < price || state.ownership[tile.id]) return state;

  const players = state.players.map((p) =>
    p.id === player.id ? { ...p, money: p.money - price } : p
  );

  let next: GameState = {
    ...state,
    players,
    ownership: {
      ...state.ownership,
      [tile.id]: {
        ownerId: player.id,
        panels: 0,
        hasTable: false,
        mortgaged: false,
      },
    },
    pending: null,
    phase: state.canRollAgain ? 'awaitingRoll' : 'turnEnd',
  };

  next = addLog(
    next,
    `${player.name} купи ${tile.name} за ${price} лв.!`,
    'positive',
    player.id
  );
  return next;
}

export function startAuction(state: GameState): GameState {
  if (state.pending?.kind !== 'buyOrAuction' || state.pending.tileId === undefined) return state;
  const tileId = state.pending.tileId;
  const tile = state.tiles[tileId];
  const activeBidderIds = state.players.filter((p) => !p.bankrupt).map((p) => p.id);

  let next: GameState = {
    ...state,
    pending: null,
    phase: 'auction',
    auction: {
      tileId,
      highestBid: 0,
      highestBidderId: null,
      activeBidderIds,
      currentBidderIndex: 0,
    },
  };
  next = addLog(
    next,
    `Търг за ${tile.shortName}! Начална цена 10 лв.`,
    'special'
  );
  return next;
}

export function placeAuctionBid(state: GameState, bidderId: string, amount: number): GameState {
  if (state.phase !== 'auction' || !state.auction) return state;
  const auction = state.auction;
  const currentBidderId = auction.activeBidderIds[auction.currentBidderIndex];
  if (bidderId !== currentBidderId) return state;

  const bidder = state.players.find((p) => p.id === bidderId);
  const minBid = Math.max(10, auction.highestBid + 10);
  if (!bidder || amount < minBid || bidder.money < amount) return state;

  const nextIndex = (auction.currentBidderIndex + 1) % auction.activeBidderIds.length;
  let next: GameState = {
    ...state,
    auction: {
      ...auction,
      highestBid: amount,
      highestBidderId: bidderId,
      currentBidderIndex: nextIndex,
    },
  };
  next = addLog(
    next,
    `${bidder.name} предложи ${amount} лв. на търга.`,
    'neutral',
    bidderId
  );
  return next;
}

export function passAuctionBid(state: GameState, bidderId: string): GameState {
  if (state.phase !== 'auction' || !state.auction) return state;
  const auction = state.auction;
  const currentBidderId = auction.activeBidderIds[auction.currentBidderIndex];
  if (bidderId !== currentBidderId) return state;

  const remaining = auction.activeBidderIds.filter((id) => id !== bidderId);
  const tile = state.tiles[auction.tileId];

  // Auction concludes if 0 bidders remain, or 1 bidder remains who is already the highest bidder
  if (remaining.length === 0) {
    let next: GameState = {
      ...state,
      auction: null,
      phase: state.canRollAgain ? 'awaitingRoll' : 'turnEnd',
    };
    next = addLog(next, `Никой не купи ${tile.shortName} на търга.`, 'neutral');
    return next;
  }

  if (remaining.length === 1 && auction.highestBidderId === remaining[0]) {
    const winnerId = remaining[0];
    const winner = state.players.find((p) => p.id === winnerId)!;
    const players = state.players.map((p) =>
      p.id === winnerId ? { ...p, money: p.money - auction.highestBid } : p
    );
    let next: GameState = {
      ...state,
      players,
      ownership: {
        ...state.ownership,
        [tile.id]: {
          ownerId: winnerId,
          panels: 0,
          hasTable: false,
          mortgaged: false,
        },
      },
      auction: null,
      phase: state.canRollAgain ? 'awaitingRoll' : 'turnEnd',
    };
    next = addLog(
      next,
      `${winner.name} спечели търга за ${tile.shortName} с ${auction.highestBid} лв.!`,
      'positive',
      winnerId
    );
    return next;
  }

  const nextIndex = auction.currentBidderIndex % remaining.length;
  return {
    ...state,
    auction: {
      ...auction,
      activeBidderIds: remaining,
      currentBidderIndex: nextIndex,
    },
  };
}

export function executeTrade(state: GameState, offer: TradeOffer): GameState {
  const from = state.players.find((p) => p.id === offer.fromPlayerId && !p.bankrupt);
  const to = state.players.find((p) => p.id === offer.toPlayerId && !p.bankrupt);
  if (!from || !to || from.id === to.id) return state;

  if (offer.offerCash < 0 || offer.requestCash < 0) return state;
  if (from.money < offer.offerCash || to.money < offer.requestCash) return state;
  if (from.getOutOfJailCards < offer.offerJailCards || to.getOutOfJailCards < offer.requestJailCards) {
    return state;
  }

  // Ensure offered/requested properties are owned and have no buildings in their color group
  const hasGroupBuildings = (tileId: number): boolean => {
    const tile = state.tiles[tileId];
    if (!tile?.colorGroup) return false;
    return COLOR_GROUP_META[tile.colorGroup].tileIds.some(
      (id) => (state.ownership[id]?.panels ?? 0) > 0 || state.ownership[id]?.hasTable
    );
  };

  for (const id of offer.offerTileIds) {
    if (state.ownership[id]?.ownerId !== from.id || hasGroupBuildings(id)) return state;
  }
  for (const id of offer.requestTileIds) {
    if (state.ownership[id]?.ownerId !== to.id || hasGroupBuildings(id)) return state;
  }

  const nextOwnership = { ...state.ownership };
  for (const id of offer.offerTileIds) {
    nextOwnership[id] = { ...nextOwnership[id], ownerId: to.id };
  }
  for (const id of offer.requestTileIds) {
    nextOwnership[id] = { ...nextOwnership[id], ownerId: from.id };
  }

  const players = state.players.map((p) => {
    if (p.id === from.id) {
      return {
        ...p,
        money: p.money - offer.offerCash + offer.requestCash,
        getOutOfJailCards: p.getOutOfJailCards - offer.offerJailCards + offer.requestJailCards,
      };
    }
    if (p.id === to.id) {
      return {
        ...p,
        money: p.money + offer.offerCash - offer.requestCash,
        getOutOfJailCards: p.getOutOfJailCards + offer.offerJailCards - offer.requestJailCards,
      };
    }
    return p;
  });

  let next: GameState = { ...state, players, ownership: nextOwnership };
  next = addLog(
    next,
    `Сделка между ${from.name} и ${to.name} е сключена!`,
    'special',
    from.id
  );
  return next;
}

export function evaluateBotTrade(state: GameState, offer: TradeOffer): boolean {
  // Simple fair valuation from the perspective of toPlayer (the Bot)
  const tileValue = (tileId: number, recipientId: string) => {
    const tile = state.tiles[tileId];
    if (!tile) return 0;
    let val = tile.price ?? 100;
    if (state.ownership[tileId]?.mortgaged) val *= 0.5;
    if (tile.colorGroup) {
      const groupIds = COLOR_GROUP_META[tile.colorGroup].tileIds;
      const alreadyOwned = groupIds.filter(
        (id) => state.ownership[id]?.ownerId === recipientId
      ).length;
      if (alreadyOwned === groupIds.length - 1) val *= 1.45;
    }
    return val;
  };

  const botReceives =
    offer.offerCash +
    offer.offerJailCards * 50 +
    offer.offerTileIds.reduce((sum, id) => sum + tileValue(id, offer.toPlayerId), 0);
  const botGives =
    offer.requestCash +
    offer.requestJailCards * 50 +
    offer.requestTileIds.reduce((sum, id) => sum + tileValue(id, offer.fromPlayerId), 0);

  return botReceives >= botGives * 0.95 && (botReceives > 0 || botGives > 0);
}

export function declareBankruptcy(state: GameState): GameState {
  const player = state.players[state.currentPlayerIndex];
  if (!player || player.bankrupt) return state;

  const creditorId = state.pending?.kind === 'debt' ? state.pending.creditorId ?? null : null;
  const remainingCash = Math.max(0, player.money);

  const nextOwnership: Record<number, PropertyOwnership> = {};
  for (const [idStr, own] of Object.entries(state.ownership)) {
    const tileId = Number(idStr);
    if (own.ownerId !== player.id) {
      nextOwnership[tileId] = own;
    } else if (creditorId) {
      nextOwnership[tileId] = { ...own, ownerId: creditorId, panels: 0, hasTable: false };
    }
    // If bankrupt to bank, property returns unowned
  }

  const players = state.players.map((p) => {
    if (p.id === player.id) {
      return { ...p, money: 0, bankrupt: true, getOutOfJailCards: 0 };
    }
    if (creditorId && p.id === creditorId) {
      return {
        ...p,
        money: p.money + remainingCash,
        getOutOfJailCards: p.getOutOfJailCards + player.getOutOfJailCards,
      };
    }
    return p;
  });

  let next: GameState = {
    ...state,
    players,
    ownership: nextOwnership,
    pending: null,
    canRollAgain: false,
    doublesCount: 0,
  };

  next = addLog(
    next,
    `${player.name} фалира (30,000 in debt style) и напуска играта!`,
    'negative',
    player.id
  );

  const survivors = next.players.filter((p) => !p.bankrupt);
  if (survivors.length === 1) {
    next = {
      ...next,
      winnerId: survivors[0].id,
      phase: 'gameOver',
    };
    next = addLog(
      next,
      `${survivors[0].name} е абсолютният монополист на 17а! 👑`,
      'positive',
      survivors[0].id
    );
    return next;
  }

  return endTurn({ ...next, phase: 'turnEnd' });
}

export function endTurn(state: GameState): GameState {
  if (state.phase === 'gameOver' || state.winnerId) return state;
  const activeCount = state.players.filter((p) => !p.bankrupt).length;
  if (activeCount <= 1) {
    const survivor = state.players.find((p) => !p.bankrupt);
    return {
      ...state,
      winnerId: survivor?.id ?? null,
      phase: 'gameOver',
    };
  }

  let nextIdx = (state.currentPlayerIndex + 1) % state.players.length;
  let guard = 0;
  while (state.players[nextIdx].bankrupt && guard < state.players.length) {
    nextIdx = (nextIdx + 1) % state.players.length;
    guard++;
  }

  return {
    ...state,
    currentPlayerIndex: nextIdx,
    turnNumber: state.turnNumber + 1,
    phase: 'awaitingRoll',
    doublesCount: 0,
    canRollAgain: false,
    pending: null,
  };
}

export function stepBotAction(state: GameState, rng: () => number = Math.random): GameState {
  if (state.phase === 'gameOver') return state;

  // Handle auction if current auction bidder is a bot
  if (state.phase === 'auction' && state.auction) {
    const bidderId = state.auction.activeBidderIds[state.auction.currentBidderIndex];
    const bidder = state.players.find((p) => p.id === bidderId);
    if (!bidder || !bidder.isBot) return state;
    const tile = state.tiles[state.auction.tileId];
    const maxWilling = Math.min(bidder.money - 120, Math.floor((tile.price ?? 100) * 0.9));
    const nextBid = Math.max(10, state.auction.highestBid + 10);
    if (nextBid <= maxWilling && state.auction.highestBidderId !== bidderId) {
      return placeAuctionBid(state, bidderId, nextBid);
    }
    return passAuctionBid(state, bidderId);
  }

  const current = state.players[state.currentPlayerIndex];
  if (!current || !current.isBot) return state;

  if (state.phase === 'awaitingRoll') {
    if (current.inJail) {
      if (current.getOutOfJailCards > 0) {
        return useJailCard(state);
      }
      if (current.money >= 250) {
        return payJailFine(state);
      }
    }
    return rollDice(state, undefined, rng);
  }

  if (state.phase === 'awaitingDecision' && state.pending) {
    if (state.pending.kind === 'cardReveal') {
      return resolvePendingCard(state);
    }
    if (state.pending.kind === 'buyOrAuction' && state.pending.tileId !== undefined) {
      const tile = state.tiles[state.pending.tileId];
      const price = tile.price ?? 0;
      if (current.money >= price + 60) {
        return buyProperty(state);
      }
      if (current.money >= price && tile.colorGroup) {
        const groupIds = COLOR_GROUP_META[tile.colorGroup].tileIds;
        const ownsSome = groupIds.some((id) => state.ownership[id]?.ownerId === current.id);
        if (ownsSome) return buyProperty(state);
      }
      return startAuction(state);
    }
    if (state.pending.kind === 'debt' && state.pending.debtAmount) {
      // Try selling structures or mortgaging to cover debt
      let working = state;
      const ownedIds = Object.keys(working.ownership)
        .map(Number)
        .filter((id) => working.ownership[id].ownerId === current.id);

      for (const id of ownedIds) {
        while (
          working.players[working.currentPlayerIndex].money < (working.pending?.debtAmount ?? 0) &&
          canSellOnTile(working, current.id, id).allowed
        ) {
          working = sellStructure(working, current.id, id);
        }
      }
      for (const id of ownedIds) {
        if (
          working.players[working.currentPlayerIndex].money < (working.pending?.debtAmount ?? 0) &&
          canMortgageTile(working, current.id, id)
        ) {
          working = mortgageProperty(working, current.id, id);
        }
      }
      if (working.players[working.currentPlayerIndex].money >= (working.pending?.debtAmount ?? 0)) {
        return settleDebt(working);
      }
      return declareBankruptcy(working);
    }
  }

  if (state.phase === 'turnEnd') {
    // Bot builds if it owns a full monopoly and has comfortable cash reserve
    let working = state;
    const ownedIds = Object.keys(working.ownership)
      .map(Number)
      .filter((id) => working.ownership[id].ownerId === current.id);

    for (const id of ownedIds) {
      const botPlayer = working.players[working.currentPlayerIndex];
      const tile = working.tiles[id];
      if (
        tile.houseCost &&
        botPlayer.money >= tile.houseCost + 220 &&
        canBuildOnTile(working, current.id, id).allowed
      ) {
        working = buildStructure(working, current.id, id);
        break;
      }
    }
    return endTurn(working);
  }

  return state;
}
