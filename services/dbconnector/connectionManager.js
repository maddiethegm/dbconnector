// /services/dbconnector/connectionManager.js

require('dotenv').config();
const sql = require('mssql');
const mysql = require('mysql2/promise');
const log = require('./logger');

/**
 * Gets a connection based on the configured database type.
 *
 * @returns {Promise<Object>} A promise that resolves with the database connection.
 */
async function getConnection() {
    const dbType = process.env.DB_TYPE;
    const config = getDBConfig(dbType);

    log.debug(`Getting database connection for ${dbType.toUpperCase()}...`);

    try {
        switch (dbType) {
            case 'MSSQL':
                log.info('Connecting to Microsoft SQL Server...');
                const mssqlConnection = await sql.connect(config);
                log.info('Microsoft SQL Server connection established', { 
                    server: config.server, 
                    database: config.database 
                });
                return mssqlConnection;
                
            case 'MARIADB':
                log.info('Connecting to MariaDB...');
                const mysqlConnection = await mysql.createConnection(config);
                log.info('MariaDB connection established', { 
                    host: config.host, 
                    port: config.port,
                    database: config.database 
                });
                return mysqlConnection;
                
            default:
                throw new Error(`Unsupported database type: ${dbType}`);
        }
    } catch (err) {
        log.error('Database connection failed:', {
            dbType,
            errorMessage: err.message,
            errorDetails: process.env.DB_SERVER ? 'server connected' : 'no server specified',
            stack: err.stack.slice(0, 200) // Limit stack trace for readability
        });
        throw new Error(`Failed to connect to ${dbType} database: ${err.message}`);
    }
}

/**
 * Fetches the configuration for a specified database type from environment variables.
 *
 * @param {string} dbType - Type of database (e.g., 'MSSQL', 'ORACLE').
 * @returns {Object} The database configuration object.
 */
function getDBConfig(dbType) {
    log.debug(`Resolving config for ${dbType.toUpperCase()}...`);

    switch (dbType) {
        case 'MSSQL':
            return {
                user: process.env.DB_USER,
                password: process.env.DB_PASSWORD,
                server: process.env.DB_SERVER,
                database: process.env.DB_DATABASE,
                port: parseInt(process.env.DB_PORT, 10) || 1433,
                options: {
                    encrypt: true, // for secure connection
                    trustServerCertificate: true
                }
            };
        case 'MARIADB':
            return {
                host: process.env.DB_SERVER,
                port: parseInt(process.env.DB_PORT, 10) || 3006,
                user: process.env.DB_USER,
                password: process.env.DB_PASSWORD,
                database: process.env.DB_DATABASE,
                namedPlaceholders: true
            };
        default:
            log.warn(`Database type not configured. Available options: MSSQL, MARIADB`);
            throw new Error('Unsupported database type');
    }
}

module.exports = { getConnection };