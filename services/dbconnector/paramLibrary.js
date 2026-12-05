// /services/dbconnector/paramLibrary.js

const sql = require('mssql');
const oracledb = require('oracledb');
const log = require('./logger');

// Load paramsConfig.json once at the start
let paramsConfig;
try {
    paramsConfig = require('./paramsConfig.json');
} catch (error) {
    log.error('Error reading params config file', { error: error.message });
}

/**
 * Formats query parameters based on their keys and types, specific to each database type.
 *
 * @param {Object} params - An object containing the parameters to format.
 * @returns {Promise<Object>} A promise that resolves with formatted parameters.
 */
async function formatQueryParams(params) {
    const { DB_TYPE } = process.env;

    if (log.debug) {
        log.debug(`Formatting query parameters for ${DB_TYPE.toUpperCase()}`, { 
            paramCount: Object.keys(params).length,
            params: JSON.stringify(params, null, 2)
        });
    }

    switch (DB_TYPE.toUpperCase()) {
        case 'MSSQL':
            return formatMSSQLParams(params, paramsConfig.mssql);
        case 'MARIADB':
            return formatMariaDBParams(params, paramsConfig.mariaDB);
        default:
            throw new Error(`Unsupported database type for parameter formatting: ${DB_TYPE}`);
    }
}

/**
 * Formats query parameters for MSSQL.
 *
 * @param {Object} params - An object containing the parameters to format.
 * @param {Object} config - Database-specific configuration from JSON.
 * @returns {Object} Formatted parameters.
 */
function formatMSSQLParams(params, config) {
    if (!config) {
        throw new Error('SQL Server parameters config is not available');
    }

    const formattedParams = {};
    for (const key in params) {
        const paramConfig = config[key];

        if (!paramConfig) {
            log.warn(`Parameter '${key}' not defined in SQL Server configuration. Skipping...`);
            continue;
        }

        let type;

        switch (paramConfig.type.toLowerCase()) {
            case 'uniqueidentifier':
                type = sql.UniqueIdentifier;
                break;
            case 'nvarchar':
                if (!paramConfig.maxLength) {
                    throw new Error(`Parameter '${key}' is missing maxLength in configuration.`);
                }
                type = sql.NVarChar(paramConfig.maxLength);
                break;
            case 'text':
                type = sql.Text;
                break;
            case 'int':
                type = sql.Int;
                break;
            case 'bit':
                type = sql.Bit;
                break;
            default:
                throw new Error(`Unsupported parameter type: ${paramConfig.type} for parameter '${key}'`);
        }

        formattedParams[key] = { type, value: params[key] };
    }

    log.debug(`Formatted ${Object.keys(formattedParams).length} parameters for MSSQL`);
    return formattedParams;
}

/**
 * Formats query parameters for MariaDB.
 *
 * @param {Object} params - An object containing the parameters to format.
 * @param {Object} config - Database-specific configuration from JSON.
 * @returns {Object} Formatted parameters.
 */
function formatMariaDBParams(params, config) {
    if (!config) {
        throw new Error('MariaDB parameters config is not available');
    }

    const formattedParams = {};
    for (const key in params) {
        const paramConfig = config[key];

        if (!paramConfig) {
            log.warn(`Parameter '${key}' not defined in MariaDB configuration. Skipping...`);
            continue;
        }

        let type;

        switch (paramConfig.type.toLowerCase()) {
            case 'string':
                type = '?'; // MariaDB uses ? placeholders
                break;
            case 'text':
                type = '?';
                break;
            case 'boolean':
                type = '?';
                break;
            case 'uuid':
                type = '?';
                break;
            default:
                log.warn(`Unknown MariaDB parameter type '${paramConfig.type}' for '${key}'. Using string placeholder.`);
                type = '?';
        }

        formattedParams[key] = { type, value: params[key] };
    }

    log.debug(`Formatted ${Object.keys(formattedParams).length} parameters for MariaDB`);
    return formattedParams;
}

module.exports = { formatQueryParams };