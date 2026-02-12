'use client';

import { PlaybackState } from '../lib/types';

interface ControlsProps {
  playbackState: PlaybackState;
  currentTime: number;
  totalDuration: number;
  speed: number;
  onPlay: () => void;
  onPause: () => void;
  onStop: () => void;
  onSpeedChange: (speed: number) => void;
  disabled?: boolean;
  hasNarration?: boolean;  // Show hint to use narration button
}

export function Controls({
  playbackState,
  currentTime,
  totalDuration,
  speed,
  onPlay,
  onPause,
  onStop,
  onSpeedChange,
  disabled,
  hasNarration,
}: ControlsProps) {
  const formatTime = (ms: number): string => {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const progress = totalDuration > 0 ? (currentTime / totalDuration) * 100 : 0;

  return (
    <div className="controls">
      <div className="playback-buttons">
        {playbackState === 'playing' ? (
          <button
            className="control-btn pause"
            onClick={onPause}
            disabled={disabled}
            aria-label="Pause"
          >
            <svg viewBox="0 0 24 24" width="24" height="24">
              <rect x="6" y="4" width="4" height="16" fill="currentColor" />
              <rect x="14" y="4" width="4" height="16" fill="currentColor" />
            </svg>
          </button>
        ) : (
          <button
            className="control-btn play"
            onClick={onPlay}
            disabled={disabled}
            aria-label="Play"
          >
            <svg viewBox="0 0 24 24" width="24" height="24">
              <polygon points="5,3 19,12 5,21" fill="currentColor" />
            </svg>
          </button>
        )}

        <button
          className="control-btn stop"
          onClick={onStop}
          disabled={disabled || playbackState === 'idle'}
          aria-label="Stop"
        >
          <svg viewBox="0 0 24 24" width="24" height="24">
            <rect x="4" y="4" width="16" height="16" fill="currentColor" />
          </svg>
        </button>
      </div>

      <div className="progress-container">
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${progress}%` }} />
        </div>
        <div className="time-display">
          {formatTime(currentTime)} / {formatTime(totalDuration)}
        </div>
      </div>

      <div className="speed-control">
        <label>Speed:</label>
        <select
          value={speed}
          onChange={(e) => onSpeedChange(Number(e.target.value))}
          disabled={disabled}
        >
          <option value={0.5}>0.5x</option>
          <option value={1}>1x</option>
          <option value={1.5}>1.5x</option>
          <option value={2}>2x</option>
          <option value={3}>3x</option>
        </select>
      </div>

      <div className="status">
        Status:{' '}
        <span className={`status-badge ${playbackState}`}>
          {playbackState.charAt(0).toUpperCase() + playbackState.slice(1)}
        </span>
        {hasNarration && playbackState === 'idle' && (
          <span className="narration-hint">Use button above to start with audio ↑</span>
        )}
      </div>

      <style jsx>{`
        .controls {
          display: flex;
          align-items: center;
          gap: 16px;
          padding: 10px 16px;
          background: #f8f9fa;
          border-radius: 8px;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
          flex-wrap: wrap;
        }

        .playback-buttons {
          display: flex;
          gap: 6px;
        }

        .control-btn {
          width: 36px;
          height: 36px;
          border: none;
          border-radius: 50%;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: transform 0.1s, background 0.2s;
        }

        .control-btn svg {
          width: 18px;
          height: 18px;
        }

        .control-btn:hover:not(:disabled) {
          transform: scale(1.05);
        }

        .control-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .control-btn.play,
        .control-btn.pause {
          background: #533483;
          color: white;
        }

        .control-btn.play:hover:not(:disabled),
        .control-btn.pause:hover:not(:disabled) {
          background: #6b44a8;
        }

        .control-btn.stop {
          background: #e94560;
          color: white;
        }

        .control-btn.stop:hover:not(:disabled) {
          background: #ff6b82;
        }

        .progress-container {
          flex: 1;
          min-width: 200px;
        }

        .progress-bar {
          height: 8px;
          background: #ddd;
          border-radius: 4px;
          overflow: hidden;
          margin-bottom: 4px;
        }

        .progress-fill {
          height: 100%;
          background: #533483;
          transition: width 0.1s linear;
        }

        .time-display {
          font-size: 12px;
          color: #666;
          text-align: center;
        }

        .speed-control {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .speed-control label {
          font-size: 14px;
          color: #333;
        }

        .speed-control select {
          padding: 6px 10px;
          border: 1px solid #ddd;
          border-radius: 4px;
          font-size: 14px;
          cursor: pointer;
        }

        .speed-control select:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .status {
          font-size: 14px;
          color: #333;
        }

        .status-badge {
          display: inline-block;
          padding: 4px 8px;
          border-radius: 4px;
          font-size: 12px;
          font-weight: bold;
        }

        .status-badge.idle {
          background: #e9ecef;
          color: #666;
        }

        .status-badge.playing {
          background: #d4edda;
          color: #155724;
        }

        .status-badge.paused {
          background: #fff3cd;
          color: #856404;
        }

        .status-badge.finished {
          background: #d1ecf1;
          color: #0c5460;
        }

        .narration-hint {
          display: inline-block;
          margin-left: 8px;
          font-size: 11px;
          color: #667eea;
          font-weight: 500;
          animation: pulse 2s infinite;
        }

        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
      `}</style>
    </div>
  );
}
