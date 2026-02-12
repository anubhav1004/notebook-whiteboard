'use client';

import { useRef, useState, useCallback, useEffect } from 'react';
import { InputPanel } from '../components/InputPanel';
import { Controls } from '../components/Controls';
import { Whiteboard, WhiteboardHandle } from '../components/Whiteboard';
import { ParsedView } from '../components/ParsedView';
import { AudioPlayer } from '../components/AudioPlayer';
import { useWhiteboard } from '../hooks/useWhiteboard';
import { PlaybackState } from '../lib/types';

export default function Home() {
  const {
    state,
    error,
    isLoading,
    isLoadingNarration,
    solve,
    setPlaybackState,
    setCurrentTime,
    setSpeed,
  } = useWhiteboard();

  const whiteboardRef = useRef<WhiteboardHandle | null>(null);
  const [displayTime, setDisplayTime] = useState(0);

  // Update display time periodically during playback
  useEffect(() => {
    if (state.playbackState === 'playing') {
      const interval = setInterval(() => {
        if (whiteboardRef.current) {
          setDisplayTime(whiteboardRef.current.getCurrentTime());
        }
      }, 100);
      return () => clearInterval(interval);
    }
  }, [state.playbackState]);

  const handleStateChange = useCallback(
    (newState: PlaybackState, time: number) => {
      setPlaybackState(newState);
      setCurrentTime(time);
      setDisplayTime(time);
    },
    [setPlaybackState, setCurrentTime]
  );

  const handleSolve = useCallback(
    (text: string, withNarration: boolean, apiKey?: string) => {
      solve(text, withNarration, apiKey);
    },
    [solve]
  );

  const handlePlay = useCallback(() => {
    whiteboardRef.current?.play();
  }, []);

  const handlePause = useCallback(() => {
    whiteboardRef.current?.pause();
  }, []);

  const handleStop = useCallback(() => {
    whiteboardRef.current?.stop();
    setDisplayTime(0);
  }, []);

  const handleSpeedChange = useCallback(
    (newSpeed: number) => {
      setSpeed(newSpeed);
      whiteboardRef.current?.setSpeed(newSpeed);
    },
    [setSpeed]
  );

  return (
    <main className="main">
      <div className="layout">
        <aside className="sidebar">
          <InputPanel
            onSolve={handleSolve}
            isLoading={isLoading}
            isLoadingNarration={isLoadingNarration}
            disabled={state.playbackState === 'playing'}
          />

          {error && <div className="error">{error}</div>}

          <ParsedView response={state.response} />
        </aside>

        <div className="main-content">
          <Controls
            playbackState={state.playbackState}
            currentTime={displayTime}
            totalDuration={state.timeline?.total_duration_ms || 0}
            speed={state.speed}
            onPlay={handlePlay}
            onPause={handlePause}
            onStop={handleStop}
            onSpeedChange={handleSpeedChange}
            disabled={!state.timeline}
            hasNarration={!!state.narration}
          />

          {state.narration && (
            <AudioPlayer
              narration={state.narration}
              playbackState={state.playbackState}
              speed={state.speed}
              onAudioEnabled={handlePlay}
            />
          )}

          <div className="whiteboard-wrapper">
            <Whiteboard
              timeline={state.timeline}
              playbackState={state.playbackState}
              speed={state.speed}
              onStateChange={handleStateChange}
              whiteboardRef={whiteboardRef}
              isLoadingNarration={isLoadingNarration}
            />
          </div>
        </div>
      </div>

      <style jsx>{`
        .main {
          height: 100vh;
          padding: 12px;
          max-width: 1600px;
          margin: 0 auto;
          overflow: hidden;
        }

        .layout {
          display: grid;
          grid-template-columns: 320px 1fr;
          gap: 16px;
          height: 100%;
        }

        @media (max-width: 900px) {
          .layout {
            grid-template-columns: 1fr;
          }
        }

        .sidebar {
          display: flex;
          flex-direction: column;
          gap: 12px;
          overflow-y: auto;
        }

        .main-content {
          display: flex;
          flex-direction: column;
          gap: 10px;
          min-height: 0;
        }

        .whiteboard-wrapper {
          flex: 1;
          min-height: 0;
        }

        .error {
          padding: 12px 16px;
          background: #fdecea;
          border: 1px solid #f5c6cb;
          border-radius: 6px;
          color: #721c24;
          font-size: 14px;
        }
      `}</style>
    </main>
  );
}
