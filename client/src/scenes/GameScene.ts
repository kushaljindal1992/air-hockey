import Phaser from 'phaser';
import io from 'socket.io-client';
import { GameState, InputData, Player, Paddle } from '../types';
import { interpolateState } from '../utils/interpolate';

const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 500;
const PADDLE_RADIUS = 30;
const PUCK_RADIUS = 15;
const GOAL_WIDTH = 100;

export class GameScene extends Phaser.Scene {
  private socket: ReturnType<typeof io> | null = null;
  private gameState: GameState | null = null;
  private lastGameState: GameState | null = null;
  private lastUpdateTime: number = 0;
  private interpolationFactor: number = 0;
  private currentPlayerId: string = '';
  private isTouchActive: boolean = false;
  
  // Phaser game objects
  private table!: Phaser.GameObjects.Graphics;
  private centerLine!: Phaser.GameObjects.Graphics;
  private leftGoal!: Phaser.GameObjects.Rectangle;
  private rightGoal!: Phaser.GameObjects.Rectangle;
  private puck!: Phaser.GameObjects.Arc;
  private paddles: Map<string, Phaser.GameObjects.Container> = new Map();
  private paddleNames: Map<string, Phaser.GameObjects.Text> = new Map();
  private scorePanel!: Phaser.GameObjects.Container;
  private scoreBackground!: Phaser.GameObjects.Graphics;
  private scoreTexts: Phaser.GameObjects.Text[] = [];
  private playerNameTexts: Phaser.GameObjects.Text[] = [];
  private statusText!: Phaser.GameObjects.Text;
  private controlModeText!: Phaser.GameObjects.Text;
  private instructionsText!: Phaser.GameObjects.Text;
  
  // Input tracking
  private lastMouseX: number = 0;
  private lastMouseY: number = 0;
  private touchStartX: number = 0;
  private touchStartY: number = 0;

  constructor() {
    super('GameScene');
  }

  init(data: any) {
    // Get URL parameters
    const urlParams = new URLSearchParams(window.location.search);
    const roomId = urlParams.get('room');
    const playerName = urlParams.get('name') || `Player${Math.floor(Math.random() * 1000)}`;
    
    // Connect to server
    this.connectToServer(roomId, playerName);
  }

  preload() {
    // Preload any assets here if needed
  }

  create() {
    // Set up game world
    this.setupGameWorld();
    
    // Set up input handlers
    this.setupInputHandlers();
    
    // Set up event listeners for resize
    this.scale.on('resize', this.resizeGame, this);
    
    // Initialize timing
    this.lastUpdateTime = performance.now();
  }

  private setupGameWorld() {
    // Stadium background with radial gradient lighting effect
    const bg = this.add.graphics();
    // Create stadium atmosphere with spotlight effect
    const centerX = CANVAS_WIDTH / 2;
    const centerY = CANVAS_HEIGHT / 2;
    
    // Dark outer areas to simulate stadium seating
    bg.fillGradientStyle(0x0a0f0a, 0x0a0f0a, 0x0a0f0a, 0x0a0f0a);
    bg.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    
    // Stadium lights - create multiple light sources around the edges
    const lightRadius = 350;
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const lightX = centerX + Math.cos(angle) * 280;
      const lightY = centerY + Math.sin(angle) * 180;
      
      const light = this.add.graphics();
      light.fillGradientStyle(0x2a4a2a, 0x2a4a2a, 0x1a3a1a, 0x0a1a0a, 0.6, 0.6, 0.3, 0.1);
      light.fillCircle(lightX, lightY, lightRadius);
      light.setDepth(-3);
    }
    
    // Central playing area spotlight
    const spotlight = this.add.graphics();
    spotlight.fillGradientStyle(0x3a6a3a, 0x2a5a2a, 0x1a4a1a, 0x1a3a1a, 1, 0.8, 0.4, 0.2);
    spotlight.fillEllipse(centerX, centerY, CANVAS_WIDTH * 0.85, CANVAS_HEIGHT * 0.85);
    spotlight.setDepth(-2);

    // Table surface with minimal border (reduced from 20px total to 6px total)
    this.table = this.add.graphics();
    this.table.fillStyle(0x2d5a2d, 1);
    this.table.lineStyle(6, 0x555555, 1);
    this.table.fillRoundedRect(3, 3, CANVAS_WIDTH - 6, CANVAS_HEIGHT - 6, 12);
    this.table.strokeRoundedRect(3, 3, CANVAS_WIDTH - 6, CANVAS_HEIGHT - 6, 12);
    
