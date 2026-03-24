import type { Model } from '@document-translator/shared';

interface ModelSelectorProps {
  models: Model[];
  selectedModel: string;
  onModelChange: (modelId: string) => void;
  isDisabled?: boolean;
}

/**
 * Model Selector Component
 * Requirements: 3.1, 3.2, 3.3, 3.4, 7.1, 7.2, 7.3
 */
export function ModelSelector({
  models,
  selectedModel,
  onModelChange,
  isDisabled = false,
}: ModelSelectorProps) {
  const currentModel = models.find((m) => m.id === selectedModel);

  const handleChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    onModelChange(event.target.value);
  };

  return (
    <div className="card p-4 sm:p-6 h-full transition-all duration-300">
      <h2 className="text-lg sm:text-xl font-semibold mb-4 text-gray-800">Model Selection</h2>
      
      <label htmlFor="model-select" className="block text-sm font-medium text-gray-700 mb-1.5">
        AI Translation Model
      </label>
      
      <select
        id="model-select"
        value={selectedModel}
        onChange={handleChange}
        disabled={isDisabled}
        className="select-field mb-4"
        aria-label="Select AI translation model"
        aria-describedby="model-description"
      >
        {models.map((model) => (
          <option key={model.id} value={model.id}>
            {model.name}
          </option>
        ))}
      </select>

      {currentModel && (
        <div 
          id="model-description"
          className="bg-gradient-to-br from-gray-50 to-gray-100/50 rounded-xl p-4 transition-all duration-300 animate-fade-in"
          role="region"
          aria-label="Selected model information"
        >
          <p className="font-medium text-gray-800 text-sm sm:text-base">{currentModel.description}</p>
          
          <div className="mt-3 flex items-center text-sm text-gray-600">
            <div className="w-7 h-7 rounded-full bg-blue-100 flex items-center justify-center mr-2">
              <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <span>Est. time: <span className="font-medium text-gray-700">{currentModel.estimatedTime}</span></span>
          </div>

          <div className="mt-4">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Capabilities</p>
            <ul className="space-y-1.5" role="list">
              {currentModel.capabilities.map((capability, idx) => (
                <li key={idx} className="flex items-center text-sm text-gray-600">
                  <div className="w-5 h-5 rounded-full bg-green-100 flex items-center justify-center mr-2 flex-shrink-0">
                    <svg className="w-3 h-3 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <span>{capability}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}

export default ModelSelector;
