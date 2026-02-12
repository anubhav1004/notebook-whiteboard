/**
 * API client for the notebook whiteboard backend.
 */

import { ProblemInput, SolveResponse, NarrationResponse } from './types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

// Sarvam AI API key (set in environment or passed directly)
const SARVAM_API_KEY = process.env.NEXT_PUBLIC_SARVAM_API_KEY || '';

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

/**
 * Solve a physics problem and get the render timeline.
 */
export async function solveProblem(input: ProblemInput): Promise<SolveResponse> {
  const response = await fetch(`${API_BASE_URL}/api/solve`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Unknown error' }));
    throw new ApiError(response.status, error.detail || 'Failed to solve problem');
  }

  return response.json();
}

/**
 * Check if the backend is healthy.
 */
export async function checkHealth(): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE_URL}/health`);
    return response.ok;
  } catch {
    return false;
  }
}

/**
 * Generate Hinglish narration with TTS audio.
 */
export async function generateNarration(
  problemText: string,
  apiKey?: string,
  speaker: string = 'priya',
  pace: number = 0.95
): Promise<NarrationResponse> {
  const response = await fetch(`${API_BASE_URL}/api/narration`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      text: problemText,
      topic: 'projectile',
      api_key: apiKey || SARVAM_API_KEY,
      speaker,
      pace,
    }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Unknown error' }));
    throw new ApiError(response.status, error.detail || 'Failed to generate narration');
  }

  return response.json();
}
