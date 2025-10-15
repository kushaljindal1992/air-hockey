const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = socketIo(server);

const PORT = process.env.PORT || 3000;

// Serve static files
app.use(express.static(path.join(__dirname)));

// Serve the main game file
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// Game rooms storage
const rooms = new Map();

// Generate random room ID
function generateRoomId() {
  return Math.random().toString(36).substr(2, 6).toUpperCase();
}

// Room class to manage game state
class GameRoom {
  constructor(roomId) {
    this.roomId = roomId;
    this.players = [];
    this.gameState = {
      ball: { x: 500, y: 300, vx: 0, vy: 0 },
      paddles: {
        player1: { x: 150, y: 300 },
        player2: { x: 850, y: 300 }
      },
      scores: { player1: 0, player2: 0 },
      gameStarted: false,
      gameRunning: false
    };
    this.lastUpdate = Date.now();
  }

  addPlayer(socket) {
    if (this.players.length >= 2) {
      return false; // Room is full
    }

    const playerNumber = this.players.length + 1;
    const player = {
      id: socket.id,
      socket: socket,
      playerNumber: playerNumber,
      role: playerNumber === 1 ? 'host' : 'guest',
      name: `Player ${playerNumber}`
    };

    this.players.push(player);
    socket.join(this.roomId);

    // Notify player of their role
    socket.emit('playerAssigned', {
      playerNumber: playerNumber,
      role: player.role,
      roomId: this.roomId
    });

    // If room is full, start the game
    if (this.players.length === 2) {
      this.startGame();
    }

    return true;
  }

  removePlayer(socketId) {
    const playerIndex = this.players.findIndex(p => p.id === socketId);
    if (playerIndex !== -1) {
      this.players.splice(playerIndex, 1);
      
      // Notify remaining player about disconnection
      if (this.players.length > 0) {
        this.players[0].socket.emit('playerDisconnected');
      }
      
      this.gameState.gameRunning = false;
      return true;
    }
    return false;
  }

  startGame() {
    this.gameState.gameStarted = true;
    this.gameState.gameRunning = true;
    
    // Reset game state
    this.gameState.ball = { x: 500, y: 300, vx: 0, vy: 0 };
    this.gameState.scores = { player1: 0, player2: 0 };
    
    // Notify both players to start the game
    this.players.forEach(player => {
      player.socket.emit('gameStart', {
        gameState: this.gameState,
        playerRole: player.role
      });
    });

    console.log(`Game started in room ${this.roomId}`);
  }

  updatePaddle(playerNumber, x, y) {
    if (playerNumber === 1) {
      this.gameState.paddles.player1 = { x, y };
    } else if (playerNumber === 2) {
      this.gameState.paddles.player2 = { x, y };
    }

    // Broadcast paddle update to all players in room
    this.broadcast('paddleUpdate', {
      playerNumber,
      x,
      y
    });
  }

  updateBall(ballData) {
    this.gameState.ball = ballData;
    this.broadcast('ballUpdate', ballData);
  }

  updateScore(scores) {
    this.gameState.scores = scores;
    this.broadcast('scoreUpdate', scores);
  }

  broadcast(event, data) {
    this.players.forEach(player => {
      player.socket.emit(event, data);
    });
  }

  broadcastToOthers(senderSocketId, event, data) {
    this.players.forEach(player => {
      if (player.id !== senderSocketId) {
        player.socket.emit(event, data);
      }
    });
  }
}

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log(`Player connected: ${socket.id}`);

  // Handle room creation
  socket.on('createRoom', (playerName) => {
    const roomId = generateRoomId();
    const room = new GameRoom(roomId);
    rooms.set(roomId, room);

    // Add player to room
    const success = room.addPlayer(socket);
    
    if (success) {
      socket.emit('roomCreated', {
        roomId: roomId,
        playerName: playerName,
        waitingForPlayer: true
      });
      console.log(`Room ${roomId} created by ${playerName} (${socket.id})`);
    }
  });

  // Handle room joining
  socket.on('joinRoom', (data) => {
    const { roomId, playerName } = data;
    const room = rooms.get(roomId);

    if (!room) {
      socket.emit('joinError', 'Room not found');
      return;
    }

    if (room.players.length >= 2) {
      socket.emit('joinError', 'Room is full');
      return;
    }

    const success = room.addPlayer(socket);
    
    if (success) {
      socket.emit('roomJoined', {
        roomId: roomId,
        playerName: playerName
      });
      console.log(`${playerName} (${socket.id}) joined room ${roomId}`);
    } else {
      socket.emit('joinError', 'Failed to join room');
    }
  });

  // Handle paddle movement
  socket.on('paddleMove', (data) => {
    const room = Array.from(rooms.values()).find(r => 
      r.players.some(p => p.id === socket.id)
    );

    if (room) {
      const player = room.players.find(p => p.id === socket.id);
      if (player) {
        room.updatePaddle(player.playerNumber, data.x, data.y);
      }
    }
  });

  // Handle ball updates (only from host)
  socket.on('ballUpdate', (ballData) => {
    const room = Array.from(rooms.values()).find(r => 
      r.players.some(p => p.id === socket.id)
    );

    if (room) {
      const player = room.players.find(p => p.id === socket.id);
      // Only allow host to update ball position
      if (player && player.role === 'host') {
        room.updateBall(ballData);
      }
    }
  });

  // Handle score updates (only from host)
  socket.on('scoreUpdate', (scores) => {
    const room = Array.from(rooms.values()).find(r => 
      r.players.some(p => p.id === socket.id)
    );

    if (room) {
      const player = room.players.find(p => p.id === socket.id);
      // Only allow host to update scores
      if (player && player.role === 'host') {
        room.updateScore(scores);
      }
    }
  });

  // Handle game events
  socket.on('gameEvent', (eventData) => {
    const room = Array.from(rooms.values()).find(r => 
      r.players.some(p => p.id === socket.id)
    );

    if (room) {
      const player = room.players.find(p => p.id === socket.id);
      if (player && player.role === 'host') {
        room.broadcast('gameEvent', eventData);
      }
    }
  });

  // Handle disconnection
  socket.on('disconnect', () => {
    console.log(`Player disconnected: ${socket.id}`);
    
    // Find and remove player from any room
    for (const [roomId, room] of rooms.entries()) {
      if (room.removePlayer(socket.id)) {
        console.log(`Player ${socket.id} removed from room ${roomId}`);
        
        // Remove room if empty
        if (room.players.length === 0) {
          rooms.delete(roomId);
          console.log(`Room ${roomId} deleted - no players remaining`);
        }
        break;
      }
    }
  });
});

// Start server
server.listen(PORT, () => {
  console.log(`🏒 Air Hockey Server running on port ${PORT}`);
  console.log(`🌐 Open http://localhost:${PORT} to play`);
  console.log(`🎮 Create rooms and invite friends for multiplayer action!`);
});

// Cleanup empty rooms periodically
setInterval(() => {
  for (const [roomId, room] of rooms.entries()) {
    if (room.players.length === 0) {
      rooms.delete(roomId);
      console.log(`Cleaned up empty room: ${roomId}`);
    }
  }
}, 30000); // Clean up every 30 seconds