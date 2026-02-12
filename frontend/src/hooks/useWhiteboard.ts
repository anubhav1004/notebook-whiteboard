/**
 * React hook for managing whiteboard state.
 */

import { useState, useCallback } from 'react';
import { WhiteboardState, PlaybackState, NarrationResponse } from '../lib/types';
import { solveProblem, generateNarration, ApiError } from '../lib/api';

interface UseWhiteboardReturn {
  state: WhiteboardState;
  error: string | null;
  isLoading: boolean;
  isLoadingNarration: boolean;
  solve: (problemText: string, withNarration?: boolean, sarvamApiKey?: string) => Promise<void>;
  setPlaybackState: (state: PlaybackState) => void;
  setCurrentTime: (time: number) => void;
  setSpeed: (speed: number) => void;
  reset: () => void;
}

export function useWhiteboard(): UseWhiteboardReturn {
  const [state, setState] = useState<WhiteboardState>({
    playbackState: 'idle',
    currentTime: 0,
    speed: 1,
    timeline: null,
    response: null,
    narration: null,
  });
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingNarration, setIsLoadingNarration] = useState(false);

  const solve = useCallback(async (problemText: string, withNarration = false, sarvamApiKey?: string) => {
    setIsLoading(true);
    setError(null);

    try {
      // Solve the problem first
      const response = await solveProblem({
        text: problemText,
        topic: 'projectile',
      });

      // If narration is requested, wait for it before setting timeline
      // This prevents the whiteboard from resetting when synced_timeline arrives
      if (withNarration && sarvamApiKey) {
        // Store response but don't set timeline yet
        setState((prev) => ({
          ...prev,
          timeline: null,  // Don't set timeline yet
          response: response,
          narration: null,
          playbackState: 'idle',
          currentTime: 0,
        }));

        setIsLoading(false);
        setIsLoadingNarration(true);

        try {
          const narration = await generateNarration(problemText, sarvamApiKey);
          // Now set both narration AND timeline together
          setState((prev) => ({
            ...prev,
            narration,
            // Use synced timeline from narration, or fall back to original
            timeline: narration.synced_timeline || response.timeline,
          }));
        } catch (narrationErr) {
          console.error('Narration generation failed:', narrationErr);
          // Fall back to original timeline without narration
          setState((prev) => ({
            ...prev,
            timeline: response.timeline,
          }));
        } finally {
          setIsLoadingNarration(false);
        }
      } else {
        // No narration requested, set timeline immediately
        setState((prev) => ({
          ...prev,
          timeline: response.timeline,
          response: response,
          narration: null,
          playbackState: 'idle',
          currentTime: 0,
        }));
        setIsLoading(false);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Failed to solve problem. Please try again.');
      }
      setIsLoading(false);
    }
  }, []);

  const setPlaybackState = useCallback((playbackState: PlaybackState) => {
    setState((prev) => ({ ...prev, playbackState }));
  }, []);

  const setCurrentTime = useCallback((currentTime: number) => {
    setState((prev) => ({ ...prev, currentTime }));
  }, []);

  const setSpeed = useCallback((speed: number) => {
    setState((prev) => ({ ...prev, speed }));
  }, []);

  const reset = useCallback(() => {
    setState({
      playbackState: 'idle',
      currentTime: 0,
      speed: 1,
      timeline: null,
      response: null,
      narration: null,
    });
    setError(null);
  }, []);

  return {
    state,
    error,
    isLoading,
    isLoadingNarration,
    solve,
    setPlaybackState,
    setCurrentTime,
    setSpeed,
    reset,
  };
}
