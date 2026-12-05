// server.js - Express API Server for DBConnector with auto table management

require('dotenv').config();

// Auto-load .env.example if .env doesn't exist (for development convenience)
const fs = require('fs');

if (!fs.existsSync('.env') && fs.existsSync('.env.example')) {
    console.log('\n📝 No .env file found. Using .env.example for configuration...');
    const Dotenv = require('dotenv');
    Dotenv.config({ path: '.env.example' });
    console.log('✅ Configuration loaded from .env.example\n');
}

const express = require('express');
const app = express();
const queryExecutor = require('../services/dbconnector/queryExecutor');
const connectionManager = require('../services/dbconnector/connectionManager');
const cors = require('cors');
const log = require('../services/dbconnector/logger');
const mysql = require('mysql2/promise');

// Middleware setup
app.use(express.json());
app.use(cors());

/**
 * Creates the test table with the required schema for testing CRUD operations.
 */
async function createTestTable(table = 'test') {
    const connection = await connectionManager.getConnection();
    
    log.info(`Creating test table: ${table}`, { 
        operation: 'AUTO_CREATE_TABLE',
        table 
    });

    try {
        let createQuery;
        
        if (process.env.DB_TYPE === 'MARIADB') {
            createQuery = `
                CREATE TABLE IF NOT EXISTS ${table} (
                    ID VARCHAR(36) PRIMARY KEY,
                    Name VARCHAR(255),
                    Text TEXT,
                    Quantity INT DEFAULT 0,
                    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    UpdatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
            `;
        } else if (process.env.DB_TYPE === 'MSSQL') {
            createQuery = `
                CREATE TABLE IF NOT EXISTS ${table} (
                    ID UNIQUEIDENTIFIER PRIMARY KEY,
                    Name NVARCHAR(255),
                    Text TEXT,
                    Quantity INT DEFAULT 0,
                    CreatedAt DATETIME DEFAULT GETDATE(),
                    UpdatedAt DATETIME DEFAULT GETDATE()
                );
            `;
        } else {
            throw new Error(`Unsupported database type: ${process.env.DB_TYPE}`);
        }

        await connection.execute(createQuery);
        
        log.info(`Test table '${table}' created successfully`, { 
            columns: ['ID', 'Name', 'Text', 'Quantity', 'CreatedAt', 'UpdatedAt'] 
        });
    } catch (err) {
        const isAlreadyExists = err.message.includes('already exists') || 
                              err.message.includes('exists and has same column definition') ||
                              err.code === 'ER_DUP_TABLE';
        
        if (!isAlreadyExists) {
            log.error(`Failed to create test table: ${table}`, { error: err.message });
            throw err;
        } else {
            log.info(`Table '${table}' already exists - skipping creation`);
        }
    } finally {
        await connection.end();
    }
}

/**
 * Cleans up (drops) the test table for fresh test environment.
 */
async function cleanupTestTable(table = 'test') {
    const connection = await connectionManager.getConnection();
    
    log.info(`Cleaning up test table: ${table}`, { operation: 'DROP_TABLE' });

    try {
        if (process.env.DB_TYPE === 'MARIADB') {
            await connection.execute(`DROP TABLE IF EXISTS ${table}`);
        } else if (process.env.DB_TYPE === 'MSSQL') {
            const request = connection.request();
            await request.query(`IF OBJECT_ID('${table}', 'U') IS NOT NULL DROP TABLE ${table}`);
            await request.release();
        }
        
        log.info(`Test table '${table}' cleaned up successfully`, { operation: 'CLEANUP_COMPLETE' });
    } catch (err) {
        log.error(`Failed to cleanup test table: ${table}`, { error: err.message });
        throw err;
    } finally {
        await connection.end();
    }
}

/**
 * Example route to demonstrate CRUD operations.
 */
app.post('/api/query', async (req, res) => {
    try {
        const startTime = Date.now();
        const { table, operation, params } = req.body;

        if (!table || !operation) {
            throw new Error('Missing required fields: table and operation must be provided');
        }

        log.debug(`Received request - ${operation.toUpperCase()} on ${table}`, { 
            paramCount: Object.keys(params || {}).length,
            hasParams: !!params
        });

        const result = await queryExecutor.executeQuery(table, operation, params);
        
        res.status(200).json({
            success: true,
            operation: operation.toUpperCase(),
            table,
            data: result,
            duration: `${Date.now() - startTime}ms`
        });
    } catch (err) {
        log.error(`API request failed`, {
            operation: req.body?.operation || 'unknown',
            table: req.body?.table || 'unknown',
            error: err.message,
            stack: err.stack ? err.stack.slice(0, 200) : undefined
        });
        
        res.status(500).json({ 
            error: err.message,
            code: process.env.DB_TYPE || 'unknown_db_type'
        });
    }
});

