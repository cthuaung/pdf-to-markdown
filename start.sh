#!/bin/bash
# ── Marker App Launcher ──────────────────────────────────────────────────────
# Starts both the FastAPI backend and React frontend in parallel.
# Usage: ./start.sh
# Stop:  Ctrl+C

set -e

ROOT="$(cd "$(dirname "$0")" && pwd)"
BACKEND="$ROOT/backend"
FRONTEND="$ROOT/frontend"

echo ""
echo "◈ Marker App"
echo "────────────────────────────────"

# Check Python
if ! command -v python3 &>/dev/null; then
  echo "✗ Python 3 not found. Please install Python 3.10+"
  exit 1
fi

# Check Node
if ! command -v node &>/dev/null; then
  echo "✗ Node.js not found. Please install Node 18+"
  exit 1
fi

# Install backend deps if needed
cd "$BACKEND"
if [ ! -d ".venv" ]; then
  echo "→ Creating Python virtual environment..."
  python3 -m venv .venv
  source .venv/bin/activate
  echo "→ Installing backend dependencies..."
  pip install -r requirements.txt --quiet
else
  source .venv/bin/activate
fi

# Install frontend deps if needed
cd "$FRONTEND"
if [ ! -d "node_modules" ]; then
  echo "→ Installing frontend dependencies..."
  npm install --silent
fi

echo ""
echo "Starting services..."
echo "  Backend  → http://localhost:8000"
echo "  Frontend → http://localhost:5173"
echo "  API Docs → http://localhost:8000/docs"
echo ""

# Start backend
cd "$BACKEND"
source .venv/bin/activate
uvicorn main:app --host 0.0.0.0 --port 8000 --reload &
BACKEND_PID=$!

# Start frontend
cd "$FRONTEND"
npm run dev &
FRONTEND_PID=$!

# Trap Ctrl+C to kill both
trap "echo ''; echo 'Shutting down...'; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit 0" INT TERM

echo "Press Ctrl+C to stop."
wait
