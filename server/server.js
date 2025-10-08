const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');
const cors = require('cors');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Serve static files from the client directory
app.use(express.static(path.join(__dirname, '../client')));

// Route to serve the main game page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../client/index.html'));
});

// Game state variables (for future multiplayer functionality)
const gameRooms = new Map();

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log('New client connected:', socket.id);

  // Handle player joining a game room
  socket.on('joinGame', (data) => {
    console.log(`Player ${socket.id} wants to join game`);
    socket.emit('gameJoined', { 
      playerId: socket.id,
      message: 'Successfully connected to game server'
    });
  });

  // Handle player movement (for future multiplayer)
  socket.on('playerMove', (data) => {
    // Broadcast player movement to other players in the room
    socket.broadcast.emit('playerMoved', {
      playerId: socket.id,
      ...data
    });
  });

  // Handle disconnection
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

// Start the server
server.listen(PORT, () => {
  console.log(`Air Hockey server running on port ${PORT}`);
  console.log(`Game available at: http://localhost:${PORT}`);
});