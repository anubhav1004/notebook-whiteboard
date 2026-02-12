"""Pydantic models for problem parsing and solving."""
from pydantic import BaseModel
from typing import Optional


class KnownValue(BaseModel):
    """A known value with its unit."""
    value: float
    unit: str
    symbol: str


class ProblemInput(BaseModel):
    """Input problem from frontend."""
    text: str
    topic: Optional[str] = "projectile"


class ParsedProblem(BaseModel):
    """Parsed problem with extracted values."""
    knowns: dict[str, KnownValue]
    unknowns: list[str]
    assumptions: list[str]
    diagram_type: str
    problem_text: str


class SolveStep(BaseModel):
    """A single step in the solution."""
    step_number: int
    description: str
    equation: str
    substitution: str
    result: str
    explanation: str


class Answer(BaseModel):
    """A final answer with units."""
    symbol: str
    value: float
    unit: str
    formatted: str


class VerificationCheck(BaseModel):
    """A single verification check."""
    name: str
    passed: bool
    message: str


class VerificationReport(BaseModel):
    """Verification report for the solution."""
    passed: bool
    checks: list[VerificationCheck]


class SolveResult(BaseModel):
    """Complete solve result."""
    steps: list[SolveStep]
    final_answers: dict[str, Answer]
    verification: VerificationReport


class RenderCommand(BaseModel):
    """A single render command for the timeline."""
    type: str  # write_text, draw_line, draw_arc, draw_vector, pause, scroll
    start_ms: int
    duration_ms: int
    params: dict


class RenderTimeline(BaseModel):
    """Complete render timeline for animation."""
    commands: list[RenderCommand]
    total_duration_ms: int


class SolveResponse(BaseModel):
    """Complete API response."""
    parsed: ParsedProblem
    solution: SolveResult
    timeline: RenderTimeline
