/**
 * Monitoring Service
 * Provides application health monitoring, performance tracking, and error reporting
 * Requirements: 5.1, 5.2, 5.3, 5.4, 5.5
 */

import { getLoggerService, createLogger, type LoggerService } from './logger.service';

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
 * Error rate tracking
 */
interface ErrorRateWindow {
  timestamp: number;
  errors: number;
  total: number;
}

/**
 * Monitoring Service class
 * Tracks application health, performance, and errors
 */
export class MonitoringService {
  private logger: LoggerService;
  private startTime: number;
  private requestMetrics: RequestMetrics[] = [];
  private errorRateWindows: ErrorRateWindow[] = [];
  private componentHealthChecks: Map<string, () => Promise<ComponentHealth>> = new Map();
  private lastHealthCheck: SystemHealth | null = null;
  
  // Configuration
  private maxMetricsHistory = 10000;
  private errorRateWindowMs = 60000; // 1 minute windows
  private maxErrorRateWindows = 60; // Keep 1 hour of data

  constructor() {
    this.logger = createLogger('Monitoring');
    this.startTime = Date.now();
  }

  /**
   * Registers a component health check
   */
  registerHealthCheck(name: string, check: () => Promise<ComponentHealth>): void {
    this.componentHealthChecks.set(name, check);
    this.logger.debug(`Registered health check: ${name}`);
  }

  /**
   * Records a request metric
   */
  recordRequest(metrics: RequestMetrics): void {
    // Limit history
    if (this.requestMetrics.length >= this.maxMetricsHistory) {
      this.requestMetrics.shift();
    }
    
    this.requestMetrics.push(metrics);
    
    // Update error rate tracking
    this.updateErrorRate(metrics.statusCode >= 400);
    
    // Log slow requests
    if (metrics.duration > 5000) {
      this.logger.warn('Slow request detected', {
        path: metrics.path,
        method: metrics.method,
        duration: metrics.duration,
      });
    }
    
    // Log errors
    if (metrics.statusCode >= 500) {
      this.logger.error('Server error in request', undefined, {
        path: metrics.path,
        method: metrics.method,
        statusCode: metrics.statusCode,
        error: metrics.error,
      });
    }
  }

  /**
   * Updates error rate tracking
   */
  private updateErrorRate(isError: boolean): void {
    const now = Date.now();
    const windowStart = Math.floor(now / this.errorRateWindowMs) * this.errorRateWindowMs;
    
    // Find or create current window
    let currentWindow = this.errorRateWindows.find(w => w.timestamp === windowStart);
    if (!currentWindow) {
      // Clean old windows
      const cutoff = now - (this.maxErrorRateWindows * this.errorRateWindowMs);
      this.errorRateWindows = this.errorRateWindows.filter(w => w.timestamp > cutoff);
      
      currentWindow = { timestamp: windowStart, errors: 0, total: 0 };
      this.errorRateWindows.push(currentWindow);
    }
    
    currentWindow.total++;
    if (isError) {
      currentWindow.errors++;
    }
  }

  /**
   * Gets the current error rate (errors per minute)
   */
  getErrorRate(): number {
    const now = Date.now();
    const cutoff = now - this.errorRateWindowMs;
    
    const recentWindows = this.errorRateWindows.filter(w => w.timestamp > cutoff);
    if (recentWindows.length === 0) return 0;
    
    const totalErrors = recentWindows.reduce((sum, w) => sum + w.errors, 0);
    const totalRequests = recentWindows.reduce((sum, w) => sum + w.total, 0);
    
    return totalRequests > 0 ? (totalErrors / totalRequests) * 100 : 0;
  }

  /**
   * Gets request statistics
   */
  getRequestStats(): {
    totalRequests: number;
    errorCount: number;
    avgResponseTime: number;
    requestsPerMinute: number;
  } {
    const now = Date.now();
    const oneMinuteAgo = now - 60000;
    
    const recentRequests = this.requestMetrics.filter(
      m => new Date(m.timestamp).getTime() > oneMinuteAgo
    );
    
    const totalRequests = this.requestMetrics.length;
    const errorCount = this.requestMetrics.filter(m => m.statusCode >= 400).length;
    const avgResponseTime = totalRequests > 0
      ? Math.round(this.requestMetrics.reduce((sum, m) => sum + m.duration, 0) / totalRequests)
      : 0;
    
    return {
      totalRequests,
      errorCount,
      avgResponseTime,
      requestsPerMinute: recentRequests.length,
    };
  }