    // Inner table with lighter color (reduced padding from 40px to 12px total)
    this.table.fillStyle(0x4a7c59, 1);
    this.table.fillRoundedRect(6, 6, CANVAS_WIDTH - 12, CANVAS_HEIGHT - 12, 8);
    
    // Add subtle inner glow instead of shadow
    const innerGlow = this.add.graphics();
    innerGlow.lineStyle(2, 0x6faa6f, 0.4);
    innerGlow.strokeRoundedRect(6, 6, CANVAS_WIDTH - 12, CANVAS_HEIGHT - 12, 8);
    innerGlow.setDepth(0.5);
    
    // Center circle
    const centerCircle = this.add.graphics();
    centerCircle.lineStyle(3, 0xffffff, 0.8);
    centerCircle.strokeCircle(CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, 50);
    centerCircle.setDepth(1);
    
    // Center line with improved styling (adjusted for reduced padding)
    this.centerLine = this.add.graphics();
    this.centerLine.lineStyle(3, 0xffffff, 0.6);
    this.centerLine.setDepth(1);
    // Draw dashed center line manually
    const dashHeight = 12;
    const gap = 10;
    for (let y = 10; y < CANVAS_HEIGHT - 10; y += dashHeight + gap) {
      if (Math.abs(y - CANVAS_HEIGHT / 2) > 55) { // Skip center circle area
        this.centerLine.strokeLineShape(new Phaser.Geom.Line(CANVAS_WIDTH / 2, y, CANVAS_WIDTH / 2, Math.min(y + dashHeight, CANVAS_HEIGHT - 10)));
      }
    }
    
    // Goals with improved styling (adjusted for reduced padding)
    const leftGoalBg = this.add.graphics();
    leftGoalBg.fillStyle(0x000000, 0.8);
    leftGoalBg.fillRoundedRect(-2, (CANVAS_HEIGHT - GOAL_WIDTH) / 2 - 5, 20, GOAL_WIDTH + 10, 5);
    
    this.leftGoal = this.add.rectangle(
      8,
      CANVAS_HEIGHT / 2,
      15,
      GOAL_WIDTH,
      0xffd700  // Gold color to match Player 1
    );
    this.leftGoal.setStrokeStyle(2, 0xffffff, 0.8);
    
    const rightGoalBg = this.add.graphics();
    rightGoalBg.fillStyle(0x000000, 0.8);
    rightGoalBg.fillRoundedRect(CANVAS_WIDTH - 18, (CANVAS_HEIGHT - GOAL_WIDTH) / 2 - 5, 20, GOAL_WIDTH + 10, 5);
    
    this.rightGoal = this.add.rectangle(
      CANVAS_WIDTH - 8,
      CANVAS_HEIGHT / 2,
      15,
      GOAL_WIDTH,
      0x00d4ff  // Cyan color to match Player 2
    );
    
    // Enhanced Puck with glow effect
    const puckGlow = this.add.circle(
      CANVAS_WIDTH / 2,
      CANVAS_HEIGHT / 2,
      PUCK_RADIUS + 8,
      0xffffff,
      0.3
    );
    puckGlow.setDepth(2);
    
    this.puck = this.add.circle(
      CANVAS_WIDTH / 2,
      CANVAS_HEIGHT / 2,
      PUCK_RADIUS,
      0xffffff
    );
    this.puck.setStrokeStyle(2, 0xe0e0e0, 1);
    this.puck.setDepth(3);
    
    // Enhanced Scoreboard
    this.scorePanel = this.add.container(CANVAS_WIDTH / 2, 50);
    this.scorePanel.setDepth(10);
    this.scorePanel.setScrollFactor(0);

    // Modern scoreboard background with gradient - made transparent
    const scoreBg = this.add.graphics();
    // Use transparent background so puck is visible behind scoreboard
    scoreBg.fillStyle(0x1a1a2e, 0.3); // Semi-transparent background
    scoreBg.fillRoundedRect(-220, -35, 440, 70, 20);
    
    // Border and glow effect
    scoreBg.lineStyle(3, 0x74b9ff, 0.8);
    scoreBg.strokeRoundedRect(-220, -35, 440, 70, 20);
    
