import os
import wave
import numpy as np

SR = 24000
OUT = "/workspace/assets/audio"
os.makedirs(OUT, exist_ok=True)


def save_wav(filename, samples):
    samples = np.clip(samples, -1.0, 1.0)
    data = (samples * 32767.0).astype(np.int16)
    path = os.path.join(OUT, filename)
    with wave.open(path, "w") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(data.tobytes())
    print("Wrote", path)


def gen_click():
    t = np.linspace(0, 0.06, int(SR * 0.06), False)
    env = np.exp(-t * 85)
    sig = 0.55 * np.sin(2 * np.pi * 1180 * t) + 0.35 * np.sin(2 * np.pi * 2360 * t)
    save_wav("sfx_click.wav", sig * env * 0.5)


def gen_rotate():
    t = np.linspace(0, 0.11, int(SR * 0.11), False)
    freq = np.linspace(420, 680, len(t))
    phase = 2 * np.pi * np.cumsum(freq) / SR
    env = np.sin(np.pi * t / 0.11) * np.exp(-t * 14)
    sig = 0.5 * np.sin(phase) + 0.25 * np.sin(2 * phase)
    save_wav("sfx_rotate.wav", sig * env * 0.45)


def gen_slice():
    t = np.linspace(0, 0.45, int(SR * 0.45), False)
    freq = np.linspace(320, 1480, len(t))
    phase = 2 * np.pi * np.cumsum(freq) / SR
    env = np.minimum(t / 0.04, 1.0) * np.exp(-np.maximum(t - 0.25, 0) * 12)
    shimmer = 0.25 * np.sin(2 * np.pi * 24 * t) + 0.75
    sig = (0.5 * np.sin(phase) + 0.2 * np.sin(3 * phase)) * shimmer
    save_wav("sfx_slice.wav", sig * env * 0.45)


def gen_test_start():
    t = np.linspace(0, 0.55, int(SR * 0.55), False)
    freq = np.linspace(110, 260, len(t))
    phase = 2 * np.pi * np.cumsum(freq) / SR
    env = np.minimum(t / 0.08, 1.0) * np.exp(-np.maximum(t - 0.35, 0) * 8)
    noise = np.random.default_rng(7).normal(0, 0.08, len(t))
    sig = 0.55 * np.sin(phase) + 0.3 * np.sin(2 * phase) + noise
    save_wav("sfx_test_start.wav", sig * env * 0.55)


def gen_pass():
    t = np.linspace(0, 0.75, int(SR * 0.75), False)
    notes = [(523.25, 0.0), (659.25, 0.11), (783.99, 0.22), (1046.5, 0.34)]
    sig = np.zeros_like(t)
    for f, start in notes:
        mask = t >= start
        dt = t[mask] - start
        env = np.exp(-dt * 5.5) * np.minimum(dt / 0.015, 1.0)
        sig[mask] += (0.55 * np.sin(2 * np.pi * f * dt) + 0.22 * np.sin(4 * np.pi * f * dt)) * env
    save_wav("sfx_pass.wav", sig * 0.45)


def gen_fail():
    t = np.linspace(0, 0.62, int(SR * 0.62), False)
    rng = np.random.default_rng(42)
    # Crisp plastic snap followed by low warning tone
    snap_env = np.exp(-t * 48)
    snap = rng.normal(0, 0.85, len(t)) * snap_env
    freq = np.linspace(260, 115, len(t))
    phase = 2 * np.pi * np.cumsum(freq) / SR
    tone_env = np.minimum(t / 0.03, 1.0) * np.exp(-t * 4.5)
    tone = (0.5 * np.sin(phase) + 0.25 * np.sign(np.sin(phase)) * 0.4) * tone_env
    save_wav("sfx_fail.wav", (snap * 0.6 + tone * 0.65) * 0.55)


def gen_thermal():
    t = np.linspace(0, 0.55, int(SR * 0.55), False)
    rng = np.random.default_rng(99)
    # Filtered whoosh + resonant hum
    white = rng.normal(0, 1.0, len(t))
    kernel = np.ones(18) / 18.0
    whoosh = np.convolve(white, kernel, mode="same")
    env = np.sin(np.pi * t / 0.55)
    hum = 0.35 * np.sin(2 * np.pi * (160 + 90 * np.sin(np.pi * t / 0.55)) * t)
    save_wav("sfx_thermal.wav", (whoosh * 0.5 + hum) * env * 0.5)


if __name__ == "__main__":
    gen_click()
    gen_rotate()
    gen_slice()
    gen_test_start()
    gen_pass()
    gen_fail()
    gen_thermal()
