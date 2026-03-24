import { useCallback, useEffect, useState } from 'react';
import { ParsedError, formatErrorForDisplay } from '../utils';

interface ErrorDisplayProps {
  error: ParsedError | null;
  onRetry?: () => void;
  onDismiss?: () => void;
  autoRetryEnabled?: boolean;
  retryCountdown?: number;
}

/**
 * Error Display Component
 * Shows user-friendly error messages with recovery options
 * Requirements: 4.4, 5.1, 5.2, 5.3, 5.4, 5.5, 7.3
 */
export function ErrorDisplay({
  error,
  onRetry,
  onDismiss,
  autoRetryEnabled = false,
  retryCountdown = 0,
}: ErrorDisplayProps) {
  const [countdown, setCountdown] = useState(retryCountdown);

  useEffect(() => {
    setCountdown(Math.ceil(retryCountdown / 1000));
  }, [retryCountdown]);

  useEffect(() => {
    if (countdown <= 0 || !autoRetryEnabled) return;

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [countdown, autoRetryEnabled]);

  const handleRetry = useCallback(() => {
    if (onRetry) {
      onRetry();
    }
  }, [onRetry]);

  const handleDismiss = useCallback(() => {
    if (onDismiss) {
      onDismiss();
    }
  }, [onDismiss]);

  if (!error) return null;

  const displayInfo = formatErrorForDisplay(error);
  const canRetry = error.retryable && onRetry;

  return (
    <div
      className="card bg-gradient-to-r from-red-50 to-rose-50 border border-red-200 p-4 sm:p-5 animate-fade-in"
      role="alert"
      aria-live="assertive"
    >
      <div className="flex items-start">
        {/* Error Icon */}
        <div className="flex-shrink-0">
          <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
            <svg
              className="w-5 h-5 text-red-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>
        </div>

        {/* Error Content */}
        <div className="ml-4 flex-1">
          <h3 className="text-sm sm:text-base font-semibold text-red-800">
            {displayInfo.title}
          </h3>
          <p className="mt-1 text-sm text-red-700">{displayInfo.message}</p>

          {/* Suggested Action */}
          {displayInfo.action && (
            <div className="mt-3 flex items-start text-sm text-red-600 bg-red-100/50 rounded-lg p-2.5">
              <svg className="w-4 h-4 mr-2 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span><span className="font-medium">Suggestion:</span> {displayInfo.action}</span>
            </div>
          )}

          {/* Alternative Options */}
          {displayInfo.alternatives && displayInfo.alternatives.length > 0 && (
            <div className="mt-3">
              <p className="text-sm font-medium text-red-700 mb-1.5">Alternatives:</p>
              <ul className="text-sm text-red-600 space-y-1">
                {displayInfo.alternatives.map((alt, index) => (
                  <li key={index} className="flex items-center">
                    <svg className="w-3.5 h-3.5 mr-2 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                    {alt}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Auto-retry countdown */}
          {autoRetryEnabled && countdown > 0 && (
            <p className="mt-3 text-sm text-red-600 flex items-center">
              <svg className="w-4 h-4 mr-1.5 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Retrying in {countdown}s...
            </p>
          )}

          {/* Action Buttons */}
          <div className="mt-4 flex flex-wrap gap-2">
            {canRetry && (
              <button
                onClick={handleRetry}
                className="inline-flex items-center px-3.5 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-all duration-200 shadow-sm"
                disabled={autoRetryEnabled && countdown > 0}
              >
                <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Try Again
              </button>
            )}
            {onDismiss && (
              <button
                onClick={handleDismiss}
                className="inline-flex items-center px-3.5 py-2 text-sm font-medium text-red-700 bg-red-100 rounded-lg hover:bg-red-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-all duration-200"
              >
                Dismiss
              </button>
            )}
          </div>
        </div>

        {/* Close Button */}
        {onDismiss && (
          <button
            onClick={handleDismiss}
            className="flex-shrink-0 ml-4 w-8 h-8 rounded-full flex items-center justify-center text-red-400 hover:text-red-600 hover:bg-red-100 focus:outline-none transition-all duration-200"
            aria-label="Dismiss error"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}

export default ErrorDisplay;
