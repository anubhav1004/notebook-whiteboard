"""
Text-to-Speech service using Sarvam AI API.
Generates Hindi/Hinglish audio from text.
"""

import httpx
import base64
from typing import Optional


SARVAM_API_URL = "https://api.sarvam.ai/text-to-speech"

# V3 speakers: Shubh (default), Aditya, Ritu, Priya, Neha, Rahul, Pooja, Rohan,
# Simran, Kavya, Amit, Dev, Ishita, Shreya, Ratan, Varun, Manan, Sumit, Roopa,
# Kabir, Aayan, Ashutosh, Advait, Amelia, Sophia, Anand, Tanya, Tarun, Sunny,
# Mani, Gokul, Vijay, Shruti, Suhani, Mohit, Kavitha, Rehan, Soham, Rupali
DEFAULT_SPEAKER_V3 = "priya"  # lowercase required


async def generate_speech(
    text: str,
    api_key: str,
    speaker: str = DEFAULT_SPEAKER_V3,
    pace: float = 1.0,
    language: str = "hi-IN",
    sample_rate: int = 24000
) -> Optional[bytes]:
    """
    Generate speech audio from text using Sarvam AI TTS.

    Args:
        text: The text to convert to speech (max 2500 chars)
        api_key: Sarvam AI API key
        speaker: Voice to use (Priya, Shubh, Neha, etc. for v3)
        pace: Speech rate (0.5 to 2.0 for v3)
        language: Language code (hi-IN for Hindi)
        sample_rate: Audio sample rate

    Returns:
        Audio bytes (WAV format) or None if failed
    """
    # Truncate text if too long
    if len(text) > 2500:
        text = text[:2500]

    headers = {
        "Content-Type": "application/json",
        "api-subscription-key": api_key
    }

    payload = {
        "inputs": [text],
        "target_language_code": language,
        "model": "bulbul:v3",
        "speaker": speaker,
        "pace": pace,
        "speech_sample_rate": sample_rate,
        "enable_preprocessing": True
    }

    try:
        async with httpx.AsyncClient(timeout=60.0) as client:
            response = await client.post(
                SARVAM_API_URL,
                headers=headers,
                json=payload
            )

            if response.status_code == 200:
                data = response.json()
                # Response contains base64-encoded audio in 'audios' array
                if "audios" in data and len(data["audios"]) > 0:
                    audio_base64 = data["audios"][0]
                    return base64.b64decode(audio_base64)
            else:
                print(f"TTS API error: {response.status_code} - {response.text}")
                return None

    except Exception as e:
        print(f"TTS request failed: {e}")
        return None


async def generate_speech_segments(
    segments: list[dict],
    api_key: str,
    speaker: str = DEFAULT_SPEAKER_V3,
    pace: float = 0.95
) -> list[dict]:
    """
    Generate speech for multiple text segments.

    Args:
        segments: List of dicts with 'text' and 'section' keys
        api_key: Sarvam AI API key
        speaker: Voice to use (Priya, Shubh, Neha, etc. for v3)
        pace: Speech rate

    Returns:
        List of segments with added 'audio_base64' key
    """
    results = []

    for segment in segments:
        text = segment.get("text", "")
        if not text:
            continue

        headers = {
            "Content-Type": "application/json",
            "api-subscription-key": api_key
        }

        payload = {
            "inputs": [text],
            "target_language_code": "hi-IN",
            "model": "bulbul:v3",
            "speaker": speaker,
            "pace": pace,
            "speech_sample_rate": 24000,
            "enable_preprocessing": True
        }

        try:
            async with httpx.AsyncClient(timeout=60.0) as client:
                response = await client.post(
                    SARVAM_API_URL,
                    headers=headers,
                    json=payload
                )

                if response.status_code == 200:
                    data = response.json()
                    if "audios" in data and len(data["audios"]) > 0:
                        results.append({
                            **segment,
                            "audio_base64": data["audios"][0]
                        })
                    else:
                        results.append({**segment, "audio_base64": None})
                else:
                    print(f"TTS error for segment {segment.get('section')}: {response.status_code}")
                    results.append({**segment, "audio_base64": None})

        except Exception as e:
            print(f"TTS request failed for segment {segment.get('section')}: {e}")
            results.append({**segment, "audio_base64": None})

    return results
