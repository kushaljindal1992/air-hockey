import { GameState, Paddle, ValidatedInput } from '../types';

const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 500;
const PADDLE_RADIUS = 30;
const PUCK_RADIUS = 15;
const GOAL_WIDTH = 100;
const FRICTION = 0.98; // Puck friction
const MAX_PUCK_SPEED = 800;
const MAX_PADDLE_SPEED = 600; // pixels per second

export class PhysicsEngine {
  static update(gameState: GameState, deltaTime: number, inputs: ValidatedInput[]) {
    const dt = deltaTime / 1000; // Convert to seconds

    // Apply inputs to paddles
    this.applyInputs(gameState, inputs, dt);

    // Update puck position
    this.updatePuck(gameState, dt);

    // Check collisions
    this.checkCollisions(gameState);

    // Check goals
    this.checkGoals(gameState);

    // Update timestamp
    gameState.lastUpdate = Date.now();
  }

  private static applyInputs(gameState: GameState, inputs: ValidatedInput[], dt: number) {
    inputs.forEach(input => {
      const player = gameState.players.find(p => p.id === input.playerId);
      if (!player) return;

      // Validate paddle movement (server authoritative)
      const dx = input.x - player.paddle.x;
      const dy = input.y - player.paddle.y;
      const distance = Math.sqrt(dx * dx + dy * dy);

      // Calculate max allowed movement based on speed limit
      const maxDistance = MAX_PADDLE_SPEED * dt;

      if (distance > maxDistance && distance > 0) {
        // Scale down movement to respect speed limit
        const scale = maxDistance / distance;
        player.paddle.x += dx * scale;
        player.paddle.y += dy * scale;
      } else {
        player.paddle.x = input.x;
        player.paddle.y = input.y;
      }

      // Constrain paddle to bounds
      this.constrainPaddle(player.paddle);
    });
  }

  private static constrainPaddle(paddle: Paddle) {
    // Keep paddle within table bounds
    const minX = PADDLE_RADIUS;
    const maxX = CANVAS_WIDTH - PADDLE_RADIUS;
    const minY = PADDLE_RADIUS;
    const maxY = CANVAS_HEIGHT - PADDLE_RADIUS ;

    

    paddle.x = Math.max(minX, Math.min(maxX, paddle.x));
    paddle.y = Math.max(minY, Math.min(maxY, paddle.y));

  }

  private static updatePuck(gameState: GameState, dt: number) {
    // Apply velocity
    gameState.puck.x += gameState.puck.vx * dt;
    gameState.puck.y += gameState.puck.vy * dt;

    // Apply friction
    gameState.puck.vx *= FRICTION;
    gameState.puck.vy *= FRICTION;

    // Speed limit
    const speed = Math.sqrt(gameState.puck.vx * gameState.puck.vx + gameState.puck.vy * gameState.puck.vy);
    if (speed > MAX_PUCK_SPEED) {
      const ratio = MAX_PUCK_SPEED / speed;
      gameState.puck.vx *= ratio;
      gameState.puck.vy *= ratio;
    }
  }

  private static checkCollisions(gameState: GameState) {
    const puck = gameState.puck;

    // Wall collisions (top and bottom)
    if (puck.y - PUCK_RADIUS <= 0) {
      puck.y = PUCK_RADIUS;
      puck.vy = Math.abs(puck.vy); // Reverse Y velocity
    } else if (puck.y + PUCK_RADIUS >= CANVAS_HEIGHT) {
      puck.y = CANVAS_HEIGHT - PUCK_RADIUS;
      puck.vy = -Math.abs(puck.vy); // Reverse Y velocity
    }

    // Side walls (excluding goal areas)
    const goalTop = (CANVAS_HEIGHT - GOAL_WIDTH) / 2;
    const goalBottom = goalTop + GOAL_WIDTH;

    // Left wall
    if (puck.x - PUCK_RADIUS <= 0) {
      // Check if puck is in goal area
      if (puck.y < goalTop || puck.y > goalBottom) {
        puck.x = PUCK_RADIUS;
        puck.vx = Math.abs(puck.vx); // Reverse X velocity
      }
    }

    // Right wall
    if (puck.x + PUCK_RADIUS >= CANVAS_WIDTH) {
      // Check if puck is in goal area
      if (puck.y < goalTop || puck.y > goalBottom) {
        puck.x = CANVAS_WIDTH - PUCK_RADIUS;
        puck.vx = -Math.abs(puck.vx); // Reverse X velocity
      }
    }

    // Paddle collisions
    gameState.players.forEach(player => {
      const paddle = player.paddle;
      const dx = puck.x - paddle.x;
      const dy = puck.y - paddle.y;
      const distance = Math.sqrt(dx * dx + dy * dy);

      if (distance < PADDLE_RADIUS + PUCK_RADIUS) {
        // Collision detected
        // Normalize collision vector
        const nx = dx / distance;
        const ny = dy / distance;

        // Reflect velocity
        const dotProduct = puck.vx * nx + puck.vy * ny;
        puck.vx -= 2 * dotProduct * nx;
        puck.vy -= 2 * dotProduct * ny;

        // Move puck away from paddle to prevent sticking
        const separation = PADDLE_RADIUS + PUCK_RADIUS - distance;
        puck.x += nx * separation;
        puck.y += ny * separation;

        // Add small boost based on paddle speed (simplified)
        puck.vx *= 1.1;
        puck.vy *= 1.1;
      }
    });
  }

  private static checkGoals(gameState: GameState) {
    const puck = gameState.puck;
    const goalTop = (CANVAS_HEIGHT - GOAL_WIDTH) / 2;
    const goalBottom = goalTop + GOAL_WIDTH;

    // Left goal
    if (puck.x - PUCK_RADIUS <= 0 && puck.y >= goalTop && puck.y <= goalBottom) {
      // Right player scores
      const rightPlayer = gameState.players[1]; // Assuming player 1 is left, player 2 is right
      if (rightPlayer) {
        rightPlayer.score++;
        this.resetRound(gameState);
      }
    }

    // Right goal
    if (puck.x + PUCK_RADIUS >= CANVAS_WIDTH && puck.y >= goalTop && puck.y <= goalBottom) {
      // Left player scores
      const leftPlayer = gameState.players[0];
      if (leftPlayer) {
        leftPlayer.score++;
        this.resetRound(gameState);
      }
    }

    // Check for winner (first to 7 points)
    const winningScore = 7;
    const winner = gameState.players.find(p => p.score >= winningScore);
    if (winner && gameState.state !== 'ended') {
      gameState.state = 'ended';
      gameState.winnerId = winner.id;
    }
  }

  private static resetRound(gameState: GameState) {
    // Reset puck to center
    gameState.puck.x = CANVAS_WIDTH / 2;
    gameState.puck.y = CANVAS_HEIGHT / 2;
    gameState.puck.vx = (Math.random() - 0.5) * 200; // Random direction
    gameState.puck.vy = (Math.random() - 0.5) * 200;
  }
}
