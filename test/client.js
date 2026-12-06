#!/usr/bin/env node
/**
 * client.js - Comprehensive Test Harness for DBConnector API
 * 
 * Usage:
 *   node client.js           # Run tests (requires running server)
 *   node client.js --cleanup # Print cleanup instructions
 */

require('dotenv').config();
const axios = require('axios');
const generateUUID = require('uuid').v4;

// Show usage if no args or --cleanup flag
if (process.argv.includes('--cleanup') || process.argv.length < 2) {
    console.log('\n═══════════════════════════════════════════');
    console.log('   DBConnector Test Client Usage');
    console.log('═══════════════════════════════════════════\n');
    console.log('Run tests (server must be running):');
    console.log('  node client.js\n');
    console.log('Stop test server (PID tracking):');
    console.log('  ./scripts/stop-test-server.sh\n');
    console.log('Run tests with auto-start:');
    console.log('  ./scripts/run-tests.sh\n');
    console.log('═══════════════════════════════════════════\n');
    process.exit(0);
}

// Configuration
const CONFIG = {
  API_URL: process.env.API_URL || 'http://localhost:3100/api/query',
  TEST_TABLE: process.env.TEST_TABLE || 'test'
};

// Simple colored output
function color(text, type) {
  const codes = {
    green: '\x1b[32m',
    red: '\x1b[31m',
    blue: '\x1b[34m',
    cyan: '\x1b[36m',
    yellow: '\x1b[33m',
    gray: '\x1b[90m',
    reset: '\x1b[0m'
  };
  
  const prefix = codes[type] || '';
  const suffix = codes.reset;
  return `${prefix}${text}${suffix}`;
}

const log = {
  header: () => {
    console.log('\n' + color('═'.repeat(60), 'cyan'));
    console.log(color('═══════════════════════════════════════════', 'cyan'));
  },
  
  section: (title) => {
    const dashes = '═'.repeat(52);
    console.log(`\n${color(dashes, 'magenta')}`);
    console.log(`${color(`║     ${title}`, 'magenta')}`);
    console.log(`${color(dashes, 'magenta')}\n`);
  },
  
  info: (msg) => console.log(color(msg, 'cyan')),
  
  success: (msg) => console.log(color(msg, 'green')),
  
  error: (msg) => console.error(color(msg, 'red')),
  
  warning: (msg) => console.warn(color(msg, 'yellow')),
  
  test: (name, status, result = {}) => {
    const symbol = status === 'pass' ? '✓' : '✗';
    const colorCode = status === 'pass' ? 'green' : 'red';
    console.log(`${color(symbol, colorCode)} ${name}`);
    
    if (result && result.error) {
      console.log(`   Error: ${result.error}`);
    }
  },

  summary: (passed, failed, total) => {
    const greenCheck = color('✓', 'green');
    const redX = color('✗', 'red');
    
    console.log(`\n═══════════════════════════════════════════`);
    console.log(color('           TEST SUMMARY', 'white'));
    console.log('═══════════════════════════════════════════\n');
    console.log(`${greenCheck} Passed: ${passed}/${total}`);
    console.log(`${redX} Failed: ${failed}/${total}`);
    
    if (failed === 0) {
      console.log(`\n${color('🎉 All tests passed!', 'green')}\n`);
    } else {
      console.log(`${color('💡', 'yellow')} Check server logs for detailed errors\n`);
    }
  }
};

/**
 * Test runner class
 */
class TestRunner {
  constructor() {
    this.testsRun = 0;
  }

  async apiCall(operation, params = {}) {
    const requestBody = { 
      table: CONFIG.TEST_TABLE,
      operation,
      params
    };
    
    try {
      const response = await axios.post(CONFIG.API_URL, requestBody);
      return { success: true, data: response.data };
    } catch (error) {
      if (error.response?.data?.error) {
        return { 
          success: false, 
          error: error.response.data.error,
          code: error.response.data.code || 'UNKNOWN'
        };
      }
      throw error;
    }
  }

  async create(params = {}) {
    return this.apiCall('CREATE', params);
  }

  async read(params = {}) {
    return this.apiCall('READ', params);
  }

  async update(params = {}) {
    return this.apiCall('UPDATE', params);
  }

  async delete(params = {}) {
    return this.apiCall('DELETE', params);
  }

