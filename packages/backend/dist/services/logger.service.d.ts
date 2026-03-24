/**
 * Logger Service
 * Provides structured logging with different levels and formats
 * Requirements: 5.1, 5.2, 5.3, 5.4, 5.5
 */
/**
 * Log levels in order of severity
 */
export type LogLevel = 'debug' | 'info' | 'warn' | 'error';
/**
 * Log entry structure
 */
export interface LogEntry {
    timestamp: string;
    level: LogLevel;
    message: string;
    context?: string;
    data?: Record<string, unknown>;
    error?: {
        name: string;
        message: string;
        stack?: string;
    };
    requestId?: string;
    duration?: number;
}
/**
 * Performance metric entry
 */
export interface PerformanceMetric {
    name: string;
    duration: number;
    timestamp: string;
    metadata?: Record<string, unknown>;
}
/**
 * Error tracking entry
 */
export interface ErrorTrackingEntry {
    timestamp: string;
    errorCode: string;
    errorMessage: string;
    context: string;
    stack?: string;
    metadata?: Record<string, unknown>;
    count: number;
}
/**
 * Logger Service class
 * Provides structured logging with configurable levels and formats
 */
export declare class LoggerService {
    private config;
    private context;
    private performanceMetrics;
    private errorTracking;
    private maxMetricsHistory;
    private maxErrorHistory;
    constructor(context?: string);
    /**
     * Creates a child logger with a specific context
     */
    child(context: string): LoggerService;
    /**
     * Checks if a log level should be output
     */
    private shouldLog;
    /**
     * Creates a log entry
     */
    private createEntry;
    /**
     * Outputs a log entry
     */
    private output;
    /**
     * Logs a debug message
     */
    debug(message: string, data?: Record<string, unknown>): void;
    /**
     * Logs an info message
     */
    info(message: string, data?: Record<string, unknown>): void;
    /**
     * Logs a warning message
     */
    warn(message: string, data?: Record<string, unknown>): void;
    /**
     * Logs an error message
     */
    error(message: string, error?: Error, data?: Record<string, unknown>): void;
    /**
     * Tracks an error for monitoring purposes
     */
    private trackError;
    /**
     * Starts a performance timer
     */
    startTimer(name: string): () => number;
    /**
     * Records a performance metric
     */
    recordMetric(name: string, duration: number, metadata?: Record<string, unknown>): void;
    /**
     * Gets performance metrics summary
     */
    getMetricsSummary(): Record<string, {
        count: number;
        avgDuration: number;
        maxDuration: number;
        minDuration: number;
    }>;
    /**
     * Gets error tracking summary
     */
    getErrorSummary(): ErrorTrackingEntry[];
    /**
     * Gets recent errors
     */
    getRecentErrors(limit?: number): ErrorTrackingEntry[];
    /**
     * Clears metrics and error tracking data
     */
    clearMetrics(): void;
}
/**
 * Gets the singleton logger service instance
 */
export declare function getLoggerService(): LoggerService;
/**
 * Creates a logger with a specific context
 */
export declare function createLogger(context: string): LoggerService;
/**
 * Resets the singleton instance (useful for testing)
 */
export declare function resetLoggerService(): void;
//# sourceMappingURL=logger.service.d.ts.map