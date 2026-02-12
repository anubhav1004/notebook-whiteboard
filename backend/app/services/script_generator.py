"""
Hinglish script generator for teacher-style narration.
Generates natural, conversational explanations in Hindi-English mix.
"""

from ..models.problem import ParsedProblem, SolveResult


def generate_hinglish_script(parsed: ParsedProblem, solution: SolveResult) -> list[dict]:
    """
    Generate a Hinglish script with timestamps for each section.
    Returns a list of script segments with text and approximate duration.
    """
    segments = []

    # Opening - introduce the problem
    v0 = parsed.knowns.get("v0")
    theta = parsed.knowns.get("theta")
    g = parsed.knowns.get("g")

    v0_val = v0.value if v0 else 20
    theta_val = theta.value if theta else 45
    g_val = g.value if g else 10

    # Section 1: Problem Introduction
    segments.append({
        "section": "intro",
        "text": f"Chaliye bacchon, aaj hum ek projectile motion ka problem solve karenge. Yeh bahut important topic hai physics mein.",
        "duration_ms": 5000
    })

    # Section 2: Given values
    segments.append({
        "section": "given",
        "text": f"Toh dekho, humein diya gaya hai ki initial velocity hai {v0_val} meter per second, angle hai {theta_val} degrees, aur gravity g hai {g_val} meter per second square.",
        "duration_ms": 7000
    })

    # Section 3: What to find
    segments.append({
        "section": "find",
        "text": "Humein find karna hai maximum height, time of flight, aur horizontal range. Teen cheezein hain.",
        "duration_ms": 5000
    })

    # Section 4: Diagram explanation
    segments.append({
        "section": "diagram",
        "text": f"Pehle diagram samjho. Ball ground se {theta_val} degree ke angle par throw hoti hai. Yeh parabolic path follow karegi.",
        "duration_ms": 6000
    })

    # Section 5: Step-by-step solution
    for i, step in enumerate(solution.steps):
        step_text = _generate_step_narration(step, i + 1)
        segments.append({
            "section": f"step_{i+1}",
            "text": step_text,
            "duration_ms": 6000
        })

    # Section 6: Final answers
    final_answers = solution.final_answers
    h_max = final_answers.get("max_height")
    t_flight = final_answers.get("time_of_flight")
    range_val = final_answers.get("range")

    h_val = h_max.value if h_max else 0
    t_val = t_flight.value if t_flight else 0
    r_val = range_val.value if range_val else 0

    segments.append({
        "section": "answers",
        "text": f"Toh humara final answer hai: Maximum height hai {h_val:.2f} meters, Time of flight hai {t_val:.2f} seconds, aur Range hai {r_val:.2f} meters.",
        "duration_ms": 8000
    })

    # Section 7: Closing
    segments.append({
        "section": "closing",
        "text": "Bahut badhiya! Aapne dekha ki kaise step by step solve karte hain. Practice karo aur physics easy lagegi.",
        "duration_ms": 5000
    })

    return segments


def _generate_step_narration(step, step_num: int) -> str:
    """Generate narration for a single solution step."""

    desc = step.description.lower()

    if "velocity components" in desc or "decompose" in desc:
        return f"Step {step_num}: Pehle velocity ko horizontal aur vertical components mein break karte hain. v naught x equals v naught cos theta, aur v naught y equals v naught sin theta."

    elif "maximum height" in desc:
        return f"Step {step_num}: Ab maximum height calculate karte hain. Jab ball sabse upar hoti hai, vertical velocity zero ho jaati hai. Formula hai H equals v naught y square divided by 2g."

    elif "time of flight" in desc:
        return f"Step {step_num}: Time of flight ke liye, ball ko upar jaane aur neeche aane mein equal time lagta hai. Formula hai T equals 2 times v naught y divided by g."

    elif "range" in desc or "horizontal" in desc:
        return f"Step {step_num}: Horizontal range ke liye, R equals v naught x into T. Ya phir direct formula use kar sakte ho: v naught square sin 2 theta divided by g."

    else:
        return f"Step {step_num}: {step.description}. Isko solve karte hain carefully."


def get_full_script_text(segments: list[dict]) -> str:
    """Combine all segments into a single text for TTS."""
    return " ... ".join(seg["text"] for seg in segments)
