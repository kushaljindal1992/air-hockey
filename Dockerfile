# Multi-stage Dockerfile for Air Hockey Game

# Stage 1: Build the client
FROM node:18-alpine AS client-builder

WORKDIR /app/client

# Copy client package files
COPY client/package*.json ./

# Install client dependencies
RUN npm ci --only=production

# Copy client source code
COPY client/ .

# Build the client
RUN npm run build

# Stage 2: Build the server
FROM node:18-alpine AS server-builder

WORKDIR /app/server

# Copy server package files
COPY server/package*.json ./
COPY server/tsconfig.json ./

# Install server dependencies (including dev dependencies for build)
RUN npm ci

# Copy server source code
COPY server/src/ ./src/

# Build the server
RUN npm run build

# Stage 3: Production image
FROM node:18-alpine AS production

WORKDIR /app

# Install dumb-init for proper signal handling
RUN apk add --no-cache dumb-init

# Create non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S airhocker -u 1001

# Copy server package files
COPY server/package*.json ./

# Install only production dependencies
RUN npm ci --only=production && npm cache clean --force

# Copy built server from server-builder stage
COPY --from=server-builder /app/server/dist ./dist

# Copy built client from client-builder stage
COPY --from=client-builder /app/client/dist ./public

# Create directories and set permissions
RUN mkdir -p /app/logs && \
    chown -R airhocker:nodejs /app

# Switch to non-root user
USER airhocker

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "const http=require('http');const options={hostname:'localhost',port:3000,path:'/health',timeout:2000};const req=http.request(options,(r)=>{if(r.statusCode===200)process.exit(0);else process.exit(1);});req.on('error',()=>process.exit(1));req.end();"

# Start the application with dumb-init
ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "dist/server.js"]