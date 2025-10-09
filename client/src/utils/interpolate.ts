import { GameState } from '../types';

export function interpolateState(current: GameState, previous: GameState | null, alpha: number): GameState {
  if (!previous) return current;

  const interpolated = { ...current };

  // Interpolate puck
  interpolated.puck = {
    x: previous.puck.x + (current.puck.x - previous.puck.x) * alpha,
    y: previous.puck.y + (current.puck.y - previous.puck.y) * alpha,
    vx: current.puck.vx,
    vy: current.puck.vy
  };

  // Interpolate paddles
  interpolated.paddles = {};
  Object.keys(current.paddles).forEach(playerId => {
    const currPad = current.paddles[playerId];
    const prevPad = previous.paddles[playerId];
    if (prevPad) {
      interpolated.paddles[playerId] = {
        x: prevPad.x + (currPad.x - prevPad.x) * alpha,
        y: prevPad.y + (currPad.y - prevPad.y) * alpha
      };
    } else {
      interpolated.paddles[playerId] = { ...currPad };
    }
  });

  return interpolated;
}