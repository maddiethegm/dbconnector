# Quick Start Guide - DBConnector Testing

## 🚀 First Time Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment (Optional - auto-loads .env.example)
```bash
cp .env.example .env
# Edit .env with your database credentials if needed
```

---

## 📝 Testing Your Changes

### Option A: Quick Test (RECOMMENDED for new features)
```bash
# All-in-one script - starts, tests, cleans up automatically
./scripts/run-tests.sh
```
**Exit code:** 0 = all tests passed | 1 = some failed

---

### Option B: Manual Testing (for API development)
```bash
# Start server
./scripts/start-test-server.sh

# Open browser at http://localhost:3100/health to verify
# Or run tests directly:
node test/client.js

# Stop when done
./scripts/stop-test-server.sh
```

---

## 🧪 Running Tests

### Test Client
```bash
# Run tests (server must be running)
node test/client.js

# Show usage/help
node test/client.js --cleanup
```

**Test Coverage:**
- ✅ CREATE operations (UUID, string ID, minimal fields)
- ✅ READ operations (all records, specific ID, partial match)  
- ✅ UPDATE operations (valid, missing ID handling)
- ✅ DELETE operations (valid UUID, non-existent records)
- ✅ Edge cases (special characters, numeric IDs)

### Test Output Example
```
═══════════════════════════════════════════
║     Running Test Suite
═══════════════════════════════════════════

✓ CREATE with UUID
✓ CREATE with string ID
✓ READ all records
... (more tests)

═══════════════════════════════════════════
           TEST SUMMARY
═══════════════════════════════════════════

✓ Passed: 12/12
✗ Failed: 0/12

🎉 All tests passed!
```

---

## 🔧 Configuration

### Environment Variables (in .env)
```bash
# Server
PORT=3100

# Database  
DB_TYPE=MARIADB
DB_SERVER=localhost
DB_PORT=3006
DB_USER=test_user
DB_PASSWORD=test_password
DB_DATABASE=testdb

# Logging
LOG_LEVEL=info          # or 'debug' for detailed logs
```

---

## 📁 File Locations

| Purpose | Location |
|---------|----------|
| **Start server** | `./scripts/start-test-server.sh` |
| **Stop server** | `./scripts/stop-test-server.sh` |
| **Run tests** | `./scripts/run-tests.sh` |
| **Test client** | `test/client.js` |
| **Server** | `test/server.js` |
| **Logs (info)** | `services/dbconnector/logs/info.log` |
| **Logs (errors)** | `services/dbconnector/logs/error.log` |
| **Environment template** | `.env.example` |

---

## 🔍 Debugging

### Check Server Status
```bash
# See if server is running
ps aux | grep "node.*test/server"

# View latest log entries
tail -f services/dbconnector/logs/info.log
tail -f services/dbconnector/logs/error.log
```

### Enable Debug Logging
```bash
export LOG_LEVEL=debug
./scripts/run-tests.sh
```

### Check Port Usage
```bash
lsof -i :3100
```

---

## 🛑 Emergency Stop

If scripts aren't working or you need to kill processes:

```bash
# Find test server PIDs
ps aux | grep "node.*test/server"

# Kill all dbconnector test servers
pkill -f "node.*test/server.js"

# Or specific PID
kill <PID>
```

---

## ✅ Expected Behavior

### Normal Operation
- Server starts quickly (< 2 seconds)
- Tests complete in ~50 seconds
- Clean shutdown takes ~3 seconds
- Exit code 0 on success, 1 on failure

### Warning Signs
- Server fails to connect to database (check credentials)
- Table doesn't exist (auto-created on startup)
- Port already in use (another instance running)

---

## 🎯 Quick Commands Reference

```bash
# Install dependencies
npm install

# Start server interactively
./scripts/start-test-server.sh

# Stop interactive server  
./scripts/stop-test-server.sh

# Run quick test with cleanup
./scripts/run-tests.sh

# View logs in real-time
tail -f services/dbconnector/logs/info.log

# Check if server is running
curl http://localhost:3100/health

# Show test usage
node test/client.js --cleanup
```

---

## 🆘 Getting Help

### Server Won't Start
```bash
# Check port 3100 isn't busy
lsof -i :3100

# Kill any stuck process and restart
killall node 2>/dev/null
./scripts/run-tests.sh
```

### Tests Failing
1. Check error log: `tail services/dbconnector/logs/error.log`
2. Verify database connection in `.env`
3. Ensure server is running: `curl http://localhost:3100/health`

### Debug Mode
```bash
export LOG_LEVEL=debug
node test/client.js
```

---

## 📚 Next Steps

After testing, continue with:
- [Console Logging Guide](CONSOLE-LOGGING.md)
- [API Documentation](API.md) (to be created)
- [Configuration Reference](CONFIGURATION.md) (to be created)
