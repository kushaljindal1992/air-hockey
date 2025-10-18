// Air Hockey Game JavaScript

// Game variables
var canvas, ctx;
var gameMode = null; // 'computer' or 'multiplayer'
var gameRunning = false;
var ball_speed = 12;
var xspeed = 0;
var yspeed = 0;
var player1_score = 0;
var player2_score = 0;
var x_min = 50;
var x_max = 900;
var y_min = 50;
var y_max = 500;

// Particle system for hit effects
var particles = [];

// Multiplayer variables
var socket = null;
var isMultiplayer = false;
var playerRole = null; // 'host' or 'guest'
var playerNumber = null; // 1 or 2
var currentRoomId = null;
var isConnected = false;
var waitingForPlayer = false;

// Network optimization variables
var lastPaddleUpdate = 0;
var paddleUpdateInterval = 50; // Send updates every 50ms (20fps)
var lastSentPaddleX = 0;
var lastSentPaddleY = 0;
var paddleMovementThreshold = 2; // Only send if moved more than 2 pixels

// Paddle interpolation for smooth multiplayer movement
var opponentPaddleTarget = { x: 0, y: 0 };
var paddleInterpolationSpeed = 0.15; // Smooth interpolation factor

// Ball update throttling
var lastBallUpdate = 0;
var ballUpdateInterval = 33; // Send ball updates every 33ms (30fps)

// Ball stuck detection
var ballStuckTimer = 0;
var lastBallX = 0;
var lastBallY = 0;
var stuckThreshold = 180; // 3 seconds at 60fps

// Color themes
var colorThemes = {
  green: {
    bg1: '#2e7d32', bg2: '#4caf50', bg3: '#2e7d32',
    line: '#ffffff', accent: '#81c784'
  },
  blue: {
    bg1: '#1565c0', bg2: '#2196f3', bg3: '#1565c0',
    line: '#ffffff', accent: '#64b5f6'
  },
  purple: {
    bg1: '#7b1fa2', bg2: '#9c27b0', bg3: '#7b1fa2',
    line: '#ffffff', accent: '#ba68c8'
  },
  red: {
    bg1: '#c62828', bg2: '#f44336', bg3: '#c62828',
    line: '#ffffff', accent: '#ef5350'
  },
  orange: {
    bg1: '#ef6c00', bg2: '#ff9800', bg3: '#ef6c00',
    line: '#ffffff', accent: '#ffb74d'
  },
  teal: {
    bg1: '#00695c', bg2: '#009688', bg3: '#00695c',
    line: '#ffffff', accent: '#4db6ac'
  }
};

var currentTheme = 'green';
var currentBallColor = 'white';

// Ball color options
var ballColors = {
  white: '#ffffff',
  yellow: '#fbbf24',
  orange: '#fb923c',
  red: '#f87171',
  pink: '#f472b6',
  purple: '#a78bfa',
  blue: '#60a5fa',
  green: '#4ade80'
};

// Audio context for sound effects
var audioContext = new (window.AudioContext || window.webkitAudioContext)();

function playHitSound() {
  // Play the tennis ball hit audio
  const hitAudio = document.getElementById('hitSound');
  if (hitAudio) {
    // Reset audio to beginning for rapid hits
    hitAudio.currentTime = 0;
    hitAudio.volume = 0.6; // Set volume to 60%
    
    // Play the tennis ball hit sound
    hitAudio.play().catch(error => {
      console.log('Could not play hit audio:', error);
    });
  }
}

function playGoalSound() {
  // Use only the crowd cheering audio
  playCheerSound();
}

function playCheerSound() {
  // Play only the real crowd cheering audio
  const crowdCheerAudio = document.getElementById('crowdCheerSound');
  if (crowdCheerAudio) {
    // Reset audio to beginning in case it's already playing
    crowdCheerAudio.currentTime = 0;
    crowdCheerAudio.volume = 0.8; // Set volume to 80%
    
    // Play the crowd cheering sound
    crowdCheerAudio.play().catch(error => {
      console.log('Could not play crowd cheer audio:', error);
    });
  }
}

function initializeAudioFiles() {
  // Pre-load and test audio files
  const crowdCheerAudio = document.getElementById('crowdCheerSound');
  if (crowdCheerAudio) {
    crowdCheerAudio.volume = 0.8;
    crowdCheerAudio.load();
  }
  
  const hitAudio = document.getElementById('hitSound');
  if (hitAudio) {
    hitAudio.volume = 0.6;
    hitAudio.load();
  }
  
  const winningAudio = document.getElementById('winningSound');
  if (winningAudio) {
    winningAudio.volume = 0.8;
    winningAudio.load();
  }
  
  const wallAudio = document.getElementById('wallSound');
  if (wallAudio) {
    wallAudio.volume = 0.5;
    wallAudio.load();
  }
}

function showGoalCelebration(playerNumber) {
  // Add screen shake effect
  document.body.style.animation = 'screenShake 0.5s ease-in-out';
  setTimeout(() => {
    document.body.style.animation = '';
  }, 500);
  
  // Create celebration overlay
  const celebration = document.createElement('div');
  celebration.className = 'goal-celebration';
  celebration.innerHTML = `
    <div class="celebration-content">
      <div class="goal-text">GOAL!</div>
      <div class="scorer-text">Player ${playerNumber} Scores!</div>
    </div>
  `;
  
  document.body.appendChild(celebration);
  
  // Remove celebration after animation
  setTimeout(() => {
    if (celebration.parentNode) {
      celebration.parentNode.removeChild(celebration);
    }
  }, 3000);
}

