#!/usr/bin/env bash

# Exit immediately if any command fails
set -e

echo "=== ZKAuth Empirical Results Reproducer ==="
echo "Starting Docker Compose environment..."

# 1. Spin up the docker compose services
docker compose up -d --build

# Function to clean up containers on script exit
cleanup() {
  echo "=== Tearing Down Docker Containers ==="
  docker compose down -v
}
trap cleanup EXIT

echo "Waiting for services to become healthy..."

# 2. Wait for Postgres database
echo -n "Waiting for PostgreSQL database..."
until docker exec zkauth-postgres pg_isready -U zkauth_user -d zkauth_db >/dev/null 2>&1; do
  sleep 1
  echo -n "."
done
echo " [OK]"

# 3. Wait for Redis cache
echo -n "Waiting for Redis cache..."
until [ "$(docker exec zkauth-redis redis-cli ping 2>/dev/null | tr -d '\r')" = "PONG" ]; do
  sleep 1
  echo -n "."
done
echo " [OK]"

# 4. Wait for Backend service to compile/start and run Prisma generator/migrations
echo -n "Waiting for NestJS Backend to initialize..."
until docker exec zkauth-backend [ -f "/app/dist/main.js" ] >/dev/null 2>&1; do
  sleep 1
  echo -n "."
done
echo " [OK]"

# Small delay to ensure the nest process is fully listening
sleep 3

echo "=== Running Benchmark Suite inside Backend Container (1000 iterations) ==="
# 5. Execute benchmark suite
docker exec -t zkauth-backend npm run benchmark -- --iterations 1000

# 6. Extract results.csv from the container to the host workspace root
echo "Copying benchmark results to host machine..."
docker cp zkauth-postgres:/var/lib/postgresql/data ./postgres_data_tmp 2>/dev/null || true # dummy or ignore
docker cp zkauth-backend:/app/results.csv ./results.csv

echo "=== Reproduction Complete! ==="
echo "Results saved to: ./results.csv"
echo ""
echo "Parsed CSV Results:"
cat ./results.csv
echo ""