    // Inner shadow effect - made more transparent
    const innerShadow = this.add.graphics();
    innerShadow.fillStyle(0x000000, 0.1); // Reduced opacity from 0.3 to 0.1
    innerShadow.fillRoundedRect(-215, -30, 430, 60, 17);
    
    // VS text in center
    const vsText = this.add.text(0, 2, 'VS', {
      fontSize: '18px',
      color: '#ffffff',
      fontFamily: 'Arial Black',
      fontStyle: 'bold',
      stroke: '#000',
      strokeThickness: 1
    }).setOrigin(0.5);
    vsText.setAlpha(0.55);

    const leftName = this.add.text(-150, -15, 'Player 1', {
      fontSize: '15px',
      color: '#ffd700',
      fontFamily: 'Inter, Arial',
      fontStyle: '600',
      shadow: {
        offsetX: 0,
        offsetY: 1,
        color: '#000',
        blur: 2,
        fill: true
      }
    }).setOrigin(0.5);
    leftName.setAlpha(0.92);

    const leftScore = this.add.text(-160, 10, '0', {
      fontSize: '32px',
      color: '#fffbe6',
      fontFamily: 'Inter, Arial Black',
      fontStyle: 'bold',
      shadow: {
        offsetX: 0,
        offsetY: 2,
        color: '#000',
        blur: 4,
        fill: true
      }
    }).setOrigin(0.5);

    const rightName = this.add.text(160, -15, 'Player 2', {
      fontSize: '14px',
      color: '#00d4ff',
      fontFamily: 'Inter, Arial',
      fontStyle: '600',
      shadow: {
        offsetX: 0,
        offsetY: 1,
        color: '#000',
        blur: 2,
        fill: true
      }
    }).setOrigin(0.5);
    rightName.setAlpha(0.92);

    const rightScore = this.add.text(160, 10, '0', {
      fontSize: '32px',
      color: '#e0f7fa',
      fontFamily: 'Inter, Arial Black',
      fontStyle: 'bold',
      shadow: {
        offsetX: 0,
        offsetY: 2,
        color: '#000',
        blur: 4,
        fill: true
      }
    }).setOrigin(0.5);

    this.scorePanel.add([scoreBg, innerShadow, leftName, leftScore, vsText, rightName, rightScore]);
    this.playerNameTexts = [leftName, rightName];
    this.scoreTexts = [leftScore, rightScore];
    this.scoreBackground = scoreBg; // Keep reference for color changes
    
    // Enhanced Status text with better styling
    this.statusText = this.add.text(
      CANVAS_WIDTH / 2,
      CANVAS_HEIGHT / 2,
      '',
      {
        fontSize: '28px',
        color: '#ffffff',
        fontFamily: 'Arial',
        fontStyle: 'bold',
        align: 'center',
        backgroundColor: 'rgba(15, 52, 96, 0.1)',
        
        padding: { left: 30, right: 30, top: 20, bottom: 20 },
        stroke: '#74b9ff',
        strokeThickness: 2
      }
    ).setOrigin(0.5).setVisible(false);
    this.statusText.setDepth(15);
    
    // Enhanced Control mode text
    this.controlModeText = this.add.text(
      18,
      18,
      '🖱️ Mouse Mode',
      {
        fontSize: '15px',
        color: '#ffffff',
        fontFamily: 'Inter, Arial',
        fontStyle: 'bold',
        backgroundColor: 'rgba(30, 41, 59, 0.72)',
        padding: { left: 10, right: 10, top: 4, bottom: 4 },
        shadow: {
          offsetX: 0,
          offsetY: 1,
          color: '#000',
          blur: 2,
          fill: true
        }
      }
    );
    this.controlModeText.setOrigin(0, 0);
    this.controlModeText.setAlpha(0.82);
    this.controlModeText.setDepth(10);
    this.controlModeText.setScrollFactor(0);


    // Enhanced Instructions banner
    this.instructionsText = this.add.text(
      CANVAS_WIDTH / 2,
      CANVAS_HEIGHT - 25,
      'Move your paddle with the mouse or a finger. Score 7 to win! (ESC to exit)',
      {
        fontSize: '16px',
        color: '#ffffff',
        fontFamily: 'Arial',
        fontStyle: 'bold',
        align: 'center',
        backgroundColor: 'rgba(26, 58, 26, 0.9)',
        padding: { left: 20, right: 20, top: 8, bottom: 8 },
        stroke: '#4a7c59',
        strokeThickness: 1
      }
    ).setOrigin(0.5, 1);
    this.instructionsText.setDepth(10);
    this.instructionsText.setScrollFactor(0);

