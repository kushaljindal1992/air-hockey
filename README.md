# Air Hockey Game

A full-stack multiplayer Air Hockey game built with Node.js, Express, Phaser.js and Socket.IO.

## 🎮 Features

- **Real-time multiplayer gameplay** using Socket.IO
- **Responsive Phaser.js game engine** with physics
- **Express server** serving static files and handling WebSocket connections
- **Modular architecture** with separate client and server directories
- **Goal detection** and scoring system
- **Paddle physics** with collision detection

## 🚀 Quick Start

### Prerequisites

- Node.js (v16.0.0 or higher)
- npm (v8.0.0 or higher)

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/msachin93/air-hockey.git
   cd air-hockey
   ```

2. **Install server dependencies:**
   ```bash
   cd server
   npm install
   cd ..
   ```

3. **Start the development server:**
   ```bash
   npm run dev
   ```

4. **Open your browser and navigate to:**
   ```
   http://localhost:3000
   ```

## 📁 Project Structure

```
air-hockey/
├── client/                 # Frontend Phaser.js game
│   ├── index.html         # Main HTML file
│   ├── main.js           # Phaser game logic
│   └── package.json      # Client dependencies
├── server/                # Backend Node.js server
│   ├── server.js         # Express server with Socket.IO
│   └── package.json      # Server dependencies
├── package.json          # Root package.json with scripts
└── README.md            # This file
```

## 🎯 How to Play

### Controls

- **Player 1 (Bottom):** Arrow keys to move paddle
- **Player 2 (Top):** WASD keys to move paddle

### Game Rules

- Hit the puck into your opponent's goal to score
- Paddles are restricted to their respective halves of the field
- The puck bounces off walls and paddles
- First to score wins the round!

## 🛠️ Development

### Available Scripts

| Command | Description |
|---------|-------------|
| `npm start` | Start the production server |
| `npm run dev` | Start the development server with auto-restart |
| `npm run server` | Start only the server |
| `npm run install-all` | Install dependencies for all modules |

### Server Development

The server is built with:
- **Express.js** for HTTP server and static file serving
- **Socket.IO** for real-time communication
- **CORS** for cross-origin requests

### Client Development

The client is built with:
- **Phaser.js 3.70.0** for game engine and physics (served via CDN)
- **Socket.IO Client** for server communication (served by server)
- **HTML5 Canvas** for rendering

*Note: Client dependencies are served via CDN and the Socket.IO server, so no separate client-side npm installation is required.*

## 🌐 API Endpoints

### HTTP Endpoints

- `GET /` - Serves the main game page
- `GET /socket.io/socket.io.js` - Socket.IO client library

### WebSocket Events

#### Client to Server
- `joinGame` - Player joins a game room
- `playerMove` - Player paddle movement

#### Server to Client
- `gameJoined` - Confirmation of joining game
- `playerMoved` - Other player's movement updates

## 🔧 Configuration

### Server Configuration

Default server settings in `server/server.js`:
- **Port:** 3000 (configurable via PORT environment variable)
- **CORS:** Enabled for all origins
- **Static files:** Served from `../client` directory

### Game Configuration

Game settings in `client/main.js`:
- **Canvas size:** 800x600 pixels
- **Physics:** Arcade physics with no gravity
- **Background:** Blue hockey rink theme

## 🚀 Deployment

### Production Deployment

1. **Set environment variables:**
   ```bash
   export PORT=8080
   export NODE_ENV=production
   ```

2. **Install production dependencies:**
   ```bash
   npm install --production
   ```

3. **Start the server:**
   ```bash
   npm start
   ```

### Docker Deployment (Optional)

Create a `Dockerfile`:
```dockerfile
FROM node:16-alpine
WORKDIR /app
COPY package*.json ./
COPY server/package*.json ./server/
RUN npm install
COPY . .
EXPOSE 3000
CMD ["npm", "start"]
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 Future Enhancements

- [ ] Score tracking and game sessions
- [ ] Player names and avatars
- [ ] Different game modes (single player vs AI)
- [ ] Sound effects and music
- [ ] Mobile touch controls
- [ ] Tournament bracket system
- [ ] Power-ups and special effects
- [ ] Customizable paddle and puck skins

## 🐛 Troubleshooting

### Common Issues

**Game doesn't load:**
- Check if Node.js server is running on port 3000
- Ensure all dependencies are installed (`npm install`)
- Check browser console for JavaScript errors

**Socket connection fails:**
- Verify server is running and accessible
- Check firewall settings
- Try refreshing the browser

**Performance issues:**
- Reduce browser zoom level
- Close other browser tabs
- Check system resources

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 👥 Authors

- **Your Name** - *Initial work* - [msachin93](https://github.com/msachin93)

## 🙏 Acknowledgments

- [Phaser.js](https://phaser.io/) - Amazing 2D game framework
- [Socket.IO](https://socket.io/) - Real-time communication
- [Express.js](https://expressjs.com/) - Web application framework