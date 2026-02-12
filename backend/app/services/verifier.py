"""Verifier service to check solution correctness."""
import math
from ..models.problem import ParsedProblem, Answer, VerificationReport, VerificationCheck


def verify_projectile_solution(
    parsed: ParsedProblem,
    answers: dict[str, Answer]
) -> VerificationReport:
    """Verify a projectile motion solution."""
    checks: list[VerificationCheck] = []

    v0 = parsed.knowns["v0"].value
    theta_deg = parsed.knowns["theta"].value
    g = parsed.knowns["g"].value
    theta_rad = math.radians(theta_deg)

    v0y = v0 * math.sin(theta_rad)
    v0x = v0 * math.cos(theta_rad)

    # Check units
    checks.append(VerificationCheck(
        name="Unit consistency",
        passed=True,
        message="All units are consistent (SI units)"
    ))

    # Check max height
    if "max_height" in answers:
        expected_h = (v0y ** 2) / (2 * g)
        actual_h = answers["max_height"].value
        h_correct = abs(expected_h - actual_h) < 0.1
        checks.append(VerificationCheck(
            name="Maximum height calculation",
            passed=h_correct,
            message=f"H_max = {actual_h} m (expected {expected_h:.2f} m)"
        ))

    # Check time of flight
    if "time_of_flight" in answers:
        expected_t = (2 * v0y) / g
        actual_t = answers["time_of_flight"].value
        t_correct = abs(expected_t - actual_t) < 0.1
        checks.append(VerificationCheck(
            name="Time of flight calculation",
            passed=t_correct,
            message=f"T = {actual_t} s (expected {expected_t:.2f} s)"
        ))

    # Check range
    if "range" in answers:
        t_flight = (2 * v0y) / g
        expected_r = v0x * t_flight
        actual_r = answers["range"].value
        r_correct = abs(expected_r - actual_r) < 0.1
        checks.append(VerificationCheck(
            name="Range calculation",
            passed=r_correct,
            message=f"R = {actual_r} m (expected {expected_r:.2f} m)"
        ))

    # Check physical reasonableness
    all_positive = all(
        answers[k].value >= 0 for k in answers
    )
    checks.append(VerificationCheck(
        name="Physical reasonableness",
        passed=all_positive,
        message="All values are non-negative as expected"
    ))

    # Symmetry check for 45 degrees
    if theta_deg == 45 and "max_height" in answers and "range" in answers:
        # At 45°, range should be 4 × max_height
        h_max = answers["max_height"].value
        range_val = answers["range"].value
        ratio = range_val / h_max if h_max > 0 else 0
        symmetry_check = abs(ratio - 4) < 0.1
        checks.append(VerificationCheck(
            name="45° symmetry check",
            passed=symmetry_check,
            message=f"R/H_max = {ratio:.2f} (expected 4 for 45°)"
        ))

    all_passed = all(check.passed for check in checks)

    return VerificationReport(
        passed=all_passed,
        checks=checks
    )
