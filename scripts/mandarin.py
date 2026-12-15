"""Generate optional, local Mandarin MP3s. See docs/AUDIO.md for prerequisites."""
import argparse
import json
import re
import tempfile
import unicodedata
from urllib.request import urlopen
from pathlib import Path

import lameenc
import numpy as np
import sherpa_onnx as sherpa

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public/audio/zh-v1"
RATE = 24000
WORDS_URL = ("https://raw.githubusercontent.com/cjhoward/cedict-tts/"
             "0155512096a645dd0cfbd88f8d135648c7beb286/female/")
LOCAL_WORDS = {"对不起", "入职", "排班表", "位置", "不合格", "尺寸", "逻辑"}


def read(name):
    return json.loads((ROOT / f"content/{name}.json").read_text(encoding="utf8"))


def clip_id(text):
    # Keep in sync with mandarinClip in src/features/lesson/mandarin.ts
    key = 2166136261
    for char in unicodedata.normalize("NFC", text.strip()):
        key = ((key ^ ord(char)) * 16777619) & 0xFFFFFFFF
    return key


def word_clip(reading):
    slug = reading.lower().replace(" ", "").replace("u:", "v")
    if slug == "nar3":
        slug = "na3er5"
    if not re.fullmatch(r"(?:[a-z]+[1-5])+", slug):
        raise ValueError(reading)
    with urlopen(WORDS_URL + slug + ".mp3", timeout=20) as response:
        data = response.read()
    if len(data) < 450 or not data.startswith((b"ID3", b"\xff")):
        raise ValueError("Invalid MP3 for " + slug)
    return data


def texts(lessons):
    for lesson in lessons:
        for word in lesson["words"]:
            yield word["simplified"], "word"
    for lesson in lessons:
        for example in lesson["examples"]:
            yield example["text"], "line"
    for example in read("usage"):
        yield example["text"], "line"
    yield "请再说一遍，好吗？", "line"
    for article in read("academic").values():
        yield article["text"], "line"
    for lesson in lessons:
        yield " ".join(e["text"] for e in lesson["examples"][:4]), "dialogue"


def lexicon(model, lessons, dest):
    # Keep the model's initial and final for each reading. Supply missing
    # compounds and use the lesson's tones, including unstressed syllables.
    entries = {}
    for row in (model / "lexicon-zh.txt").read_text(encoding="utf8").splitlines():
        key, phones = row.split(" ", 1)
        entries[key] = phones
    for lesson in lessons:
        for word in lesson["words"]:
            text = word["simplified"]
            tones = [int(n) for n in re.findall("[1-5]", word["pinyinNumbered"])]
            for i in range(len(tones) - 1):
                if tones[i:i+2] == [3, 3]:
                    tones[i] = 2
            phones = entries[text] if text in entries else " ".join(entries[c] for c in text)
            if len(tones) != len(re.findall("[1-5]", phones)):
                raise ValueError(text)
            seq = iter(tones)
            entries[text] = re.sub("[1-5]", lambda _: str(next(seq)), phones)
    dest.write_text("".join(f"{k} {v}\n" for k, v in entries.items()), encoding="utf8")


def encode(samples):
    peak = np.max(np.abs(samples))
    if not np.isfinite(peak) or peak < 0.02 or len(samples) < RATE * 0.22:
        raise ValueError("Empty or truncated output")
    samples = np.pad(samples * (0.79 / peak), (1200, 3000))
    enc = lameenc.Encoder()
    enc.set_channels(1)
    enc.set_bit_rate(80)
    enc.set_in_sample_rate(RATE)
    enc.set_quality(2)
    return enc.encode((samples * 32767).astype("<i2").tobytes()) + enc.flush()


def main():
    args = argparse.ArgumentParser()
    args.add_argument("model", type=Path)
    args.add_argument("--group", choices=["word", "line", "dialogue"])
    args.add_argument("--replace", action="store_true")
    args.add_argument("--pcm", type=Path, help="Optional scratch directory for raw dialogue lines")
    args.add_argument("--fetch-words", action="store_true",
                      help="Allow fetching missing CC0 word clips at the pinned revision")
    opt = args.parse_args()
    lessons = read("lessons")
    readings = {w["simplified"]: w["pinyinNumbered"] for lesson in lessons
                for w in lesson["words"]}
    corpus = dict(texts(lessons))
    ids = {clip_id(t) for t in corpus}
    if len(ids) != len(corpus):
        raise ValueError("Duplicate clip identifier")
    OUT.mkdir(parents=True, exist_ok=True)
    index = ROOT / "content/mandarin.json"
    d = opt.model
    if opt.pcm:
        opt.pcm.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as temp:
        dictionary = Path(temp) / "zh.txt"
        lexicon(d, lessons, dictionary)
        model = sherpa.OfflineTtsKokoroModelConfig(
            model=str(d / "model.onnx"), voices=str(d / "voices.bin"),
            tokens=str(d / "tokens.txt"), lexicon=str(dictionary),
            data_dir=str(d / "espeak-ng-data"),
        )
        tts = sherpa.OfflineTts(sherpa.OfflineTtsConfig(
            model=sherpa.OfflineTtsModelConfig(kokoro=model, num_threads=2)))
        for text, kind in corpus.items():
            dest = OUT / f"{clip_id(text)}.mp3"
            if (opt.group and kind != opt.group) or (dest.exists() and not opt.replace):
                continue
            if opt.pcm and kind == "dialogue":
                lines = [opt.pcm / f"{clip_id(t)}.npy" for t in text.split(" ")]
                if all(line.exists() for line in lines):
                    chunks = [np.concatenate([np.load(line), np.zeros(RATE // 4)])
                              for line in lines]
                    dest.write_bytes(encode(np.concatenate(chunks)))
                    continue
            if kind == "word":
                if text not in LOCAL_WORDS:
                    if not opt.fetch_words:
                        raise ValueError("Use --fetch-words to get " + text)
                    dest.write_bytes(word_clip(readings[text]))
                    continue
                prompt = text + "。"
                voice, speed = (8, 0.86) if text in ("尺寸", "排班表") else (3, 1.0)
            else:
                prompt = text
                voice, speed = 8, 1.0
            generated = tts.generate(prompt, sid=voice, speed=speed)
            if generated.sample_rate != RATE:
                raise ValueError("Unexpected sample rate")
            data = np.array(generated.samples)
            if opt.pcm and kind == "line":
                np.save(opt.pcm / f"{dest.stem}.npy", data)
            print(dest.stem, kind, text, round(len(data)/RATE, 2), flush=True)
            dest.write_bytes(encode(data))
    if all((OUT / f"{key}.mp3").is_file() for key in ids):
        index.write_text(json.dumps(sorted(ids), indent=2) + "\n", encoding="utf8")


if __name__ == "__main__":
    main()
