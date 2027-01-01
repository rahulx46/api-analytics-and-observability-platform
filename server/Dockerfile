# Use lightweight Node.js 22 Alpine image
FROM node:22-alpine

# Install curl for container health checks
RUN apk add --no-cache curl

# Set application working directory
WORKDIR /app

# Copy package metadata and lockfile
COPY package.json package-lock.json ./

# Install exact production dependencies
RUN npm ci --omit=dev

# Copy application source with non-root ownership
COPY --chown=node:node . .

# Set production environment
ENV NODE_ENV=production

# Run application as non-root user
USER node

# Expose application port
EXPOSE 5000

# Default process: API server
CMD ["node", "src/server.js"]
