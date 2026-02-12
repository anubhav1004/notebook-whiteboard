"""Narrator service to generate render timeline for animations."""
import math
from ..models.problem import (
    ParsedProblem, SolveResult, RenderTimeline, RenderCommand
)


def generate_timeline(
    parsed: ParsedProblem,
    solution: SolveResult
) -> RenderTimeline:
    """Generate a render timeline for animating the solution on the whiteboard."""
    commands: list[RenderCommand] = []
    current_time = 0

    # Character write speed (ms per character)
    CHAR_SPEED = 50
    # Pause between sections
    SECTION_PAUSE = 500
    # Drawing speed
    DRAW_SPEED = 1000

    y_position = 50

    # === Section: Problem Statement ===
    commands.append(RenderCommand(
        type="write_text",
        start_ms=current_time,
        duration_ms=len("Problem:") * CHAR_SPEED,
        params={
            "text": "Problem:",
            "x": 50,
            "y": y_position,
            "style": "heading",
            "color": "#1a1a2e"
        }
    ))
    current_time += len("Problem:") * CHAR_SPEED
    y_position += 40

    problem_text = parsed.problem_text[:100] + "..." if len(parsed.problem_text) > 100 else parsed.problem_text
    commands.append(RenderCommand(
        type="write_text",
        start_ms=current_time,
        duration_ms=len(problem_text) * CHAR_SPEED,
        params={
            "text": problem_text,
            "x": 50,
            "y": y_position,
            "style": "body",
            "color": "#333333",
            "maxWidth": 500
        }
    ))
    current_time += len(problem_text) * CHAR_SPEED + SECTION_PAUSE
    y_position += 60

    # === Section: Given Values ===
    commands.append(RenderCommand(
        type="write_text",
        start_ms=current_time,
        duration_ms=len("Given:") * CHAR_SPEED,
        params={
            "text": "Given:",
            "x": 50,
            "y": y_position,
            "style": "heading",
            "color": "#16213e"
        }
    ))
    current_time += len("Given:") * CHAR_SPEED
    y_position += 35

    for key, known in parsed.knowns.items():
        given_text = f"{known.symbol} = {known.value} {known.unit}"
        commands.append(RenderCommand(
            type="write_text",
            start_ms=current_time,
            duration_ms=len(given_text) * CHAR_SPEED,
            params={
                "text": given_text,
                "x": 70,
                "y": y_position,
                "style": "equation",
                "color": "#0f3460"
            }
        ))
        current_time += len(given_text) * CHAR_SPEED + 100
        y_position += 30

    current_time += SECTION_PAUSE
    y_position += 20

    # === Section: Find ===
    commands.append(RenderCommand(
        type="write_text",
        start_ms=current_time,
        duration_ms=len("Find:") * CHAR_SPEED,
        params={
            "text": "Find:",
            "x": 50,
            "y": y_position,
            "style": "heading",
            "color": "#16213e"
        }
    ))
    current_time += len("Find:") * CHAR_SPEED
    y_position += 35

    unknown_symbols = {
        "max_height": "H_max",
        "time_of_flight": "T",
        "range": "R"
    }
    find_text = ", ".join(unknown_symbols.get(u, u) for u in parsed.unknowns)
    commands.append(RenderCommand(
        type="write_text",
        start_ms=current_time,
        duration_ms=len(find_text) * CHAR_SPEED,
        params={
            "text": find_text,
            "x": 70,
            "y": y_position,
            "style": "equation",
            "color": "#0f3460"
        }
    ))
    current_time += len(find_text) * CHAR_SPEED + SECTION_PAUSE
    y_position += 50

    # === Section: Diagram ===
    commands.append(RenderCommand(
        type="write_text",
        start_ms=current_time,
        duration_ms=len("Diagram:") * CHAR_SPEED,
        params={
            "text": "Diagram:",
            "x": 50,
            "y": y_position,
            "style": "heading",
            "color": "#16213e"
        }
    ))
    current_time += len("Diagram:") * CHAR_SPEED + 200
    y_position += 40

    diagram_x = 100
    diagram_y = y_position + 100

    # Draw ground line
    commands.append(RenderCommand(
        type="draw_line",
        start_ms=current_time,
        duration_ms=DRAW_SPEED,
        params={
            "x1": diagram_x - 20,
            "y1": diagram_y,
            "x2": diagram_x + 350,
            "y2": diagram_y,
            "color": "#333333",
            "lineWidth": 2
        }
    ))
    current_time += DRAW_SPEED

    # Draw y-axis
    commands.append(RenderCommand(
        type="draw_line",
        start_ms=current_time,
        duration_ms=DRAW_SPEED // 2,
        params={
            "x1": diagram_x,
            "y1": diagram_y,
            "x2": diagram_x,
            "y2": diagram_y - 150,
            "color": "#333333",
            "lineWidth": 2
        }
    ))
    current_time += DRAW_SPEED // 2

    # Draw initial velocity vector
    v0 = parsed.knowns["v0"].value
    theta_deg = parsed.knowns["theta"].value
    theta_rad = math.radians(theta_deg)

    vector_scale = 3
    vx_draw = v0 * math.cos(theta_rad) * vector_scale
    vy_draw = v0 * math.sin(theta_rad) * vector_scale

    commands.append(RenderCommand(
        type="draw_vector",
        start_ms=current_time,
        duration_ms=DRAW_SPEED,
        params={
            "x1": diagram_x,
            "y1": diagram_y,
            "x2": diagram_x + vx_draw,
            "y2": diagram_y - vy_draw,
            "color": "#e94560",
            "lineWidth": 3,
            "label": "v₀"
        }
    ))
    current_time += DRAW_SPEED

    # Draw trajectory arc
    commands.append(RenderCommand(
        type="draw_arc",
        start_ms=current_time,
        duration_ms=DRAW_SPEED * 2,
        params={
            "startX": diagram_x,
            "startY": diagram_y,
            "v0": v0,
            "angle": theta_deg,
            "g": parsed.knowns["g"].value,
            "color": "#533483",
            "lineWidth": 2,
            "scale": 3
        }
    ))
    current_time += DRAW_SPEED * 2 + SECTION_PAUSE

    y_position += 180

    # === Section: Solution Steps ===
    commands.append(RenderCommand(
        type="write_text",
        start_ms=current_time,
        duration_ms=len("Solution:") * CHAR_SPEED,
        params={
            "text": "Solution:",
            "x": 50,
            "y": y_position,
            "style": "heading",
            "color": "#16213e"
        }
    ))
    current_time += len("Solution:") * CHAR_SPEED
    y_position += 40

    for step in solution.steps:
        # Step description
        step_header = f"Step {step.step_number}: {step.description}"
        commands.append(RenderCommand(
            type="write_text",
            start_ms=current_time,
            duration_ms=len(step_header) * CHAR_SPEED,
            params={
                "text": step_header,
                "x": 50,
                "y": y_position,
                "style": "step_header",
                "color": "#1a1a2e"
            }
        ))
        current_time += len(step_header) * CHAR_SPEED
        y_position += 30

        # Equation
        commands.append(RenderCommand(
            type="write_text",
            start_ms=current_time,
            duration_ms=len(step.equation) * CHAR_SPEED,
            params={
                "text": step.equation,
                "x": 70,
                "y": y_position,
                "style": "equation",
                "color": "#0f3460"
            }
        ))
        current_time += len(step.equation) * CHAR_SPEED
        y_position += 25

        # Substitution
        commands.append(RenderCommand(
            type="write_text",
            start_ms=current_time,
            duration_ms=len(step.substitution) * CHAR_SPEED,
            params={
                "text": step.substitution,
                "x": 70,
                "y": y_position,
                "style": "substitution",
                "color": "#555555"
            }
        ))
        current_time += len(step.substitution) * CHAR_SPEED
        y_position += 25

        # Result
        commands.append(RenderCommand(
            type="write_text",
            start_ms=current_time,
            duration_ms=len(step.result) * CHAR_SPEED,
            params={
                "text": step.result,
                "x": 70,
                "y": y_position,
                "style": "result",
                "color": "#e94560"
            }
        ))
        current_time += len(step.result) * CHAR_SPEED + SECTION_PAUSE
        y_position += 40

    # === Section: Final Answers ===
    y_position += 20
    commands.append(RenderCommand(
        type="write_text",
        start_ms=current_time,
        duration_ms=len("Final Answers:") * CHAR_SPEED,
        params={
            "text": "Final Answers:",
            "x": 50,
            "y": y_position,
            "style": "heading",
            "color": "#16213e"
        }
    ))
    current_time += len("Final Answers:") * CHAR_SPEED
    y_position += 35

    # Draw box around answers
    box_start_y = y_position - 5
    for key, answer in solution.final_answers.items():
        commands.append(RenderCommand(
            type="write_text",
            start_ms=current_time,
            duration_ms=len(answer.formatted) * CHAR_SPEED,
            params={
                "text": answer.formatted,
                "x": 70,
                "y": y_position,
                "style": "answer",
                "color": "#16a085"
            }
        ))
        current_time += len(answer.formatted) * CHAR_SPEED + 200
        y_position += 30

    # Draw box around answers
    commands.append(RenderCommand(
        type="draw_line",
        start_ms=current_time,
        duration_ms=500,
        params={
            "x1": 60,
            "y1": box_start_y,
            "x2": 250,
            "y2": box_start_y,
            "color": "#16a085",
            "lineWidth": 2
        }
    ))
    commands.append(RenderCommand(
        type="draw_line",
        start_ms=current_time,
        duration_ms=500,
        params={
            "x1": 60,
            "y1": y_position,
            "x2": 250,
            "y2": y_position,
            "color": "#16a085",
            "lineWidth": 2
        }
    ))
    commands.append(RenderCommand(
        type="draw_line",
        start_ms=current_time,
        duration_ms=500,
        params={
            "x1": 60,
            "y1": box_start_y,
            "x2": 60,
            "y2": y_position,
            "color": "#16a085",
            "lineWidth": 2
        }
    ))
    commands.append(RenderCommand(
        type="draw_line",
        start_ms=current_time,
        duration_ms=500,
        params={
            "x1": 250,
            "y1": box_start_y,
            "x2": 250,
            "y2": y_position,
            "color": "#16a085",
            "lineWidth": 2
        }
    ))
    current_time += 500

    return RenderTimeline(
        commands=commands,
        total_duration_ms=current_time
    )


