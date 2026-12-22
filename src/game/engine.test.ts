import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BANKNOTES,
  CHANCE_CARDS,
  COMMUNITY_CARDS,
  DEFAULT_PLAYERS,
  TOKENS,
  buildBoardTiles,
} from './data';
import {
  buildStructure,
  buyProperty,
  calculateRent,
  canBuildOnTile,
  createInitialState,
  declareBankruptcy,
  endTurn,
  getBankSupply,
  mortgageProperty,
  payJailFine,
  resolvePendingCard,
  rollDice,
  sellStructure,
  startAuction,
  placeAuctionBid,
  passAuctionBid,
} from './engine';

test('board data has exact 40 tiles, 16 Chance, 16 Community Chest, 8 tokens, 7 banknotes', () => {
  const tiles = buildBoardTiles(false);
  assert.equal(tiles.length, 40);
  assert.equal(CHANCE_CARDS.length, 16);
  assert.equal(COMMUNITY_CARDS.length, 16);
  assert.equal(TOKENS.length, 8);
  assert.equal(BANKNOTES.length, 7);

  // Check key tiles
  assert.equal(tiles[0].name, '15 СЕПТЕМВРИ');
  assert.equal(tiles[10].name, 'СОФИЙСКИ ЦЕНТРАЛЕН ЗАТВОР');
  assert.equal(tiles[20].name, 'ПАРКИНГЪТ НА СТОЧНА ГАРА');
  assert.equal(tiles[30].name, 'ВИКА ТЕ ДИРЕКТОРЪТ (АНТОАН ТОНЕВ)');
  assert.equal(tiles[39].name, 'Зала „Black & White“ (ул. Св. Киприян 60)');
  assert.equal(tiles[39].price, 400);
  assert.deepEqual(tiles[39].rents, [50, 200, 600, 1400, 1700, 2000]);

  // Optional Bibi Audi swap
  const swapped = buildBoardTiles(true);
  assert.equal(swapped[35].name, 'Аудито на Биби');
});

test('passing 15 СЕПТЕМВРИ awards +200 лв. and increments grade from 8а to 9а', () => {
  let state = createInitialState(DEFAULT_PLAYERS.slice(0, 2), undefined, () => 0.1);
  state = {
    ...state,
    players: state.players.map((p, idx) => (idx === 0 ? { ...p, position: 38 } : p)),
  };
  const next = rollDice(state, [2, 3]); // lands on tile 3
  assert.equal(next.players[0].position, 3);
  assert.equal(next.players[0].grade, 9);
  assert.equal(next.players[0].money, 1700);
});

test('rent calculation scales for monopoly, panels, glass table, transports, and utilities', () => {
  let state = createInitialState(DEFAULT_PLAYERS.slice(0, 2), undefined, () => 0.1);
  // Give p1 Brown tile #1 only
  state.ownership[1] = { ownerId: 'p1', panels: 0, hasTable: false, mortgaged: false };
  assert.equal(calculateRent(state, 1, 7), 2);

  // Complete Brown monopoly (#1 and #3) -> double base rent
  state.ownership[3] = { ownerId: 'p1', panels: 0, hasTable: false, mortgaged: false };
  assert.equal(calculateRent(state, 1, 7), 4);
  assert.equal(calculateRent(state, 3, 7), 8);

  // Add 2 Таванни пана on #1 -> 30 лв.
  state.ownership[1].panels = 2;
  assert.equal(calculateRent(state, 1, 7), 30);

  // Upgrade to Стъклена маса -> 250 лв.
  state.ownership[1].panels = 0;
  state.ownership[1].hasTable = true;
  assert.equal(calculateRent(state, 1, 7), 250);

  // Transports: 1 -> 25, 2 -> 50, 4 -> 200
  state.ownership[5] = { ownerId: 'p1', panels: 0, hasTable: false, mortgaged: false };
  assert.equal(calculateRent(state, 5, 7), 25);
  state.ownership[15] = { ownerId: 'p1', panels: 0, hasTable: false, mortgaged: false };
  assert.equal(calculateRent(state, 5, 7), 50);
  state.ownership[25] = { ownerId: 'p1', panels: 0, hasTable: false, mortgaged: false };
  state.ownership[35] = { ownerId: 'p1', panels: 0, hasTable: false, mortgaged: false };
  assert.equal(calculateRent(state, 5, 7), 200);

  // Utilities: 1 -> 4x dice, 2 -> 10x dice
  state.ownership[12] = { ownerId: 'p1', panels: 0, hasTable: false, mortgaged: false };
  assert.equal(calculateRent(state, 12, 8), 32);
  state.ownership[28] = { ownerId: 'p1', panels: 0, hasTable: false, mortgaged: false };
  assert.equal(calculateRent(state, 12, 8), 80);
});

