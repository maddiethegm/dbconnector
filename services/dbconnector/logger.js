// services/dbconnector/logger.js - Structured logging utility for dbconnector

const winston = require('winston');
const path = require('path');

// Determine log directory (logs folder relative to this file's location)
const logDirectory = path.resolve(__dirname, '../logs');

/**
 * Create Winston logger instance with appropriate configuration
 */
const loggers = {};

function getOrCreateLogger(name, levelOverride) {
  if (!loggers[name]) {
    loggers[name] = winston.createLogger({
      level: levelOverride || process.env.LOG_LEVEL || 'info',
      format: winston.format.combine(
        winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        winston.format.printf(({ timestamp, level, message }) => {
          return `[${timestamp}] [${level.toUpperCase()}] ${message}`;
        })
      ),
      transports: [
        // Console transport for immediate feedback
        new winston.transports.Console({
          format: winston.format.combine(
            winston.format.colorize(),
            winston.format.simple()
          )
        }),
        // Error log file
        new winston.transports.File({ 
          filename: path.join(logDirectory, 'error.log'),
          level: 'error',
          maxsize: 5242880, // 5MB
          maxFiles: 3
        }),
        // Info log file
        new winston.transports.File({ 
          filename: path.join(logDirectory, 'info.log'),
          maxsize: 5242880,
          maxFiles: 3
        })
      ]
    });
  }
  return loggers[name];
}

/**
 * Default logger (INFO level) - for general application logs
 */
const infoLogger = getOrCreateLogger('dbconnector', 'info');

/**
 * Error logger (ERROR level only) - for errors and exceptions
 */
const errorLogger = getOrCreateLogger('dbconnector', 'error');

/**
 * Debug logger (DEBUG level, disabled by default unless LOG_LEVEL=debug)
 */
function createDebugLogger() {
  const logger = getOrCreateLogger('dbconnector', process.env.LOG_LEVEL || 'info');
  
  if (logger.level === 'debug') {
    return {
      info: (...args) => infoLogger.info(...args),
      error: (...args) => errorLogger.error(...args),
      debug: (...args) => logger.debug(...args)
    };
  }
  
  // Return a noop logger when debug mode is disabled
  return {
    info: () => null,
    error: () => null,
    debug: () => null
  };
}

const debugLogger = createDebugLogger();

/**
 * Get the current logger based on environment and context
 */
function getLogger(type) {
  const levels = ['info', 'error', 'debug'];
  const levelIndex = levels.indexOf(process.env.LOG_LEVEL || 'info');
  
  if (type === 'debug' && levelIndex >= 2) {
    return debugLogger;
  }
  
  if (type === 'error') {
    return errorLogger;
  }
  
  return infoLogger;
}

// Export logger functions with clear naming convention
module.exports = {
  // Info-level logging
  info: (...args) => infoLogger.info(...args),
  
  // Error-level logging
  error: (...args) => errorLogger.error(...args),
  
  // Debug-level logging (only when LOG_LEVEL=debug in .env)
  debug: (...args) => {
    if (debugLogger.debug) {
      debugLogger.debug(...args);
    }
  },
  
  // Warning-level logging (use sparingly)
  warn: (...args) => infoLogger.warn(...args),
  
  // Get logger by type for advanced use cases
  getLogger,
  
  // Utility to check if debug mode is active
  isDebugMode: () => process.env.LOG_LEVEL === 'debug'
};