function playWallSound() {
  // Play the ball hitting table audio
  const wallAudio = document.getElementById('wallSound');
  if (wallAudio) {
    // Reset audio to beginning for rapid hits
    wallAudio.currentTime = 0;
    wallAudio.volume = 0.5; // Set volume to 50%
    
    // Play the ball hitting table sound
    wallAudio.play().catch(error => {
      console.log('Could not play wall audio:', error);
    });
  }
}

function createBeep(frequency, duration, type) {
  const oscillator = audioContext.createOscillator();
  const gainNode = audioContext.createGain();
  
  oscillator.connect(gainNode);
  gainNode.connect(audioContext.destination);
  
  oscillator.frequency.value = frequency;
  oscillator.type = type;
  
  gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
  gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);
  
  oscillator.start(audioContext.currentTime);
  oscillator.stop(audioContext.currentTime + duration);
}

// Multiplayer paddle interpolation function
function updatePaddleInterpolation() {
  if (!isMultiplayer || !isConnected) return;
  
  // Interpolate opponent's paddle position for smooth movement
  if (playerNumber === 1) {
    // Player 1 sees smooth Player 2 paddle
    player2Mallet.x += (opponentPaddleTarget.x - player2Mallet.x) * paddleInterpolationSpeed;
    player2Mallet.y += (opponentPaddleTarget.y - player2Mallet.y) * paddleInterpolationSpeed;
  } else if (playerNumber === 2) {
    // Player 2 sees smooth Player 1 paddle
    player1Mallet.x += (opponentPaddleTarget.x - player1Mallet.x) * paddleInterpolationSpeed;
    player1Mallet.y += (opponentPaddleTarget.y - player1Mallet.y) * paddleInterpolationSpeed;
  }
}

// Particle system functions
function createHitEffect(x, y, ballColor) {
  // Create 3-4 particles spreading from the hit point
  var particleCount = Math.floor(Math.random() * 2) + 3; // 3-4 particles
  
  for (var i = 0; i < particleCount; i++) {
    var particle = new Particle(x, y, ballColors[ballColor]);
    particles.push(particle);
  }
}

function updateParticles() {
  // Update and remove expired particles
  for (var i = particles.length - 1; i >= 0; i--) {
    var particle = particles[i];
    
    // Update position
    particle.x += particle.vx;
    particle.y += particle.vy;
    
    // Apply gravity and friction
    particle.vy += 0.15; // Slight gravity
    particle.vx *= 0.98; // Air friction
    particle.vy *= 0.98;
    
    // Decrease life
    particle.life--;
    
    // Remove dead particles
    if (particle.life <= 0) {
      particles.splice(i, 1);
    }
  }
}

