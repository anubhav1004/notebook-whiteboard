'use client';

import { useEffect, useRef, useCallback, useState } from 'react';
import { RenderTimeline, PlaybackState } from '../lib/types';

interface WhiteboardProps {
  timeline: RenderTimeline | null;
  playbackState: PlaybackState;
  speed: number;
  onStateChange: (state: PlaybackState, time: number) => void;
  whiteboardRef: React.MutableRefObject<WhiteboardHandle | null>;
  isLoadingNarration?: boolean;
}

export interface WhiteboardHandle {
  play: () => void;
  pause: () => void;
  stop: () => void;
  setSpeed: (speed: number) => void;
  getCurrentTime: () => number;
  getTotalDuration: () => number;
}

export function Whiteboard({
  timeline,
  playbackState,
  speed,
  onStateChange,
  whiteboardRef,
  isLoadingNarration,
}: WhiteboardProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const appRef = useRef<import('../lib/pixi/WhiteboardApp').WhiteboardApp | null>(null);
  const [scrollInfo, setScrollInfo] = useState({ position: 0, max: 0 });

  // Initialize Pixi application
  useEffect(() => {
    const initPixi = async () => {
      if (!canvasRef.current || !containerRef.current) return;

      const { WhiteboardApp } = await import('../lib/pixi/WhiteboardApp');

      const width = containerRef.current.clientWidth;
      const height = containerRef.current.clientHeight;

      appRef.current = new WhiteboardApp(canvasRef.current, width, height);
      appRef.current.setOnStateChange(onStateChange);
    };

    initPixi();

    return () => {
      if (appRef.current) {
        appRef.current.destroy();
        appRef.current = null;
      }
    };
  }, [onStateChange]);

  // Update scroll info periodically
  useEffect(() => {
    const updateScrollInfo = () => {
      if (appRef.current) {
        const position = appRef.current.getScrollPosition();
        const max = appRef.current.getContentHeight();
        setScrollInfo({ position, max });
      }
    };

    const interval = setInterval(updateScrollInfo, 100);
    return () => clearInterval(interval);
  }, []);

  // Handle resize
  useEffect(() => {
    const handleResize = () => {
      if (appRef.current && containerRef.current) {
        const width = containerRef.current.clientWidth;
        const height = containerRef.current.clientHeight;
        appRef.current.resize(width, height);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Update timeline when it changes
  useEffect(() => {
    if (appRef.current && timeline) {
      appRef.current.setTimeline(timeline);
    }
  }, [timeline]);

  // Update speed when it changes
  useEffect(() => {
    if (appRef.current) {
      appRef.current.setSpeed(speed);
    }
  }, [speed]);

  // Expose handle methods
  const play = useCallback(() => {
    if (appRef.current) {
      appRef.current.play();
    }
  }, []);

  const pause = useCallback(() => {
    if (appRef.current) {
      appRef.current.pause();
    }
  }, []);

  const stop = useCallback(() => {
    if (appRef.current) {
      appRef.current.stop();
    }
  }, []);

  const setSpeed = useCallback((newSpeed: number) => {
    if (appRef.current) {
      appRef.current.setSpeed(newSpeed);
    }
  }, []);

  const getCurrentTime = useCallback(() => {
    return appRef.current?.getCurrentTime() || 0;
  }, []);

  const getTotalDuration = useCallback(() => {
    return appRef.current?.getTotalDuration() || 0;
  }, []);

  // Set up ref handle
  useEffect(() => {
    whiteboardRef.current = {
      play,
      pause,
      stop,
      setSpeed,
      getCurrentTime,
      getTotalDuration,
    };
  }, [whiteboardRef, play, pause, stop, setSpeed, getCurrentTime, getTotalDuration]);

  // Calculate scrollbar dimensions
  const viewportHeight = containerRef.current?.clientHeight || 500;
  const scrollRatio = viewportHeight / Math.max(scrollInfo.max, viewportHeight);
  const scrollbarHeight = Math.max(50, scrollRatio * viewportHeight);
  const scrollbarTop = (scrollInfo.position / Math.max(scrollInfo.max - viewportHeight, 1)) * (viewportHeight - scrollbarHeight);

  return (
    <div className="whiteboard-container" ref={containerRef}>
      <canvas ref={canvasRef} />

      {/* Scroll indicator */}
      {timeline && scrollInfo.max > viewportHeight && (
        <div className="scroll-track">
          <div
            className="scroll-thumb"
            style={{
              height: `${scrollbarHeight}px`,
              top: `${scrollbarTop}px`,
            }}
          />
        </div>
      )}

      {/* Scroll hint */}
      {timeline && playbackState !== 'playing' && (
        <div className="scroll-hint">
          Use mouse wheel to scroll
        </div>
      )}

      {isLoadingNarration && (
        <div className="loading-narration">
          <div className="spinner"></div>
          <p>Generating Hinglish narration...</p>
          <p className="subtitle">Preparing synced animation</p>
        </div>
      )}

      {!timeline && !isLoadingNarration && (
        <div className="placeholder">
          <p>Enter a physics problem and click Solve to see the animated solution</p>
        </div>
      )}

      <style jsx>{`
        .whiteboard-container {
          position: relative;
          width: 100%;
          height: 100%;
          background: #fdf6e3;
          border-radius: 8px;
          overflow: hidden;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        }

        canvas {
          display: block;
          width: 100%;
          height: 100%;
          cursor: ${playbackState !== 'playing' ? 'grab' : 'default'};
        }

        .scroll-track {
          position: absolute;
          top: 8px;
          right: 8px;
          bottom: 8px;
          width: 6px;
          background: rgba(0, 0, 0, 0.1);
          border-radius: 3px;
          pointer-events: none;
        }

        .scroll-thumb {
          position: absolute;
          width: 100%;
          background: rgba(102, 126, 234, 0.5);
          border-radius: 3px;
          transition: background 0.2s;
        }

        .scroll-hint {
          position: absolute;
          bottom: 10px;
          right: 10px;
          font-size: 11px;
          color: #888;
          background: rgba(255, 255, 255, 0.8);
          padding: 4px 8px;
          border-radius: 4px;
          pointer-events: none;
        }

        .placeholder {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #999;
          font-style: italic;
          font-size: 16px;
          text-align: center;
          padding: 20px;
          pointer-events: none;
        }

        .loading-narration {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          background: rgba(253, 246, 227, 0.95);
          z-index: 10;
        }

        .loading-narration p {
          margin: 8px 0 0 0;
          color: #667eea;
          font-size: 16px;
          font-weight: 500;
        }

        .loading-narration .subtitle {
          color: #999;
          font-size: 13px;
          font-weight: normal;
        }

        .spinner {
          width: 40px;
          height: 40px;
          border: 4px solid rgba(102, 126, 234, 0.2);
          border-top-color: #667eea;
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          to {
            transform: rotate(360deg);
          }
        }
      `}</style>
    </div>
  );
}
