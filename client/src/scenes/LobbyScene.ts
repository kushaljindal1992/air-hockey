import Phaser from 'phaser';

export class LobbyScene extends Phaser.Scene {
  private playerNameInput!: HTMLInputElement;
  private roomCodeInput!: HTMLInputElement;
  private copiedBubble?: HTMLDivElement;
  private background!: Phaser.GameObjects.Rectangle;
  private titleText!: Phaser.GameObjects.Text;
  private subtitleText!: Phaser.GameObjects.Text;
  private nameLabel!: Phaser.GameObjects.Text;
  private quickPlayButton!: Phaser.GameObjects.Container;
  private createPrivateButton!: Phaser.GameObjects.Container;
  private joinRoomButton!: Phaser.GameObjects.Container;
  private roomLabel!: Phaser.GameObjects.Text;
  private statusText!: Phaser.GameObjects.Text;
  private logoContainer!: Phaser.GameObjects.Container;
  private decorativeElements: Phaser.GameObjects.GameObject[] = [];
  private privateRoomId: string | null = null;
  private layout = {
    logo: 0.12,
    title: 0.22,
    subtitle: 0.28,
    nameLabel: 0.38,
    nameInput: 0.44,
    quickPlay: 0.52,
    createPrivate: 0.61,
    roomLabel: 0.70,
    roomInput: 0.75,
  joinButton: 0.84, // increased for top margin
    status: 0.94
  };
  private lastLayoutSize: { width: number; height: number } | null = null;
  private lastCanvasBounds: { left: number; top: number; width: number; height: number } | null = null;

  constructor() {
    super('LobbyScene');
  }

  create() {
    const width = this.scale.width;
    const height = this.scale.height;

    // Create gradient background with glassmorphism effect
    this.background = this.add.rectangle(
      width / 2,
      height / 2,
      width,
      height,
      0x0f172a
    );
    this.background.setAlpha(0.9);

    // Add decorative circles and shapes
    this.createDecorativeElements();

    // Create animated logo
    this.createAnimatedLogo();

    // Title with modern typography
    this.titleText = this.add.text(
      width / 2,
      height * this.layout.title,
      'AIR HOCKEY',
      {
        fontSize: '30px',
        color: '#ffffff',
        fontFamily: 'Inter, Arial',
        stroke: 'rgba(59, 130, 246, 0.8)',
        strokeThickness: 2,
        align: 'center'
      }
    ).setOrigin(0.5);

    // Add glow effect to title
    this.titleText.setShadow(0, 0, 'rgba(59, 130, 246, 0.8)', 20);

    // Subtitle
    this.subtitleText = this.add.text(
      width / 2,
      height * this.layout.subtitle,
      'Challenge friends in real-time multiplayer action',
      {
        fontSize: '14px',
        color: '#94a3b8',
        fontFamily: 'Inter, Arial',
        align: 'center'
      }
    ).setOrigin(0.5);

    // Modern label styling
    this.nameLabel = this.add.text(
      width / 2,
      height * this.layout.nameLabel,
      'Player Name',
      {
        fontSize: '15px',
        color: '#e2e8f0',
        fontFamily: 'Inter, Arial',
        align: 'center'
      }
    ).setOrigin(0.5);

    // Enhanced input styling
    this.playerNameInput = document.createElement('input');
    this.playerNameInput.type = 'text';
    this.playerNameInput.placeholder = 'Enter your name';
    this.playerNameInput.style.position = 'absolute';
    this.playerNameInput.style.padding = '10px 16px';
    this.playerNameInput.style.fontSize = '14px';
    this.playerNameInput.style.borderRadius = '8px';
    this.playerNameInput.style.border = '1.5px solid rgba(255, 255, 255, 0.3)';
    this.playerNameInput.style.backgroundColor = 'rgba(255, 255, 255, 0.98)';
    this.playerNameInput.style.boxSizing = 'border-box';
    this.playerNameInput.style.fontFamily = 'Inter, sans-serif';
    this.playerNameInput.style.backdropFilter = 'blur(10px)';
    this.playerNameInput.style.transition = 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)';
    this.playerNameInput.classList.add('ignore-touch');
    document.body.appendChild(this.playerNameInput);

