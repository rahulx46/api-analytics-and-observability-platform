# API Analytics and Observability Platform — Development Commands

## 1. Navigate to the project

```bash
cd /path/to/api-analytics-and-observability-platform
```

## 2. Backend — Docker Compose

```bash
cd server

# Start all services
docker compose up -d

# Start and rebuild application image
docker compose up -d --build api-app

# Stop all services (preserves containers)
docker compose stop

# Start previously stopped containers
docker compose start

# Stop and remove containers and network (preserves volumes)
docker compose down

# Check running containers
docker compose ps

# Check all containers, including stopped ones
docker compose ps -a
```

## 3. Backend — Updating code

Your API and consumer share the same application image.

```bash
# Rebuild the shared application image
docker compose build api-app

# Recreate API and consumer using the rebuilt image
docker compose up -d --no-deps api-app consumer
```

### Rebuild without using Docker cache

```bash
# Rebuild application image from scratch
docker compose build --no-cache api-app

# Recreate API and consumer
docker compose up -d --no-deps api-app consumer
```

### Restart a service without rebuilding

```bash
docker compose restart api-app
docker compose restart consumer
```

## 4. Backend — Logs

```bash
# Follow API logs live
docker compose logs -f api-app

# Follow consumer logs live
docker compose logs -f consumer

# Show the last 100 API log lines
docker compose logs --tail=100 api-app

# Show the last 100 consumer log lines
docker compose logs --tail=100 consumer

# Follow logs for all services
docker compose logs -f

# Show logs since the last 10 minutes
docker compose logs --since=10m api-app
```

Press `Ctrl + C` to stop following logs. This does not stop the container.

## 5. Backend — Container inspection

```bash
# List running containers
docker ps

# List all containers
docker ps -a

# View resource usage (CPU, memory, network)
docker stats

# View resource usage for one container
docker stats api-app

# Inspect a container
docker inspect api-app

# View the container's latest logs
docker logs --tail=100 api-app

# Execute a shell inside the API container
docker compose exec api-app sh

# Execute a shell inside the consumer container
docker compose exec consumer sh
```

## 6. Backend — Database and RabbitMQ

```bash
# Open PostgreSQL shell
docker compose exec postgres sh

# Open MongoDB shell
docker compose exec mongo mongosh

# Open RabbitMQ diagnostics
docker compose exec rabbitmq rabbitmq-diagnostics status

# Start optional pgAdmin tools service
docker compose --profile tools up -d pgadmin
```

## 7. Backend — Docker cleanup

```bash
# Remove stopped containers
docker container prune

# Remove unused images
docker image prune

# Remove unused build cache
docker builder prune

# View Docker disk usage
docker system df
```

**Warning:** Avoid `docker compose down -v` unless you intentionally want to delete your database and RabbitMQ volumes.

## 8. Frontend — Local development

Run these commands from your frontend directory. Replace `client` with your actual frontend folder name if different.

```bash
cd client

# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Run lint checks (if configured)
npm run lint

# Preview production build (if supported)
npm run preview
```

Stop the frontend development server with `Ctrl + C`.

## 9. Frontend — Git and dependency checks

```bash
# Check installed Node version
node -v

# Check npm version
npm -v

# Check installed dependencies
npm list --depth=0

# Check outdated dependencies
npm outdated

# Check Git changes
git status

# See changed files
git diff

# See staged changes
git diff --cached
```

## 10. Project structure inspection

```bash
# Display project files and directories
find . \
  -not -path '*/node_modules/*' \
  -not -path '*/.git/*' \
  -not -path '*/dist/*' \
  -not -path '*/build/*' \
  -print
```

## 11. Useful Docker commands

```bash
# Validate Compose configuration
docker compose config

# Build all images
docker compose build

# Pull service images
docker compose pull

# View available images
docker images

# View Docker networks
docker network ls

# View Docker volumes
docker volume ls

# Check Docker version
docker --version

# Check Docker Compose version
docker compose version
```

---

## Everyday workflow

### Starting work

```bash
cd server
docker compose up -d
docker compose ps
```

### While developing the backend

```bash
docker compose build api-app
docker compose up -d --no-deps api-app consumer
docker compose logs -f api-app
```

### While developing the frontend

```bash
cd client
npm run dev
```

### Finishing work

```bash
cd server
docker compose stop
```

### Returning after using `docker compose down`

```bash
cd server
docker compose up -d
```

**Important:** These commands assume your backend Compose configuration has the `api-app` and `consumer` services sharing the same image, as configured in this project.
