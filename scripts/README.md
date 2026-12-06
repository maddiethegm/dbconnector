# Process Management Scripts for DBConnector Testing

## ⚠️ IMPORTANT: Safe Process Management

These scripts use PID tracking to safely start and stop test servers without affecting your other applications (browser, text editors, etc.).

---

## Quick Start

### Option 1: Run tests with automatic cleanup (RECOMMENDED)
```bash
./scripts/run-tests.sh
```
- Starts server automatically
- Runs tests
- Cleans up server when done
- Exit code reflects test results

### Option 2: Start server, run tests manually
```bash
# Start server (keeps running)
./scripts/start-test-server.sh

# Run tests manually
node test/client.js

# Stop server when done
./scripts/stop-test-server.sh
```

---

## Available Scripts

### `run-tests.sh` - Auto-complete testing
**Best for:** One-off testing, CI/CD pipelines

- Starts server automatically
- Waits for it to be ready
- Runs test suite
- Kills server on completion (graceful shutdown)
- Shows clean output with usage info

**Usage:**
```bash
./scripts/run-tests.sh           # Normal mode
./scripts/run-tests.sh --quiet   # Minimal output
```

### `start-test-server.sh` - Interactive server start
**Best for:** Development, debugging API calls

- Starts server in background
- Tracks PID automatically
- Shows readiness message
- Keeps running until stopped

**Usage:**
```bash
./scripts/start-test-server.sh

# Output shows:
# ✅ Server is ready on http://localhost:3100/
# 📝 To stop the server, run:
#    ./scripts/stop-test-server.sh
```

### `stop-test-server.sh` - Graceful shutdown
**Best for:** Stopping servers when done

- Checks if server is running
- Sends SIGTERM for graceful shutdown
- Waits 3 seconds for cleanup
- Force kills if needed (rare)

**Usage:**
```bash
./scripts/stop-test-server.sh

# Output:
# ✅ Server stopped
```

---

## How It Works

### PID Tracking
Each server instance stores its PID in a file:
- `.dbconnector-test-server.pid` - When using start/stop scripts
- Automatically cleaned up on shutdown

### Graceful Shutdown Flow
1. Send `SIGTERM` signal to server
2. Server runs cleanup (closes connections, removes test data)
3. Wait 3 seconds for completion
4. If still running, force kill (rarely needed)

### Safe by Design
- Only targets tracked PIDs
- Doesn't kill all `node` processes
- Won't affect your browser, editor, or other apps

---

## Troubleshooting

### Server won't start
```bash
# Check what's using port 3100
lsof -i :3100

# Kill any stuck process
kill <PID>
```

### Need to stop all test servers
```bash
# Find and kill tracked PIDs
rm .dbconnector-test-server.pid
kill $(cat .dbconnector-test-server.pid 2>/dev/null) 2>/dev/null
```

### Server hanging on shutdown
```bash
# Force kill if needed (after graceful fails)
./scripts/stop-test-server.sh
```

---

## Example Workflow

```bash
# 1. Start server for development
./scripts/start-test-server.sh

# 2. Test your changes while server is running
node test/client.js

# 3. When done, stop cleanly
./scripts/stop-test-server.sh

# Alternative: One-off testing
./scripts/run-tests.sh
```

---

## Exit Codes

- `0` - All tests passed
- `1` - Some tests failed or server error
- `2` - Server not found/not ready

---

## Configuration

Edit `.env.example` to customize:
- `PORT=3100` - Server port (default)
- `DB_SERVER=` - Database connection details

Scripts read these from environment automatically.