  // Create copied bubble (hidden by default)
  this.copiedBubble = document.createElement('div');
  this.copiedBubble.style.position = 'absolute';
  this.copiedBubble.style.padding = '8px 12px';
  this.copiedBubble.style.background = 'rgba(0,0,0,0.85)';
  this.copiedBubble.style.color = '#fff';
  this.copiedBubble.style.borderRadius = '16px';
  this.copiedBubble.style.fontSize = '13px';
  this.copiedBubble.style.pointerEvents = 'none';
  this.copiedBubble.style.opacity = '0';
  this.copiedBubble.style.transform = 'translateY(8px)';
  this.copiedBubble.style.transition = 'opacity 220ms ease, transform 220ms ease';
  this.copiedBubble.style.willChange = 'opacity, transform';
  // Ensure the bubble appears above the game canvas
  this.copiedBubble.style.zIndex = '9999';
  this.copiedBubble.style.textAlign = 'center';
  this.copiedBubble.classList.add('ignore-touch');
  document.body.appendChild(this.copiedBubble);

    // Create beautiful buttons with animations
    this.quickPlayButton = this.createButton(
      width / 2,
      height * this.layout.quickPlay,
      '🚀 Quick Match',
      0x3b82f6,
      () => this.handleQuickPlay()
    );

    this.createPrivateButton = this.createButton(
      width / 2,
      height * this.layout.createPrivate,
      '🔒 Private Room',
      0x8b5cf6,
      () => this.handleCreatePrivate()
    );

    this.roomLabel = this.add.text(
      width / 2,
      height * this.layout.roomLabel,
      'Join Existing Room',
      {
        fontSize: '12px',
        color: '#e2e8f0',
        fontFamily: 'Inter, Arial',
        align: 'center'
      }
    ).setOrigin(0.5);

