/**
 * Monitoring Service
 * Provides application health monitoring, performance tracking, and error reporting
 * Requirements: 5.1, 5.2, 5.3, 5.4, 5.5
 */
/**
 * Health status types
 */
export type HealthStatus = 'healthy' | 'degraded' | 'unhealthy';
/**
 * Component health check result
 */
export interface ComponentHealth {
    name: string;
    status: HealthStatus;
    message?: string;
    lastCheck: string;
    responseTime?: number;
}
/**
 * Overall system health
 */
export interface SystemHealth {
    status: HealthStatus;
    timestamp: string;
    uptime: number;
    components: ComponentHealth[];
    metrics: {
        requestCount: number;
        errorCount: number;
        avgResponseTime: number;
    };
}
/**
 * Request metrics
 */
export interface RequestMetrics {
    path: string;
    method: string;
    statusCode: number;
    duration: number;
    timestamp: string;
    error?: string;
}
/**
 * Monitoring Service class
 * Tracks application health, performance, and errors
 */
export declare class MonitoringService {
    private logger;
    private startTime;
    private requestMetrics;
    private errorRateWindows;
    private componentHealthChecks;
    private lastHealthCheck;
    private maxMetricsHistory;
    private errorRateWindowMs;
    private maxErrorRateWindows;
    constructor();
    /**
     * Registers a component health check
     */
    registerHealthCheck(name: string, check: () => Promise<ComponentHealth>): void;
    /**
     * Records a request metric
     */
    recordRequest(metrics: RequestMetrics): void;
    /**
     * Updates error rate tracking
     */
    private updateErrorRate;
    /**
     * Gets the current error rate (errors per minute)
     */
    getErrorRate(): number;
    /**
     * Gets request statistics
     */
    getRequestStats(): {
        totalRequests: number;
        errorCount: number;
        avgResponseTime: number;
        requestsPerMinute: number;
    };
    /**
     * Performs all health checks
     */
    checkHealth(): Promise<SystemHealth>;
    /**
     * Gets the last health check result
     */
    getLastHealthCheck(): SystemHealth | null;
    /**
     * Gets uptime in milliseconds
     */
    getUptime(): number;
    /**
     * Gets formatted uptime string
     */
    getUptimeFormatted(): string;
    /**
     * Gets recent request metrics
     */
    getRecentRequests(limit?: number): RequestMetrics[];
    /**
     * Gets metrics by endpoint
     */
    getMetricsByEndpoint(): Record<string, {
        count: number;
        avgDuration: number;
        errorCount: number;
    }>;
    /**
     * Clears all metrics
     */
    clearMetrics(): void;
}
/**
 * Gets the singleton monitoring service instance
 */
export declare function getMonitoringService(): MonitoringService;
/**
 * Resets the singleton instance (useful for testing)
 */
export declare function resetMonitoringService(): void;
/**
 * Express middleware for request monitoring
 */
export declare function requestMonitoringMiddleware(): (req: {
    method: string;
    path: string;
    originalUrl?: string;
}, res: {
    statusCode: number;
    on: (event: string, callback: () => void) => void;
}, next: () => void) => void;
//# sourceMappingURL=monitoring.service.d.ts.map