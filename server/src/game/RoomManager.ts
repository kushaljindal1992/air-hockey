import { GameState, Player, InputData, ValidatedInput } from '../types';
import { PhysicsEngine } from './PhysicsEngine';

export class RoomManager {
  private rooms: Map<string, GameState> = new Map();
  private inputBuffers: Map<string, ValidatedInput[]> = new Map();
  private gameIntervals: Map<string, NodeJS.Timeout> = new Map();
  private broadcastCallback?: (roomId: string, state: GameState) => void;
  
  createRoom(roomId: string): GameState {
    const initialState: GameState = {
      roomId,
      players: [],
      puck: {
        x: 400,
        y: 250,
        vx: (Math.random() - 0.5) * 200,
        vy: (Math.random() - 0.5) * 200
      },
      paddles: {},
      state: 'waiting',
      lastUpdate: Date.now(),
      timestamp: Date.now()
    };
    
    this.rooms.set(roomId, initialState);
    this.inputBuffers.set(roomId, []);
    
    return initialState;
  }
  
  getRoom(roomId: string): GameState | undefined {
    return this.rooms.get(roomId);
  }
  
  addPlayer(roomId: string, playerId: string, playerName: string, socketId: string): boolean {
    const room = this.getRoom(roomId);
    if (!room || room.players.length >= 2) {
      return false;
    }
    
    // Initialize paddle position based on player number
    const paddleX = room.players.length === 0 ? 200 : 600;
    const paddleY = 250;
    
    const player: Player = {
      id: playerId,
      name: playerName,
      score: 0,
      connected: true,
      socketId,
      paddle: { x: paddleX, y: paddleY }
    };
    
    room.players.push(player);
    this.syncPaddles(room);
    room.timestamp = Date.now();
    
    // Start game if we have 2 players
    if (room.players.length === 2 && room.state === 'waiting') {
      room.state = 'playing';
      this.startGameLoop(roomId);
    }
    
    this.broadcastState(roomId);

    return true;
  }
  
  removePlayer(roomId: string, socketId: string): boolean {
    const room = this.getRoom(roomId);
    if (!room) return false;
    
    const playerIndex = room.players.findIndex(p => p.socketId === socketId);
    if (playerIndex === -1) return false;
    
    // Mark as disconnected
    room.players[playerIndex].connected = false;
    room.timestamp = Date.now();
    
    // If game was playing, end it after timeout if player doesn't reconnect
    if (room.state === 'playing') {
      setTimeout(() => {
        const updatedRoom = this.getRoom(roomId);
        if (!updatedRoom) return;
        
        const playerStillDisconnected = updatedRoom.players[playerIndex]?.connected === false;
        if (playerStillDisconnected) {
          updatedRoom.state = 'ended';
          // Award win to remaining player
          const otherPlayer = updatedRoom.players.find((_, idx) => idx !== playerIndex);
          if (otherPlayer) {
            updatedRoom.winnerId = otherPlayer.id;
          }
          
          // Stop game loop
          this.stopGameLoop(roomId);
          this.broadcastState(roomId, updatedRoom);
        }
      }, 10000); // 10 second grace period
    }
    
    this.broadcastState(roomId);

    return true;
  }
  
  reconnectPlayer(roomId: string, socketId: string, newSocketId: string): boolean {
    const room = this.getRoom(roomId);
    if (!room) return false;
    
    const player = room.players.find(p => p.socketId === socketId);
    if (!player) return false;
    
    player.socketId = newSocketId;
    player.connected = true;
    
    return true;
  }
  
  processInput(roomId: string, inputData: InputData): boolean {
    const room = this.getRoom(roomId);
    if (!room || room.state !== 'playing') return false;
    
    const player = room.players.find(p => p.id === inputData.playerId);
    if (!player || !player.connected) return false;
    
    // Server-side validation
    if (!this.validateInput(inputData, player.paddle)) {
      return false;
    }
    
    // Add to input buffer
    const validatedInput: ValidatedInput = {
      playerId: inputData.playerId,
      x: inputData.x,
      y: inputData.y,
      timestamp: inputData.timestamp
    };
    
    const buffer = this.inputBuffers.get(roomId) || [];
    buffer.push(validatedInput);
    this.inputBuffers.set(roomId, buffer);
    
    return true;
  }
  
  private validateInput(input: InputData, currentPaddle: { x: number, y: number }): boolean {
    // Basic validation - in production, add more sophisticated cheat detection
    if (input.x < 0 || input.x > 800 || input.y < 0 || input.y > 500) {
      return false; // Out of bounds
    }
    
    // Could also validate against excessive speed changes, etc.
    return true;
  }
  
  private startGameLoop(roomId: string) {
    // Stop any existing interval
    this.stopGameLoop(roomId);
    
    const interval = setInterval(() => {
      const room = this.getRoom(roomId);
      if (!room) {
        clearInterval(interval);
        this.gameIntervals.delete(roomId);
        return;
      }

      if (room.state !== 'playing') {
        clearInterval(interval);
        this.gameIntervals.delete(roomId);
        return;
      }
      
      // Get inputs since last frame
      const inputBuffer = this.inputBuffers.get(roomId) || [];
      this.inputBuffers.set(roomId, []); // Clear buffer
      
      // Calculate delta time (aim for 60 FPS)
      const now = Date.now();
      const deltaTime = now - room.lastUpdate;
      
      // Update physics
      PhysicsEngine.update(room, deltaTime, inputBuffer);
  this.syncPaddles(room);
  room.timestamp = Date.now();
      
      this.broadcastState(roomId, room);

      // Check if game should end
      const latestRoom = this.getRoom(roomId);
      if (latestRoom && latestRoom.state === 'ended') {
        clearInterval(interval);
        this.gameIntervals.delete(roomId);
      }
    }, 1000 / 60); // 60 FPS
    
    this.gameIntervals.set(roomId, interval);
  }
  
  private stopGameLoop(roomId: string) {
    const interval = this.gameIntervals.get(roomId);
    if (interval) {
      clearInterval(interval);
      this.gameIntervals.delete(roomId);
    }
  }
  
  cleanupRoom(roomId: string) {
    this.stopGameLoop(roomId);
    this.rooms.delete(roomId);
    this.inputBuffers.delete(roomId);
  }

  private syncPaddles(room: GameState) {
    const paddles: Record<string, { x: number; y: number }> = {};
    room.players.forEach(player => {
      paddles[player.id] = { ...player.paddle };
    });
    room.paddles = paddles;
  }

  setBroadcastCallback(callback: (roomId: string, state: GameState) => void) {
    this.broadcastCallback = callback;
  }

  private broadcastState(roomId: string, stateOverride?: GameState) {
    if (!this.broadcastCallback) return;
    const state = stateOverride ?? this.getRoom(roomId);
    if (!state) return;
    this.broadcastCallback(roomId, state);
  }
}