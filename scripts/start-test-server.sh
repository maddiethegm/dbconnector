#!/bin/bash
# start-test-server.sh - Start DBConnector test server in background with proper process management

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

PORT="${DB_PORT:-3100}"
PID_FILE="$PROJECT_DIR/.dbconnector-test-server.pid"

echo "Starting DBConnector test server on port $PORT..."

# Kill any existing server on the same port
if [ -f "$PID_FILE" ]; then
    OLD_PID=$(cat "$PID_FILE")
    if kill -0 "$OLD_PID" 2>/dev/null; then
        echo "Stopping existing server (PID: $OLD_PID)..."
        kill "$OLD_PID" 2>/dev/null
        sleep 2
    fi
    rm -f "$PID_FILE"
fi

# Start server in background
cd "$PROJECT_DIR"
node test/server.js > "$PROJECT_DIR/test-server.log" 2>&1 &
SERVER_PID=$!

# Save PID
echo $SERVER_PID > "$PID_FILE"

# Wait for server to be ready
echo "Waiting for server to start..."
for i in {1..30}; do
    if curl -s http://localhost:$PORT/health >/dev/null 2>&1; then
        echo "✅ Server is ready on http://localhost:$PORT"
        echo "   PID: $SERVER_PID"
        echo ""
        echo "📝 To stop the server, run:"
        echo "   ./scripts/stop-test-server.sh"
        echo ""
        echo "📡 Open browser at: http://localhost:$PORT/"
        exit 0
    fi
    if [ $i -eq 30 ]; then
        echo "❌ Server failed to start within 30 seconds"
        kill $SERVER_PID 2>/dev/null
        exit 1
    fi
    sleep 1
done