// Health check endpoint
app.get('/health', (req, res) => {
    const dbType = process.env.DB_TYPE;
    const server = process.env.DB_SERVER || 'localhost';
    
    log.debug('Health check requested');
    
    res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        dbType,
        server,
        port: process.env.PORT || 3100
    });
});

// Cleanup endpoint for manual cleanup of test table
app.post('/api/table/:tableName/cleanup', async (req, res) => {
    try {
        const tableName = decodeURIComponent(req.params.tableName);
        
        log.info('Cleanup requested via API', { 
            operation: 'MANUAL_CLEANUP',
            tableName 
        });

        await cleanupTestTable(tableName);
        
        res.status(200).json({
            success: true,
            message: `Test table '${tableName}' has been cleaned up`,
            operation: 'CLEANUP_COMPLETE'
        });
    } catch (err) {
        log.error('Cleanup API failed', { 
            operation: 'MANUAL_CLEANUP_API',
            error: err.message 
        });
        
        res.status(500).json({ 
            error: `Failed to cleanup table: ${err.message}` 
        });
    }
});

// Root endpoint
app.get('/', (req, res) => {
    res.json({
        service: 'DBConnector API',
        version: '1.0.0',
        endpoints: {
            '/api/query': 'POST - Execute CRUD query',
            '/health': 'GET - Health check',
            '/api/table/:tableName/cleanup': 'POST - Clean up test table'
        },
        supportedOperations: ['CREATE', 'READ', 'UPDATE', 'DELETE'],
        documentation: 'See README.md for usage examples'
    });
});

// Start server with connection validation and table creation
const PORT = process.env.PORT || 3100;

async function startServer() {
    await new Promise((resolve, reject) => {
        app.listen(PORT, async () => {
            resolve();
            log.info(`\n╔══════════════════════════════════════════════════╗`);
            log.info(`║     DBConnector API Server is running           ║`);
            log.info(`╚══════════════════════════════════════════════════╝`);
            
            // Validate database connection after server starts
            try {
                await connectionManager.getConnection();
                
                const dbType = process.env.DB_TYPE;
                const tableName = process.env.TABLE_NAME || 'test';
                
                log.info('Database connection validated successfully', { 
                    dbType, 
                    port: PORT,
                    tableName
                });

                // Auto-create the test table on startup
                await createTestTable(tableName);
                
            } catch (connErr) {
                log.error('Warning: Database connection validation failed', {
                    dbType: process.env.DB_TYPE,
                    error: connErr.message
                });
                
                console.error(`\n⚠️  Database connection validation failed.`);
                console.error(`   This is normal if no database is configured for testing.`);
                console.error(`   To connect to a database, configure these in .env:`);
                console.error(`     DB_TYPE=MARIADB or DB_TYPE=MSSQL`);
                console.error(`     DB_SERVER=localhost`);
                console.error(`     DB_PORT=3006 (or 1433 for SQL Server)`);
                console.error(`     DB_USER=<your_username>`);
                console.error(`     DB_PASSWORD=<your_password>`);
            }
        });
    });

    // Handle graceful shutdown with cleanup
    const gracefulShutdown = async (signal) => {
        log.info(`Shutting down gracefully due to ${signal} signal`, {
            receivedAt: new Date().toISOString()
        });
        
        try {
            const tableName = process.env.TABLE_NAME || 'test';
            
            console.log('\n╔══════════════════════════════════════════════════╗');
            log.info(`║     Graceful shutdown initiated                   ║`);
            log.info(`╚══════════════════════════════════════════════════╝`);
            console.log(`\nCleaning up test table '${tableName}'...`);
            
            await cleanupTestTable(tableName);
            
            log.info('Cleanup completed successfully', { operation: 'GRACEFUL_SHUTDOWN' });
        } catch (cleanupErr) {
            log.warn('Warning: Failed to cleanup during shutdown:', cleanupErr.message);
        } finally {
            setTimeout(() => {
                process.exit(0);
            }, 2000);
        }
    };

    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));
}

startServer().catch(err => {
    log.error('Failed to start server:', err.message);
    process.exit(1);
});