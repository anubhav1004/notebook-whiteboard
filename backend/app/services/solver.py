"""Solver service for physics problems."""
import math
from ..models.problem import ParsedProblem, SolveStep, SolveResult, Answer, VerificationReport


def solve_projectile(parsed: ParsedProblem) -> SolveResult:
    """Solve a projectile motion problem."""
    # Extract known values
    v0 = parsed.knowns["v0"].value
    theta_deg = parsed.knowns["theta"].value
    g = parsed.knowns["g"].value

    # Convert angle to radians
    theta_rad = math.radians(theta_deg)

    # Calculate components
    v0x = v0 * math.cos(theta_rad)
    v0y = v0 * math.sin(theta_rad)

    steps: list[SolveStep] = []
    answers: dict[str, Answer] = {}

    # Step 1: Decompose initial velocity
    steps.append(SolveStep(
        step_number=1,
        description="Decompose initial velocity into horizontal and vertical components",
        equation="v₀ₓ = v₀ cos(θ), v₀ᵧ = v₀ sin(θ)",
        substitution=f"v₀ₓ = {v0} × cos({theta_deg}°), v₀ᵧ = {v0} × sin({theta_deg}°)",
        result=f"v₀ₓ = {v0x:.2f} m/s, v₀ᵧ = {v0y:.2f} m/s",
        explanation="The initial velocity is broken into horizontal (constant) and vertical (affected by gravity) components."
    ))

    # Solve for requested unknowns
    if "max_height" in parsed.unknowns:
        # Max height: H = v0y² / (2g)
        h_max = (v0y ** 2) / (2 * g)
        steps.append(SolveStep(
            step_number=len(steps) + 1,
            description="Calculate maximum height",
            equation="H_max = v₀ᵧ² / (2g)",
            substitution=f"H_max = ({v0y:.2f})² / (2 × {g})",
            result=f"H_max = {h_max:.2f} m",
            explanation="At maximum height, vertical velocity becomes zero. Using v² = v₀² - 2gh with v = 0."
        ))
        answers["max_height"] = Answer(
            symbol="H_max",
            value=round(h_max, 2),
            unit="m",
            formatted=f"H_max = {h_max:.2f} m"
        )

    if "time_of_flight" in parsed.unknowns:
        # Time of flight: T = 2 * v0y / g
        t_flight = (2 * v0y) / g
        steps.append(SolveStep(
            step_number=len(steps) + 1,
            description="Calculate time of flight",
            equation="T = 2v₀ᵧ / g",
            substitution=f"T = 2 × {v0y:.2f} / {g}",
            result=f"T = {t_flight:.2f} s",
            explanation="Total time for projectile to return to ground level. Time up equals time down."
        ))
        answers["time_of_flight"] = Answer(
            symbol="T",
            value=round(t_flight, 2),
            unit="s",
            formatted=f"T = {t_flight:.2f} s"
        )

    if "range" in parsed.unknowns:
        # Range: R = v0² * sin(2θ) / g  or  R = v0x * T
        t_flight = (2 * v0y) / g
        range_val = v0x * t_flight
        steps.append(SolveStep(
            step_number=len(steps) + 1,
            description="Calculate horizontal range",
            equation="R = v₀ₓ × T = v₀² sin(2θ) / g",
            substitution=f"R = {v0x:.2f} × {t_flight:.2f}",
            result=f"R = {range_val:.2f} m",
            explanation="Horizontal distance traveled. Using R = v₀ₓ × T since horizontal velocity is constant."
        ))
        answers["range"] = Answer(
            symbol="R",
            value=round(range_val, 2),
            unit="m",
            formatted=f"R = {range_val:.2f} m"
        )

    # Verification
    from .verifier import verify_projectile_solution
    verification = verify_projectile_solution(parsed, answers)

    return SolveResult(
        steps=steps,
        final_answers=answers,
        verification=verification
    )


def solve_problem(parsed: ParsedProblem) -> SolveResult:
    """Solve a problem based on its type."""
    if parsed.diagram_type == "projectile_2d":
        return solve_projectile(parsed)
    else:
        return solve_projectile(parsed)
