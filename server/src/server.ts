import express from 'express';
import http from 'http';
import { Server, Socket } from 'socket.io';
import cors from 'cors';
import path from 'path';
import { RoomManager } from './game/RoomManager';

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.NODE_ENV === 'production' ? false : "*",
    methods: ["GET", "POST"]
  }
});

app.use(cors());

// Serve static files in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../public')));
}

// Health check endpoint for Cloud Run
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Serve the main game page
app.get('/', (req, res) => {
  if (process.env.NODE_ENV === 'production') {
    res.sendFile(path.join(__dirname, '../public/index.html'));
  } else {
    res.json({ message: 'Air Hockey Server is running. Connect your client to play!' });
  }
});

// Initialize Room Manager
const roomManager = new RoomManager();
roomManager.setBroadcastCallback((roomId, state) => {
  io.to(roomId).emit('gameState', state);
});

io.on('connection', (socket: Socket) => {
  console.log('User connected:', socket.id);
  
  // Handle joining a room
  socket.on('join', ({ roomId, playerName }: { roomId: string, playerName: string }) => {
    try {
      // Validate inputs
      if (!roomId || !playerName) {
        socket.emit('error', 'Room ID and player name are required');
        return;
      }
      
      // Get or create room
      let room = roomManager.getRoom(roomId);
      if (!room) {
        room = roomManager.createRoom(roomId);
        console.log(`Created new room: ${roomId}`);
      }
      
  // Use socket ID as player identifier to align with client expectations
  const playerId = socket.id;
      
      // Add player to room
      const success = roomManager.addPlayer(roomId, playerId, playerName, socket.id);
      
      if (!success) {
        socket.emit('error', 'Room is full');
        return;
      }
      
      // Join Socket.IO room
      socket.join(roomId);
      
      // Send welcome message with game state
      socket.emit('welcome', {
        playerId,
        playerName,
        roomId,
        gameState: room
      });
      
      // Notify other players in room
      socket.to(roomId).emit('playerJoined', {
        id: playerId,
        name: playerName,
        score: 0,
        connected: true
      });
      
      console.log(`Player ${playerName} (${playerId}) joined room ${roomId}`);
      
      // Send current game state to player
  socket.emit('gameState', room);
      
    } catch (error) {
      console.error('Error joining room:', error);
      socket.emit('error', 'Failed to join room');
    }
  });
  
  // Handle player input
  socket.on('input', (inputData: any) => {
    try {
      // Find which room this socket belongs to
      const rooms = Array.from(socket.rooms);
      const roomId = rooms.find(room => room !== socket.id);
      
      if (!roomId) {
        return;
      }
      
      // Validate and process input
      const success = roomManager.processInput(roomId, {
        ...inputData,
        playerId: socket.id // Use socket.id as player ID for simplicity
      });
      
      if (!success) {
        return;
      }
      
    } catch (error) {
      console.error('Error processing input:', error);
    }
  });
  
  // Handle disconnection
  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
    
    // Find which room this socket belonged to
    const rooms = Array.from(socket.rooms);
    const roomId = rooms.find(room => room !== socket.id);
    
    if (roomId) {
      roomManager.removePlayer(roomId, socket.id);
      
      // Notify other players
      socket.to(roomId).emit('playerLeft', socket.id);
      
      // Check if room should be cleaned up
      const room = roomManager.getRoom(roomId);
      if (room && room.players.every(p => !p.connected)) {
        roomManager.cleanupRoom(roomId);
        console.log(`Cleaned up empty room: ${roomId}`);
      }
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('Shutting down server...');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});