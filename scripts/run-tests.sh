#!/bin/bash
# run-tests.sh - Run tests with proper cleanup and flags

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
TEST_FLAGS="${1:-}"

echo "═══════════════════════════════════════════"
echo "       DBConnector Test Runner"
echo "═══════════════════════════════════════════"
echo ""
echo "Usage:"
echo "  ./scripts/run-tests.sh                    # Start server and run tests"
echo "  ./scripts/run-tests.sh --server-idle      # Run tests with server already running"
echo "  ./scripts/run-tests.sh --quiet           # Minimal output"
echo ""
echo "═══════════════════════════════════════════"

# Parse flags
QUIET=false
SERVER_IDLE=false

if [[ "$TEST_FLAGS" == "--quiet" ]]; then
    QUIET=true
fi

if [[ "$TEST_FLAGS" == "--server-idle" ]]; then
    SERVER_IDLE=true
else
    QUIET=false
fi

echo ""

if [ "$SERVER_IDLE" = false ]; then
    echo "📡 Starting test server..."
    
    # Start server in background with PID tracking
    node test/server.js > "$PROJECT_DIR/test-server.log" 2>&1 &
    SERVER_PID=$!
    echo $SERVER_PID > "$PROJECT_DIR/.dbconnector-test-runner.pid"
    
    echo "   PID: $SERVER_PID"
    echo ""
    echo "⏳ Waiting for server to be ready..."
    
    # Wait for server
    for i in {1..30}; do
        if curl -s http://localhost:3100/health >/dev/null 2>&1; then
            break
        fi
        sleep 1
    done
    
    if ! curl -s http://localhost:3100/health >/dev/null 2>&1; then
        echo "❌ Failed to start server"
        kill $SERVER_PID 2>/dev/null
        rm -f "$PROJECT_DIR/.dbconnector-test-runner.pid"
        exit 1
    fi
    
    echo "   Server ready on http://localhost:3100/"
fi

echo ""
echo "🧪 Running test suite..."
echo "═══════════════════════════════════════════"

# Run tests
cd "$PROJECT_DIR"
node test/client.js
TEST_EXIT_CODE=$?

# Clean up - kill server
if [ "$SERVER_IDLE" = false ] && [ -f "$PROJECT_DIR/.dbconnector-test-runner.pid" ]; then
    echo ""
    echo "🧹 Cleaning up..."
    SERVER_PID=$(cat "$PROJECT_DIR/.dbconnector-test-runner.pid")
    echo "   Stopping test server (PID: $SERVER_PID)..."
    kill $SERVER_PID 2>/dev/null || true
    sleep 1
    rm -f "$PROJECT_DIR/.dbconnector-test-runner.pid"
    echo "   ✅ Cleaned up"
fi

echo ""
exit $TEST_EXIT_CODE
