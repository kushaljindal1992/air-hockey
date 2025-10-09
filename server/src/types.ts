export interface Player {
  id: string;
  name: string;
  score: number;
  connected: boolean;
  socketId: string;
  paddle: Paddle;
}

export interface Puck {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export interface Paddle {
  x: number;
  y: number;
}

export interface GameState {
  roomId: string;
  players: Player[];
  puck: Puck;
  paddles: Record<string, Paddle>;
  state: 'waiting' | 'playing' | 'ended';
  winnerId?: string;
  lastUpdate: number;
  timestamp: number;
}

export interface InputData {
  type: 'move';
  x: number;
  y: number;
  playerId: string;
  timestamp: number;
}

export interface ValidatedInput {
  playerId: string;
  x: number;
  y: number;
  timestamp: number;
}