function drawParticles() {
  for (var i = 0; i < particles.length; i++) {
    var particle = particles[i];
    
    // Calculate opacity based on remaining life
    var opacity = particle.life / particle.maxLife;
    
    // Draw particle
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// Socket.IO functions
function initializeSocket() {
  socket = io();
  
  // Connection events
  socket.on('connect', () => {
    console.log('Connected to server');
    isConnected = true;
    updateConnectionStatus('Connected', 'connected');
  });
  
  socket.on('disconnect', () => {
    console.log('Disconnected from server');
    isConnected = false;
    updateConnectionStatus('Disconnected', 'disconnected');
  });
  
  // Room events
  socket.on('roomCreated', (data) => {
    console.log('Room created:', data);
    currentRoomId = data.roomId;
    waitingForPlayer = data.waitingForPlayer;
    updateMultiplayerUI();
    showWaitingScreen(data.roomId);
  });
  
  socket.on('roomJoined', (data) => {
    console.log('Room joined:', data);
    currentRoomId = data.roomId;
    waitingForPlayer = false;
    updateMultiplayerUI();
  });
  
  socket.on('joinError', (error) => {
    alert('Error joining room: ' + error);
  });
  
  socket.on('playerAssigned', (data) => {
    console.log('Player assigned:', data);
    playerRole = data.role;
    playerNumber = data.playerNumber;
    currentRoomId = data.roomId;
    updateMultiplayerUI();
  });
  
  socket.on('gameStart', (data) => {
    console.log('Game starting:', data);
    isMultiplayer = true;
    hideWaitingScreen();
    startMultiplayerGame(data);
  });
  
  socket.on('playerDisconnected', () => {
    alert('Other player disconnected!');
    exitGame();
  });
  
  // Game sync events
  socket.on('paddleUpdate', (data) => {
    // Set target position for interpolation instead of direct assignment
    if (data.playerNumber === 1 && playerNumber !== 1) {
      opponentPaddleTarget.x = data.x;
      opponentPaddleTarget.y = data.y;
    } else if (data.playerNumber === 2 && playerNumber !== 2) {
      opponentPaddleTarget.x = data.x;
      opponentPaddleTarget.y = data.y;
    }
  });
  
  socket.on('ballUpdate', (data) => {
    if (playerRole !== 'host') { // Only guests receive ball updates
      ball.x = data.x;
      ball.y = data.y;
      xspeed = data.vx;
      yspeed = data.vy;
    }
  });
  
  socket.on('scoreUpdate', (data) => {
    player1_score = data.player1;
    player2_score = data.player2;
  });
  
  socket.on('gameEvent', (data) => {
    switch(data.type) {
      case 'goal':
        playGoalSound();
        break;
      case 'hit':
        playHitSound();
        break;
      case 'wall':
        playWallSound();
        break;
    }
  });
}

function updateConnectionStatus(status, type) {
  const statusElement = document.getElementById('connectionStatus');
  const dotElement = document.querySelector('.status-dot');
  
  if (statusElement) {
    statusElement.textContent = status;
  }
  
  if (dotElement) {
    dotElement.className = 'status-dot ' + type;
  }
}

function updateMultiplayerUI() {
  const multiplayerStatus = document.getElementById('multiplayerStatus');
  const roomIdElement = document.getElementById('currentRoomId');
  const roleElement = document.getElementById('currentRole');
  
  if (currentRoomId && multiplayerStatus) {
    multiplayerStatus.style.display = 'block';
    
    if (roomIdElement) {
      roomIdElement.textContent = currentRoomId;
    }
    
    if (roleElement && playerRole) {
      roleElement.textContent = playerRole.charAt(0).toUpperCase() + playerRole.slice(1);
    }
    
    if (waitingForPlayer) {
      updateConnectionStatus('Waiting for player...', 'waiting');
    } else if (isConnected) {
      updateConnectionStatus('Connected', 'connected');
    }
  }
}

function showWaitingScreen(roomId) {
  const overlay = document.createElement('div');
  overlay.id = 'waitingOverlay';
  overlay.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0, 0, 0, 0.8);
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    z-index: 1001;
    color: white;
    font-size: 1.5em;
  `;
  overlay.innerHTML = `
    <div style="text-align: center;">
      <div style="margin-bottom: 20px;">🎮 Room Created!</div>
      <div style="font-size: 2em; font-weight: bold; color: #60a5fa; margin-bottom: 10px;">${roomId}</div>
      <button id="copyRoomCode" style="
        background: #3b82f6;
        color: white;
        border: none;
        padding: 10px 20px;
        border-radius: 8px;
        font-size: 1rem;
        cursor: pointer;
        margin-bottom: 20px;
        transition: background 0.3s ease;
      " onclick="copyRoomCode('${roomId}')">📋 Copy Code</button>
      <div style="margin-bottom: 20px;">Share this code with your friend</div>
      <div style="font-size: 1.2em; opacity: 0.8;">Waiting for player 2 to join...</div>
      <div style="width: 200px; height: 4px; background: #334155; border-radius: 2px; overflow: hidden; margin-top: 20px;">
        <div style="width: 100%; height: 100%; background: linear-gradient(45deg, #3b82f6, #6366f1); animation: loading 2s ease-in-out infinite;"></div>
      </div>
    </div>
  `;
  
  document.body.appendChild(overlay);
}

function hideWaitingScreen() {
  const overlay = document.getElementById('waitingOverlay');
  if (overlay) {
    document.body.removeChild(overlay);
  }
}

function copyRoomCode(roomCode) {
  // Try to use the modern clipboard API
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(roomCode).then(() => {
      showCopyFeedback('Code copied to clipboard!');
    }).catch(() => {
      // Fallback if clipboard API fails
      fallbackCopyTextToClipboard(roomCode);
    });
  } else {
    // Fallback for older browsers or non-secure contexts
    fallbackCopyTextToClipboard(roomCode);
  }
}

function fallbackCopyTextToClipboard(text) {
  const textArea = document.createElement('textarea');
  textArea.value = text;
  textArea.style.position = 'fixed';
  textArea.style.left = '-999999px';
  textArea.style.top = '-999999px';
  document.body.appendChild(textArea);
  textArea.focus();
  textArea.select();
  
  try {
    const successful = document.execCommand('copy');
    if (successful) {
      showCopyFeedback('Code copied to clipboard!');
    } else {
      showCopyFeedback('Failed to copy code');
    }
  } catch (err) {
    showCopyFeedback('Failed to copy code');
  }
  
  document.body.removeChild(textArea);
}

function showCopyFeedback(message) {
  const button = document.getElementById('copyRoomCode');
  if (button) {
    const originalText = button.innerHTML;
    button.innerHTML = '✅ Copied!';
    button.style.background = '#22c55e';
    
    setTimeout(() => {
      button.innerHTML = originalText;
      button.style.background = '#3b82f6';
    }, 2000);
  }
}

// Menu functions
function startQuickMatch() {
  var playerName = document.getElementById('playerName').value.trim();
  if (!playerName) {
    alert('Please enter a player name first!');
    return;
  }
  
  // Simulate finding a match
  showMatchmakingScreen();
  setTimeout(() => {
    startGame('computer'); // Start vs AI for now
  }, 2000);
}

function createPrivateRoom() {
  var playerName = document.getElementById('playerName').value.trim();
  if (!playerName) {
    alert('Please enter a player name first!');
    return;
  }
  
  if (!isConnected) {
    alert('Not connected to server. Please try again.');
    return;
  }
  
  // Create room via socket
  socket.emit('createRoom', playerName);
}

function joinRoom() {
  var playerName = document.getElementById('playerName').value.trim();
  var roomCode = document.getElementById('roomCode').value.trim().toUpperCase();
  
  if (!playerName) {
    alert('Please enter a player name first!');
    return;
  }
  
  if (!roomCode || roomCode.length !== 6) {
    alert('Please enter a valid 6-character room code!');
    return;
  }
  
  if (!isConnected) {
    alert('Not connected to server. Please try again.');
    return;
  }
  
  // Join room via socket
  socket.emit('joinRoom', { roomId: roomCode, playerName: playerName });
}

function generateRoomCode() {
  var chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  var result = '';
  for (var i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

function showMatchmakingScreen() {
  // Create a temporary matchmaking overlay
  var overlay = document.createElement('div');
  overlay.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0, 0, 0, 0.8);
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    z-index: 1001;
    color: white;
    font-size: 1.5em;
  `;
  overlay.innerHTML = `
    <div style="text-align: center;">
      <div style="margin-bottom: 20px;">🔍 Finding opponent...</div>
      <div style="width: 200px; height: 4px; background: #334155; border-radius: 2px; overflow: hidden;">
        <div style="width: 100%; height: 100%; background: linear-gradient(45deg, #3b82f6, #6366f1); animation: loading 2s ease-in-out;"></div>
      </div>
    </div>
  `;
  
  var style = document.createElement('style');
  style.textContent = `
    @keyframes loading {
      0% { transform: translateX(-100%); }
      100% { transform: translateX(0); }
    }
  `;
  document.head.appendChild(style);
  
  document.body.appendChild(overlay);
  
  setTimeout(() => {
    document.body.removeChild(overlay);
    document.head.removeChild(style);
  }, 2000);
}

function startGame(mode) {
  gameMode = mode;
  gameRunning = true;
  document.getElementById('startScreen').classList.add('hidden');
  document.querySelector('.game-container').classList.add('game-active');
  
  // Reset game state
  player1_score = 0;
  player2_score = 0;
  ball.x = canvas.width/2;
  ball.y = canvas.height/2;
  xspeed = 0;
  yspeed = 0;
  
  // Initialize audio context on first user interaction
  if (audioContext.state === 'suspended') {
    audioContext.resume();
  }
  
  // Initialize audio files
  initializeAudioFiles();
  
  // Start game loop
  if (!gameLoop) {
    gameLoop = setInterval(play, 16); // ~60 FPS
  }
}

function startMultiplayerGame(data) {
  gameMode = 'multiplayer';
  isMultiplayer = true;
  gameRunning = true;
  
  // Initialize opponent paddle target position
  if (playerNumber === 1) {
    opponentPaddleTarget.x = player2Mallet.x;
    opponentPaddleTarget.y = player2Mallet.y;
  } else if (playerNumber === 2) {
    opponentPaddleTarget.x = player1Mallet.x;
    opponentPaddleTarget.y = player1Mallet.y;
  }
  
  // Set game state from server
  if (data.gameState) {
    ball.x = data.gameState.ball.x;
    ball.y = data.gameState.ball.y;
    xspeed = data.gameState.ball.vx;
    yspeed = data.gameState.ball.vy;
    player1_score = data.gameState.scores.player1;
    player2_score = data.gameState.scores.player2;
  }
  
  document.getElementById('startScreen').classList.add('hidden');
  document.querySelector('.game-container').classList.add('game-active');
  
  // Initialize audio context on first user interaction
  if (audioContext.state === 'suspended') {
    audioContext.resume();
  }
  
  // Start game loop
  if (!gameLoop) {
    gameLoop = setInterval(play, 16); // ~60 FPS
  }
  
  console.log(`Multiplayer game started as ${playerRole}`);
}

function showSettings() {
  document.getElementById('settingsScreen').style.display = 'flex';
}

function hideSettings() {
  document.getElementById('settingsScreen').style.display = 'none';
}

function selectTableColor(color) {
  currentTheme = color;
  // Update selected visual
  document.querySelectorAll('.color-option').forEach(opt => opt.classList.remove('selected'));
  document.querySelector(`.color-option.${color}`).classList.add('selected');
}

function selectBallColor(color) {
  currentBallColor = color;
  // Update selected visual
  document.querySelectorAll('.ball-color-option').forEach(opt => opt.classList.remove('selected'));
  document.querySelector(`.ball-color-option.ball-${color}`).classList.add('selected');
}

function exitGame() {
  gameRunning = false;
  if (gameLoop) {
    clearInterval(gameLoop);
    gameLoop = null;
  }
  
  // Reset multiplayer state
  if (isMultiplayer) {
    isMultiplayer = false;
    playerRole = null;
    playerNumber = null;
    currentRoomId = null;
    
    // Hide multiplayer UI
    const multiplayerStatus = document.getElementById('multiplayerStatus');
    if (multiplayerStatus) {
      multiplayerStatus.style.display = 'none';
    }
    
    // Disconnect from current room (socket stays connected for new games)
    if (socket && isConnected) {
      socket.disconnect();
      socket.connect(); // Reconnect for next game
    }
  }
  
  document.getElementById('startScreen').classList.remove('hidden');
  document.querySelector('.game-container').classList.remove('game-active');
  
  // Reset scores
  player1_score = 0;
  player2_score = 0;
}

// Game objects
var Mallet = function(x, y, r, color) {
  this.x = x;
  this.y = y;
  this.radius = r;
  this.color = color;
}

var Ball = function(x, y, r) {
  this.x = x;
  this.y = y;
  this.radius = r;
}

// Particle class for hit effects
var Particle = function(x, y, color) {
  this.x = x;
  this.y = y;
  this.vx = (Math.random() - 0.5) * 8; // Random horizontal velocity
  this.vy = (Math.random() - 0.5) * 8; // Random vertical velocity
  this.color = color;
  this.life = 60; // 1 second at 60fps
  this.maxLife = 60;
  this.size = Math.random() * 4 + 2; // Random size between 2-6 pixels
}

// Initialize game objects
var player1Mallet, player2Mallet, ball;
var gameLoop = null;

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
  // Initialize canvas and context
  canvas = document.getElementById('canvas');
  ctx = canvas.getContext('2d');
  
  // Initialize game objects
  player1Mallet = new Mallet(150, canvas.height/2, 40, '#FFD700'); // Yellow
  player2Mallet = new Mallet(850, canvas.height/2, 40, '#00FFFF'); // Cyan
  ball = new Ball(canvas.width/2, canvas.height/2, 20);
  
  // Initialize Socket.IO
  initializeSocket();
  
  // Set default player name
  document.getElementById('playerName').value = 'Player' + Math.floor(Math.random() * 1000);
  
  // Auto-uppercase room code input
  document.getElementById('roomCode').addEventListener('input', function(e) {
    e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
  });
  
  // Enter key handlers
  document.getElementById('playerName').addEventListener('keypress', function(e) {
    if (e.key === 'Enter') {
      startQuickMatch();
    }
  });
  
  document.getElementById('roomCode').addEventListener('keypress', function(e) {
    if (e.key === 'Enter') {
      joinRoom();
    }
  });
});

