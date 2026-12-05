// /services/dbconnector/queryExecutor.js

require('dotenv').config();
const connectionManager = require('./connectionManager');
const queryConstructor = require('./queryConstructor');
const paramLibrary = require('./paramLibrary');
const log = require('./logger');

/**
 * Executes a query against the configured database type.
 *
 * @param {string} table - The name of the database table.
 * @param {string} operation - CRUD operation (e.g., 'CREATE', 'READ').
 * @param {Object} params - Parameters for the SQL query.
 * @returns {Promise<Object>} A promise that resolves with the result of the query execution.
 */
async function executeQuery(table, operation, params) {
    const operationType = operation.toUpperCase();
    
    // Log debug info (only when LOG_LEVEL=debug in .env)
    if (log.debug) {
        log.debug(`[${operationType}] Query started - Table: ${table}`, { 
            params: JSON.stringify(params, null, 2) 
        });
    }

    const query = await queryConstructor.generateQuery(table, operation, params);

    let result;

    try {
        const formattedParams = await paramLibrary.formatQueryParams(params);
        const connection = await connectionManager.getConnection();

        switch (process.env.DB_TYPE.toUpperCase()) {
            case 'MSSQL':
                log.info('Executing MSSQL query', { operation: operationType, table });
                result = await executeMSSQLQuery(connection, query, formattedParams);
                break;
            case 'MARIADB':
                log.info('Executing MariaDB query', { operation: operationType, table });
                result = await executeMariaDBQuery(connection, query, formattedParams);
                break;
            default:
                throw new Error(`Unsupported database type: ${process.env.DB_TYPE}`);
        }
    } catch (err) {
        log.error(`${operationType} query failed`, { 
            table, 
            error: err.message,
            stack: err.stack ? err.stack.slice(0, 200) : undefined
        });
        throw err;
    }

    // Process and return results based on operation type
    switch (operationType) {
        case 'READ':
            return result.recordset || [];
        case 'UPDATE':
            return { success: true, affectedRows: result.affectedRows };
        case 'DELETE':
            return { success: true, affectedRows: result.affectedRows };
        case 'CREATE':
            return { success: true };
        case 'TEST':
            return result.recordset || [];
        default:
            return result;
    }
}

/**
 * Executes a query against Microsoft SQL Server database.
 *
 * @param {Object} connection - The database connection object.
 * @param {string} query - The SQL query string to execute.
 * @param {Object} params - Formatted parameters for the query.
 * @returns {Promise<Object>} Query result with recordset and affected rows.
 */
async function executeMSSQLQuery(connection, query, params) {
    const operationType = 'MSSQL'; // Used in logs

    if (log.debug) {
        log.debug(`[${operationType}] Binding parameters`, { 
            paramCount: Object.keys(params).length,
            hasParams: Object.keys(params).length > 0 
        });
    }

    const request = connection.request();

    // Bind each parameter with its name and value
    for (const key in params) {
        if (params[key]) {
            request.input(key, params[key].type, params[key].value);
        }
    }

    try {
        if (log.debug) {
            log.debug(`[${operationType}] Query executed successfully`, { 
                query: query.slice(0, 200) + '...' 
            });
        }
        
        const result = await request.query(query);
        return { recordset: result.recordset, affectedRows: result.rowsAffected };
    } catch (error) {
        log.error(`[${operationType}] Query execution failed`, { 
            error: error.message,
            query: query.slice(0, 200) + '...'
        });
        throw error;
    } finally {
        await request.release();
    }
}

/**
 * Executes a query against MariaDB database.
 *
 * @param {Object} connection - The database connection object.
 * @param {string} query - The SQL query string to execute.
 * @param {Object} params - Formatted parameters for the query.
 * @returns {Promise<Object>} Query result with recordset.
 */
async function executeMariaDBQuery(connection, query, params) {
    if (log.debug) {
        log.debug(`[MARIADB] Executing query`, { 
            paramCount: Object.keys(params).length,
            hasParams: Object.keys(params).length > 0 
        });
    }

    // Extract parameter values in order
    const paramValues = Object.keys(params).map(key => params[key].value);

    try {
        const result = await connection.execute(query, paramValues);
        
        if (log.debug) {
            log.debug('[MARIADB] Query executed successfully');
        }
        
        return { recordset: result };
    } finally {
        log.info('MariaDB connection closed');
        await connection.end();
    }
}

module.exports = { executeQuery, executeMSSQLQuery, executeMariaDBQuery };