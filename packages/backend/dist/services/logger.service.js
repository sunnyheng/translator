/**
 * Logger Service
 * Provides structured logging with different levels and formats
 * Requirements: 5.1, 5.2, 5.3, 5.4, 5.5
 */
import { getConfigService } from './config.service';
/**
 * Log level priority map
 */
const LOG_LEVEL_PRIORITY = {
    debug: 0,
    info: 1,
    warn: 2,
    error: 3,
};
/**
 * Formats a log entry as JSON
 */
function formatAsJson(entry) {
    return JSON.stringify(entry);
}
/**
 * Formats a log entry as human-readable text
 */
function formatAsText(entry) {
    const parts = [];
    if (entry.timestamp) {
        parts.push(`[${entry.timestamp}]`);
    }
    parts.push(`[${entry.level.toUpperCase()}]`);
    if (entry.context) {
        parts.push(`[${entry.context}]`);
    }
    if (entry.requestId) {
        parts.push(`[${entry.requestId}]`);
    }
    parts.push(entry.message);
    if (entry.duration !== undefined) {
        parts.push(`(${entry.duration}ms)`);
    }
    if (entry.data && Object.keys(entry.data).length > 0) {
        parts.push(JSON.stringify(entry.data));
    }
    if (entry.error) {
        parts.push(`\n  Error: ${entry.error.name}: ${entry.error.message}`);
        if (entry.error.stack) {
            parts.push(`\n  Stack: ${entry.error.stack}`);
        }
    }
    return parts.join(' ');
}
/**
 * Logger Service class
 * Provides structured logging with configurable levels and formats
 */
export class LoggerService {
    config;
    context;
    performanceMetrics = [];
    errorTracking = new Map();
    maxMetricsHistory = 1000;
    maxErrorHistory = 100;
    constructor(context = 'App') {
        this.context = context;
        // Get config or use defaults
        try {
            this.config = getConfigService().getLoggingConfig();
        }
        catch {
            this.config = {
                level: 'info',
                format: 'text',
                includeTimestamp: true,
            };
        }
    }
    /**
     * Creates a child logger with a specific context
     */
    child(context) {
        const childLogger = new LoggerService(`${this.context}:${context}`);
        return childLogger;
    }
    /**
     * Checks if a log level should be output
     */
    shouldLog(level) {
        return LOG_LEVEL_PRIORITY[level] >= LOG_LEVEL_PRIORITY[this.config.level];
    }
    /**
     * Creates a log entry
     */
    createEntry(level, message, data, error) {
        const entry = {
            timestamp: this.config.includeTimestamp ? new Date().toISOString() : '',
            level,
            message,
            context: this.context,
        };
        if (data && Object.keys(data).length > 0) {
            entry.data = data;
        }
        if (error) {
            entry.error = {
                name: error.name,
                message: error.message,
                stack: error.stack,
            };
        }
        return entry;
    }
    /**
     * Outputs a log entry
     */
    output(entry) {
        const formatted = this.config.format === 'json'
            ? formatAsJson(entry)
            : formatAsText(entry);
        switch (entry.level) {
            case 'debug':
            case 'info':
                console.log(formatted);
                break;
            case 'warn':
                console.warn(formatted);
                break;
            case 'error':
                console.error(formatted);
                break;
        }
    }
    /**
     * Logs a debug message
     */
    debug(message, data) {
        if (this.shouldLog('debug')) {
            this.output(this.createEntry('debug', message, data));
        }
    }
    /**
     * Logs an info message
     */
    info(message, data) {
        if (this.shouldLog('info')) {
            this.output(this.createEntry('info', message, data));
        }
    }
    /**
     * Logs a warning message
     */
    warn(message, data) {
        if (this.shouldLog('warn')) {
            this.output(this.createEntry('warn', message, data));
        }
    }
    /**
     * Logs an error message
     */
    error(message, error, data) {
        if (this.shouldLog('error')) {
            this.output(this.createEntry('error', message, data, error));
            // Track error for monitoring
            this.trackError(message, error, data);
        }
    }
    /**
     * Tracks an error for monitoring purposes
     */
    trackError(message, error, data) {
        const errorCode = error?.name || 'UnknownError';
        const key = `${errorCode}:${message}`;
        const existing = this.errorTracking.get(key);
        if (existing) {
            existing.count++;
            existing.timestamp = new Date().toISOString();
        }
        else {
            // Limit error history
            if (this.errorTracking.size >= this.maxErrorHistory) {
                const oldestKey = this.errorTracking.keys().next().value;
                if (oldestKey) {
                    this.errorTracking.delete(oldestKey);
                }
            }
            this.errorTracking.set(key, {
                timestamp: new Date().toISOString(),
                errorCode,
                errorMessage: error?.message || message,
                context: this.context,
                stack: error?.stack,
                metadata: data,
                count: 1,
            });
        }
    }
    /**
     * Starts a performance timer
     */
    startTimer(name) {
        const startTime = Date.now();
        return () => {
            const duration = Date.now() - startTime;
            this.recordMetric(name, duration);
            return duration;
        };
    }
    /**
     * Records a performance metric
     */
    recordMetric(name, duration, metadata) {
        // Limit metrics history
        if (this.performanceMetrics.length >= this.maxMetricsHistory) {
            this.performanceMetrics.shift();
        }
        this.performanceMetrics.push({
            name,
            duration,
            timestamp: new Date().toISOString(),
            metadata,
        });
        // Log slow operations
        if (duration > 5000) {
            this.warn(`Slow operation detected: ${name}`, { duration, ...metadata });
        }
    }
    /**
     * Gets performance metrics summary
     */
    getMetricsSummary() {
        const summary = {};
        for (const metric of this.performanceMetrics) {
            if (!summary[metric.name]) {
                summary[metric.name] = {
                    count: 0,
                    totalDuration: 0,
                    maxDuration: 0,
                    minDuration: Infinity,
                };
            }
            summary[metric.name].count++;
            summary[metric.name].totalDuration += metric.duration;
            summary[metric.name].maxDuration = Math.max(summary[metric.name].maxDuration, metric.duration);
            summary[metric.name].minDuration = Math.min(summary[metric.name].minDuration, metric.duration);
        }
        // Calculate averages
        const result = {};
        for (const [name, data] of Object.entries(summary)) {
            result[name] = {
                count: data.count,
                avgDuration: Math.round(data.totalDuration / data.count),
                maxDuration: data.maxDuration,
                minDuration: data.minDuration === Infinity ? 0 : data.minDuration,
            };
        }
        return result;
    }
    /**
     * Gets error tracking summary
     */
    getErrorSummary() {
        return Array.from(this.errorTracking.values())
            .sort((a, b) => b.count - a.count);
    }
    /**
     * Gets recent errors
     */
    getRecentErrors(limit = 10) {
        return Array.from(this.errorTracking.values())
            .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
            .slice(0, limit);
    }
    /**
     * Clears metrics and error tracking data
     */
    clearMetrics() {
        this.performanceMetrics = [];
        this.errorTracking.clear();
    }
}
// Singleton instance
let loggerServiceInstance = null;
/**
 * Gets the singleton logger service instance
 */
export function getLoggerService() {
    if (!loggerServiceInstance) {
        loggerServiceInstance = new LoggerService();
    }
    return loggerServiceInstance;
}
/**
 * Creates a logger with a specific context
 */
export function createLogger(context) {
    return new LoggerService(context);
}
/**
 * Resets the singleton instance (useful for testing)
 */
export function resetLoggerService() {
    loggerServiceInstance = null;
}
//# sourceMappingURL=logger.service.js.map