// Mouse and keyboard controls
document.addEventListener("mousemove", mouseMoveHandler, false);
document.addEventListener("keydown", keyHandler, false);

function mouseMoveHandler(e) {
  if (!gameRunning) return;
  
  var rect = canvas.getBoundingClientRect();
  var relativeX = e.clientX - rect.left;
  var relativeY = e.clientY - rect.top;

  if (gameMode === 'computer') {
    // Player controls player1 mallet
    if (relativeX > 75 && relativeX < canvas.width/2 - 75) {
      player1Mallet.x = relativeX;
    }
    if (relativeY > 75 && relativeY < canvas.height - 75) {
      player1Mallet.y = relativeY;
    }
  } else if (gameMode === 'multiplayer' && isMultiplayer) {
    // Handle multiplayer paddle movement
    var currentMallet = null;
    var paddleNumber = null;
    
    if (playerNumber === 1) {
      // Player 1 controls left side
      if (relativeX > 75 && relativeX < canvas.width/2 - 75) {
        player1Mallet.x = relativeX;
        currentMallet = player1Mallet;
        paddleNumber = 1;
      }
      if (relativeY > 75 && relativeY < canvas.height - 75) {
        player1Mallet.y = relativeY;
        currentMallet = player1Mallet;
        paddleNumber = 1;
      }
    } else if (playerNumber === 2) {
      // Player 2 controls right side
      if (relativeX > canvas.width/2 + 75 && relativeX < canvas.width - 75) {
        player2Mallet.x = relativeX;
        currentMallet = player2Mallet;
        paddleNumber = 2;
      }
      if (relativeY > 75 && relativeY < canvas.height - 75) {
        player2Mallet.y = relativeY;
        currentMallet = player2Mallet;
        paddleNumber = 2;
      }
    }
    
    // Send paddle position to other player with throttling
    if (currentMallet && paddleNumber && socket && isConnected) {
      const now = Date.now();
      const deltaX = Math.abs(currentMallet.x - lastSentPaddleX);
      const deltaY = Math.abs(currentMallet.y - lastSentPaddleY);
      
      // Only send if enough time has passed AND paddle moved significantly
      if ((now - lastPaddleUpdate) > paddleUpdateInterval && 
          (deltaX > paddleMovementThreshold || deltaY > paddleMovementThreshold)) {
        
        socket.emit('paddleMove', {
          x: currentMallet.x,
          y: currentMallet.y
        });
        
        lastPaddleUpdate = now;
        lastSentPaddleX = currentMallet.x;
        lastSentPaddleY = currentMallet.y;
      }
    }
  } else if (gameMode === 'multiplayer') {
    // Original multiplayer (local)
    if (relativeX > 75 && relativeX < canvas.width/2 - 75) {
      player1Mallet.x = relativeX;
    }
    if (relativeY > 75 && relativeY < canvas.height - 75) {
      player1Mallet.y = relativeY;
    }
  }
}

