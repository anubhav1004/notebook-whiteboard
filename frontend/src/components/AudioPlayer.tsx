'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { NarrationResponse, PlaybackState } from '../lib/types';

interface AudioPlayerProps {
  narration: NarrationResponse | null;
  playbackState: PlaybackState;
  speed: number;
  onAudioEnabled?: () => void;  // Called when user enables audio - parent can start playback
}

export function AudioPlayer({
  narration,
  playbackState,
  speed,
  onAudioEnabled,
}: AudioPlayerProps) {
  const [currentSegmentIndex, setCurrentSegmentIndex] = useState(0);
  const [audioUrls, setAudioUrls] = useState<string[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  // Convert base64 audio to blob URLs when narration changes
  useEffect(() => {
    if (!narration?.segments) {
      setAudioUrls([]);
      setCurrentSegmentIndex(0);
      return;
    }

    console.log('Processing narration segments:', narration.segments.length);
    const urls: string[] = [];

    for (const segment of narration.segments) {
      if (segment.audio_base64) {
        try {
          // Decode base64 to binary
          const binaryString = atob(segment.audio_base64);
          const bytes = new Uint8Array(binaryString.length);
          for (let i = 0; i < binaryString.length; i++) {
            bytes[i] = binaryString.charCodeAt(i);
          }
          const blob = new Blob([bytes], { type: 'audio/wav' });
          const url = URL.createObjectURL(blob);
          urls.push(url);
          console.log(`Segment ${segment.section}: created blob URL`);
        } catch (e) {
          console.error('Failed to decode audio segment:', e);
          urls.push('');
        }
      } else {
        console.log(`Segment ${segment.section}: no audio`);
        urls.push('');
      }
    }

    setAudioUrls(urls);
    setCurrentSegmentIndex(0);
    setAudioEnabled(false); // Reset on new narration

    // Cleanup
    return () => {
      urls.forEach(url => {
        if (url) URL.revokeObjectURL(url);
      });
    };
  }, [narration]);

  // Load first audio when URLs are ready
  useEffect(() => {
    if (audioRef.current && audioUrls.length > 0 && audioUrls[0]) {
      audioRef.current.src = audioUrls[0];
      audioRef.current.load();
      console.log('Loaded first audio segment');
    }
  }, [audioUrls]);

  // Handle playback state changes
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || audioUrls.length === 0 || !audioEnabled) return;

    if (playbackState === 'playing' && !isPlaying) {
      audio.playbackRate = speed;
      audio.play()
        .then(() => {
          setIsPlaying(true);
          setError(null);
          console.log('Audio playing');
        })
        .catch(err => {
          console.error('Audio play failed:', err);
          setError('Click to enable audio');
        });
    } else if (playbackState === 'paused' && isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else if (playbackState === 'idle') {
      audio.pause();
      audio.currentTime = 0;
      setCurrentSegmentIndex(0);
      setIsPlaying(false);
      // Reset to first segment
      if (audioUrls[0]) {
        audio.src = audioUrls[0];
        audio.load();
      }
    }
  }, [playbackState, audioUrls, isPlaying, speed, audioEnabled]);

  // Update speed
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = speed;
    }
  }, [speed]);

  // Handle segment end - play next
  const handleEnded = useCallback(() => {
    const nextIndex = currentSegmentIndex + 1;
    console.log(`Segment ended, moving to ${nextIndex}`);

    if (nextIndex < audioUrls.length && audioUrls[nextIndex]) {
      setCurrentSegmentIndex(nextIndex);
      const audio = audioRef.current;
      if (audio) {
        audio.src = audioUrls[nextIndex];
        audio.load();
        if (playbackState === 'playing' && audioEnabled) {
          audio.play().catch(console.error);
        }
      }
    } else {
      setIsPlaying(false);
      console.log('All segments finished');
    }
  }, [currentSegmentIndex, audioUrls, playbackState, audioEnabled]);

  // Enable audio and start playing (user interaction required for browsers)
  const enableAndPlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || audioUrls.length === 0) return;

    setAudioEnabled(true);
    setError(null);

    // Load current segment
    const currentUrl = audioUrls[currentSegmentIndex];
    if (currentUrl) {
      audio.src = currentUrl;
      audio.playbackRate = speed;
      audio.play()
        .then(() => {
          setIsPlaying(true);
          console.log('Audio enabled and playing');
          // Notify parent to start whiteboard playback
          if (onAudioEnabled) {
            onAudioEnabled();
          }
        })
        .catch(err => {
          console.error('Play failed:', err);
          setError('Playback failed');
        });
    }
  }, [audioUrls, currentSegmentIndex, speed, onAudioEnabled]);

  if (!narration || audioUrls.length === 0) {
    return null;
  }

  const currentSegment = narration.segments[currentSegmentIndex];
  const hasAudio = audioUrls.some(url => url !== '');

  if (!hasAudio) {
    return (
      <div className="audio-player no-audio">
        <span>Audio generation failed - check API key</span>
        <style jsx>{`
          .audio-player.no-audio {
            background: #f8d7da;
            color: #721c24;
            padding: 8px 16px;
            border-radius: 8px;
            font-size: 13px;
          }
        `}</style>
      </div>
    );
  }

  return (
    <div className="audio-player">
      <audio
        ref={audioRef}
        onEnded={handleEnded}
        preload="auto"
      />

      <div className="narration-info">
        {!audioEnabled ? (
          <button className="enable-btn" onClick={enableAndPlay}>
            ▶️ Start with Hinglish Narration
          </button>
        ) : (
          <>
            <button
              className="play-btn"
              onClick={() => {
                const audio = audioRef.current;
                if (!audio) return;
                if (isPlaying) {
                  audio.pause();
                  setIsPlaying(false);
                } else {
                  audio.play().then(() => setIsPlaying(true)).catch(console.error);
                }
              }}
            >
              {isPlaying ? '⏸️' : '▶️'}
            </button>
            <span className="speaker-icon">{isPlaying ? '🔊' : '🎙️'}</span>
            <span className="current-text">
              {currentSegment?.text.substring(0, 60)}
              {(currentSegment?.text.length || 0) > 60 ? '...' : ''}
            </span>
            <span className="segment-count">
              {currentSegmentIndex + 1}/{narration.segments.length}
            </span>
          </>
        )}
        {error && <span className="error">{error}</span>}
      </div>

      <style jsx>{`
        .audio-player {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          border-radius: 8px;
          padding: 10px 16px;
          color: white;
        }

        .narration-info {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .enable-btn {
          flex: 1;
          padding: 8px 16px;
          background: rgba(255, 255, 255, 0.2);
          border: 2px solid rgba(255, 255, 255, 0.5);
          border-radius: 6px;
          color: white;
          font-size: 14px;
          font-weight: bold;
          cursor: pointer;
          transition: all 0.2s;
        }

        .enable-btn:hover {
          background: rgba(255, 255, 255, 0.3);
          border-color: white;
        }

        .play-btn {
          padding: 4px 8px;
          background: rgba(255, 255, 255, 0.2);
          border: none;
          border-radius: 4px;
          cursor: pointer;
          font-size: 16px;
        }

        .play-btn:hover {
          background: rgba(255, 255, 255, 0.3);
        }

        .speaker-icon {
          font-size: 16px;
          min-width: 20px;
        }

        .current-text {
          flex: 1;
          font-size: 11px;
          opacity: 0.95;
          font-style: italic;
          line-height: 1.3;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .segment-count {
          font-size: 10px;
          background: rgba(255, 255, 255, 0.2);
          padding: 2px 6px;
          border-radius: 8px;
          white-space: nowrap;
        }

        .error {
          font-size: 11px;
          color: #ffcccc;
        }
      `}</style>
    </div>
  );
}
