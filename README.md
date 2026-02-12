# Notebook Whiteboard

AI-first physics/math whiteboard that solves and animates step-by-step solutions with handwriting-style pacing.

## Quick Start

### Backend (Python FastAPI)

```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Backend will be available at http://localhost:8000

### Frontend (Next.js)

```bash
cd frontend
npm install
npm run dev
```

Frontend will be available at http://localhost:3000

## Features

- **Problem Input**: Enter physics problems in natural language
- **Step-by-Step Solution**: Parses, solves, and verifies projectile motion problems
- **Animated Whiteboard**: Pixi.js canvas with handwriting-style text animation
- **Playback Controls**: Play, pause, stop with speed control (0.5x - 3x)
- **Verification**: Automatic unit and calculation verification

## Demo Problem

> "A ball is thrown with initial velocity 20 m/s at angle 45 degrees above horizontal. Find the maximum height, time of flight, and horizontal range. Assume g = 10 m/s²."

## API

### POST /api/solve

Request:
```json
{
  "text": "A ball is thrown with initial velocity 20 m/s at 45 degrees...",
  "topic": "projectile"
}
```

Response includes:
- `parsed`: Extracted known values and unknowns
- `solution`: Step-by-step solution with equations
- `timeline`: Render commands for animation

## Tech Stack

- **Frontend**: Next.js 14, TypeScript, Pixi.js
- **Backend**: Python FastAPI, Pydantic
- **Rendering**: WebGL via Pixi.js