    this.time.delayedCall(8000, () => {
      if (this.instructionsText) {
        this.tweens.add({
          targets: this.instructionsText,
          alpha: 0,
          duration: 800,
          onComplete: () => this.instructionsText.setVisible(false)
        });
      }
    });
  }

  private setupInputHandlers() {
    // Mouse / pointer input
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!this.gameState || this.gameState.state !== 'playing') return;

      // Update pointer positions for mouse and touch. Some Phaser pointer properties
      // (like pointerType or isTouch) are not present in the shipped d.ts, so use any.
      this.lastMouseX = pointer.x;
      this.lastMouseY = pointer.y;

      this.sendPaddlePosition(pointer.x, pointer.y);
    });
    
    // Touch input
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (!this.gameState || this.gameState.state !== 'playing') return;

      const p = pointer as any;
      const isTouch = p.pointerType === 'touch' || p.isTouch === true;

      if (pointer.isDown && isTouch) {
        this.isTouchActive = true;
        this.controlModeText.setText('📱 Touch Mode');
        this.sendPaddlePosition(pointer.x, pointer.y);
      }
    });
    
    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      const p = pointer as any;
      const isTouch = p.pointerType === 'touch' || p.isTouch === true;
      if (isTouch) {
        this.isTouchActive = false;
        this.controlModeText.setText('🖱️ Mouse Mode');
      }
    });
    
    // Keyboard handler for ESC to leave game
    this.input.keyboard?.on('keydown-ESC', () => {
      if (this.gameState?.state === 'ended') {
        window.location.href = '/';
      }
    }, this);
  }

  private connectToServer(roomId: string | null, playerName: string) {
    if (!roomId) {
      alert('No room specified');
      window.location.href = '/';
      return;
    }
    
  // Vite exposes env variables via import.meta.env
  const SERVER_URL = (import.meta as any).env?.VITE_SERVER_URL || 'https://air-hockey-server-bjr635i5za-uc.a.run.app';
    
    this.socket = io(SERVER_URL, {
      transports: ['websocket'],
      query: { roomId, playerName }
    });
    
    this.socket.on('connect', () => {
      console.log('Connected to server');
      this.currentPlayerId = this.socket?.id || '';
      
      // Send join event to properly register with the room
      if (this.socket) {
        console.log('Sending join event:', { roomId, playerName });
        this.socket.emit('join', { roomId, playerName });
      }
    });
    
    this.socket.on('gameState', (state: GameState) => {
      this.lastGameState = this.gameState;
      this.gameState = state;
      this.lastUpdateTime = performance.now();
      
      // Immediately update scores when we receive new game state
      if (this.gameState) {
        this.updateScores(this.gameState);
        this.updateGameStateUI(this.gameState);
      }
    });
    
    this.socket.on('welcome', (data: any) => {
      console.log('Welcome! Joined room successfully');
    });
    
    this.socket.on('playerJoined', (player: any) => {
      console.log('Another player joined:', player.name);
    });
    
    this.socket.on('error', (message: string) => {
      alert(`Error: ${message}`);
    });
    
    this.socket.on('disconnect', () => {
      console.log('Disconnected from server');
    });
  }

