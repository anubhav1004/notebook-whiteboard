'use client';

import { useState } from 'react';

interface InputPanelProps {
  onSolve: (text: string, withNarration: boolean, apiKey?: string) => void;
  isLoading: boolean;
  isLoadingNarration?: boolean;
  disabled?: boolean;
}

const SAMPLE_PROBLEMS = [
  {
    label: 'Projectile 45°',
    text: 'A ball is thrown with initial velocity 20 m/s at angle 45 degrees above horizontal. Find the maximum height, time of flight, and horizontal range. Assume g = 10 m/s².',
  },
  {
    label: 'High angle 60°',
    text: 'A projectile is launched at 30 m/s at 60 degrees. Find the range and maximum height. g = 9.8 m/s².',
  },
  {
    label: 'Low angle 30°',
    text: 'A cannon fires a ball at 50 m/s at 30 degrees. Calculate the time of flight and range.',
  },
];

// V3 speakers: shubh (default), priya, neha, rahul, pooja, rohan, simran, kavya, etc.
const DEFAULT_SPEAKER = 'priya';

export function InputPanel({ onSolve, isLoading, isLoadingNarration, disabled }: InputPanelProps) {
  const [problemText, setProblemText] = useState(SAMPLE_PROBLEMS[0].text);
  const [enableNarration, setEnableNarration] = useState(true);
  const [apiKey, setApiKey] = useState('sk_iv7ryynm_V7gup6LoYrRYTbqPjcfNauMR');
  const [showApiKey, setShowApiKey] = useState(false);
  const [speaker] = useState(DEFAULT_SPEAKER);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (problemText.trim() && !isLoading && !disabled) {
      onSolve(problemText.trim(), enableNarration, apiKey || undefined);
    }
  };

  const loadSample = (text: string) => {
    setProblemText(text);
  };

  return (
    <div className="input-panel">
      <h2>Problem Input</h2>

      <form onSubmit={handleSubmit}>
        <textarea
          value={problemText}
          onChange={(e) => setProblemText(e.target.value)}
          placeholder="Enter a physics problem..."
          rows={4}
          disabled={isLoading || disabled}
        />

        <div className="sample-buttons">
          {SAMPLE_PROBLEMS.map((sample, index) => (
            <button
              key={index}
              type="button"
              className="sample-btn"
              onClick={() => loadSample(sample.text)}
              disabled={isLoading || disabled}
            >
              {sample.label}
            </button>
          ))}
        </div>

        <div className="narration-section">
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={enableNarration}
              onChange={(e) => setEnableNarration(e.target.checked)}
              disabled={isLoading || disabled}
            />
            <span>Enable Hinglish voice narration 🎙️</span>
          </label>

          {enableNarration && (
            <div className="api-key-input">
              <label>Sarvam API Key:</label>
              <div className="key-wrapper">
                <input
                  type={showApiKey ? 'text' : 'password'}
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="Enter Sarvam API key"
                  disabled={isLoading || disabled}
                />
                <button
                  type="button"
                  className="toggle-visibility"
                  onClick={() => setShowApiKey(!showApiKey)}
                >
                  {showApiKey ? '👁️' : '👁️‍🗨️'}
                </button>
              </div>
            </div>
          )}
        </div>

        <button
          type="submit"
          className="solve-btn"
          disabled={!problemText.trim() || isLoading || disabled}
        >
          {isLoading ? 'Solving...' : isLoadingNarration ? 'Generating Voice...' : 'Solve & Explain'}
        </button>
      </form>

      <style jsx>{`
        .input-panel {
          padding: 16px;
          background: #f8f9fa;
          border-radius: 8px;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
        }

        h2 {
          margin: 0 0 12px 0;
          font-size: 16px;
          color: #1a1a2e;
        }

        form {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        textarea {
          width: 100%;
          padding: 10px;
          border: 1px solid #ddd;
          border-radius: 6px;
          font-family: inherit;
          font-size: 13px;
          resize: vertical;
          min-height: 80px;
        }

        textarea:focus {
          outline: none;
          border-color: #533483;
        }

        textarea:disabled {
          background: #eee;
        }

        .sample-buttons {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
        }

        .sample-btn {
          padding: 5px 10px;
          font-size: 11px;
          background: #e9ecef;
          border: 1px solid #ddd;
          border-radius: 4px;
          cursor: pointer;
          transition: background 0.2s;
        }

        .sample-btn:hover:not(:disabled) {
          background: #dee2e6;
        }

        .sample-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .narration-section {
          background: linear-gradient(135deg, #667eea22 0%, #764ba222 100%);
          border: 1px solid #667eea44;
          border-radius: 6px;
          padding: 10px;
        }

        .checkbox-label {
          display: flex;
          align-items: center;
          gap: 8px;
          cursor: pointer;
          font-size: 13px;
          font-weight: 500;
        }

        .checkbox-label input {
          width: 16px;
          height: 16px;
          cursor: pointer;
        }

        .api-key-input {
          margin-top: 10px;
        }

        .api-key-input label {
          display: block;
          font-size: 11px;
          color: #666;
          margin-bottom: 4px;
        }

        .key-wrapper {
          display: flex;
          gap: 4px;
        }

        .key-wrapper input {
          flex: 1;
          padding: 6px 10px;
          font-size: 12px;
          border: 1px solid #ddd;
          border-radius: 4px;
          font-family: monospace;
        }

        .toggle-visibility {
          padding: 6px 10px;
          background: #e9ecef;
          border: 1px solid #ddd;
          border-radius: 4px;
          cursor: pointer;
        }

        .solve-btn {
          padding: 12px 24px;
          font-size: 14px;
          font-weight: bold;
          color: white;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          border: none;
          border-radius: 6px;
          cursor: pointer;
          transition: transform 0.2s, box-shadow 0.2s;
        }

        .solve-btn:hover:not(:disabled) {
          transform: translateY(-1px);
          box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
        }

        .solve-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
          transform: none;
        }
      `}</style>
    </div>
  );
}