  /**
   * Performs all health checks
   */
  async checkHealth(): Promise<SystemHealth> {
    const components: ComponentHealth[] = [];
    
    // Run all registered health checks
    for (const [name, check] of this.componentHealthChecks) {
      try {
        const startTime = Date.now();
        const result = await check();
        result.responseTime = Date.now() - startTime;
        components.push(result);
      } catch (error) {
        components.push({
          name,
          status: 'unhealthy',
          message: error instanceof Error ? error.message : 'Health check failed',
          lastCheck: new Date().toISOString(),
        });
      }
    }
    
    // Determine overall status
    let status: HealthStatus = 'healthy';
    if (components.some(c => c.status === 'unhealthy')) {
      status = 'unhealthy';
    } else if (components.some(c => c.status === 'degraded')) {
      status = 'degraded';
    }
    
    // Check error rate
    const errorRate = this.getErrorRate();
    if (errorRate > 10) {
      status = 'unhealthy';
    } else if (errorRate > 5) {
      status = status === 'healthy' ? 'degraded' : status;
    }
    
    const stats = this.getRequestStats();
    
    this.lastHealthCheck = {
      status,
      timestamp: new Date().toISOString(),
      uptime: Date.now() - this.startTime,
      components,
      metrics: {
        requestCount: stats.totalRequests,
        errorCount: stats.errorCount,
        avgResponseTime: stats.avgResponseTime,
      },
    };
    
    return this.lastHealthCheck;
  }

  /**
   * Gets the last health check result
   */
  getLastHealthCheck(): SystemHealth | null {
    return this.lastHealthCheck;
  }

  /**
   * Gets uptime in milliseconds
   */
  getUptime(): number {
    return Date.now() - this.startTime;
  }

  /**
   * Gets formatted uptime string
   */
  getUptimeFormatted(): string {
    const uptime = this.getUptime();
    const seconds = Math.floor(uptime / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    
    if (days > 0) {
      return `${days}d ${hours % 24}h ${minutes % 60}m`;
    } else if (hours > 0) {
      return `${hours}h ${minutes % 60}m ${seconds % 60}s`;
    } else if (minutes > 0) {
      return `${minutes}m ${seconds % 60}s`;
    } else {
      return `${seconds}s`;
    }
  }

  /**
   * Gets recent request metrics
   */
  getRecentRequests(limit: number = 100): RequestMetrics[] {
    return this.requestMetrics.slice(-limit);
  }

  /**
   * Gets metrics by endpoint
   */
  getMetricsByEndpoint(): Record<string, {
    count: number;
    avgDuration: number;
    errorCount: number;
  }> {
    const byEndpoint: Record<string, { count: number; totalDuration: number; errorCount: number }> = {};
    
    for (const metric of this.requestMetrics) {
      const key = `${metric.method} ${metric.path}`;
      if (!byEndpoint[key]) {
        byEndpoint[key] = { count: 0, totalDuration: 0, errorCount: 0 };
      }
      
      byEndpoint[key].count++;
      byEndpoint[key].totalDuration += metric.duration;
      if (metric.statusCode >= 400) {
        byEndpoint[key].errorCount++;
      }
    }
    
    const result: Record<string, { count: number; avgDuration: number; errorCount: number }> = {};
    for (const [key, data] of Object.entries(byEndpoint)) {
      result[key] = {
        count: data.count,
        avgDuration: Math.round(data.totalDuration / data.count),
        errorCount: data.errorCount,
      };
    }
    
    return result;
  }

  /**
   * Clears all metrics
   */
  clearMetrics(): void {
    this.requestMetrics = [];
    this.errorRateWindows = [];
    this.logger.info('Metrics cleared');
  }
}

// Singleton instance
let monitoringServiceInstance: MonitoringService | null = null;

/**
 * Gets the singleton monitoring service instance
 */
export function getMonitoringService(): MonitoringService {
  if (!monitoringServiceInstance) {
    monitoringServiceInstance = new MonitoringService();
  }
  return monitoringServiceInstance;
}

/**
 * Resets the singleton instance (useful for testing)
 */
export function resetMonitoringService(): void {
  monitoringServiceInstance = null;
}

/**
 * Express middleware for request monitoring
 */
export function requestMonitoringMiddleware() {
  const monitoring = getMonitoringService();
  
  return (req: { method: string; path: string; originalUrl?: string }, res: { statusCode: number; on: (event: string, callback: () => void) => void }, next: () => void) => {
    const startTime = Date.now();
    const path = req.originalUrl || req.path;
    
    res.on('finish', () => {
      monitoring.recordRequest({
        path,
        method: req.method,
        statusCode: res.statusCode,
        duration: Date.now() - startTime,
        timestamp: new Date().toISOString(),
      });
    });
    
    next();
  };
}