    this.roomCodeInput = document.createElement('input');
    this.roomCodeInput.type = 'text';
    this.roomCodeInput.placeholder = 'Enter room code (e.g., A7K9M2)';
    this.roomCodeInput.style.position = 'absolute';
    this.roomCodeInput.style.padding = '10px 10px';
    this.roomCodeInput.style.fontSize = '14px';
    this.roomCodeInput.style.borderRadius = '8px';
    this.roomCodeInput.style.border = '1.5px solid rgba(255, 255, 255, 0.3)';
    this.roomCodeInput.style.backgroundColor = 'rgba(255, 255, 255, 0.98)';
    this.roomCodeInput.style.textTransform = 'uppercase';
    this.roomCodeInput.style.boxSizing = 'border-box';
    this.roomCodeInput.style.fontFamily = 'Inter, sans-serif';
    this.roomCodeInput.style.backdropFilter = 'blur(10px)';
    this.roomCodeInput.style.transition = 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)';
  this.roomCodeInput.style.marginTop = '8px'; // Add top margin
    this.roomCodeInput.classList.add('ignore-touch');
    document.body.appendChild(this.roomCodeInput);

    this.joinRoomButton = this.createButton(
      width / 2,
      height * this.layout.joinButton,
      '🎮 Join Game',
      0x10b981,
      () => this.handleJoinRoom()
    );

    this.statusText = this.add.text(
      width / 2,
      height * this.layout.status,
      '',
      {
        fontSize: '12px',
        color: '#94a3b8',
        fontFamily: 'Inter, Arial',
        align: 'center',
        wordWrap: { width: width * 0.85 },
        lineSpacing: 4
      }
    ).setOrigin(0.5);

    // Generate random player name
    this.playerNameInput.value = `Player${Math.floor(Math.random() * 1000)}`;

    // Set up resize handling
    this.scale.on('resize', this.handleResize, this);
    this.updateLayoutElements(true);
    this.updateDomInputs(true);
    
    // Add simple entrance effects
    const elementsToAnimate = [
      this.titleText,
      this.subtitleText,
      this.nameLabel,
      this.quickPlayButton,
      this.createPrivateButton,
      this.roomLabel,
      this.joinRoomButton
    ];

    elementsToAnimate.forEach((element, index) => {
      element.setAlpha(0).setY(element.y + 30);
      this.tweens.add({
        targets: element,
        alpha: 1,
        y: element.y - 30,
        duration: 600,
        ease: 'Back.easeOut',
        delay: index * 100
      });
    });

    // Special animation for title
    this.titleText.setScale(0.8);
    this.tweens.add({
      targets: this.titleText,
      scale: 1,
      duration: 800,
      ease: 'Back.easeOut',
      delay: 200
    });
  }

  private createButton(x: number, y: number, text: string, color: number, callback: () => void): Phaser.GameObjects.Container {
    const { width, height } = this.getButtonSize();
    
    // Create sleek button background with subtle gradient
    const graphics = this.add.graphics();
    
    // Main button background - more subtle gradient
    graphics.fillGradientStyle(
      color, 
      Phaser.Display.Color.IntegerToColor(color).lighten(10).color, 
      Phaser.Display.Color.IntegerToColor(color).darken(10).color, 
      color
    );
    graphics.fillRoundedRect(-width/2, -height/2, width, height, 8);
    
    // Add subtle border
    graphics.lineStyle(1, Phaser.Display.Color.IntegerToColor(color).lighten(20).color, 0.8);
    graphics.strokeRoundedRect(-width/2, -height/2, width, height, 8);

    // Create subtle glow - much smaller and more refined
    const glowGraphics = this.add.graphics();
    glowGraphics.fillStyle(color, 0.15);
    glowGraphics.fillRoundedRect(-width/2 - 2, -height/2 - 2, width + 4, height + 4, 10);
    glowGraphics.setBlendMode(Phaser.BlendModes.ADD);

    const buttonText = this.add.text(0, 0, text, {
      fontSize: '14px',
      color: '#ffffff',
      fontFamily: 'Inter, Arial',
      align: 'center'
    }).setOrigin(0.5);

    const container = this.add.container(x, y, [glowGraphics, graphics, buttonText]);
    container.setSize(width, height);
    container.setData('bg', graphics);
    container.setData('glow', glowGraphics);
    container.setData('text', buttonText);
    container.setData('color', color);
    container.setInteractive({ useHandCursor: true });

    // Much more subtle hover effects
    container.on('pointerover', () => {
      this.tweens.add({
        targets: container,
        scaleX: 1.02,
        scaleY: 1.02,
        duration: 150,
        ease: 'Power1'
      });
      glowGraphics.setAlpha(0.25);
      
      // Slight brightness increase on hover
      graphics.clear();
      graphics.fillGradientStyle(
        Phaser.Display.Color.IntegerToColor(color).lighten(15).color,
        Phaser.Display.Color.IntegerToColor(color).lighten(20).color,
        color,
        Phaser.Display.Color.IntegerToColor(color).lighten(5).color
      );
      graphics.fillRoundedRect(-width/2, -height/2, width, height, 8);
      graphics.lineStyle(1, Phaser.Display.Color.IntegerToColor(color).lighten(25).color, 0.9);
      graphics.strokeRoundedRect(-width/2, -height/2, width, height, 8);
    });
    
    container.on('pointerout', () => {
      this.tweens.add({
        targets: container,
        scaleX: 1,
        scaleY: 1,
        duration: 150,
        ease: 'Power1'
      });
      glowGraphics.setAlpha(0.15);
      
      // Reset to original colors
      graphics.clear();
      graphics.fillGradientStyle(
        color, 
        Phaser.Display.Color.IntegerToColor(color).lighten(10).color, 
        Phaser.Display.Color.IntegerToColor(color).darken(10).color, 
        color
      );
      graphics.fillRoundedRect(-width/2, -height/2, width, height, 8);
      graphics.lineStyle(1, Phaser.Display.Color.IntegerToColor(color).lighten(20).color, 0.8);
      graphics.strokeRoundedRect(-width/2, -height/2, width, height, 8);
    });
    
    container.on('pointerdown', () => {
      this.tweens.add({
        targets: container,
        scaleX: 0.98,
        scaleY: 0.98,
        duration: 80,
        ease: 'Power1',
        yoyo: true,
        onComplete: callback
      });
    });

    return container;
  }

  private getButtonSize() {
  const width = Phaser.Math.Clamp(this.scale.width * 0.6, 280, 400);
  // Reduce button height for less padding
  const height = Phaser.Math.Clamp(this.scale.height * 0.057, 40, 44);
  return { width, height };
  }

  private resizeButton(button: Phaser.GameObjects.Container) {
    const bg = button.getData('bg') as Phaser.GameObjects.Graphics | undefined;
    const glow = button.getData('glow') as Phaser.GameObjects.Graphics | undefined;
    const text = button.getData('text') as Phaser.GameObjects.Text | undefined;
    const color = button.getData('color') as number || 0x3b82f6;
    if (!bg || !glow || !text) return;

    const { width, height } = this.getButtonSize();
    
    // Clear and redraw graphics with sleeker design
    bg.clear();
    glow.clear();
    
    // Main button background
    bg.fillGradientStyle(
      color, 
      Phaser.Display.Color.IntegerToColor(color).lighten(10).color, 
      Phaser.Display.Color.IntegerToColor(color).darken(10).color, 
      color
    );
    bg.fillRoundedRect(-width/2, -height/2, width, height, 8);
    
    // Add subtle border
    bg.lineStyle(1, Phaser.Display.Color.IntegerToColor(color).lighten(20).color, 0.8);
    bg.strokeRoundedRect(-width/2, -height/2, width, height, 8);
    
    // Refined glow
    glow.fillStyle(color, 0.15);
    glow.fillRoundedRect(-width/2 - 2, -height/2 - 2, width + 4, height + 4, 10);
    
    button.setSize(width, height);
    text.setFontSize(Math.min(18, height * 0.35));
    text.setWordWrapWidth(width * 0.9);
  }

  private updateLayoutElements(force = false) {
    const width = this.scale.width;
    const height = this.scale.height;

    if (!force && this.lastLayoutSize && this.lastLayoutSize.width === width && this.lastLayoutSize.height === height) {
      return;
    }

    this.lastLayoutSize = { width, height };

    this.background.setSize(width, height);
    this.background.setDisplaySize(width, height);
    this.background.setPosition(width / 2, height / 2);

    // Update main elements
    this.titleText.setPosition(width / 2, height * this.layout.title);
    this.subtitleText?.setPosition(width / 2, height * this.layout.subtitle);
    this.nameLabel.setPosition(width / 2, height * this.layout.nameLabel);
    this.roomLabel.setPosition(width / 2, height * this.layout.roomLabel);
    this.statusText.setPosition(width / 2, height * this.layout.status);
    this.statusText.setWordWrapWidth(width * 0.85);

    // Update logo
    this.logoContainer?.setPosition(width / 2, height * this.layout.logo);

    // Update buttons
    this.quickPlayButton.setPosition(width / 2, height * this.layout.quickPlay);
    this.createPrivateButton.setPosition(width / 2, height * this.layout.createPrivate);
    this.joinRoomButton.setPosition(width / 2, height * this.layout.joinButton);

    this.resizeButton(this.quickPlayButton);
    this.resizeButton(this.createPrivateButton);
    this.resizeButton(this.joinRoomButton);
  }

  private updateDomInputs(force = false) {
    if (!this.playerNameInput || !this.roomCodeInput) {
      return;
    }

    const bounds = this.game.canvas.getBoundingClientRect();
    const last = this.lastCanvasBounds;

    const boundsChanged =
      force ||
      !last ||
      Math.abs(bounds.left - last.left) > 1 ||
      Math.abs(bounds.top - last.top) > 1 ||
      Math.abs(bounds.width - last.width) > 1 ||
      Math.abs(bounds.height - last.height) > 1;

    if (!boundsChanged) {
      return;
    }

    this.lastCanvasBounds = {
      left: bounds.left,
      top: bounds.top,
      width: bounds.width,
      height: bounds.height
    };

  const nameWidth = Math.min(420, bounds.width * 0.8);
  const nameLeft = bounds.left + (bounds.width - nameWidth) / 2;
  const nameHeight = this.playerNameInput.offsetHeight || 48;
  const nameTop = bounds.top + bounds.height * this.layout.nameInput - nameHeight / 2;

    this.playerNameInput.style.width = `${nameWidth}px`;
    this.playerNameInput.style.left = `${Math.round(nameLeft)}px`;
    this.playerNameInput.style.top = `${Math.round(nameTop)}px`;

  const roomWidth = Math.min(420, bounds.width * 0.8);
  const roomLeft = bounds.left + (bounds.width - roomWidth) / 2;
  const roomHeight = this.roomCodeInput.offsetHeight || 48;
  const roomTop = bounds.top + bounds.height * this.layout.roomInput - roomHeight / 2;

    this.roomCodeInput.style.width = `${roomWidth}px`;
    this.roomCodeInput.style.left = `${Math.round(roomLeft)}px`;
    this.roomCodeInput.style.top = `${Math.round(roomTop)}px`;
  }

  private handleResize = () => {
    this.lastCanvasBounds = null;
    this.updateLayoutElements(true);
    this.updateDomInputs(true);
  };

  private handleQuickPlay() {
    const playerName = this.playerNameInput.value.trim();
    if (!playerName) {
      // Add shake animation for error
      this.tweens.add({
        targets: this.playerNameInput,
        x: '+=10',
        duration: 100,
        yoyo: true,
        repeat: 3,
        ease: 'Power2'
      });
      alert('Please enter a name');
      return;
    }
    
    // Show loading state
    this.statusText.setText('🎯 Finding a match...');
    this.statusText.setColor('#3b82f6');
    this.tweens.add({
      targets: this.statusText,
      alpha: 1,
      duration: 300,
      ease: 'Power2'
    });
    
    // Generate random room ID
    const randomRoomId = Math.random().toString(36).substring(2, 8).toUpperCase();
    window.location.href = `/?room=${randomRoomId}&name=${encodeURIComponent(playerName)}`;
  }

  private handleCreatePrivate() {
    const playerName = this.playerNameInput.value.trim();
    if (!playerName) {
      // Add shake animation for error
      this.tweens.add({
        targets: this.playerNameInput,
        x: '+=10',
        duration: 100,
        yoyo: true,
        repeat: 3,
        ease: 'Power2'
      });
      alert('Please enter a name');
      return;
    }
    
    // Generate private room ID
    this.privateRoomId = Math.random().toString(36).substring(2, 8).toUpperCase();
    
    // Show shareable link with nice styling
    const shareUrl = `${window.location.origin}/?room=${this.privateRoomId}&name=${encodeURIComponent(playerName)}`;
    // Show plain, non-bold white status text with the shareable link
    this.statusText.setText([
      `✨ Private room created! Room Code: ${this.privateRoomId}`,
      'Share this link with your friend:',
      shareUrl
    ].join('\n'));
    this.statusText.setColor('#FFFFFF');
    
    // Animate status text
    this.statusText.setAlpha(0);
    this.tweens.add({
      targets: this.statusText,
      alpha: 1,
      duration: 500,
      ease: 'Power2'
    });
    
    // Copy to clipboard
    navigator.clipboard.writeText(shareUrl).then(() => {
      this.statusText.setColor('#34d399');
      // Add success glow effect
      this.tweens.add({
        targets: this.statusText,
        scaleX: 1.05,
        scaleY: 1.05,
        duration: 200,
        yoyo: true,
        ease: 'Power2'
      });
      this.showCopiedBubble('link Copied to clipboard');
    }).catch(err => {
      console.error('Could not copy text: ', err);
      this.statusText.setColor('#ef4444');
      this.showCopiedBubble('Copy failed');
    });
  }

  private showCopiedBubble(message: string) {
    if (!this.copiedBubble) return;
    this.copiedBubble.textContent = message;

    // Position near the createPrivateButton (fallbacks to centered above canvas)
    try {
      const bounds = this.game.canvas.getBoundingClientRect();
      // place bubble centered above the createPrivate button area
      const centerX = bounds.left + bounds.width / 2;
      const topY = bounds.top + bounds.height * (this.layout.createPrivate - 0.08);
      const left = Math.round(centerX - this.copiedBubble.offsetWidth / 2);
      const top = Math.round(topY - (this.copiedBubble.offsetHeight || 36));
      if (!Number.isNaN(left) && !Number.isNaN(top)) {
        this.copiedBubble.style.left = `${left}px`;
        this.copiedBubble.style.top = `${top}px`;
      } else {
        // fallback: center top area
        this.copiedBubble.style.left = `${Math.round(bounds.left + bounds.width/2 - this.copiedBubble.offsetWidth/2)}px`;
        this.copiedBubble.style.top = `${Math.round(bounds.top + bounds.height * (this.layout.createPrivate - 0.07))}px`;
      }
    } catch (e) {
      // ignore positioning errors
    }

    // Show
    requestAnimationFrame(() => {
      if (!this.copiedBubble) return;
      this.copiedBubble.style.opacity = '1';
      this.copiedBubble.style.transform = 'translateY(0)';
    });

    // Auto-hide after 2 seconds
    window.clearTimeout((this.copiedBubble as any)._hideTimeout);
    (this.copiedBubble as any)._hideTimeout = window.setTimeout(() => {
      if (!this.copiedBubble) return;
      this.copiedBubble.style.opacity = '0';
      this.copiedBubble.style.transform = 'translateY(8px)';
    }, 2000);
  }

  private handleJoinRoom() {
    const playerName = this.playerNameInput.value.trim();
    const roomId = this.roomCodeInput.value.trim().toUpperCase();
    
    if (!playerName) {
      // Add shake animation for error
      this.tweens.add({
        targets: this.playerNameInput,
        x: '+=10',
        duration: 100,
        yoyo: true,
        repeat: 3,
        ease: 'Power2'
      });
      alert('Please enter a name');
      return;
    }
    
    if (!roomId) {
      // Add shake animation for error
      this.tweens.add({
        targets: this.roomCodeInput,
        x: '+=10',
        duration: 100,
        yoyo: true,
        repeat: 3,
        ease: 'Power2'
      });
      alert('Please enter a room code');
      return;
    }
    
    // Show loading state
    this.statusText.setText('🔄 Joining room...');
    this.statusText.setColor('#94a3b8');
    this.tweens.add({
      targets: this.statusText,
      alpha: 1,
      duration: 300,
      ease: 'Power2'
    });
    
    window.location.href = `/?room=${roomId}&name=${encodeURIComponent(playerName)}`;
  }

  update() {
    this.updateLayoutElements();
    this.updateDomInputs();
    
    // Add subtle parallax effect based on pointer position
    if (this.input.activePointer) {
      const pointer = this.input.activePointer;
      const centerX = this.scale.width / 2;
      const centerY = this.scale.height / 2;
      
      const offsetX = (pointer.x - centerX) * 0.002;
      const offsetY = (pointer.y - centerY) * 0.002;
      
      // Apply subtle movement to decorative elements
      this.decorativeElements.forEach((element, index) => {
        if ('x' in element && 'y' in element) {
          const multiplier = (index % 3) * 0.3 + 0.1;
          const graphics = element as Phaser.GameObjects.Graphics;
          const currentX = graphics.x;
          const currentY = graphics.y;
          
          this.tweens.add({
            targets: graphics,
            x: currentX + offsetX * multiplier,
            y: currentY + offsetY * multiplier,
            duration: 1000,
            ease: 'Power2.easeOut'
          });
        }
      });
    }
  }

  private createDecorativeElements() {
    const width = this.scale.width;
    const height = this.scale.height;

    // Create floating geometric shapes
    for (let i = 0; i < 8; i++) {
      const shape = this.add.graphics();
      const color = [0x3b82f6, 0x8b5cf6, 0x10b981, 0x06b6d4][i % 4];
      shape.fillStyle(color, 0.1);
      
      const size = Phaser.Math.Between(20, 60);
      if (i % 2 === 0) {
        shape.fillCircle(0, 0, size);
      } else {
        shape.fillRoundedRect(-size/2, -size/2, size, size, size/4);
      }
      
      shape.setPosition(
        Phaser.Math.Between(size, width - size),
        Phaser.Math.Between(size, height - size)
      );

      // Add floating animation
      this.tweens.add({
        targets: shape,
        y: shape.y + Phaser.Math.Between(-30, 30),
        x: shape.x + Phaser.Math.Between(-20, 20),
        rotation: Phaser.Math.Between(-0.5, 0.5),
        duration: Phaser.Math.Between(4000, 8000),
        ease: 'Sine.easeInOut',
        yoyo: true,
        repeat: -1,
        delay: i * 500
      });

      this.decorativeElements.push(shape);
    }

    // Create gradient orbs
    for (let i = 0; i < 4; i++) {
      const orb = this.add.graphics();
      const colors = [
        { primary: 0x3b82f6, secondary: 0x1d4ed8 },
        { primary: 0x8b5cf6, secondary: 0x7c3aed },
        { primary: 0x10b981, secondary: 0x059669 },
        { primary: 0xf59e0b, secondary: 0xd97706 }
      ][i];

      orb.fillGradientStyle(colors.primary, colors.primary, colors.secondary, colors.secondary, 0.15);
      orb.fillCircle(0, 0, 80);
      
      orb.setPosition(
        Phaser.Math.Between(100, width - 100),
        Phaser.Math.Between(100, height - 100)
      );

      // Slow pulsing animation
      this.tweens.add({
        targets: orb,
        scaleX: 1.2,
        scaleY: 1.2,
        alpha: 0.05,
        duration: 3000,
        ease: 'Sine.easeInOut',
        yoyo: true,
        repeat: -1,
        delay: i * 750
      });

      this.decorativeElements.push(orb);
    }
  }

  private createAnimatedLogo() {
    const width = this.scale.width;
    const height = this.scale.height;

    this.logoContainer = this.add.container(width / 2, height * this.layout.logo);

    // Create hockey puck
    const puck = this.add.graphics();
    puck.fillStyle(0x1f2937);
    puck.fillCircle(0, 0, 25);
    puck.lineStyle(3, 0x60a5fa);
    puck.strokeCircle(0, 0, 25);

    // Create hockey stick
    const stick = this.add.graphics();
    stick.lineStyle(6, 0xd97706);
    stick.beginPath();
    stick.moveTo(-30, -15);
    stick.lineTo(30, 15);
    stick.strokePath();

    this.logoContainer.add([stick, puck]);

    // Add rotation animation to logo
    this.tweens.add({
      targets: this.logoContainer,
      rotation: 0.1,
      duration: 2000,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1
    });

    // Puck bounce animation
    this.tweens.add({
      targets: puck,
      y: -10,
      duration: 1500,
      ease: 'Bounce.easeOut',
      yoyo: true,
      repeat: -1,
      delay: 500
    });
  }

  shutdown() {
    this.scale.off('resize', this.handleResize, this);
    this.lastLayoutSize = null;
    this.lastCanvasBounds = null;

    // Clean up decorative elements
    this.decorativeElements.forEach(element => {
      if (element.destroy) {
        element.destroy();
      }
    });
    this.decorativeElements = [];

    // Clean up DOM elements when scene shuts down
    if (this.playerNameInput && this.playerNameInput.parentNode) {
      this.playerNameInput.parentNode.removeChild(this.playerNameInput);
    }
    
    if (this.roomCodeInput && this.roomCodeInput.parentNode) {
      this.roomCodeInput.parentNode.removeChild(this.roomCodeInput);
    }
    
    if (this.copiedBubble && this.copiedBubble.parentNode) {
      // Clear any pending timeouts first
      window.clearTimeout((this.copiedBubble as any)._hideTimeout);
      this.copiedBubble.parentNode.removeChild(this.copiedBubble);
      this.copiedBubble = undefined;
    }
  }
}

