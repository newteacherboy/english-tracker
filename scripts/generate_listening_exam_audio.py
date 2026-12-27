"""
Generate multi-speaker neural English MP3 audio files for all 64 DijiMedu listening exams.
Uses free Edge Neural TTS + imageio_ffmpeg. Resumable: skips already-generated valid MP3s.
Output: ingilizce/exam-listening-audio/<id>.mp3 (40kbps mono speech MP3)
"""
import asyncio
import json
import shutil
import subprocess
import tempfile
from pathlib import Path

import edge_tts
import imageio_ffmpeg

ROOT = Path(__file__).resolve().parent.parent
DATA_MJS = ROOT / "ingilizce" / "exam-listening-data.mjs"
OUT_DIR = ROOT / "ingilizce" / "exam-listening-audio"
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
CONCURRENCY = 3


def clean_tts(text: str) -> str:
    return (
        text.replace("\u2019", "'")
        .replace("\u2018", "'")
        .replace("\u201c", '"')
        .replace("\u201d", '"')
        .replace("\u2014", ", ")
        .replace("\u2013", " ")
        .strip()
    )


def load_exams():
    code = (
        f"import {{LISTENING_EXAMS}} from 'file:///{DATA_MJS.as_posix()}';"
        "console.log(JSON.stringify(LISTENING_EXAMS));"
    )
    res = subprocess.run(["node", "--input-type=module", "-e", code], capture_output=True, text=True, encoding="utf-8", check=True)
    return json.loads(res.stdout)


async def synth_line(text: str, voice: str, rate: str, out_mp3: Path):
    cleaned = clean_tts(text)
    voices_to_try = [voice, "en-GB-SoniaNeural" if "Sonia" not in voice else "en-US-AriaNeural"]
    for attempt in range(5):
        v = voices_to_try[0] if attempt < 3 else voices_to_try[1]
        try:
            comm = edge_tts.Communicate(text=cleaned, voice=v, rate=rate)
            await comm.save(str(out_mp3))
            if out_mp3.exists() and out_mp3.stat().st_size > 200:
                return
        except Exception:
            if attempt == 4:
                raise
            await asyncio.sleep(1.5 + attempt * 1.2)


def make_silence(seconds: float, out_wav: Path):
    subprocess.run(
        [FFMPEG, "-y", "-f", "lavfi", "-i", "anullsrc=r=24000:cl=mono", "-t", str(seconds), "-c:a", "pcm_s16le", str(out_wav)],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True,
    )


def to_wav(in_mp3: Path, out_wav: Path):
    subprocess.run(
        [FFMPEG, "-y", "-i", str(in_mp3), "-ar", "24000", "-ac", "1", "-c:a", "pcm_s16le", str(out_wav)],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True,
    )


async def build_exam(exam: dict, sem: asyncio.Semaphore):
    out_file = OUT_DIR / f"{exam['id']}.mp3"
    if out_file.exists() and out_file.stat().st_size > 12000:
        return exam["id"], "cached"

    async with sem:
        tmp = Path(tempfile.mkdtemp(prefix=f"dm_listen_{exam['id']}_"))
        try:
            rate = exam.get("speed", "+0%")
            if rate == "0%":
                rate = "+0%"
            intro_text = f"Grade {exam['grade']}, Listening Exam, Set {exam['setNo']}. {exam['title']}. Listen carefully."
            parts = []

            intro_mp3 = tmp / "00_intro.mp3"
            intro_wav = tmp / "00_intro.wav"
            await synth_line(intro_text, "en-GB-SoniaNeural", "-4%", intro_mp3)
            to_wav(intro_mp3, intro_wav)
            parts.append(intro_wav)

            gap_long = tmp / "gap_long.wav"
            gap_turn = tmp / "gap_turn.wav"
            make_silence(0.85, gap_long)
            make_silence(0.45, gap_turn)
            parts.append(gap_long)

            for idx, turn in enumerate(exam["script"], 1):
                line_mp3 = tmp / f"{idx:02d}.mp3"
                line_wav = tmp / f"{idx:02d}.wav"
                await synth_line(turn["text"], turn["voice"], rate, line_mp3)
                to_wav(line_mp3, line_wav)
                parts.append(line_wav)
                if idx < len(exam["script"]):
                    parts.append(gap_turn)

            concat_txt = tmp / "concat.txt"
            concat_txt.write_text(
                "\n".join(f"file '{p.as_posix()}'" for p in parts),
                encoding="utf-8",
            )
            subprocess.run(
                [FFMPEG, "-y", "-f", "concat", "-safe", "0", "-i", str(concat_txt),
                 "-ar", "24000", "-ac", "1", "-b:a", "40k", "-codec:a", "libmp3lame", str(out_file)],
                stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True,
            )
            return exam["id"], f"{out_file.stat().st_size // 1024}KB"
        finally:
            shutil.rmtree(tmp, ignore_errors=True)


async def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    exams = load_exams()
    print(f"Generating neural audio for {len(exams)} listening exams...")
    sem = asyncio.Semaphore(CONCURRENCY)
    done = 0
    for coro in asyncio.as_completed([build_exam(e, sem) for e in exams]):
        eid, status = await coro
        done += 1
        if done % 8 == 0 or done == len(exams):
            print(f"[{done}/{len(exams)}] latest={eid} ({status})", flush=True)
    print("ALL AUDIO GENERATED.")


if __name__ == "__main__":
    asyncio.run(main())
