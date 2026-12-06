# Test Harness for DBConnector

This directory contains test suites and utilities for testing the DBConnector API.

## Quick Start

### Running Tests

1. **Start the server:**
   ```bash
   node test/server.js
   ```

2. **Run tests:**
   ```bash
   node test/client.js
   ```

3. **Or run them together:**
   ```bash
   node test/runTests.js
   ```

## Test Coverage

The test harness covers:

- ✅ CREATE operations (UUID, string ID, minimal fields)
- ✅ READ operations (all records, specific ID, partial match)
- ✅ UPDATE operations (valid, missing ID handling)
- ✅ DELETE operations (valid UUID, non-existent records)
- ✅ Edge cases (special characters, numeric IDs)

## Test Structure

### client.js
Comprehensive test suite with:
- Colorized terminal output
- Expected error handling
- Summary reporting
- Exit code based on test results

### server.js
Express API server that:
- Auto-loads .env.example if .env is missing
- Creates test table automatically
- Handles graceful shutdown with cleanup
- Provides health check endpoint

### runTests.js (Optional)
Sequential test runner that:
- Starts the server automatically
- Waits for it to be ready
- Runs client tests
- Cleans up when done

## Configuration

Environment variables can be set via `.env`:

```bash
# API Configuration
API_URL=http://localhost:3100/api/query
TEST_TABLE=test

# Timeout (in milliseconds)
API_TIMEOUT=10000

# Number of retry attempts for failed requests
API_RETRY=2
```

## Output Format

### Success Example
```
═══════════════════════════════════════════
║     Running Test Suite
═══════════════════════════════════════════

✓ CREATE with UUID
✓ CREATE with string ID
... (more tests)

═══════════════════════════════════════════
           TEST SUMMARY
═══════════════════════════════════════════

✓ Passed: 12/12
✗ Failed: 0/12

🎉 All tests passed!
```

### Failure Example  
```
... (test output)

═══════════════════════════════════════════
           TEST SUMMARY
═══════════════════════════════════════════

✓ Passed: 10/12
✗ Failed: 2/12

💡 Check server logs for detailed errors
```

## Expected Exit Codes

- `0` - All tests passed
- `1` - Some tests failed or test runner error

## Troubleshooting

### Server not running
```bash
node test/server.js &
```

### Port already in use
Edit `.env.example` to use a different PORT:
```bash
PORT=3101
```

### Database connection issues
Check your database configuration in `.env`:
```bash
DB_TYPE=MARIADB
DB_SERVER=your_server
DB_PORT=3006
DB_USER=your_username
DB_PASSWORD=your_password
DB_DATABASE=test_db
```

## Adding New Tests

To add a new test to the suite, simply add it to the `tests` array in `client.js`:

```javascript
{ 
  name: 'Your test name', 
  operation: () => {
    // Your test code here
    return this.create({ ID: generateUUID(), Name: 'Test' });
  }
}
```

The test harness will automatically discover and run it.