interface ProgressIndicatorProps {
  isVisible: boolean;
  message?: string;
  progress?: number;
}

/**
 * Progress Indicator Component
 * Requirements: 4.2, 7.3
 */
export function ProgressIndicator({
  isVisible,
  message = 'Processing...',
  progress,
}: ProgressIndicatorProps) {
  if (!isVisible) return null;

  return (
    <div 
      className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="Translation in progress"
    >
      <div className="bg-white rounded-2xl shadow-2xl p-6 sm:p-8 max-w-sm w-full mx-4 animate-fade-in-up">
        <div className="flex flex-col items-center">
          {/* Animated Spinner */}
          <div className="relative w-16 h-16 sm:w-20 sm:h-20">
            <div className="absolute inset-0 rounded-full border-4 border-blue-100"></div>
            <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-blue-600 animate-spin"></div>
            <div className="absolute inset-2 rounded-full border-4 border-transparent border-t-indigo-500 animate-spin" style={{ animationDuration: '1.5s', animationDirection: 'reverse' }}></div>
            <div className="absolute inset-0 flex items-center justify-center">
              <svg className="w-6 h-6 sm:w-8 sm:h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129" />
              </svg>
            </div>
          </div>
          
          {/* Message */}
          <p className="mt-5 text-lg font-semibold text-gray-800">{message}</p>
          
          {/* Progress bar */}
          {progress !== undefined && (
            <div className="w-full mt-4">
              <div className="bg-gray-200 rounded-full h-2.5 overflow-hidden">
                <div 
                  className="bg-gradient-to-r from-blue-600 to-indigo-600 h-full transition-all duration-500 ease-out rounded-full"
                  style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
                  role="progressbar"
                  aria-valuenow={progress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                />
              </div>
              <p className="text-sm text-gray-500 text-center mt-2 font-medium">
                {Math.round(progress)}%
              </p>
            </div>
          )}
          
          {/* Helpful text */}
          <p className="mt-4 text-sm text-gray-500 text-center">
            Please wait while we process your document
          </p>
          
          {/* Animated dots */}
          <div className="flex space-x-1.5 mt-3">
            <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
            <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
            <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProgressIndicator;
