#!/usr/bin/env node
/**
 * runTests.js - Simple sequential test runner with proper process management
 * 
 * Usage: node runTests.js
 */

const { spawn } = require('child_process');
const http = require('http');

// PID tracking for safe cleanup
let serverPID = null;

function color(text, type) {
  const codes = {
    green: '\x1b[32m',
    red: '\x1b[31m',
    cyan: '\x1b[36m'
  };
  return `${codes[type] || ''}${text}\x1b[0m`;
}

// Health check helper
function waitUntilServerReady() {
  return new Promise((resolve, reject) => {
    let attempts = 0;
    const maxAttempts = 30; // Wait up to 30 seconds
    
    console.log(color('Waiting for server...', 'cyan'));
    
    const checkHealth = () => {
      attempts++;
      
      http.get('http://localhost:3100/health', (res) => {
        if (res.statusCode === 200) {
          console.log(`\n${color('✓ Server ready!', 'green')}`);
          resolve();
        } else {
          if (attempts >= maxAttempts) {
            reject(new Error('Server health check failed after multiple attempts'));
          } else {
            setTimeout(checkHealth, 1000);
          }
        }
      }).on('error', (err) => {
        if (attempts >= maxAttempts) {
          reject(err);
        } else {
          setTimeout(checkHealth, 1000);
        }
      });
    };
    
    checkHealth();
  });
}

// Main test execution with cleanup
async function runTests() {
  console.log(color('═══════════════════════════════════════════', 'cyan'));
  console.log(color('   DBConnector Test Runner', 'white'));
  console.log(color('═══════════════════════════════════════════\n', 'cyan'));

  const server = spawn('node', ['./test/server.js'], {
    stdio: ['pipe', 'pipe', 'pipe'],
    cwd: process.cwd()
  });

  // Start tracking server PID
  serverPID = server.pid;
  console.log(`📡 Server started (PID: ${serverPID})`);

  // Wait for server to be ready
  try {
    await waitUntilServerReady();
  } catch (err) {
    console.log(`\n${color('❌ Failed to start server:', 'red')}`, err.message);
    process.exit(1);
  }

  // Now run the actual tests
  console.log('\n🧪 Running test suite...\n');
  
  const client = spawn('node', ['./test/client.js'], {
    stdio: 'inherit'
  });

  client.on('exit', (code) => {
    // Clean up - kill server
    if (serverPID && !process.exitCode) {
      console.log('\n🧹 Cleaning up...');
      console.log(`   Stopping test server (PID: ${serverPID})...`);
      
      try {
        process.kill(serverPID, 'SIGTERM');
        setTimeout(() => {
          const exitErr = new Error('Server not stopped gracefully');
          exitErr.code = 'EADDRINUSE'; // Prevent "process exited" message
          throw exitErr;
        }, 3000); // Wait up to 3 seconds for graceful shutdown
      } catch (cleanupErr) {
        console.log(`   ${color('✅ Cleaned up', 'green')}`);
      }
    }
    
    process.exit(code);
  });

  client.on('error', (err) => {
    console.log(color('❌ Failed to start test client:', 'red'), err.message);
    server.kill();
    process.exit(1);
  });
}

runTests().catch((err) => {
  console.log(color('\n═══════════════════════════════════════════', 'red'));
  console.log(color('           TEST RUNNER ERROR', 'red') + '\n');
  console.log(`${color(err.message, 'red')}\n`);
  
  // Cleanup even on error
  if (serverPID) {
    try {
      process.kill(serverPID, 'SIGTERM');
      console.log(color('   Cleaned up server', 'green'));
    } catch (e) {}
  }
  
  process.exit(1);
});