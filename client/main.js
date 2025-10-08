// Game configuration
const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    parent: 'game-canvas',
    backgroundColor: '#0077be',
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 0 },
            debug: false
        }
    },
    scene: {
        preload: preload,
        create: create,
        update: update
    }
};

// Game variables
let player1Paddle, player2Paddle, puck;
let cursors, wasdKeys;
let socket;
let gameStarted = false;

// Initialize the game
const game = new Phaser.Game(config);

function preload() {
    // Create simple colored rectangles for game objects
    this.add.graphics()
        .fillStyle(0xff0000)
        .fillRect(0, 0, 20, 80)
        .generateTexture('paddle');
    
    this.add.graphics()
        .fillStyle(0xffff00)
        .fillCircle(15, 15, 15)
        .generateTexture('puck');
    
    // Create field lines
    this.add.graphics()
        .lineStyle(3, 0xffffff)
        .strokeRect(0, 0, 800, 600)
        .moveTo(400, 0)
        .lineTo(400, 600)
        .strokePath()
        .generateTexture('field-lines');
}

function create() {
    // Ensure the game canvas can receive keyboard input
    this.input.keyboard.enabled = true;
    this.input.keyboard.enableGlobalCapture();
    
    // Add field background and lines
    this.add.image(400, 300, 'field-lines');
    
    // Create center circle
    const graphics = this.add.graphics();
    graphics.lineStyle(3, 0xffffff);
    graphics.strokeCircle(400, 300, 50);
    
    // Create goals
    graphics.fillStyle(0x00ff00, 0.3);
    graphics.fillRect(350, 0, 100, 20); // Top goal
    graphics.fillRect(350, 580, 100, 20); // Bottom goal
    
    // Create paddles
    player1Paddle = this.physics.add.sprite(400, 500, 'paddle');
    player1Paddle.setCollideWorldBounds(true);
    player1Paddle.setDrag(300);
    
    player2Paddle = this.physics.add.sprite(400, 100, 'paddle');
    player2Paddle.setCollideWorldBounds(true);
    player2Paddle.setDrag(300);
    
    // Create puck
    puck = this.physics.add.sprite(400, 300, 'puck');
    puck.setCollideWorldBounds(true);
    puck.setBounce(1, 1);
    puck.setDrag(50);
    
    // Set up collisions
    this.physics.add.collider(player1Paddle, puck, hitPuck, null, this);
    this.physics.add.collider(player2Paddle, puck, hitPuck, null, this);
    
    // Create input controls
    cursors = this.input.keyboard.createCursorKeys();
    wasdKeys = this.input.keyboard.addKeys('W,S,A,D');
    
    // Add click handler to focus the game canvas
    this.input.on('pointerdown', () => {
        this.game.canvas.focus();
    });
    
    // Initialize socket connection
    initializeSocket();
    
    // Update game status
    updateGameStatus('Game loaded! Use arrow keys to move your paddle.');
    gameStarted = true;
    
    // Give puck initial velocity
    setTimeout(() => {
        puck.setVelocity(
            Phaser.Math.Between(-200, 200),
            Phaser.Math.Between(-200, 200)
        );
    }, 1000);
}

function update() {
    if (!gameStarted) return;
    
    // Reset paddle velocities first
    player1Paddle.setVelocity(0, 0);
    player2Paddle.setVelocity(0, 0);
    
    // Player 1 controls (arrow keys)
    if (cursors.left.isDown) {
        player1Paddle.setVelocityX(-300);
    }
    if (cursors.right.isDown) {
        player1Paddle.setVelocityX(300);
    }
    if (cursors.up.isDown) {
        player1Paddle.setVelocityY(-300);
    }
    if (cursors.down.isDown) {
        player1Paddle.setVelocityY(300);
    }
    
    // Player 2 controls (WASD keys) - for testing
    if (wasdKeys.A.isDown) {
        player2Paddle.setVelocityX(-300);
    }
    if (wasdKeys.D.isDown) {
        player2Paddle.setVelocityX(300);
    }
    if (wasdKeys.W.isDown) {
        player2Paddle.setVelocityY(-300);
    }
    if (wasdKeys.S.isDown) {
        player2Paddle.setVelocityY(300);
    }
    
    // Check for goals
    checkGoals();
    
    // Limit paddle movement to their respective halves
    if (player1Paddle.y < 300) {
        player1Paddle.y = 300;
    }
    if (player2Paddle.y > 300) {
        player2Paddle.y = 300;
    }
}

function hitPuck(paddle, puck) {
    // Calculate hit direction and add some randomness
    const angle = Phaser.Math.Angle.Between(paddle.x, paddle.y, puck.x, puck.y);
    const force = 300;
    
    puck.setVelocity(
        Math.cos(angle) * force + Phaser.Math.Between(-50, 50),
        Math.sin(angle) * force + Phaser.Math.Between(-50, 50)
    );
}

function checkGoals() {
    // Check if puck is in goal areas
    if (puck.y <= 20 && puck.x >= 350 && puck.x <= 450) {
        // Player 1 scores (bottom player)
        resetPuck('Player 1 scores!');
    } else if (puck.y >= 580 && puck.x >= 350 && puck.x <= 450) {
        // Player 2 scores (top player)
        resetPuck('Player 2 scores!');
    }
}

function resetPuck(message) {
    updateGameStatus(message);
    
    // Reset puck to center
    puck.setPosition(400, 300);
    puck.setVelocity(0, 0);
    
    // Give new velocity after a delay
    setTimeout(() => {
        puck.setVelocity(
            Phaser.Math.Between(-200, 200),
            Phaser.Math.Between(-200, 200)
        );
        updateGameStatus('Game on!');
    }, 2000);
}

function initializeSocket() {
    socket = io();
    
    socket.on('connect', () => {
        console.log('Connected to server');
        socket.emit('joinGame', { playerName: 'Player' });
    });
    
    socket.on('gameJoined', (data) => {
        console.log('Joined game:', data);
        updateGameStatus('Connected to server!');
    });
    
    socket.on('disconnect', () => {
        console.log('Disconnected from server');
        updateGameStatus('Disconnected from server');
    });
}

function updateGameStatus(message) {
    const statusElement = document.getElementById('status');
    if (statusElement) {
        statusElement.textContent = message;
        statusElement.classList.remove('loading');
    }
}