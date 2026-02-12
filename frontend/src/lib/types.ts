/**
 * Shared TypeScript types for the notebook whiteboard.
 */

export interface KnownValue {
  value: number;
  unit: string;
  symbol: string;
}

export interface ProblemInput {
  text: string;
  topic?: 'projectile' | 'incline' | 'pulley';
}

export interface ParsedProblem {
  knowns: Record<string, KnownValue>;
  unknowns: string[];
  assumptions: string[];
  diagram_type: string;
  problem_text: string;
}

export interface SolveStep {
  step_number: number;
  description: string;
  equation: string;
  substitution: string;
  result: string;
  explanation: string;
}

export interface Answer {
  symbol: string;
  value: number;
  unit: string;
  formatted: string;
}

export interface VerificationCheck {
  name: string;
  passed: boolean;
  message: string;
}

export interface VerificationReport {
  passed: boolean;
  checks: VerificationCheck[];
}

export interface SolveResult {
  steps: SolveStep[];
  final_answers: Record<string, Answer>;
  verification: VerificationReport;
}

export interface RenderCommand {
  type: 'write_text' | 'draw_line' | 'draw_arc' | 'draw_vector' | 'pause' | 'scroll';
  start_ms: number;
  duration_ms: number;
  params: Record<string, unknown>;
}

export interface RenderTimeline {
  commands: RenderCommand[];
  total_duration_ms: number;
}

export interface SolveResponse {
  parsed: ParsedProblem;
  solution: SolveResult;
  timeline: RenderTimeline;
}

export type PlaybackState = 'idle' | 'playing' | 'paused' | 'finished';

export interface NarrationSegment {
  section: string;
  text: string;
  duration_ms: number;
  audio_base64: string | null;
}

export interface NarrationResponse {
  segments: NarrationSegment[];
  total_duration_ms: number;
  synced_timeline?: RenderTimeline;  // Timeline synced to narration audio
}

export interface WhiteboardState {
  playbackState: PlaybackState;
  currentTime: number;
  speed: number;
  timeline: RenderTimeline | null;
  response: SolveResponse | null;
  narration: NarrationResponse | null;
}
