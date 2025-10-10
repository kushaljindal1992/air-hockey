import Phaser from 'phaser';

export class BootScene extends Phaser.Scene {
  private isGamePage = false;

  constructor() {
    super('BootScene');
  }

  init() {
    // Check URL parameters to determine if we should go directly to game
    const urlParams = new URLSearchParams(window.location.search);
    const roomId = urlParams.get('room');
    const playerName = urlParams.get('name');
    this.isGamePage = !!(roomId && playerName);
  }

  preload() {
    // Load any assets needed for loading screen
    this.load.html('loading', 'assets/loading.html');
  }

  create() {
    // Go to appropriate scene based on current page
    const targetScene = this.isGamePage ? 'GameScene' : 'LobbyScene';
    this.scene.start(targetScene);
  }
}