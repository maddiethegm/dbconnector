#!/bin/bash
# stop-test-server.sh - Safely stop DBConnector test server

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
PID_FILE="$PROJECT_DIR/.dbconnector-test-server.pid"

echo "Stopping DBConnector test server..."

if [ ! -f "$PID_FILE" ]; then
    echo "No server is running (no PID file found)"
    exit 0
fi

OLD_PID=$(cat "$PID_FILE")

if kill -0 "$OLD_PID" 2>/dev/null; then
    echo "Stopping server (PID: $OLD_PID)..."
    kill "$OLD_PID"
    
    # Wait for graceful shutdown
    sleep 3
    
    if kill -0 "$OLD_PID" 2>/dev/null; then
        echo "Server didn't stop gracefully. Forcing kill..."
        kill -9 "$OLD_PID" 2>/dev/null
    fi
    
    echo "✅ Server stopped"
else
    echo "No server running with PID: $OLD_PID"
fi

rm -f "$PID_FILE"
echo ""
echo "📝 To restart, run:"
echo "   ./scripts/start-test-server.sh"
