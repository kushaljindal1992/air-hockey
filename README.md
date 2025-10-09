# 🏒 Air Hockey - Real-time Multiplayer Game

A modern, real-time multiplayer air hockey game built with Node.js, Express, Socket.IO, and Phaser.js. Features cross-platform support, anti-cheat protection, and responsive design.

## ✨ Features

### Core Gameplay
- **Real-time 2D air hockey gameplay** - Smooth 60 FPS multiplayer action
- **1v1 multiplayer matches** - Two players compete in real-time
- **Server-authoritative game logic** - Prevents cheating and ensures fair play
- **Cross-platform support** - Works on desktop, tablet, and mobile devices

### Multiplayer Features
- **WebSocket-based real-time networking** - Low-latency communication
- **Public & private matches** - Join quick games or create private rooms
- **Shareable links & match codes** - Easy way to invite friends
- **Spectator mode** - Watch ongoing matches
- **Room management** - Automatic cleanup and player management

### User Interface
- **Modern responsive UI** - Adapts to different screen sizes
- **Touch controls** - Virtual joystick and direct touch support for mobile
- **Lobby system** - Easy game creation and joining
- **Real-time game status** - Live updates on game state and player actions

### Technical Features
- **Anti-cheat protection** - Input validation, rate limiting, and movement verification
- **Match history** - Track past games and results
- **Player statistics** - Win/loss ratios, goals scored, and leaderboards
- **Visual effects** - Particle systems, smooth animations, and hit effects
- **Sound effects** - Audio feedback for game events

## 🚀 Quick Start

### Prerequisites
- Node.js (v16.0.0 or higher)
- npm (v8.0.0 or higher)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/msachin93/air-hockey.git
   cd air-hockey
   ```

2. **Install server dependencies**
   ```bash
   cd server
   npm install
   ```

3. **Start the server**
   ```bash
   npm start
   ```

4. **Open your browser**
   Navigate to `http://localhost:3000`

## 🎮 How to Play

### Desktop Controls
- **Arrow Keys** or **WASD** - Move your paddle
- **Mouse** - Click to interact with UI elements

### Mobile/Tablet Controls
- **Virtual Joystick** - Drag the joystick to move your paddle
- **Direct Touch** - Touch and drag anywhere on the touch area
- **Touch UI** - Tap buttons to create/join games

### Game Modes

#### Quick Play
1. Enter your name
2. Click "Quick Play"
3. Get matched with another player instantly

#### Private Room
1. Click "Create Private Room"
2. Share the room code or link with a friend
3. Start playing when they join

#### Join by Code
1. Click "Join Room by Code"
2. Enter the 6-character room code
3. Join the game

## 🏗️ Architecture

### Server (Node.js + Express + Socket.IO)
- **Game Room Management** - Handles room creation, joining, and cleanup
- **Real-time Communication** - WebSocket connections for low-latency updates
- **Game State Authority** - Server controls all game logic and physics
- **Anti-cheat Systems** - Input validation and movement verification
- **Statistics Tracking** - Match history and player stats
- **API Endpoints** - RESTful API for room and stats data

### Client (Phaser.js + HTML5)
- **Game Engine** - Phaser.js for rendering and physics
- **Responsive Design** - Adapts to different screen sizes and orientations
- **Touch Support** - Virtual controls for mobile devices
- **Real-time Sync** - Smooth interpolation of server game state
- **Visual Effects** - Particles, animations, and smooth movements

## 📡 API Endpoints

### Room Management
- `GET /api/rooms/public` - List public rooms
- `POST /api/rooms/create` - Create a new room
- `GET /api/rooms/:roomId` - Get room information

### Statistics
- `GET /api/stats/player/:playerId` - Get player statistics
- `GET /api/stats/leaderboard` - Get top players leaderboard
- `GET /api/match-history` - Get recent match history
- `GET /api/match-history/:playerId` - Get player's match history

## 🛡️ Anti-cheat Features

### Server-side Validation
- **Input Sanitization** - All player inputs are validated and sanitized
- **Movement Verification** - Impossible movements are rejected
- **Rate Limiting** - Prevents spam and abuse
- **Position Validation** - Ensures players stay in their designated areas

### Network Security
- **Socket Authentication** - Secure WebSocket connections
- **Request Validation** - All API requests are validated
- **Error Handling** - Graceful handling of network issues

## 📱 Mobile Optimization

### Responsive Design
- **Flexible Layout** - Adapts to portrait and landscape modes
- **Touch-friendly UI** - Large buttons and intuitive controls
- **Performance Optimization** - Optimized for mobile hardware

### Touch Controls
- **Virtual Joystick** - Visual joystick for precise control
- **Direct Touch** - Touch anywhere to move
- **Gesture Support** - Swipe and drag gestures

## 🔧 Configuration

### Game Settings
```javascript
const GAME_CONFIG = {
  FIELD_WIDTH: 800,
  FIELD_HEIGHT: 600,
  PADDLE_SPEED: 300,
  PUCK_MAX_SPEED: 400,
  MAX_SCORE: 7,  // First to 7 wins
  FPS: 60
};
```

