"""Solve router for physics problems."""
import os
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
from ..models.problem import ProblemInput, SolveResponse
from ..services.parser import parse_problem
from ..services.solver import solve_problem
from ..services.narrator import generate_timeline, generate_narration_synced_timeline
from ..services.script_generator import generate_hinglish_script
from ..services.tts_service import generate_speech_segments

router = APIRouter()

# Sarvam AI API key (can be overridden via request)
SARVAM_API_KEY = os.getenv("SARVAM_API_KEY", "")


class NarrationRequest(BaseModel):
    """Request for generating narration."""
    text: str
    topic: Optional[str] = "projectile"
    api_key: Optional[str] = None
    speaker: Optional[str] = "priya"  # V3 speaker (lowercase)
    pace: Optional[float] = 0.95


class NarrationSegment(BaseModel):
    """A single narration segment."""
    section: str
    text: str
    duration_ms: int
    audio_base64: Optional[str] = None


class NarrationResponse(BaseModel):
    """Response with narration segments and audio."""
    segments: list[NarrationSegment]
    total_duration_ms: int
    synced_timeline: Optional[dict] = None  # Timeline synced to narration


@router.post("/solve", response_model=SolveResponse)
async def solve(input: ProblemInput) -> SolveResponse:
    """
    Solve a physics problem and generate a render timeline.

    Takes a problem description and returns:
    - Parsed problem with known values and unknowns
    - Step-by-step solution
    - Verification report
    - Render timeline for animation
    """
    try:
        # Parse the problem
        parsed = parse_problem(input.text, input.topic or "projectile")

        # Validate we have required values
        if "v0" not in parsed.knowns:
            raise HTTPException(
                status_code=400,
                detail="Could not parse initial velocity from problem text. Please include velocity in m/s."
            )
        if "theta" not in parsed.knowns:
            raise HTTPException(
                status_code=400,
                detail="Could not parse angle from problem text. Please include angle in degrees."
            )

        # Solve the problem
        solution = solve_problem(parsed)

        # Generate render timeline
        timeline = generate_timeline(parsed, solution)

        return SolveResponse(
            parsed=parsed,
            solution=solution,
            timeline=timeline
        )

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Error solving problem: {str(e)}"
        )


@router.post("/narration", response_model=NarrationResponse)
async def generate_narration(request: NarrationRequest) -> NarrationResponse:
    """
    Generate Hinglish narration with TTS audio for a physics problem.

    Takes a problem description and returns:
    - Script segments in Hinglish
    - Base64-encoded audio for each segment
    """
    try:
        # Get API key from request or environment
        api_key = request.api_key or SARVAM_API_KEY
        if not api_key:
            raise HTTPException(
                status_code=400,
                detail="Sarvam API key required. Pass via api_key parameter."
            )

        # Parse the problem
        parsed = parse_problem(request.text, request.topic or "projectile")

        # Validate we have required values
        if "v0" not in parsed.knowns or "theta" not in parsed.knowns:
            raise HTTPException(
                status_code=400,
                detail="Could not parse velocity or angle from problem text."
            )

        # Solve the problem
        solution = solve_problem(parsed)

        # Generate Hinglish script
        script_segments = generate_hinglish_script(parsed, solution)

        # Generate TTS audio for each segment
        segments_with_audio = await generate_speech_segments(
            script_segments,
            api_key=api_key,
            speaker=request.speaker or "priya",
            pace=request.pace or 0.95
        )

        # Calculate total duration
        total_duration = sum(seg.get("duration_ms", 0) for seg in segments_with_audio)

        # Generate synced timeline based on narration segment durations
        synced_timeline = generate_narration_synced_timeline(
            parsed, solution, segments_with_audio
        )

        return NarrationResponse(
            segments=[
                NarrationSegment(
                    section=seg["section"],
                    text=seg["text"],
                    duration_ms=seg["duration_ms"],
                    audio_base64=seg.get("audio_base64")
                )
                for seg in segments_with_audio
            ],
            total_duration_ms=total_duration,
            synced_timeline={
                "commands": [cmd.model_dump() for cmd in synced_timeline.commands],
                "total_duration_ms": synced_timeline.total_duration_ms
            }
        )

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Error generating narration: {str(e)}"
        )
