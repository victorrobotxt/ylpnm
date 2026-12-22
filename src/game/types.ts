export type ColorGroup =
  | 'brown'
  | 'lightBlue'
  | 'pink'
  | 'orange'
  | 'red'
  | 'yellow'
  | 'green'
  | 'darkBlue';

export type TileType =
  | 'go'
  | 'property'
  | 'community'
  | 'tax'
  | 'transport'
  | 'chance'
  | 'jail'
  | 'utility'
  | 'freeParking'
  | 'goToJail';

export interface BoardTile {
  id: number;
  type: TileType;
  name: string;
  shortName: string;
  description: string;
  colorGroup?: ColorGroup;
  price?: number;
  houseCost?: number;
  rents?: [number, number, number, number, number, number]; // base, 1-4 panels, 1 glass table
  mortgage?: number;
  taxAmount?: number;
}

export type TokenId =
  | 'karuca'
  | 'sparky'
  | 'chessKnight'
  | 'goldRolex'
  | 'penguin'
  | 'butterKnife'
  | 'alaskaVodka'
  | 'hookah';

export interface TokenDefinition {
  id: TokenId;
  name: string;
  shortLabel: string;
  subtitle: string;
  accentColor: string;
}

export type CardDeckType = 'chance' | 'community';

export type CardEffect =
  | { kind: 'collect'; amount: number }
  | { kind: 'pay'; amount: number }
  | { kind: 'collectFromEach'; amount: number }
  | { kind: 'payEach'; amount: number }
  | { kind: 'moveTo'; tileId: number; passGoBonus: boolean; extraFine?: number }
  | { kind: 'moveRelative'; delta: number }
  | { kind: 'goToJail' }
  | { kind: 'getOutOfJail'; label: string }
  | { kind: 'repairs'; perPanel: number; perTable: number };

export interface GameCard {
  id: string;
  deck: CardDeckType;
  index: number;
  title: string;
  body: string;
  effect: CardEffect;
  image?: string;
}

export interface PlayerConfig {
  id: string;
  name: string;
  token: TokenId;
  isBot: boolean;
  color: string;
}

export interface PlayerState extends PlayerConfig {
  money: number;
  position: number;
  grade: number; // starts at 8 (8а), increments every pass of 15 СЕПТЕМВРИ
  inJail: boolean;
  jailTurns: number;
  getOutOfJailCards: number;
  bankrupt: boolean;
}

export interface PropertyOwnership {
  ownerId: string;
  panels: number; // 0..4 (Таванни пана)
  hasTable: boolean; // hotel equivalent (Стъклена маса)
  mortgaged: boolean;
}

export interface GameRulesConfig {
  useBibiAudi: boolean; // optional swap for tile #35
  freeParkingJackpot: boolean; // optional house rule: taxes/fines go to Stochna Gara parking
}

export interface LogEntry {
  id: number;
  turn: number;
  playerId?: string;
  text: string;
  tone: 'neutral' | 'positive' | 'negative' | 'special';
}

export interface AuctionState {
  tileId: number;
  highestBid: number;
  highestBidderId: string | null;
  activeBidderIds: string[];
  currentBidderIndex: number;
}

export interface TradeOffer {
  fromPlayerId: string;
  toPlayerId: string;
  offerCash: number;
  requestCash: number;
  offerTileIds: number[];
  requestTileIds: number[];
  offerJailCards: number;
  requestJailCards: number;
}

export interface PendingDecision {
  kind: 'buyOrAuction' | 'cardReveal' | 'debt';
  tileId?: number;
  card?: GameCard;
  debtAmount?: number;
  creditorId?: string | null; // null = Bank
  reason?: string;
}

export type TurnPhase =
  | 'awaitingRoll'
  | 'awaitingDecision'
  | 'auction'
  | 'turnEnd'
  | 'gameOver';

export interface GameState {
  rules: GameRulesConfig;
  tiles: BoardTile[];
  players: PlayerState[];
  ownership: Record<number, PropertyOwnership>;
  currentPlayerIndex: number;
  turnNumber: number;
  phase: TurnPhase;
  lastDice: [number, number] | null;
  doublesCount: number;
  canRollAgain: boolean;
  freeParkingPot: number;
  chanceDeck: string[];
  communityDeck: string[];
  pending: PendingDecision | null;
  auction: AuctionState | null;
  winnerId: string | null;
  logs: LogEntry[];
  nextLogId: number;
}

export interface BanknoteSpec {
  denomination: number;
  label: string;
  colorBg: string;
  colorBorder: string;
  colorInk: string;
  subtitle: string;
  featuredImage?: string;
}