def generate_narration_synced_timeline(
    parsed: ParsedProblem,
    solution: SolveResult,
    narration_segments: list[dict]
) -> RenderTimeline:
    """
    Generate a render timeline that syncs with narration audio segments.
    Each section's timing is based on the corresponding narration segment duration.
    """
    commands: list[RenderCommand] = []
    current_time = 0
    y_position = 50

    # Build a map of section -> duration from narration
    segment_durations = {}
    for seg in narration_segments:
        segment_durations[seg["section"]] = seg.get("duration_ms", 5000)

    # Get durations for each section
    intro_duration = segment_durations.get("intro", 5000)
    given_duration = segment_durations.get("given", 7000)
    find_duration = segment_durations.get("find", 5000)
    diagram_duration = segment_durations.get("diagram", 6000)
    answers_duration = segment_durations.get("answers", 8000)
    closing_duration = segment_durations.get("closing", 5000)

    # Get step durations
    step_durations = []
    for i in range(1, 10):
        key = f"step_{i}"
        if key in segment_durations:
            step_durations.append(segment_durations[key])

    # === Section: Intro (Problem Statement) ===
    section_end = current_time + intro_duration
    char_time = intro_duration // 2  # First half for writing

    commands.append(RenderCommand(
        type="write_text",
        start_ms=current_time,
        duration_ms=min(400, char_time // 4),
        params={
            "text": "Problem:",
            "x": 50,
            "y": y_position,
            "style": "heading",
            "color": "#1a1a2e",
            "section": "intro"
        }
    ))
    y_position += 40

    problem_text = parsed.problem_text[:100] + "..." if len(parsed.problem_text) > 100 else parsed.problem_text
    commands.append(RenderCommand(
        type="write_text",
        start_ms=current_time + 500,
        duration_ms=char_time,
        params={
            "text": problem_text,
            "x": 50,
            "y": y_position,
            "style": "body",
            "color": "#333333",
            "maxWidth": 500,
            "section": "intro"
        }
    ))
    current_time = section_end
    y_position += 70

    # === Section: Given Values ===
    section_end = current_time + given_duration

    commands.append(RenderCommand(
        type="write_text",
        start_ms=current_time,
        duration_ms=300,
        params={
            "text": "Given:",
            "x": 50,
            "y": y_position,
            "style": "heading",
            "color": "#16213e",
            "section": "given"
        }
    ))
    y_position += 35

    known_count = len(parsed.knowns)
    time_per_known = (given_duration - 500) // max(known_count, 1)
    offset = 400

    for key, known in parsed.knowns.items():
        given_text = f"{known.symbol} = {known.value} {known.unit}"
        commands.append(RenderCommand(
            type="write_text",
            start_ms=current_time + offset,
            duration_ms=time_per_known - 200,
            params={
                "text": given_text,
                "x": 70,
                "y": y_position,
                "style": "equation",
                "color": "#0f3460",
                "section": "given"
            }
        ))
        offset += time_per_known
        y_position += 30

    current_time = section_end
    y_position += 20

    # === Section: Find ===
    section_end = current_time + find_duration

    commands.append(RenderCommand(
        type="write_text",
        start_ms=current_time,
        duration_ms=300,
        params={
            "text": "Find:",
            "x": 50,
            "y": y_position,
            "style": "heading",
            "color": "#16213e",
            "section": "find"
        }
    ))
    y_position += 35

    unknown_symbols = {
        "max_height": "H_max",
        "time_of_flight": "T",
        "range": "R"
    }
    find_text = ", ".join(unknown_symbols.get(u, u) for u in parsed.unknowns)
    commands.append(RenderCommand(
        type="write_text",
        start_ms=current_time + 400,
        duration_ms=find_duration - 600,
        params={
            "text": find_text,
            "x": 70,
            "y": y_position,
            "style": "equation",
            "color": "#0f3460",
            "section": "find"
        }
    ))
    current_time = section_end
    y_position += 50

    # === Section: Diagram ===
    section_end = current_time + diagram_duration

    commands.append(RenderCommand(
        type="write_text",
        start_ms=current_time,
        duration_ms=400,
        params={
            "text": "Diagram:",
            "x": 50,
            "y": y_position,
            "style": "heading",
            "color": "#16213e",
            "section": "diagram"
        }
    ))
    y_position += 40

    diagram_x = 100
    diagram_y = y_position + 100
    draw_time = (diagram_duration - 500) // 4

    # Ground line
    commands.append(RenderCommand(
        type="draw_line",
        start_ms=current_time + 500,
        duration_ms=draw_time,
        params={
            "x1": diagram_x - 20,
            "y1": diagram_y,
            "x2": diagram_x + 350,
            "y2": diagram_y,
            "color": "#333333",
            "lineWidth": 2,
            "section": "diagram"
        }
    ))

    # Y-axis
    commands.append(RenderCommand(
        type="draw_line",
        start_ms=current_time + 500 + draw_time,
        duration_ms=draw_time // 2,
        params={
            "x1": diagram_x,
            "y1": diagram_y,
            "x2": diagram_x,
            "y2": diagram_y - 150,
            "color": "#333333",
            "lineWidth": 2,
            "section": "diagram"
        }
    ))

    # Velocity vector
    v0 = parsed.knowns["v0"].value
    theta_deg = parsed.knowns["theta"].value
    theta_rad = math.radians(theta_deg)
    vector_scale = 3
    vx_draw = v0 * math.cos(theta_rad) * vector_scale
    vy_draw = v0 * math.sin(theta_rad) * vector_scale

    commands.append(RenderCommand(
        type="draw_vector",
        start_ms=current_time + 500 + draw_time + draw_time // 2,
        duration_ms=draw_time,
        params={
            "x1": diagram_x,
            "y1": diagram_y,
            "x2": diagram_x + vx_draw,
            "y2": diagram_y - vy_draw,
            "color": "#e94560",
            "lineWidth": 3,
            "label": "v₀",
            "section": "diagram"
        }
    ))

    # Trajectory arc
    commands.append(RenderCommand(
        type="draw_arc",
        start_ms=current_time + 500 + draw_time * 2 + draw_time // 2,
        duration_ms=draw_time * 2,
        params={
            "startX": diagram_x,
            "startY": diagram_y,
            "v0": v0,
            "angle": theta_deg,
            "g": parsed.knowns["g"].value,
            "color": "#533483",
            "lineWidth": 2,
            "scale": 3,
            "section": "diagram"
        }
    ))

    current_time = section_end
    y_position += 180

    # === Section: Solution Steps ===
    commands.append(RenderCommand(
        type="write_text",
        start_ms=current_time,
        duration_ms=500,
        params={
            "text": "Solution:",
            "x": 50,
            "y": y_position,
            "style": "heading",
            "color": "#16213e",
            "section": "solution"
        }
    ))
    current_time += 600
    y_position += 40

    for i, step in enumerate(solution.steps):
        step_duration = step_durations[i] if i < len(step_durations) else 6000
        section_end = current_time + step_duration

        # Divide step duration into 4 parts
        part_time = step_duration // 4

        # Step header
        step_header = f"Step {step.step_number}: {step.description}"
        commands.append(RenderCommand(
            type="write_text",
            start_ms=current_time,
            duration_ms=part_time,
            params={
                "text": step_header,
                "x": 50,
                "y": y_position,
                "style": "step_header",
                "color": "#1a1a2e",
                "section": f"step_{i+1}"
            }
        ))
        y_position += 30

        # Equation
        commands.append(RenderCommand(
            type="write_text",
            start_ms=current_time + part_time,
            duration_ms=part_time,
            params={
                "text": step.equation,
                "x": 70,
                "y": y_position,
                "style": "equation",
                "color": "#0f3460",
                "section": f"step_{i+1}"
            }
        ))
        y_position += 25

        # Substitution
        commands.append(RenderCommand(
            type="write_text",
            start_ms=current_time + part_time * 2,
            duration_ms=part_time,
            params={
                "text": step.substitution,
                "x": 70,
                "y": y_position,
                "style": "substitution",
                "color": "#555555",
                "section": f"step_{i+1}"
            }
        ))
        y_position += 25

        # Result
        commands.append(RenderCommand(
            type="write_text",
            start_ms=current_time + part_time * 3,
            duration_ms=part_time,
            params={
                "text": step.result,
                "x": 70,
                "y": y_position,
                "style": "result",
                "color": "#e94560",
                "section": f"step_{i+1}"
            }
        ))
        y_position += 40

        current_time = section_end

    # === Section: Final Answers ===
    section_end = current_time + answers_duration

    y_position += 20
    commands.append(RenderCommand(
        type="write_text",
        start_ms=current_time,
        duration_ms=500,
        params={
            "text": "Final Answers:",
            "x": 50,
            "y": y_position,
            "style": "heading",
            "color": "#16213e",
            "section": "answers"
        }
    ))
    y_position += 35

    box_start_y = y_position - 5
    answer_count = len(solution.final_answers)
    time_per_answer = (answers_duration - 1500) // max(answer_count, 1)
    offset = 600

    for key, answer in solution.final_answers.items():
        commands.append(RenderCommand(
            type="write_text",
            start_ms=current_time + offset,
            duration_ms=time_per_answer - 200,
            params={
                "text": answer.formatted,
                "x": 70,
                "y": y_position,
                "style": "answer",
                "color": "#16a085",
                "section": "answers"
            }
        ))
        offset += time_per_answer
        y_position += 30

    # Box around answers
    box_time = current_time + answers_duration - 500
    for params in [
        {"x1": 60, "y1": box_start_y, "x2": 250, "y2": box_start_y},
        {"x1": 60, "y1": y_position, "x2": 250, "y2": y_position},
        {"x1": 60, "y1": box_start_y, "x2": 60, "y2": y_position},
        {"x1": 250, "y1": box_start_y, "x2": 250, "y2": y_position},
    ]:
        commands.append(RenderCommand(
            type="draw_line",
            start_ms=box_time,
            duration_ms=400,
            params={**params, "color": "#16a085", "lineWidth": 2, "section": "answers"}
        ))

    current_time = section_end

    # === Section: Closing ===
    # Just add a visual completion marker
    y_position += 40
    commands.append(RenderCommand(
        type="write_text",
        start_ms=current_time,
        duration_ms=closing_duration - 500,
        params={
            "text": "✓ Solution Complete!",
            "x": 50,
            "y": y_position,
            "style": "answer",
            "color": "#16a085",
            "section": "closing"
        }
    ))
    current_time += closing_duration

    return RenderTimeline(
        commands=commands,
        total_duration_ms=current_time
    )
