"""Parser service to extract known values from problem text."""
import re
import math
from ..models.problem import ParsedProblem, KnownValue


def parse_projectile_problem(text: str) -> ParsedProblem:
    """Parse a projectile motion problem from natural language text."""
    text_lower = text.lower()
    knowns: dict[str, KnownValue] = {}

    # Parse initial velocity
    v0_patterns = [
        r'(?:initial\s+)?velocity\s+(?:of\s+)?(\d+(?:\.\d+)?)\s*(?:m/s|meters?\s*per\s*second)',
        r'(\d+(?:\.\d+)?)\s*(?:m/s|meters?\s*per\s*second)',
        r'v[0₀]?\s*=\s*(\d+(?:\.\d+)?)',
    ]
    for pattern in v0_patterns:
        match = re.search(pattern, text_lower)
        if match:
            knowns["v0"] = KnownValue(
                value=float(match.group(1)),
                unit="m/s",
                symbol="v₀"
            )
            break

    # Parse angle
    angle_patterns = [
        r'(?:at\s+)?(?:an\s+)?angle\s+(?:of\s+)?(\d+(?:\.\d+)?)\s*(?:degrees?|°)',
        r'(\d+(?:\.\d+)?)\s*(?:degrees?|°)',
        r'θ\s*=\s*(\d+(?:\.\d+)?)',
    ]
    for pattern in angle_patterns:
        match = re.search(pattern, text_lower)
        if match:
            knowns["theta"] = KnownValue(
                value=float(match.group(1)),
                unit="°",
                symbol="θ"
            )
            break

    # Parse gravity (default to 10 if not specified)
    g_patterns = [
        r'g\s*=\s*(\d+(?:\.\d+)?)',
        r'gravity\s+(?:of\s+)?(\d+(?:\.\d+)?)',
    ]
    g_value = 10.0  # Default
    for pattern in g_patterns:
        match = re.search(pattern, text_lower)
        if match:
            g_value = float(match.group(1))
            break

    knowns["g"] = KnownValue(
        value=g_value,
        unit="m/s²",
        symbol="g"
    )

    # Determine unknowns based on keywords
    unknowns = []
    if any(kw in text_lower for kw in ["max height", "maximum height", "highest point", "h_max"]):
        unknowns.append("max_height")
    if any(kw in text_lower for kw in ["time of flight", "total time", "how long", "time"]):
        unknowns.append("time_of_flight")
    if any(kw in text_lower for kw in ["range", "horizontal distance", "how far"]):
        unknowns.append("range")

    # Default unknowns if none specified
    if not unknowns:
        unknowns = ["max_height", "time_of_flight", "range"]

    # Standard assumptions for projectile motion
    assumptions = [
        "No air resistance",
        "Constant gravitational acceleration",
        "Flat horizontal ground",
        "Point mass projectile"
    ]

    return ParsedProblem(
        knowns=knowns,
        unknowns=unknowns,
        assumptions=assumptions,
        diagram_type="projectile_2d",
        problem_text=text
    )


def parse_problem(text: str, topic: str = "projectile") -> ParsedProblem:
    """Parse a problem based on its topic."""
    if topic == "projectile":
        return parse_projectile_problem(text)
    else:
        # Default to projectile for now
        return parse_projectile_problem(text)