function keyHandler(e) {
  if (e.key === 'Escape') {
    gameRunning = false;
    if (gameLoop) {
      clearInterval(gameLoop);
      gameLoop = null;
    }
    document.getElementById('startScreen').classList.remove('hidden');
    document.querySelector('.game-container').classList.remove('game-active');
  }
}

// Drawing functions
function drawBackground() {
  var theme = colorThemes[currentTheme];
  
  // Create gradient background
  var gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
  gradient.addColorStop(0, theme.bg1);
  gradient.addColorStop(0.5, theme.bg2);
  gradient.addColorStop(1, theme.bg3);
  
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function drawScoreBoard() {
  // Update HTML score display
  document.getElementById('player1Score').textContent = player1_score;
  document.getElementById('player2Score').textContent = player2_score;
}

function drawTable() {
  var theme = colorThemes[currentTheme];
  
  // Table border
  ctx.strokeStyle = '#666';
  ctx.lineWidth = 8;
  ctx.strokeRect(40, 40, canvas.width - 80, canvas.height - 80);
  
  // Center line (dashed)
  ctx.strokeStyle = theme.line;
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 10]);
  ctx.beginPath();
  ctx.moveTo(canvas.width/2, 50);
  ctx.lineTo(canvas.width/2, canvas.height - 50);
  ctx.stroke();
  ctx.setLineDash([]);
  
  // Center circle
  ctx.strokeStyle = theme.line;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(canvas.width/2, canvas.height/2, 60, 0, Math.PI * 2);
  ctx.stroke();
  
  // Inner center circle
  ctx.beginPath();
  ctx.arc(canvas.width/2, canvas.height/2, 15, 0, Math.PI * 2);
  ctx.stroke();
  
  // Goal areas
  ctx.strokeStyle = theme.line;
  ctx.lineWidth = 3;
  
  // Left goal
  ctx.beginPath();
  ctx.arc(50, canvas.height/2, 80, -Math.PI/2, Math.PI/2);
  ctx.stroke();
  
  // Right goal
  ctx.beginPath();
  ctx.arc(canvas.width - 50, canvas.height/2, 80, Math.PI/2, -Math.PI/2);
  ctx.stroke();
}

