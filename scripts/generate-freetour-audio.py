import asyncio
import json
import random
from pathlib import Path

import edge_tts

SOURCE_DIR = Path("src/data/freetours")
OUTPUT_ROOT = Path("public/audio/freetours")
VOICES = {"es": "es-ES-AlvaroNeural", "en": "en-US-GuyNeural"}
MAX_ATTEMPTS = 4
REQUEST_DELAY_SECONDS = 0.8


async def generate(text: str, target: Path, voice: str) -> None:
    target.parent.mkdir(parents=True, exist_ok=True)
    if target.exists() and target.stat().st_size > 1024:
        print(f"Skip existing: {target}")
        return

    target.unlink(missing_ok=True)
    for attempt in range(1, MAX_ATTEMPTS + 1):
        temporary = target.with_suffix(".tmp.mp3")
        temporary.unlink(missing_ok=True)
        try:
            print(f"Generate ({attempt}/{MAX_ATTEMPTS}): {target}")
            await edge_tts.Communicate(text, voice).save(str(temporary))
            if not temporary.exists() or temporary.stat().st_size <= 1024:
                raise RuntimeError("The generated MP3 is empty or incomplete")
            temporary.replace(target)
            await asyncio.sleep(REQUEST_DELAY_SECONDS)
            return
        except Exception as error:
            temporary.unlink(missing_ok=True)
            if attempt == MAX_ATTEMPTS:
                raise RuntimeError(f"Could not generate {target}: {error}") from error
            delay = (2 ** (attempt - 1)) + random.random()
            print(f"Retrying {target} in {delay:.1f}s: {error}")
            await asyncio.sleep(delay)


def tracks():
    for path in sorted(SOURCE_DIR.glob("*.json")):
        data = json.loads(path.read_text(encoding="utf-8"))
        tour_id = data["id"]
        for locale, voice in VOICES.items():
            introduction = data.get("introduction", {}).get(locale)
            if introduction:
                yield introduction, OUTPUT_ROOT / locale / tour_id / "introduction.mp3", voice
            for place in data.get("places", []):
                text = place.get("audioGuide", {}).get(locale)
                if text:
                    yield text, OUTPUT_ROOT / locale / tour_id / f"{place['id']}.mp3", voice


async def main() -> None:
    count = 0
    for text, target, voice in tracks():
        await generate(text, target, voice)
        count += 1
    print(f"Processed {count} freetour audio files")


if __name__ == "__main__":
    asyncio.run(main())
