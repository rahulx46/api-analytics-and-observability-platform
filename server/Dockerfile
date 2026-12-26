FROM node:22-alpine

# Install curl for container health checks
RUN apk add --no-cache curl

WORKDIR /app

# Copy package metadata and lockfile
COPY package.json package-lock.json ./

# Install exact production dependencies
RUN npm ci --omit=dev

# Copy application source
COPY . .

# Create application logs directory
RUN mkdir -p logs

ENV NODE_ENV=production

EXPOSE 5000

# Default process: API server
CMD ["node", "src/server.js"]