test('even building rules and bank supply of 32 panels / 12 glass tables', () => {
  let state = createInitialState(DEFAULT_PLAYERS.slice(0, 2), undefined, () => 0.1);
  state.ownership[1] = { ownerId: 'p1', panels: 0, hasTable: false, mortgaged: false };
  state.ownership[3] = { ownerId: 'p1', panels: 0, hasTable: false, mortgaged: false };

  // Build 1 panel on #1
  state = buildStructure(state, 'p1', 1);
  assert.equal(state.ownership[1].panels, 1);
  assert.equal(getBankSupply(state.ownership).panelsRemaining, 31);

  // Cannot build 2nd panel on #1 while #3 has 0
  assert.equal(canBuildOnTile(state, 'p1', 1).allowed, false);
  // Can build 1st panel on #3
  assert.equal(canBuildOnTile(state, 'p1', 3).allowed, true);
  state = buildStructure(state, 'p1', 3);

  // Sell panel from #1 refunds 25 лв.
  const cashBefore = state.players[0].money;
  state = sellStructure(state, 'p1', 1);
  assert.equal(state.ownership[1].panels, 0);
  assert.equal(state.players[0].money, cashBefore + 25);
});

test('jail entry via 3 consecutive doubles and exit via paying 50 лв. fine', () => {
  let state = createInitialState(DEFAULT_PLAYERS.slice(0, 2), undefined, () => 0.1);
  // First double: 1+1 -> tile 2 (Community Chest), simulate no card block by jumping to 10 (visiting)
  state = { ...state, doublesCount: 2, phase: 'awaitingRoll' };
  state = rollDice(state, [3, 3]);
  assert.equal(state.players[0].inJail, true);
  assert.equal(state.players[0].position, 10);

  state = endTurn(state); // p2
  state = endTurn(state); // back to p1
  const beforeFine = state.players[0].money;
  state = payJailFine(state);
  assert.equal(state.players[0].inJail, false);
  assert.equal(state.players[0].money, beforeFine - 50);
});

test('buying property, auctioning, and mortgaging work cleanly', () => {
  let state = createInitialState(DEFAULT_PLAYERS.slice(0, 2), undefined, () => 0.1);
  state = rollDice(state, [1, 2]); // lands on tile #3 (60 лв.)
  assert.equal(state.pending?.kind, 'buyOrAuction');
  state = buyProperty(state);
  assert.equal(state.ownership[3]?.ownerId, 'p1');
  assert.equal(state.players[0].money, 1440);

  // Mortgage #3 for +30 лв.
  state = mortgageProperty(state, 'p1', 3);
  assert.equal(state.ownership[3].mortgaged, true);
  assert.equal(state.players[0].money, 1470);

  // Auction test on tile #6
  state = endTurn(state);
  state = rollDice(state, [2, 4]); // p2 lands on #6
  state = startAuction(state);
  state = placeAuctionBid(state, 'p1', 40);
  state = passAuctionBid(state, 'p2');
  assert.equal(state.ownership[6]?.ownerId, 'p1');
  assert.equal(state.players[0].money, 1430);
});

test('repair card charges 25/panel + 100/table and bankruptcy declares winner', () => {
  let state = createInitialState(DEFAULT_PLAYERS.slice(0, 2), undefined, () => 0.1);
  state.ownership[1] = { ownerId: 'p1', panels: 2, hasTable: false, mortgaged: false };
  state.ownership[3] = { ownerId: 'p1', panels: 0, hasTable: true, mortgaged: false };
  const repairCard = CHANCE_CARDS.find((c) => c.id === 'ch-10')!;
  state = {
    ...state,
    phase: 'awaitingDecision',
    pending: { kind: 'cardReveal', card: repairCard },
  };
  const before = state.players[0].money;
  state = resolvePendingCard(state);
  // 2 * 25 + 1 * 100 = 150
  assert.equal(state.players[0].money, before - 150);

  // Bankruptcy makes p2 the winner
  state = declareBankruptcy(state);
  assert.equal(state.phase, 'gameOver');
  assert.equal(state.winnerId, 'p2');
});
