import Phaser from 'phaser';

export class BootScene extends Phaser.Scene {
  private isGamePage = false;

  constructor() {
    super('BootScene');
  }

  init() {
    this.isGamePage = window.location.pathname.includes('game.html');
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