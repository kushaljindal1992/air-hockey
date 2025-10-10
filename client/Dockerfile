# Multi-stage Dockerfile for Vite TypeScript client

FROM node:18-alpine AS builder
WORKDIR /app

# Install build dependencies for native modules
RUN apk add --no-cache python3 make g++

# Install dependencies
COPY package*.json ./
RUN npm install --prefer-offline --no-audit

# Copy source and build
COPY . .
ARG NODE_ENV=production
ENV NODE_ENV=$NODE_ENV
RUN npm run build

# Normalize build output to /app/out (supports build/ or dist/)
RUN if [ -d build ]; then mv build /app/out; elif [ -d dist ]; then mv dist /app/out; else echo "Build output not found" >&2; exit 1; fi

FROM nginx:stable-alpine AS runner
ARG APP_PORT=8080
EXPOSE $APP_PORT

# Replace default nginx config with multi-page support
RUN rm /etc/nginx/conf.d/default.conf
RUN cat > /etc/nginx/conf.d/default.conf <<'EOF'
server {
  listen 8080;
  server_name _;
  root /usr/share/nginx/html;
  index index.html;
  
  # Serve static files directly
  location / {
    try_files $uri $uri/ @fallback;
  }
  
  # Fallback for SPA routes
  location @fallback {
    try_files /index.html =404;
  }
  
  # Specific handling for game.html
  location = /game.html {
    try_files /game.html =404;
  }
  
  # Cache static assets
  location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
    expires 1y;
    add_header Cache-Control "public, immutable";
  }
}
EOF

# Copy built assets
COPY --from=builder /app/out /usr/share/nginx/html

CMD ["nginx", "-g", "daemon off;"]