private sendPaddlePosition(x: number, y: number) {
  if (!this.socket || !this.gameState) return;

  // Convert from screen coordinates to *game canvas* coordinates
  const camera = this.cameras.main;
  const canvasX = (x + camera.scrollX) / camera.zoom;
  const canvasY = (y + camera.scrollY) / camera.zoom;

  // Clamp to valid game canvas bounds - adjusted for actual playable area
  // Table border (3px) + padding (6px) = 9px from edge
  const edgeOffset = 9 + PADDLE_RADIUS;
  const minX = edgeOffset;
  const maxX = CANVAS_WIDTH - edgeOffset;
  const minY = edgeOffset;
  const maxY = CANVAS_HEIGHT - edgeOffset;

  const clampedX = Math.max(minX, Math.min(maxX, canvasX));
  const clampedY = Math.max(minY, Math.min(maxY, canvasY));

  const input: Omit<InputData, 'playerId' | 'timestamp'> = {
    type: 'move',
    x: clampedX,
    y: clampedY
  };

  const fullInput: InputData = {
    ...input,
    playerId: this.socket.id,
    timestamp: Date.now()
  };

  this.socket.emit('input', fullInput);
}
  update(time: number, delta: number) {
    if (!this.gameState) return;
    
    // Calculate interpolation factor
    const now = performance.now();
    const timeSinceLastUpdate = now - this.lastUpdateTime;
    this.interpolationFactor = Math.min(timeSinceLastUpdate / (1000 / 60), 1);
    
    // Interpolate game state for smooth rendering
    const interpolatedState = interpolateState(this.gameState, this.lastGameState, this.interpolationFactor);
    
    // Update puck position
    this.puck.setPosition(interpolatedState.puck.x, interpolatedState.puck.y);
    
    // Update paddles
    this.updatePaddles(interpolatedState);
    
    // Update scores
    this.updateScores(interpolatedState);
    
    // Update game state UI
    this.updateGameStateUI(interpolatedState);
  }

  private updatePaddles(state: GameState) {
    // Update or create paddles and name labels
    const playerMap = new Map<string, Player>();
    state.players.forEach(p => playerMap.set(p.id, p));

    Object.entries(state.paddles).forEach(([playerId, paddlePos]) => {
      let paddleContainer = this.paddles.get(playerId);
      let nameText = this.paddleNames.get(playerId);

      if (!paddleContainer) {
        // Create new paddle with glow effect - using relative positions (0,0)
        const paddleGlow = this.add.circle(
          0,
          0,
          PADDLE_RADIUS + 6,
          playerId === this.currentPlayerId ? 0xffcc00 : 0x00ccff,
          0.3
        );
        
        const paddleCircle = this.add.circle(
          0,
          0,
          PADDLE_RADIUS,
          playerId === this.currentPlayerId ? 0xffd700 : 0x1e90ff
        );
        paddleCircle.setStrokeStyle(3, 0xffffff, 0.8);
        
        // Add inner highlight
        const paddleHighlight = this.add.circle(
          0,
          0,
          PADDLE_RADIUS - 8,
          0xffffff,
          0.4
        );

        // Create name text as part of the container
        const player = playerMap.get(playerId);
        const displayName = player ? (player.id === this.currentPlayerId ? `${player.name} (You)` : player.name) : 'Player';
        nameText = this.add.text(0, -PADDLE_RADIUS - 8, displayName, {
          fontSize: '12px',
          color: playerId === this.currentPlayerId ? '#ffd700' : '#00d4ff',
          fontFamily: 'Arial',
          fontStyle: 'bold',
          align: 'center',
          backgroundColor: 'rgba(0,0,0,0.8)',
          padding: { left: 6, right: 6, top: 2, bottom: 2 }
        }).setOrigin(0.5);
        
        paddleContainer = this.add.container(paddlePos.x, paddlePos.y, [paddleGlow, paddleCircle, paddleHighlight, nameText]);
        paddleContainer.setDepth(4);
        this.paddles.set(playerId, paddleContainer);
        this.paddleNames.set(playerId, nameText);
      } else {
        // Update name text content and color
        const player = playerMap.get(playerId);
        const displayName = player ? (player.id === this.currentPlayerId ? `${player.name} (You)` : player.name) : 'Player';
        if (nameText) {
          nameText.setText(displayName);
          nameText.setColor(playerId === this.currentPlayerId ? '#ffd700' : '#00d4ff');
        }
      }
      
      // Update container position - this moves both paddle and name together
      paddleContainer.setPosition(paddlePos.x, paddlePos.y);
    });

    // Remove paddles and names for disconnected players
    for (const [playerId, paddleContainer] of this.paddles.entries()) {
      if (!state.paddles[playerId]) {
        paddleContainer.destroy();
        this.paddles.delete(playerId);
        const nameText = this.paddleNames.get(playerId);
        if (nameText) {
          nameText.destroy();
          this.paddleNames.delete(playerId);
        }
      }
    }
  }

  private updateScores(state: GameState) {
    const orderedPlayers = this.getOrderedPlayers(state);

    orderedPlayers.forEach((player, index) => {
      const scoreText = this.scoreTexts[index];
      const nameText = this.playerNameTexts[index];

      if (!scoreText || !nameText) return;

      if (player) {
        const isSelf = player.id === this.currentPlayerId;
        const displayName = player.name || (isSelf ? 'You' : `Player ${index + 1}`);
        nameText.setText(isSelf ? `${displayName} (You)` : displayName);
        nameText.setColor(isSelf ? '#ffd700' : '#00d4ff');
        scoreText.setText(player.score.toString());
      } else {
        const fallbackName = index === 0 ? 'You' : 'Waiting...';
        nameText.setText(fallbackName);
        nameText.setColor('#cccccc');
        scoreText.setText('0');
      }
    });

    if (this.scoreBackground) {
      if (state.state === 'ended' && state.winnerId) {
        const winnerIndex = orderedPlayers.findIndex(player => player?.id === state.winnerId);
        this.scoreBackground.clear();
        if (winnerIndex === 0) {
          // Winner background - semi-transparent green
          this.scoreBackground.fillStyle(0x4caf50, 0.4);
        } else if (winnerIndex === 1) {
          // Winner background - semi-transparent blue
          this.scoreBackground.fillStyle(0x2196f3, 0.4);
        } else {
          // Default background - semi-transparent
          this.scoreBackground.fillStyle(0x1a1a2e, 0.3);
        }
        this.scoreBackground.fillRoundedRect(-220, -35, 440, 70, 20);
        this.scoreBackground.lineStyle(3, 0x74b9ff, 0.8);
        this.scoreBackground.strokeRoundedRect(-220, -35, 440, 70, 20);
      } else {
        this.scoreBackground.clear();
        // Default background - semi-transparent
        this.scoreBackground.fillStyle(0x1a1a2e, 0.3);
        this.scoreBackground.fillRoundedRect(-220, -35, 440, 70, 20);
        this.scoreBackground.lineStyle(3, 0x74b9ff, 0.8);
        this.scoreBackground.strokeRoundedRect(-220, -35, 440, 70, 20);
      }
    }
  }

  private getOrderedPlayers(state: GameState): (Player | null)[] {
    if (!state.players || state.players.length === 0) {
      return [null, null];
    }

    const players = state.players.slice(0, 2);
    players.sort((a, b) => {
      if (a.id === this.currentPlayerId) return -1;
      if (b.id === this.currentPlayerId) return 1;
      return a.name.localeCompare(b.name);
    });

    return [players[0] ?? null, players[1] ?? null];
  }

  private updateGameStateUI(state: GameState) {
    if (state.state === 'waiting') {
      this.statusText.setVisible(true);
      this.statusText.setText('Waiting for opponent...');
    } else if (state.state === 'ended') {
      this.statusText.setVisible(true);
      const winner = state.players.find(p => p.id === state.winnerId);
      this.statusText.setText(`Winner: ${winner?.name || 'Player'}\nPress ESC to return to lobby`);
    } else {
      this.statusText.setVisible(false);
    }
  }

  private resizeGame(gameSize: any, baseSize: any, displaySize: any, resolution: any) {
    // Calculate optimal scale to fit screen while maintaining aspect ratio
    const scaleX = displaySize.width / CANVAS_WIDTH;
    const scaleY = displaySize.height / CANVAS_HEIGHT;
    const scale = Math.min(scaleX, scaleY) * 0.95; // 95% to leave some margin
    
    // Set camera zoom for proper scaling
    this.cameras.main.setZoom(scale);
    
    // Center the game on screen
    const offsetX = (displaySize.width - CANVAS_WIDTH * scale) / 2;
    const offsetY = (displaySize.height - CANVAS_HEIGHT * scale) / 2;
    this.cameras.main.scrollX = -offsetX / scale;
    this.cameras.main.scrollY = -offsetY / scale;
    
    // Update UI element positions to ensure they stay in place
    this.scorePanel.setPosition(CANVAS_WIDTH / 2, 50);
    this.controlModeText.setPosition(25, CANVAS_HEIGHT - 25);
  this.controlModeText.setPosition(18, 18);
    this.instructionsText.setPosition(CANVAS_WIDTH / 2, CANVAS_HEIGHT - 25);
    this.statusText.setPosition(CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2);
    
    // Ensure UI elements remain visible and properly scaled
    const uiScale = Math.max(0.8, Math.min(1.2, scale));
    this.scorePanel.setScale(uiScale);
    this.controlModeText.setScale(uiScale);
    this.instructionsText.setScale(uiScale);
    this.statusText.setScale(uiScale);
  }

  shutdown() {
    if (this.socket) {
      this.socket.disconnect();
    }
  }
}