### Server Settings
- **Port**: 3000 (configurable via PORT environment variable)
- **CORS**: Enabled for all origins (configure for production)
- **Rate Limiting**: 10 requests per second per action
- **Room Cleanup**: Empty rooms cleaned up after 30 minutes

## 🚀 Deployment

### Environment Variables
```bash
PORT=3000                    # Server port
NODE_ENV=production         # Environment mode
CORS_ORIGIN=*              # CORS allowed origins
```

### Local Development
1. **Install dependencies:**
   ```bash
   npm run install-server
   npm run install-client
   ```

2. **Start development server:**
   ```bash
   npm run dev
   ```

### Docker Deployment

The project includes a multi-stage Dockerfile that:
1. **Builds the client** using Vite in a Node.js container
2. **Builds the server** TypeScript code
3. **Creates a production image** with only runtime dependencies
4. **Serves static files** from the server for the complete application

#### Using Docker Compose (Recommended for local testing)
```bash
# Build and run with Docker Compose
docker-compose up --build

# Run in background
docker-compose up -d --build

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

#### Manual Docker Build
```bash
# Build the Docker image
docker build -t air-hockey .

# Run the container
docker run -p 3000:3000 -e NODE_ENV=production air-hockey
```

#### Docker Features
- **Multi-stage build** for optimized image size
- **Non-root user** for security
- **Health checks** for container monitoring
- **Signal handling** with dumb-init
- **Production optimizations** with minimal dependencies

### Google Cloud Run Deployment

#### Prerequisites
- Google Cloud account with billing enabled
- [Google Cloud CLI](https://cloud.google.com/sdk/docs/install) installed and authenticated

#### Automated Deployment (Recommended)

**For Linux/macOS:**
```bash
# Make the script executable
chmod +x deploy.sh

# Deploy to Cloud Run
./deploy.sh your-project-id us-central1
```

**For Windows (PowerShell):**
```powershell
# Deploy to Cloud Run
.\deploy.ps1 -ProjectId "your-project-id" -Region "us-central1"
```

#### Manual Cloud Run Deployment

1. **Set up your project:**
   ```bash
   # Set your project ID
   export PROJECT_ID="your-project-id"
   gcloud config set project $PROJECT_ID

   # Enable required APIs
   gcloud services enable cloudbuild.googleapis.com
   gcloud services enable run.googleapis.com
   gcloud services enable containerregistry.googleapis.com
   ```

2. **Build and deploy:**
   ```bash
   # Submit build to Cloud Build
   gcloud builds submit --config cloudbuild.yaml

   # Or build and deploy manually
   gcloud builds submit --tag gcr.io/$PROJECT_ID/air-hockey
   gcloud run deploy air-hockey \
     --image gcr.io/$PROJECT_ID/air-hockey \
     --platform managed \
     --region us-central1 \
     --allow-unauthenticated \
     --memory 1Gi \
     --port 3000
   ```

3. **Access your application:**
   Your app will be available at: `https://air-hockey-[PROJECT_ID]-uc.a.run.app`

#### Cloud Run Configuration

The deployment is configured with:
- **Memory:** 1GB (suitable for multiplayer game server)
- **CPU:** 1 vCPU
- **Concurrency:** 1000 (for handling multiple Socket.IO connections)
- **Timeout:** 300 seconds
- **Auto-scaling:** 0-10 instances based on demand
- **Health check:** `/health` endpoint for service monitoring

### Production Considerations
1. **Use a process manager** (PM2, forever) for non-containerized deployments
2. **Set up reverse proxy** (nginx, Apache) if needed
3. **Configure CORS** for your specific domain in production
4. **Add HTTPS** for secure WebSocket connections
5. **Use a database** for persistent player statistics
6. **Set up monitoring** and logging
7. **Configure environment-specific settings**

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **Phaser.js** - Amazing HTML5 game framework
- **Socket.IO** - Real-time communication
- **Express.js** - Fast web framework for Node.js
- **Contributors** - Thanks to all who helped improve this game

## 🐛 Bug Reports & Feature Requests

Please use the [GitHub Issues](https://github.com/msachin93/air-hockey/issues) page to report bugs or request features.

---

**Enjoy playing Air Hockey!** 🏒⚡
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
├── Dockerfile            # Multi-stage Docker build configuration
├── .dockerignore         # Docker build context exclusions
├── docker-compose.yml    # Local Docker development setup
├── cloudbuild.yaml       # Google Cloud Build configuration
├── deploy.sh             # Cloud Run deployment script (Linux/macOS)
├── deploy.ps1            # Cloud Run deployment script (Windows)
├── package.json          # Root package.json with scripts
└── README.md            # This file
```

### Deployment Files

| File | Purpose |
|------|---------|
| `Dockerfile` | Multi-stage build for production container |
| `.dockerignore` | Excludes unnecessary files from Docker context |
| `docker-compose.yml` | Local development with Docker |
| `cloudbuild.yaml` | Google Cloud Build CI/CD configuration |
| `deploy.sh` | Automated Cloud Run deployment (Bash) |
| `deploy.ps1` | Automated Cloud Run deployment (PowerShell) |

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