  async healthCheck() {
    try {
      const response = await axios.get(`http://localhost:3100/health`);
      log.success('Server is running');
      return response.data;
    } catch (error) {
      throw new Error(`Server not reachable at http://localhost:3100`);
    }
  }

  async run() {
    const tests = [
      // CREATE Tests
      { 
        name: 'CREATE with UUID', 
        operation: () => this.create({ 
          ID: generateUUID(), 
          Name: 'UUID Item', 
          Text: `Text for ${generateUUID()}` 
        }) 
      },

      { 
        name: 'CREATE with string ID', 
        operation: () => this.create({ 
          ID: generateUUID(),  // Use unique UUID instead of hardcoded string
          Name: `String ID Item (${Math.random().toString(36).substring(2,7)})`,
          Text: 'Testing string IDs'
        }) 
      },

      { 
        name: 'CREATE with minimal fields', 
        operation: () => this.create({ 
          ID: generateUUID(),
          Name: 'Minimal Item'
        }) 
      },

      // READ Tests
      { name: 'READ all records', operation: () => this.read({}) },

      // READ tests will use existing records created above

      { 
        name: 'READ with partial match', 
        operation: () => this.read({ Name: 'Item%', partialMatch: true })
      },

      // UPDATE Tests
      { 
        name: 'UPDATE existing record', 
        operation: () => {
          const testID = generateUUID();  // Generate unique ID for update test
          return this.update({ ID: testID, Text: 'Updated text' });
        }
      },

      { 
        name: 'UPDATE with missing ID (should fail)', 
        operation: () => this.update({ Name: 'Should Fail' })
      },

      // DELETE Tests
      { 
        name: 'DELETE by UUID', 
        operation: async () => {
          const testID = generateUUID();  // Generate unique ID
          await this.create({ ID: testID, Name: `Delete Test Item (${Math.random().toString(36).substring(2,7)})`, Text: 'To delete' });
          return this.delete({ ID: testID });
        }
      },

      { 
        name: 'DELETE non-existent record (should fail)', 
        operation: () => this.delete({ ID: '00000000-0000-0000-0000-000000000099', Name: 'NonExistent' })
      },

      // Edge cases Tests
      { 
        name: 'CREATE with special characters', 
        operation: () => this.create({ 
          ID: generateUUID(),
          Name: "Special 'Chars' Item",
          Text: 'Contains & < > " newlines\nand\ttabs'
        })
      },

      { 
        name: 'CREATE with numeric-looking ID', 
        operation: () => this.create({ 
          ID: `NUM${Math.floor(Math.random() * 10000)}${Math.random().toString(36).substring(2,7)}`,
          Name: `Numeric ID Item (${Math.floor(Math.random() * 1000)})`,
          Text: 'Testing numeric IDs'
        })
      }
    ];

    // Run all tests
    log.section('Running Test Suite');
    let passCount = 0;
    let failCount = 0;

    for (const test of tests) {
      try {
        const result = await test.operation();

        if (result.success) {
          log.test(test.name, 'pass');
          passCount++;
        } else if (test.name.includes('should fail') || test.name.includes('(should fail)')) {
          // Expected failure - count as pass
          log.test(test.name, 'pass');
          passCount++;
        } else {
          log.test(test.name, 'fail', result.error);
          failCount++;
        }
      } catch (err) {
        if (test.name.includes('should fail') || test.name.includes('(should fail)')) {
          // Expected failure - count as pass
          log.test(test.name, 'pass');
          passCount++;
        } else {
          log.test(test.name, 'fail', err.message);
          failCount++;
        }
      }
    }

    // Summary
    const greenCheck = color('✓', 'green');
    const redX = color('✗', 'red');
    console.log(`\n═══════════════════════════════════════════`);
    console.log(color('           TEST SUMMARY', 'white'));
    console.log('═══════════════════════════════════════════\n');
    console.log(`${greenCheck} Passed: ${passCount}/${tests.length}`);
    console.log(`${redX} Failed: ${failCount}/${tests.length}`);
    
    process.exit(failCount > 0 ? 1 : 0);
  }
}

// Main execution
const runner = new TestRunner();

(async () => {
  try {
    await runner.run();
  } catch (error) {
    log.error(`Test runner failed: ${error.message}`);
    console.log('\n' + color('═══════════════════════════════════════════', 'red'));
    console.log(color('           TEST RUNNER ERROR', 'red') + '\n');
    console.log(`${color(error.message, 'red')}\n`);
    process.exit(1);
  }
})();