function drawMallet(mallet) {
  // Mallet shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.beginPath();
  ctx.arc(mallet.x + 3, mallet.y + 3, mallet.radius, 0, Math.PI * 2);
  ctx.fill();
  
  // Mallet body
  ctx.fillStyle = mallet.color;
  ctx.beginPath();
  ctx.arc(mallet.x, mallet.y, mallet.radius, 0, Math.PI * 2);
  ctx.fill();
  
  // Mallet border
  ctx.strokeStyle = '#333';
  ctx.lineWidth = 3;
  ctx.stroke();
  
  // Mallet highlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
  ctx.beginPath();
  ctx.arc(mallet.x - 8, mallet.y - 8, mallet.radius * 0.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawBall() {
  // Ball shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.beginPath();
  ctx.arc(ball.x + 2, ball.y + 2, ball.radius, 0, Math.PI * 2);
  ctx.fill();
  
  // Ball body
  ctx.fillStyle = ballColors[currentBallColor];
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
  ctx.fill();
  
  // Ball border
  ctx.strokeStyle = currentBallColor === 'white' ? '#ccc' : '#333';
  ctx.lineWidth = 2;
  ctx.stroke();
  
  // Ball highlight
  ctx.fillStyle = currentBallColor === 'white' ? 'rgba(255, 255, 255, 0.8)' : 'rgba(255, 255, 255, 0.4)';
  ctx.beginPath();
  ctx.arc(ball.x - 5, ball.y - 5, ball.radius * 0.3, 0, Math.PI * 2);
  ctx.fill();
}

function distance(x1, y1, x2, y2) {
  var dx = x2 - x1;
  var dy = y2 - y1;
  return Math.sqrt(dx * dx + dy * dy);
}

function computerAI() {
  if (gameMode !== 'computer') return;
  
  var targetX = ball.x;
  var targetY = ball.y;
  
  // Predict ball position
  if (ball.y < canvas.height/2 && yspeed < 0) {
    targetX = ball.x + xspeed * 10;
    targetY = ball.y + yspeed * 10;
  }
  
  // Keep computer mallet on its side
  if (player2Mallet.x < canvas.width/2 + 50) {
    player2Mallet.x = canvas.width/2 + 50;
  }
  
  // Move towards target
  var speed = 4;
  if (player2Mallet.x < targetX - 10) {
    player2Mallet.x += speed;
  } else if (player2Mallet.x > targetX + 10) {
    player2Mallet.x -= speed;
  }
  
  if (player2Mallet.y < targetY - 10) {
    player2Mallet.y += speed;
  } else if (player2Mallet.y > targetY + 10) {
    player2Mallet.y -= speed;
  }
  
  // Keep within bounds
  if (player2Mallet.x > canvas.width - 90) player2Mallet.x = canvas.width - 90;
  if (player2Mallet.y < 90) player2Mallet.y = 90;
  if (player2Mallet.y > canvas.height - 90) player2Mallet.y = canvas.height - 90;
}

function updatePhysics() {
  // In multiplayer mode, only the host handles physics
  if (isMultiplayer && playerRole !== 'host') {
    return; // Guests don't update physics
  }
  
  // Ball movement
  ball.x += xspeed;
  ball.y += yspeed;
  
  var scoreChanged = false;
  var soundEvent = null;
  
  // Wall collisions with better boundary detection
  if (ball.x - ball.radius <= 50) {
    // Check if it's a goal (left side)
    if (ball.y > canvas.height/2 - 80 && ball.y < canvas.height/2 + 80) {
      player2_score++;
      console.log("Player 2 scores!");
      playGoalSound();
      showGoalCelebration(2);
      resetBall();
      scoreChanged = true;
      soundEvent = 'goal';
      checkWinCondition();
    } else {
      ball.x = 50 + ball.radius;
      xspeed *= -0.8;
      playWallSound();
      soundEvent = 'wall';
    }
  }
  
  if (ball.x + ball.radius >= canvas.width - 50) {
    // Check if it's a goal (right side)
    if (ball.y > canvas.height/2 - 80 && ball.y < canvas.height/2 + 80) {
      player1_score++;
      console.log("Player 1 scores!");
      playGoalSound();
      showGoalCelebration(1);
      resetBall();
      scoreChanged = true;
      soundEvent = 'goal';
      checkWinCondition();
    } else {
      ball.x = canvas.width - 50 - ball.radius;
      xspeed *= -0.8;
      playWallSound();
      soundEvent = 'wall';
    }
  }
  
  if (ball.y - ball.radius <= 50) {
    ball.y = 50 + ball.radius;
    yspeed *= -0.8;
    playWallSound();
    soundEvent = 'wall';
  }
  
  if (ball.y + ball.radius >= canvas.height - 50) {
    ball.y = canvas.height - 50 - ball.radius;
    yspeed *= -0.8;
    playWallSound();
    soundEvent = 'wall';
  }
  
  // Mallet collisions with improved collision handling
  var hitOccurred = false;
  if (handleMalletCollision(player1Mallet)) hitOccurred = true;
  if (handleMalletCollision(player2Mallet)) hitOccurred = true;
  
  if (hitOccurred) {
    soundEvent = 'hit';
  }
  
  // Apply friction
  xspeed *= 0.995;
  yspeed *= 0.995;
  
  // Send updates to other players if in multiplayer
  if (isMultiplayer && socket && isConnected && playerRole === 'host') {
    const now = Date.now();
    
    // Send ball position update with throttling
    if ((now - lastBallUpdate) > ballUpdateInterval) {
      socket.emit('ballUpdate', {
        x: ball.x,
        y: ball.y,
        vx: xspeed,
        vy: yspeed
      });
      lastBallUpdate = now;
    }
    
    // Send score update if changed (immediate)
    if (scoreChanged) {
      socket.emit('scoreUpdate', {
        player1: player1_score,
        player2: player2_score
      });
    }
    
    // Send sound event
    if (soundEvent) {
      socket.emit('gameEvent', { type: soundEvent });
    }
  }
  
  // Keep mallets in bounds
  constrainMallet(player1Mallet, true);
  constrainMallet(player2Mallet, false);
}

function resetBall() {
  ball.x = canvas.width/2;
  ball.y = canvas.height/2;
  xspeed = 0;
  yspeed = 0;
}

function checkWinCondition() {
  if (player1_score >= 7 || player2_score >= 7) {
    const winner = player1_score >= 7 ? 1 : 2;
    
    // Stop the game immediately
    gameRunning = false;
    if (gameLoop) {
      clearInterval(gameLoop);
      gameLoop = null;
    }
    
    // Start epic winning celebration
    showWinningCelebration(winner);
  }
}

function showWinningCelebration(winner) {
  // Play the winning audio
  const winningAudio = document.getElementById('winningSound');
  if (winningAudio) {
    winningAudio.currentTime = 0;
    winningAudio.volume = 0.8;
    winningAudio.play().catch(error => {
      console.log('Could not play winning audio:', error);
    });
  }
  
  // Create epic winning overlay
  const celebration = document.createElement('div');
  celebration.className = 'winning-celebration';
  celebration.innerHTML = `
    <div class="winning-content">
      <div class="champion-crown">👑</div>
      <div class="winner-text">CHAMPION!</div>
      <div class="player-winner">Player ${winner} Wins!</div>
      <div class="victory-message">🏆 VICTORY! 🏆</div>
      
    
      
      <div class="confetti-container">
        ${generateConfetti(30)}
      </div>
      
      <div class="return-message">Returning to main menu...</div>
    </div>
    
    <div class="epic-background-effects">
      <div class="light-ray ray1"></div>
      <div class="light-ray ray2"></div>
      <div class="light-ray ray3"></div>
      <div class="light-ray ray4"></div>
    </div>
  `;
  
  document.body.appendChild(celebration);
  
  // Add screen shake effect for 2 seconds
  document.body.style.animation = 'epicScreenShake 2s ease-in-out';
  setTimeout(() => {
    document.body.style.animation = '';
  }, 2000);
  
  // Return to main menu after 10 seconds
  setTimeout(() => {
    if (celebration.parentNode) {
      celebration.parentNode.removeChild(celebration);
    }
    
    // Reset game and return to main menu
    resetGameToMainMenu();
  }, 10000);
}

function generateConfetti(count) {
  let confettiHTML = '';
  const colors = ['#FFD700', '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8'];
  
  for (let i = 0; i < count; i++) {
    const color = colors[Math.floor(Math.random() * colors.length)];
    const left = Math.random() * 100;
    const animationDelay = Math.random() * 3;
    const animationDuration = 3 + Math.random() * 2;
    
    confettiHTML += `
      <div class="confetti" 
           style="left: ${left}%; 
                  background-color: ${color}; 
                  animation-delay: ${animationDelay}s;
                  animation-duration: ${animationDuration}s;">
      </div>`;
  }
  
  return confettiHTML;
}

function resetGameToMainMenu() {
  // Reset all game variables
  player1_score = 0;
  player2_score = 0;
  gameRunning = false;
  gameMode = null;
  
  // Reset multiplayer variables
  if (isMultiplayer) {
    isMultiplayer = false;
    playerRole = null;
    playerNumber = null;
    currentRoomId = null;
    
    // Hide multiplayer status
    const multiplayerStatus = document.getElementById('multiplayerStatus');
    if (multiplayerStatus) {
      multiplayerStatus.style.display = 'none';
    }
  }
  
  // Show main menu and hide game
  document.getElementById('startScreen').classList.remove('hidden');
  document.querySelector('.game-container').classList.remove('game-active');
  
  // Reset ball and mallets
  if (ball && player1Mallet && player2Mallet) {
    ball.x = canvas.width/2;
    ball.y = canvas.height/2;
    player1Mallet.x = 150;
    player1Mallet.y = canvas.height/2;
    player2Mallet.x = 850;
    player2Mallet.y = canvas.height/2;
    xspeed = 0;
    yspeed = 0;
  }
}

function handleMalletCollision(mallet) {
  var dist = distance(mallet.x, mallet.y, ball.x, ball.y);
  var minDistance = mallet.radius + ball.radius;
  
  if (dist < minDistance && dist > 0) {
    playHitSound();
    
    // Create hit effect particles at collision point
    createHitEffect(ball.x, ball.y, currentBallColor);
    
    // Calculate collision vector
    var dx = ball.x - mallet.x;
    var dy = ball.y - mallet.y;
    
    // Normalize the collision vector
    var length = Math.sqrt(dx * dx + dy * dy);
    if (length > 0) {
      dx /= length;
      dy /= length;
    } else {
      // If ball is exactly on mallet center, push it away randomly
      dx = (Math.random() - 0.5) * 2;
      dy = (Math.random() - 0.5) * 2;
      length = Math.sqrt(dx * dx + dy * dy);
      dx /= length;
      dy /= length;
    }
    
    // Push ball completely outside mallet
    ball.x = mallet.x + dx * (minDistance + 2);
    ball.y = mallet.y + dy * (minDistance + 2);
    
    // Set new velocity based on collision
    var speed = Math.max(ball_speed * 0.8, Math.sqrt(xspeed * xspeed + yspeed * yspeed));
    xspeed = dx * speed;
    yspeed = dy * speed;
    
    // Ensure ball stays within bounds after collision
    if (ball.x - ball.radius < 50) ball.x = 50 + ball.radius;
    if (ball.x + ball.radius > canvas.width - 50) ball.x = canvas.width - 50 - ball.radius;
    if (ball.y - ball.radius < 50) ball.y = 50 + ball.radius;
    if (ball.y + ball.radius > canvas.height - 50) ball.y = canvas.height - 50 - ball.radius;
    
    return true; // Collision occurred
  }
  
  return false; // No collision
}

function constrainMallet(mallet, isPlayer1) {
  if (isPlayer1) {
    // Player 1 (left side) constraints
    if (mallet.x < 90) mallet.x = 90;
    if (mallet.x > canvas.width/2 - 50) mallet.x = canvas.width/2 - 50;
  } else {
    // Player 2 (right side) constraints
    if (mallet.x < canvas.width/2 + 50) mallet.x = canvas.width/2 + 50;
    if (mallet.x > canvas.width - 90) mallet.x = canvas.width - 90;
  }
  
  // Common Y constraints for both players
  if (mallet.y < 90) mallet.y = 90;
  if (mallet.y > canvas.height - 90) mallet.y = canvas.height - 90;
}

function play() {
  if (!gameRunning) return;
  
  // Clear canvas
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  // Draw everything
  drawBackground();
  drawTable();
  drawScoreBoard();
  
  // Check if ball is stuck
  checkBallStuck();
  
  // Update game logic
  computerAI();
  updatePhysics();
  
  // Update multiplayer paddle interpolation
  updatePaddleInterpolation();
  
  // Update particles
  updateParticles();
  
  // Draw game objects
  drawMallet(player1Mallet);
  drawMallet(player2Mallet);
  drawBall();
  
  // Draw particles on top
  drawParticles();
}

function checkBallStuck() {
  // Check if ball has barely moved
  var ballMoved = Math.abs(ball.x - lastBallX) + Math.abs(ball.y - lastBallY);
  var ballSpeed = Math.abs(xspeed) + Math.abs(yspeed);
  
  if (ballMoved < 1 && ballSpeed < 0.5) {
    ballStuckTimer++;
    if (ballStuckTimer > stuckThreshold) {
      console.log("Ball appears stuck, freeing it...");
      freeBall();
      ballStuckTimer = 0;
    }
  } else {
    ballStuckTimer = 0;
  }
  
  lastBallX = ball.x;
  lastBallY = ball.y;
}

function freeBall() {
  // Move ball to center and give it a random push
  ball.x = canvas.width/2 + (Math.random() - 0.5) * 100;
  ball.y = canvas.height/2 + (Math.random() - 0.5) * 100;
  
  // Ensure ball is within bounds
  if (ball.x < 70) ball.x = 70;
  if (ball.x > canvas.width - 70) ball.x = canvas.width - 70;
  if (ball.y < 70) ball.y = 70;
  if (ball.y > canvas.height - 70) ball.y = canvas.height - 70;
  
  // Give ball a random velocity
  var angle = Math.random() * Math.PI * 2;
  xspeed = Math.cos(angle) * ball_speed * 0.7;
  yspeed = Math.sin(angle) * ball_speed * 0.7;
  
  playWallSound(); // Play sound to indicate ball was freed
}