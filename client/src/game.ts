import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { LobbyScene } from './scenes/LobbyScene';
import { GameScene } from './scenes/GameScene';

// Check if we're on the game page or lobby page
const isGamePage = window.location.pathname.includes('game.html');

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: 900,
  height: 600,
  parent: 'game-container',
  backgroundColor: '#1a3a1a',
  scene: isGamePage ? [BootScene, GameScene] : [BootScene, LobbyScene],
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 0 },
      debug: false
    }
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH
  },
  dom: {
    createContainer: true
  }
};

// Wait for DOM to load before starting Phaser
window.addEventListener('load', () => {
  const game = new Phaser.Game(config);
  
  // Add game container if it doesn't exist
  if (!document.getElementById('game-container')) {
    const gameContainer = document.createElement('div');
    gameContainer.id = 'game-container';
    document.body.appendChild(gameContainer);
  }
});

// For mobile devices, prevent default touch behaviors that might interfere
document.addEventListener('touchstart', (e) => {
  if (e.target instanceof HTMLElement && !e.target.classList.contains('ignore-touch')) {
    e.preventDefault();
  }
}, { passive: false });

document.addEventListener('touchmove', (e) => {
  if (e.target instanceof HTMLElement && !e.target.classList.contains('ignore-touch')) {
    e.preventDefault();
  }
}, { passive: false });