#!/usr/bin/env python3
"""
Synthesizes a 30.0s 48kHz stereo Frutiger Aero / Y2K soundtrack mixed with RetroCut WAV SFX,
renders a 1920x1080 @ 30fps H.264/AAC Microsoft Store Launch Trailer using real Fluent Studio UI captures,
Screen-Studio Bezier cursor glides, click ripples, smooth camera zooms, and kinetic captions,
and generates a 1920x1080 PNG Store thumbnail.
"""
import array
import json
import math
import random
import subprocess
import struct
import time
import wave
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

REPO_DIR = Path("/home/antigravity/Yassir-Essabbahy/xp-editor-desktop-app")
RAW_DIR = Path("/tmp/retrocut_trailer_raw")
SFX_DIR = REPO_DIR / "public/assets/retro/sounds"
LOGO_PATH = REPO_DIR / "public/assets/retro/ui/retrocut_logo.png"
OUT_DIR = REPO_DIR / "trailer"
OUT_VIDEO = OUT_DIR / "RetroCut_Store_Trailer_1080p.mp4"
OUT_THUMB = OUT_DIR / "RetroCut_Trailer_Thumbnail_1080p.png"
OUT_AUDIO = RAW_DIR / "trailer_audio.wav"

W, H = 1920, 1080
FPS = 30
DURATION = 30.0
TOTAL_FRAMES = int(DURATION * FPS)  # 900
SR = 48000

FONT_BOLD = "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"
FONT_REG = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
FONT_MONO = "/usr/share/fonts/truetype/liberation/LiberationMono-Regular.ttf"


def get_font(path: str, size: int):
    try:
        return ImageFont.truetype(path, size)
    except Exception:
        return ImageFont.load_default()


# -----------------------------
# Easing & Bezier Utilities
# -----------------------------
def clamp(x, lo=0.0, hi=1.0):
    return max(lo, min(hi, x))


def ease_in_out_cubic(t: float) -> float:
    t = clamp(t)
    return 4 * t * t * t if t < 0.5 else 1 - ((-2 * t + 2) ** 3) / 2


def ease_out_cubic(t: float) -> float:
    t = clamp(t)
    return 1 - (1 - t) ** 3


def ease_out_back(t: float) -> float:
    t = clamp(t)
    c1 = 1.70158
    c3 = c1 + 1
    return 1 + c3 * ((t - 1) ** 3) + c1 * ((t - 1) ** 2)


def lerp(a, b, t):
    return a + (b - a) * t


def quad_bezier(p0, p1, p2, t):
    u = 1.0 - t
    return (
        u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0],
        u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1],
    )


# -----------------------------
# Audio Synthesis + SFX Mixer
# -----------------------------
def load_wav_resampled_mono(wav_path: Path, target_sr: int = SR):
    if not wav_path.exists():
        print(f"[audio] Missing SFX: {wav_path}")
        return []
    with wave.open(str(wav_path), "rb") as wf:
        ch = wf.getnchannels()
        sw = wf.getsampwidth()
        fr = wf.getframerate()
        n = wf.getnframes()
        raw = wf.readframes(n)
    if sw == 2:
        data = array.array("h")
        data.frombytes(raw)
        mono = [data[i] / 32768.0 for i in range(0, len(data), ch)]
    elif sw == 1:
        mono = [(b - 128) / 128.0 for b in raw[::ch]]
    else:
        return []
    if fr == target_sr:
        return mono
    ratio = fr / target_sr
    out_len = int(len(mono) / ratio)
    out = []
    max_i = len(mono) - 1
    for i in range(out_len):
        pos = i * ratio
        idx = int(pos)
        frac = pos - idx
        if idx >= max_i:
            out.append(mono[max_i])
        else:
            out.append(mono[idx] * (1.0 - frac) + mono[idx + 1] * frac)
    return out


def midi_to_hz(m: float) -> float:
    return 440.0 * (2.0 ** ((m - 69.0) / 12.0))


def synthesize_audio():
    t0 = time.time()
    n_samples = int(DURATION * SR)
    buf_l = array.array("f", [0.0]) * n_samples
    buf_r = array.array("f", [0.0]) * n_samples

    bpm = 115.0
    beat_sec = 60.0 / bpm
    bar_sec = beat_sec * 4.0

    # Frutiger Aero / Y2K warm chord progression: Fmaj7 -> G6 -> Em7 -> Am9
    chords = [
        [53, 57, 60, 64],  # Fmaj7
        [55, 59, 62, 64],  # G6
        [52, 55, 59, 62],  # Em7
        [57, 60, 64, 67, 71],  # Am9
    ]
    basses = [41, 43, 40, 45]
    arp_notes = [
        [69, 72, 76, 79, 76, 72, 69, 72],
        [71, 74, 76, 79, 76, 74, 71, 74],
        [71, 74, 76, 79, 83, 79, 76, 74],
        [72, 76, 79, 83, 79, 76, 72, 71],
    ]

    two_pi = 2.0 * math.pi
    sin = math.sin
    exp = math.exp
    rng = random.Random(2001)

    # 1. Warm Rhodes pad chords + bass + sidechain + glassy bell arp
    total_bars = int(math.ceil(DURATION / bar_sec))
    for bar_idx in range(total_bars):
        c_idx = bar_idx % 4
        chord = chords[c_idx]
        bass_hz = midi_to_hz(basses[c_idx])
        s_start = int(bar_idx * bar_sec * SR)
        s_end = min(n_samples, int((bar_idx + 1) * bar_sec * SR))
        chord_hz = [midi_to_hz(n) for n in chord]

        # Pad fades cleanly after 26.2s for outro chime glow
        for i in range(s_start, s_end):
            t = i / SR
            bt = (t - bar_idx * bar_sec)
            # Soft attack & release per bar
            env_bar = min(1.0, bt / 0.14) * (1.0 if bt < bar_sec - 0.16 else max(0.0, (bar_sec - bt) / 0.16))
            # Master fade in/out
            master = min(1.0, t / 0.8) * (1.0 if t < 27.6 else max(0.0, (30.0 - t) / 2.4))
            # Subtle sidechain pump on every beat (strongest 2.8s - 25.8s)
            beat_phase = (t % beat_sec) / beat_sec
            sc = 1.0 - (0.32 * exp(-beat_phase * 7.0) if 2.8 <= t <= 25.8 else 0.0)

            pad_l = 0.0
            pad_r = 0.0
            for ci, hz in enumerate(chord_hz):
                det = 0.0035 if ci % 2 == 0 else -0.0035
                w1 = sin(two_pi * hz * t)
                w2 = sin(two_pi * hz * (1.0 + det) * t)
                w3 = 0.25 * sin(two_pi * hz * 2.0 * t)
                val = (w1 * 0.55 + w2 * 0.45 + w3)
                if ci % 2 == 0:
                    pad_l += val * 0.65
                    pad_r += val * 0.35
                else:
                    pad_l += val * 0.35
                    pad_r += val * 0.65
            pad_gain = 0.055 * env_bar * sc * master
            buf_l[i] += pad_l * pad_gain
            buf_r[i] += pad_r * pad_gain

            # Warm sub-bass groove during main body
            if 2.8 <= t <= 26.2:
                b_env = min(1.0, bt / 0.04) * exp(-beat_phase * 2.2)
                bass_val = (sin(two_pi * bass_hz * t) + 0.22 * sin(two_pi * bass_hz * 2.0 * t)) * 0.14 * b_env * master
                buf_l[i] += bass_val
                buf_r[i] += bass_val

        # Glassy FM bell arpeggio (eighth notes)
        step_sec = beat_sec / 2.0
        for step_i, note in enumerate(arp_notes[c_idx]):
            st_t = bar_idx * bar_sec + step_i * step_sec
            if st_t < 1.8 or st_t > 26.5:
                continue
            hz = midi_to_hz(note)
            a_start = int(st_t * SR)
            a_len = min(int(0.42 * SR), n_samples - a_start)
            pan = 0.3 + 0.4 * ((step_i % 4) / 3.0)
            amp = 0.048 if st_t >= 3.2 else 0.032
            for k in range(a_len):
                dt = k / SR
                env = min(1.0, dt / 0.006) * exp(-dt * 7.5)
                mod = sin(two_pi * hz * 2.0 * dt) * 1.4 * exp(-dt * 12.0)
                val = sin(two_pi * hz * dt + mod) * env * amp
                buf_l[a_start + k] += val * (1.0 - pan * 0.5)
                buf_r[a_start + k] += val * (0.5 + pan * 0.5)

    # 2. Soft punchy kick + crisp hi-hats (3.1s -> 25.8s)
    k_t = 3.1
    while k_t < 25.7:
        k_start = int(k_t * SR)
        k_len = min(int(0.22 * SR), n_samples - k_start)
        for j in range(k_len):
            dt = j / SR
            f = 52.0 + 115.0 * exp(-dt * 28.0)
            val = sin(two_pi * f * dt) * exp(-dt * 13.0) * 0.24
            buf_l[k_start + j] += val
            buf_r[k_start + j] += val
        # Offbeat crisp hat
        h_start = int((k_t + beat_sec * 0.5) * SR)
        if h_start < n_samples:
            h_len = min(int(0.055 * SR), n_samples - h_start)
            prev = 0.0
            for j in range(h_len):
                dt = j / SR
                white = rng.uniform(-1.0, 1.0)
                hp = white - prev
                prev = white
                val = hp * exp(-dt * 55.0) * 0.035
                buf_l[h_start + j] += val * 0.85
                buf_r[h_start + j] += val * 1.0
        k_t += beat_sec

    # 3. Mix Real RetroCut SFX WAVs synced to trailer beats
    def mix_sfx(filename: str, at_sec: float, gain: float = 0.55, pan: float = 0.0, max_dur: float = 4.0):
        samples = load_wav_resampled_mono(SFX_DIR / filename)
        if not samples:
            return
        max_len = int(max_dur * SR)
        samples = samples[:max_len]
        s0 = int(at_sec * SR)
        gl = gain * (1.0 - max(0.0, pan))
        gr = gain * (1.0 + min(0.0, pan))
        for j, v in enumerate(samples):
            idx = s0 + j
            if 0 <= idx < n_samples:
                buf_l[idx] += v * gl
                buf_r[idx] += v * gr

    mix_sfx("startup.wav", 0.15, gain=0.62, max_dur=3.4)
    mix_sfx("mouse_click.wav", 3.60, gain=0.45, pan=-0.1)
    mix_sfx("mouse_click.wav", 5.20, gain=0.55)
    mix_sfx("mouse_click.wav", 7.95, gain=0.55, pan=-0.35)
    mix_sfx("mouse_click.wav", 8.85, gain=0.55, pan=-0.35)
    mix_sfx("balloon.wav", 9.45, gain=0.40)
    mix_sfx("mouse_click.wav", 9.95, gain=0.50)

    # Error Cascade rapid hits!
    for idx_e, ts in enumerate([10.35, 10.60, 10.82, 11.04, 11.24, 11.42, 11.60, 11.78, 11.94]):
        mix_sfx("error.wav", ts, gain=0.28 + min(0.16, idx_e * 0.018), pan=-0.2 + 0.05 * idx_e, max_dur=0.45)

    # BSOD dramatic slam!
    mix_sfx("critical_stop.wav", 12.25, gain=0.65, max_dur=1.2)

    # Terminal typing ticks
    for idx_k in range(18):
        mix_sfx("key_type.wav", 13.75 + idx_k * 0.145 + (idx_k % 3) * 0.02, gain=0.30, pan=-0.1, max_dur=0.08)
    mix_sfx("ding.wav", 16.90, gain=0.32, pan=0.15)

    # Vertical Messenger message pops
    mix_sfx("balloon.wav", 18.25, gain=0.42, pan=-0.1)
    mix_sfx("ding.wav", 19.25, gain=0.34, pan=0.12)
    mix_sfx("balloon.wav", 20.25, gain=0.40, pan=-0.08)
    mix_sfx("ding.wav", 21.15, gain=0.34, pan=0.12)

    # Export click & render complete chime
    mix_sfx("mouse_click.wav", 22.75, gain=0.55, pan=0.35)
    mix_sfx("mouse_click.wav", 23.65, gain=0.58, pan=0.15)
    mix_sfx("ding.wav", 24.55, gain=0.50)

    # Clean Outro Resolve
    mix_sfx("logon.wav", 26.25, gain=0.55, max_dur=3.6)

    # Soft limiter & write 16-bit stereo WAV
    peak = 0.001
    for i in range(n_samples):
        al = abs(buf_l[i])
        ar = abs(buf_r[i])
        if al > peak:
            peak = al
        if ar > peak:
            peak = ar
    norm = min(1.0, 0.90 / peak)
    pcm = array.array("h", [0]) * (n_samples * 2)
    for i in range(n_samples):
        vl = math.tanh(buf_l[i] * norm * 1.15) / 1.0
        vr = math.tanh(buf_r[i] * norm * 1.15) / 1.0
        pcm[2 * i] = max(-32767, min(32767, int(vl * 31800)))
        pcm[2 * i + 1] = max(-32767, min(32767, int(vr * 31800)))

    with wave.open(str(OUT_AUDIO), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())

    print(f"[audio] Synthesized {OUT_AUDIO.name} ({DURATION}s stereo 48kHz, peak={peak:.2f}) in {time.time() - t0:.2f}s")


# -----------------------------
# Pre-rendered Visual Helpers
# -----------------------------
def make_mica_backdrop() -> Image.Image:
    base = Image.new("RGBA", (W, H), (10, 13, 20, 255))
    overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    # Soft Fluent blue & cyan radial aura clouds
    d.ellipse((-260, -240, 1080, 920), fill=(0, 120, 212, 85))
    d.ellipse((980, 240, 2240, 1340), fill=(96, 205, 255, 62))
    d.ellipse((520, -180, 1460, 560), fill=(56, 189, 248, 36))
    overlay = overlay.filter(ImageFilter.GaussianBlur(135))
    base = Image.alpha_composite(base, overlay)

    # Subtle dot grid texture
    grid = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(grid)
    for gx in range(48, W, 64):
        for gy in range(48, H, 64):
            gd.rectangle((gx, gy, gx + 1, gy + 1), fill=(255, 255, 255, 16))
    return Image.alpha_composite(base, grid).convert("RGB")


def make_cursor_sprite(scale: float = 1.0) -> Image.Image:
    size = 96
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # High-DPI crisp Screen-Studio cursor arrow
    pts = [(12, 8), (12, 68), (27, 54), (40, 79), (50, 74), (37, 49), (58, 49)]
    # Soft drop shadow
    sh = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    sd = ImageDraw.Draw(sh)
    sd.polygon([(x + 3, y + 4) for x, y in pts], fill=(0, 0, 0, 150))
    sh = sh.filter(ImageFilter.GaussianBlur(4))
    img = Image.alpha_composite(img, sh)
    d = ImageDraw.Draw(img)
    d.polygon(pts, fill=(255, 255, 255, 255), outline=(15, 23, 42, 255), width=3)
    if scale != 1.0:
        ns = max(16, int(size * scale))
        img = img.resize((ns, ns), Image.Resampling.LANCZOS)
    return img


def make_rounded_mask(w: int, h: int, r: int) -> Image.Image:
    mask = Image.new("L", (w, h), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, w - 1, h - 1), radius=r, fill=255)
    return mask


def compose_app_window(
    ui_img: Image.Image,
    backdrop: Image.Image,
    cam_cx: float,
    cam_cy: float,
    cam_zoom: float,
    app_box_w: int = 1660,
    app_box_h: int = 960,
    shadow_layer_cache: dict = None,
    shake_xy=(0, 0),
    rgb_split: int = 0,
):
    """
    Crops & scales ui_img (1440x900) centered on (cam_cx, cam_cy) with smooth zoom,
    places it inside a rounded Win11 Fluent shadow frame centered on backdrop.
    Returns (frame_rgb, map_ui_to_screen_fn).
    """
    src_w, src_h = ui_img.size  # 1440, 900
    view_w = src_w / cam_zoom
    view_h = src_h / cam_zoom
    x0 = clamp(cam_cx - view_w / 2.0, 0.0, src_w - view_w)
    y0 = clamp(cam_cy - view_h / 2.0, 0.0, src_h - view_h)

    crop = ui_img.crop((x0, y0, x0 + view_w, y0 + view_h))
    # Preserve exact 1440:900 aspect inside upper stage band (y=36..906), leaving clean caption margin below
    disp_w, disp_h = 1392, 870
    if app_box_w != 1660:
        disp_w = app_box_w
        disp_h = app_box_h

    resized = crop.resize((disp_w, disp_h), Image.Resampling.BICUBIC)
    if rgb_split > 0:
        r_ch, g_ch, b_ch = resized.split()
        r_ch = ImageChops.offset(r_ch, -rgb_split, 0)
        b_ch = ImageChops.offset(b_ch, rgb_split, 0)
        resized = Image.merge("RGB", (r_ch, g_ch, b_ch))

    frame = backdrop.copy().convert("RGBA")
    px = (W - disp_w) // 2 + int(shake_xy[0])
    py = 36 + int(shake_xy[1])

    key = (disp_w, disp_h)
    if key not in shadow_layer_cache:
        pad = 64
        sh = Image.new("RGBA", (disp_w + pad * 2, disp_h + pad * 2), (0, 0, 0, 0))
        ImageDraw.Draw(sh).rounded_rectangle(
            (pad, pad + 18, pad + disp_w, pad + disp_h + 18), radius=16, fill=(0, 0, 0, 175)
        )
        sh = sh.filter(ImageFilter.GaussianBlur(28))
        mask = make_rounded_mask(disp_w, disp_h, 14)
        border = Image.new("RGBA", (disp_w, disp_h), (0, 0, 0, 0))
        ImageDraw.Draw(border).rounded_rectangle(
            (0, 0, disp_w - 1, disp_h - 1), radius=14, outline=(255, 255, 255, 58), width=2
        )
        shadow_layer_cache[key] = (sh, pad, mask, border)

    sh, pad, mask, border = shadow_layer_cache[key]
    frame.alpha_composite(sh, (px - pad, py - pad))
    frame.paste(resized, (px, py), mask)
    frame.alpha_composite(border, (px, py))

    def to_screen(ux: float, uy: float):
        sx = px + ((ux - x0) / view_w) * disp_w
        sy = py + ((uy - y0) / view_h) * disp_h
        return (sx, sy)

    return frame, to_screen


def draw_click_ripple(frame_rgba: Image.Image, sx: float, sy: float, age: float, max_age: float = 0.52):
    if age < 0 or age > max_age:
        return
    p = age / max_age
    overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    r1 = 10 + 62 * ease_out_cubic(p)
    a1 = int(215 * (1.0 - p))
    d.ellipse((sx - r1, sy - r1, sx + r1, sy + r1), outline=(96, 205, 255, a1), width=4)
    if p < 0.72:
        p2 = p / 0.72
        r2 = 6 + 34 * ease_out_cubic(p2)
        a2 = int(120 * (1.0 - p2))
        d.ellipse((sx - r2, sy - r2, sx + r2, sy + r2), fill=(96, 205, 255, a2))
    frame_rgba.alpha_composite(overlay)


def draw_cursor(frame_rgba: Image.Image, sx: float, sy: float, cursor_base: Image.Image, press_scale: float = 1.0, trail=None):
    if trail:
        ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        od = ImageDraw.Draw(ov)
        for idx, (tx, ty) in enumerate(trail):
            frac = (idx + 1) / (len(trail) + 1)
            rr = 3 + 4 * frac
            od.ellipse((tx - rr, ty - rr, tx + rr, ty + rr), fill=(96, 205, 255, int(65 * frac)))
        frame_rgba.alpha_composite(ov)

    spr = cursor_base
    if abs(press_scale - 1.0) > 0.01:
        nw = max(12, int(spr.width * press_scale))
        nh = max(12, int(spr.height * press_scale))
        spr = spr.resize((nw, nh), Image.Resampling.LANCZOS)
    hx = int(12 * (spr.width / 96.0))
    hy = int(8 * (spr.height / 96.0))
    frame_rgba.alpha_composite(spr, (int(sx - hx), int(sy - hy)))


def draw_caption_pill(
    frame_rgba: Image.Image,
    title: str,
    subtitle: str,
    local_t: float,
    dur: float,
    y_base: int = 994,
    accent=(96, 205, 255),
):
    fade_in = ease_out_cubic(min(1.0, local_t / 0.34))
    fade_out = 1.0 if local_t < dur - 0.32 else ease_out_cubic(max(0.0, (dur - local_t) / 0.32))
    alpha = clamp(min(fade_in, fade_out))
    if alpha <= 0.02:
        return
    y_off = int((1.0 - fade_in) * 24)
    f_t = get_font(FONT_BOLD, 30)
    f_s = get_font(FONT_REG, 18)

    d_tmp = ImageDraw.Draw(frame_rgba)
    tw = d_tmp.textbbox((0, 0), title, font=f_t)[2]
    sw = d_tmp.textbbox((0, 0), subtitle, font=f_s)[2] if subtitle else 0
    pill_w = max(tw, sw) + 64
    pill_h = 84 if subtitle else 58
    x0 = (W - pill_w) // 2
    y0 = y_base - pill_h // 2 + y_off

    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    d.rounded_rectangle((x0, y0, x0 + pill_w, y0 + pill_h), radius=pill_h // 2, fill=(14, 18, 28, int(218 * alpha)), outline=(accent[0], accent[1], accent[2], int(145 * alpha)), width=2)
    # Accent dot
    dot_x = x0 + 26
    dot_y = y0 + (pill_h // 2 if not subtitle else 28)
    d.ellipse((dot_x - 5, dot_y - 5, dot_x + 5, dot_y + 5), fill=(accent[0], accent[1], accent[2], int(255 * alpha)))

    tx = x0 + 42
    if subtitle:
        d.text((tx, y0 + 12), title, font=f_t, fill=(248, 250, 252, int(255 * alpha)))
        d.text((tx, y0 + 48), subtitle, font=f_s, fill=(154, 164, 178, int(240 * alpha)))
    else:
        d.text((tx, y0 + 13), title, font=f_t, fill=(248, 250, 252, int(255 * alpha)))

    frame_rgba.alpha_composite(ov)


def draw_centered_text(draw, text: str, y: int, font, fill):
    bb = draw.textbbox((0, 0), text, font=font)
    tw = bb[2] - bb[0]
    draw.text(((W - tw) // 2, y), text, font=font, fill=fill)


# -----------------------------
# Thumbnail Poster (1920x1080 PNG)
# -----------------------------
def generate_thumbnail(backdrop: Image.Image, logo: Image.Image, hero_ui: Image.Image):
    bg = backdrop.copy().convert("RGBA")
    # Extra glowing diagonal energy for Store thumbnail pop
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse((780, -120, 2060, 1080), fill=(0, 120, 212, 110))
    gd.ellipse((980, 200, 1980, 1140), fill=(96, 205, 255, 78))
    bg = Image.alpha_composite(bg, glow.filter(ImageFilter.GaussianBlur(120)))

    # Right side: tilted floating Fluent Studio UI card showing Error Cascade + CRT
    ui_small = hero_ui.resize((1080, 675), Image.Resampling.LANCZOS).convert("RGBA")
    mask = make_rounded_mask(1080, 675, 20)
    card = Image.new("RGBA", (1080, 675), (0, 0, 0, 0))
    card.paste(ui_small, (0, 0), mask)
    ImageDraw.Draw(card).rounded_rectangle((0, 0, 1079, 674), radius=20, outline=(96, 205, 255, 185), width=4)
    rot_card = card.rotate(-4.2, resample=Image.Resampling.BICUBIC, expand=True)

    # Drop shadow behind card
    sh = Image.new("RGBA", rot_card.size, (0, 0, 0, 0))
    sh_alpha = rot_card.split()[3]
    sh.paste((0, 0, 0, 190), (0, 0), sh_alpha)
    sh = sh.filter(ImageFilter.GaussianBlur(28))
    bg.alpha_composite(sh, (790, 215))
    bg.alpha_composite(rot_card, (775, 190))

    # Left side: crisp Brand + Hook copy
    d = ImageDraw.Draw(bg)
    logo_sm = logo.resize((112, 112), Image.Resampling.LANCZOS)
    l_mask = make_rounded_mask(112, 112, 24)
    l_glow = Image.new("RGBA", (220, 220), (0, 0, 0, 0))
    ImageDraw.Draw(l_glow).ellipse((25, 25, 195, 195), fill=(96, 205, 255, 115))
    bg.alpha_composite(l_glow.filter(ImageFilter.GaussianBlur(28)), (56, 130))
    bg.paste(logo_sm, (110, 184), l_mask)

    d = ImageDraw.Draw(bg)
    d.rounded_rectangle((110, 326, 405, 366), radius=20, fill=(0, 120, 212, 210), outline=(96, 205, 255, 220), width=2)
    d.text((134, 336), "MICROSOFT STORE • V1.0", font=get_font(FONT_BOLD, 17), fill=(240, 249, 255, 255))

    d.text((106, 392), "RetroCut", font=get_font(FONT_BOLD, 118), fill=(255, 255, 255, 255))
    d.text((112, 528), "Make nostalgic 2000s", font=get_font(FONT_BOLD, 44), fill=(96, 205, 255, 255))
    d.text((112, 582), "videos in minutes.", font=get_font(FONT_BOLD, 44), fill=(226, 232, 240, 255))

    # Feature chips
    chips = ["Error Cascades", "Live CRT FX", "9:16 & 16:9", "Offline MP4"]
    cx = 112
    for ch in chips:
        f_c = get_font(FONT_BOLD, 18)
        tw = d.textbbox((0, 0), ch, font=f_c)[2]
        cw = tw + 30
        d.rounded_rectangle((cx, 678, cx + cw, 720), radius=10, fill=(24, 28, 38, 220), outline=(255, 255, 255, 48), width=1)
        d.text((cx + 15, 688), ch, font=f_c, fill=(241, 245, 249, 255))
        cx += cw + 12

    # Play button badge in center-bottom
    d.text((112, 768), "Free Download • $7.99 Lifetime Pro • Zero Subscriptions", font=get_font(FONT_REG, 22), fill=(154, 164, 178, 255))

    # Subtle scanlines accent at very low opacity
    bg.convert("RGB").save(OUT_THUMB, "PNG", optimize=True)
    print(f"[thumb] Saved {OUT_THUMB} ({OUT_THUMB.stat().st_size // 1024} KB)")


def load_seq(prefix: str, count: int):
    imgs = []
    for i in range(count):
        p = RAW_DIR / f"{prefix}_{i:02d}.png"
        imgs.append(Image.open(p).convert("RGB"))
    return imgs


def safe_coord(coords, key, fallback):
    v = coords.get(key)
    if not v:
        return fallback
    return (float(v["x"]), float(v["y"]))


def main():
    t_start = time.time()
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    print("[trailer] Loading captured frames & coords...")
    coords = json.loads((RAW_DIR / "coords.json").read_text())
    intro_seq = load_seq("intro_ui", 16)
    cascade_seq = load_seq("cascade", 18)
    bsod_seq = load_seq("bsod", 5)
    term_seq = load_seq("terminal", 14)
    vert_seq = load_seq("vertical", 12)
    rail_themes = Image.open(RAW_DIR / "rail_themes.png").convert("RGB")
    rail_crt = Image.open(RAW_DIR / "rail_crt.png").convert("RGB")
    tpl_modal = Image.open(RAW_DIR / "templates_modal.png").convert("RGB")
    export_modal = Image.open(RAW_DIR / "export_modal.png").convert("RGB")
    export_done = Image.open(RAW_DIR / "export_done.png").convert("RGB")

    logo_raw = Image.open(LOGO_PATH).convert("RGBA")
    backdrop = make_mica_backdrop()
    cursor_base = make_cursor_sprite()
    shadow_cache = {}

    # Generate 1920x1080 audio track
    synthesize_audio()

    # Generate fallback 1920x1080 Store thumbnail only if none exists yet
    if not OUT_THUMB.exists():
        generate_thumbnail(backdrop, logo_raw, cascade_seq[14])

    # Precompute particle dust field for Intro/Outro
    rng = random.Random(42)
    particles = [
        (rng.uniform(0, W), rng.uniform(0, H), rng.uniform(2, 6), rng.uniform(12, 34), rng.uniform(0.15, 0.45))
        for _ in range(42)
    ]

    # Exact DOM anchors (fallback-safe)
    p_play = safe_coord(coords, "play_btn", (694, 650))
    p_themes = safe_coord(coords, "themes_rail_btn", (28, 224))
    p_crt_rail = safe_coord(coords, "crt_rail_btn", (28, 274))
    p_templates = safe_coord(coords, "templates_btn", (1130, 20))
    p_tpl_cascade = safe_coord(coords, "tpl_cascade", (720, 340))
    p_export_hdr = safe_coord(coords, "export_btn", (1375, 20))
    p_export_modal = safe_coord(coords, "modal_export_btn", (930, 620))

    # Open ffmpeg stdin pipe for crisp H.264/AAC MP4
    ffmpeg_cmd = [
        "ffmpeg",
        "-y",
        "-f", "rawvideo",
        "-vcodec", "rawvideo",
        "-pix_fmt", "rgb24",
        "-s", f"{W}x{H}",
        "-r", str(FPS),
        "-i", "-",
        "-i", str(OUT_AUDIO),
        "-c:v", "libx264",
        "-pix_fmt", "yuv420p",
        "-profile:v", "high",
        "-level", "4.1",
        "-crf", "17",
        "-preset", "medium",
        "-c:a", "aac",
        "-b:a", "192k",
        "-ar", "48000",
        "-movflags", "+faststart",
        "-shortest",
        str(OUT_VIDEO),
    ]
    print("[trailer] Piping 900 frames (1920x1080 @ 30fps) into ffmpeg...")
    proc = subprocess.Popen(ffmpeg_cmd, stdin=subprocess.PIPE, stderr=subprocess.PIPE)

    # Pre-render rounded logo variants for intro/outro
    def render_icon_glow(frame_rgba, t_sec: float, cx: int, cy: int, size: int, scale: float):
        sz = max(32, int(size * scale))
        glow_r = int(sz * 1.15 + math.sin(t_sec * 3.0) * 14)
        gov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        gd = ImageDraw.Draw(gov)
        gd.ellipse((cx - glow_r, cy - glow_r, cx + glow_r, cy + glow_r), fill=(0, 120, 212, 95))
        gd.ellipse((cx - glow_r * 0.65, cy - glow_r * 0.65, cx + glow_r * 0.65, cy + glow_r * 0.65), fill=(96, 205, 255, 92))
        frame_rgba.alpha_composite(gov.filter(ImageFilter.GaussianBlur(42)))

        lg = logo_raw.resize((sz, sz), Image.Resampling.LANCZOS)
        frame_rgba.alpha_composite(lg, (cx - sz // 2, cy - sz // 2))

    def draw_particles(frame_rgba, t_sec: float, alpha_mult: float = 1.0):
        ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(ov)
        for px, py, rad, spd, op in particles:
            ny = (py - spd * t_sec) % H
            nx = (px + math.sin(t_sec * 0.8 + rad) * 18) % W
            a = int(255 * op * alpha_mult)
            d.ellipse((nx - rad, ny - rad, nx + rad, ny + rad), fill=(96, 205, 255, a))
        frame_rgba.alpha_composite(ov)

    for fi in range(TOTAL_FRAMES):
        t = fi / FPS

        # ==========================
        # SCENE 1: HOOK INTRO (0.0 -> 3.2s)
        # ==========================
        if t < 3.2:
            frame = backdrop.copy().convert("RGBA")
            draw_particles(frame, t, 0.85)
            p = ease_out_back(clamp(t / 0.85))
            render_icon_glow(frame, t, W // 2, 375, 196, 0.55 + 0.45 * p)

            # Kinetic headline fade/slide
            tp = ease_out_cubic(clamp((t - 0.32) / 0.55))
            ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
            d = ImageDraw.Draw(ov)
            y_shift = int((1.0 - tp) * 32)
            a_t = int(255 * tp)
            draw_centered_text(d, "Turn nostalgia into viral videos.", 535 + y_shift, get_font(FONT_BOLD, 68), (248, 250, 252, a_t))

            sp = ease_out_cubic(clamp((t - 0.65) / 0.50))
            a_s = int(240 * sp)
            draw_centered_text(d, "Classic 2000s Desktop Studio • Reimagined in Fluent 2", 632 + int((1.0 - sp) * 20), get_font(FONT_REG, 28), (96, 205, 255, a_s))

            # Subtle top pill badge
            bp = ease_out_cubic(clamp((t - 0.85) / 0.4))
            d.rounded_rectangle((W // 2 - 150, 178, W // 2 + 150, 218), radius=20, fill=(0, 120, 212, int(195 * bp)), outline=(96, 205, 255, int(200 * bp)), width=2)
            draw_centered_text(d, "RETROCUT 1.0 • WINDOWS", 188, get_font(FONT_BOLD, 17), (255, 255, 255, int(255 * bp)))
            frame.alpha_composite(ov)

            # Smooth reveal wipe into Scene 2 on last 0.45s
            if t > 2.75:
                wp = ease_in_out_cubic((t - 2.75) / 0.45)
                next_fr, _ = compose_app_window(intro_seq[0], backdrop, 720, 450, 1.0 + 0.04 * (1 - wp), shadow_layer_cache=shadow_cache)
                frame = Image.blend(frame, next_fr, wp)

        # ==========================
        # SCENE 2: FLUENT STUDIO REVEAL (3.2 -> 7.6s)
        # ==========================
        elif t < 7.6:
            lt = t - 3.2
            idx = min(len(intro_seq) - 1, int((lt / 4.4) * len(intro_seq)))
            ui = intro_seq[idx]

            # Smooth Screen-Studio zoom toward canvas + Floating Pill
            zp = ease_in_out_cubic(clamp((lt - 0.55) / 1.5))
            zoom_out = ease_in_out_cubic(clamp((lt - 3.6) / 0.8))
            cam_zoom = lerp(1.02, 1.34, zp * (1.0 - zoom_out * 0.85))
            cam_cx = lerp(720, 710, zp * (1.0 - zoom_out * 0.85))
            cam_cy = lerp(450, 395, zp * (1.0 - zoom_out * 0.85))

            frame, to_scr = compose_app_window(ui, backdrop, cam_cx, cam_cy, cam_zoom, shadow_layer_cache=shadow_cache)

            # Cursor glides from center-right to Play button & clicks at 5.20s
            if t < 5.20:
                cp = ease_in_out_cubic(clamp((t - 3.6) / 1.45))
                ux, uy = quad_bezier((980, 380), (880, 560), p_play, cp)
                trail = [quad_bezier((980, 380), (880, 560), p_play, max(0.0, cp - k * 0.035)) for k in (3, 2, 1)]
                trail_scr = [to_scr(tx, ty) for tx, ty in trail] if cp > 0.05 and cp < 0.96 else None
            elif t < 6.7:
                ux, uy = p_play
                trail_scr = None
            else:
                cp = ease_in_out_cubic(clamp((t - 6.7) / 0.9))
                ux, uy = quad_bezier(p_play, (320, 480), p_themes, cp)
                trail_scr = None

            sx, sy = to_scr(ux, uy)
            press = 0.85 if 5.18 <= t <= 5.32 else 1.0
            draw_click_ripple(frame, *to_scr(*p_play), t - 5.20)
            draw_click_ripple(frame, *to_scr(980, 380), t - 3.60)
            draw_cursor(frame, sx, sy, cursor_base, press, trail_scr)

            draw_caption_pill(
                frame,
                "Modern Fluent Studio. Classic 2000s Soul.",
                "Floating acrylic controls • Live Notepad typing • Byte desktop buddy",
                lt,
                4.4,
            )

        # ==========================
        # SCENE 3: THEMES, CRT FX, ERROR CASCADE & BSOD (7.6 -> 13.4s)
        # ==========================
        elif t < 13.4:
            lt = t - 7.6
            shake = (0, 0)
            rgb_split = 0

            if t < 8.6:
                ui = rail_themes
                cam_zoom = lerp(1.06, 1.24, ease_in_out_cubic(clamp(lt / 0.8)))
                cam_cx, cam_cy = 480, 390
                cp = ease_in_out_cubic(clamp((t - 7.6) / 0.35))
                ux, uy = quad_bezier(p_themes, (100, 260), p_themes if t < 8.0 else p_crt_rail, ease_in_out_cubic(clamp((t - 8.1) / 0.5)) if t >= 8.1 else cp)
            elif t < 9.35:
                ui = rail_crt
                cam_zoom = 1.22
                cam_cx, cam_cy = 500, 390
                cp = ease_in_out_cubic(clamp((t - 8.85) / 0.45))
                ux, uy = quad_bezier(p_crt_rail, (540, 120), p_templates, cp)
            elif t < 10.15:
                ui = tpl_modal
                cam_zoom = lerp(1.12, 1.05, ease_in_out_cubic(clamp((t - 9.35) / 0.6)))
                cam_cx, cam_cy = 720, 440
                cp = ease_in_out_cubic(clamp((t - 9.45) / 0.5))
                ux, uy = quad_bezier(p_templates, (950, 180), p_tpl_cascade, cp)
            elif t < 12.25:
                # Error Cascade rapid sequence with micro screen shake!
                frac = clamp((t - 10.15) / 2.10)
                idx = min(len(cascade_seq) - 1, int(frac * len(cascade_seq)))
                ui = cascade_seq[idx]
                cam_zoom = lerp(1.10, 1.38, ease_in_out_cubic(frac))
                cam_cx, cam_cy = 720, 360
                # Micro shake synced to error.wav hits
                for ts in [10.35, 10.60, 10.82, 11.04, 11.24, 11.42, 11.60, 11.78, 11.94]:
                    if 0 <= t - ts < 0.12:
                        amp = 9 * (1.0 - (t - ts) / 0.12)
                        shake = (int(math.sin((t - ts) * 90) * amp), int(math.cos((t - ts) * 110) * amp * 0.7))
                ux, uy = (760 + frac * 120, 380 + frac * 90)
            else:
                # BSOD Slam with RGB chromatic flash!
                frac = clamp((t - 12.25) / 1.15)
                idx = min(len(bsod_seq) - 1, int(frac * len(bsod_seq)))
                ui = bsod_seq[idx]
                cam_zoom = lerp(1.48, 1.24, ease_out_cubic(min(1.0, frac * 2.5)))
                cam_cx, cam_cy = 720, 360
                if t - 12.25 < 0.28:
                    rgb_split = int(14 * (1.0 - (t - 12.25) / 0.28))
                    shake = (int(math.sin(t * 140) * 14 * (1.0 - (t - 12.25) / 0.28)), 0)
                ux, uy = (720, 360)

            frame, to_scr = compose_app_window(ui, backdrop, cam_cx, cam_cy, cam_zoom, shadow_layer_cache=shadow_cache, shake_xy=shake, rgb_split=rgb_split)
            if t < 12.25:
                draw_click_ripple(frame, *to_scr(*p_themes), t - 7.95)
                draw_click_ripple(frame, *to_scr(*p_crt_rail), t - 8.85)
                draw_click_ripple(frame, *to_scr(*p_tpl_cascade), t - 9.95)
                draw_cursor(frame, *to_scr(ux, uy), cursor_base, 0.85 if (7.93 <= t <= 8.05 or 8.83 <= t <= 8.95 or 9.93 <= t <= 10.05) else 1.0)

            if t < 10.15:
                draw_caption_pill(frame, "4 OS Themes • Live CRT FX", "Olive Homestead, Silver, Royale & real-time scanlines", lt, 2.55)
            else:
                draw_caption_pill(frame, "Error Cascades & Classic BSOD", "Viral memes with synced Windows-era error FX", t - 10.15, 3.25, accent=(251, 191, 36))

        # ==========================
        # SCENE 4: 4:3 CRT COMMAND PROMPT & PROGRESS (13.4 -> 17.6s)
        # ==========================
        elif t < 17.6:
            lt = t - 13.4
            frac = clamp(lt / 4.2)
            idx = min(len(term_seq) - 1, int(frac * len(term_seq)))
            ui = term_seq[idx]
            cam_zoom = lerp(1.06, 1.38, ease_in_out_cubic(min(1.0, frac * 1.15)))
            cam_cx, cam_cy = lerp(720, 710, frac), lerp(440, 355, frac)
            frame, to_scr = compose_app_window(ui, backdrop, cam_cx, cam_cy, cam_zoom, shadow_layer_cache=shadow_cache)
            # Subtle cursor hover in corner of terminal
            ux, uy = lerp(900, 780, frac), lerp(520, 440, frac)
            draw_cursor(frame, *to_scr(ux, uy), cursor_base, 1.0)

            # Soft cross-in transition
            if lt < 0.35:
                prev_fr, _ = compose_app_window(bsod_seq[-1], backdrop, 720, 360, 1.24, shadow_layer_cache=shadow_cache)
                frame = Image.blend(prev_fr, frame, ease_in_out_cubic(lt / 0.35))

            draw_caption_pill(frame, "Live Typing Terminals & Progress Bars", "Authentic 4:3 CRT phosphor glow & animated copy dialogs", lt, 4.2, accent=(74, 222, 128))

        # ==========================
        # SCENE 5: 9:16 VERTICAL MESSENGER (17.6 -> 22.0s)
        # ==========================
        elif t < 22.0:
            lt = t - 17.6
            frac = clamp(lt / 4.4)
            idx = min(len(vert_seq) - 1, int(frac * len(vert_seq)))
            ui = vert_seq[idx]
            cam_zoom = lerp(1.08, 1.48, ease_in_out_cubic(min(1.0, frac * 1.2)))
            cam_cx, cam_cy = 716, lerp(420, 360, frac)
            frame, to_scr = compose_app_window(ui, backdrop, cam_cx, cam_cy, cam_zoom, shadow_layer_cache=shadow_cache)
            if lt < 0.35:
                prev_fr, _ = compose_app_window(term_seq[-1], backdrop, 710, 355, 1.38, shadow_layer_cache=shadow_cache)
                frame = Image.blend(prev_fr, frame, ease_in_out_cubic(lt / 0.35))
            draw_caption_pill(frame, "Ready for Shorts, Reels & TikTok", "One-click 9:16 Instant Messenger stories + Byte reactions", lt, 4.4, accent=(96, 205, 255))

        # ==========================
        # SCENE 6: 1-CLICK OFFLINE MP4 / GIF EXPORT (22.0 -> 25.8s)
        # ==========================
        elif t < 25.8:
            lt = t - 22.0
            if t < 22.85:
                ui = intro_seq[-1]
                cam_zoom = lerp(1.03, 1.15, ease_in_out_cubic(lt / 0.85))
                cam_cx, cam_cy = lerp(720, 960, ease_in_out_cubic(lt / 0.85)), lerp(450, 220, ease_in_out_cubic(lt / 0.85))
                cp = ease_in_out_cubic(clamp(lt / 0.72))
                ux, uy = quad_bezier((740, 420), (1120, 220), p_export_hdr, cp)
            elif t < 24.45:
                ui = export_modal
                cam_zoom = lerp(1.08, 1.24, ease_in_out_cubic(clamp((t - 22.85) / 0.8)))
                cam_cx, cam_cy = 720, 460
                cp = ease_in_out_cubic(clamp((t - 22.95) / 0.65))
                ux, uy = quad_bezier(p_export_hdr, (1160, 360), p_export_modal, cp)
            else:
                ui = export_done
                cam_zoom = lerp(1.24, 1.10, ease_out_cubic(clamp((t - 24.45) / 0.7)))
                cam_cx, cam_cy = 720, 460
                ux, uy = p_export_modal

            frame, to_scr = compose_app_window(ui, backdrop, cam_cx, cam_cy, cam_zoom, shadow_layer_cache=shadow_cache)
            draw_click_ripple(frame, *to_scr(*p_export_hdr), t - 22.75)
            draw_click_ripple(frame, *to_scr(*p_export_modal), t - 23.65)
            press = 0.85 if (22.73 <= t <= 22.85 or 23.63 <= t <= 23.75) else 1.0
            draw_cursor(frame, *to_scr(ux, uy), cursor_base, press)

            # Soft green completion glow flash at 24.45s
            if 24.45 <= t < 24.85:
                fp = 1.0 - (t - 24.45) / 0.40
                fl = Image.new("RGBA", (W, H), (16, 185, 129, int(52 * fp)))
                frame = Image.alpha_composite(frame, fl)

            draw_caption_pill(frame, "1-Click Offline MP4, GIF & WebM", "H.264 WebCodecs engine • Zero cloud uploads • Fast local export", lt, 3.8, accent=(52, 211, 153))

        # ==========================
        # SCENE 7: OUTRO CTA — NO AGE RATINGS (25.8 -> 30.0s)
        # ==========================
        else:
            lt = t - 25.8
            frame = backdrop.copy().convert("RGBA")
            draw_particles(frame, t, 1.0)
            p = ease_out_back(clamp(lt / 0.75))
            render_icon_glow(frame, t, W // 2, 325, 188, 0.65 + 0.35 * p)

            ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
            d = ImageDraw.Draw(ov)
            tp = ease_out_cubic(clamp((lt - 0.15) / 0.5))
            a_t = int(255 * tp)
            draw_centered_text(d, "RetroCut", 458 + int((1.0 - tp) * 20), get_font(FONT_BOLD, 92), (255, 255, 255, a_t))

            sp = ease_out_cubic(clamp((lt - 0.40) / 0.5))
            a_s = int(240 * sp)
            draw_centered_text(d, "Free to start  •  $7.99 Lifetime Pro  •  Zero Subscriptions", 576, get_font(FONT_REG, 29), (203, 213, 225, a_s))

            # Store Call-To-Action Pill (Microsoft Store compliant, NO age ratings)
            bp = ease_out_back(clamp((lt - 0.65) / 0.55))
            bw, bh = int(470 * (0.85 + 0.15 * bp)), 74
            bx0, by0 = (W - bw) // 2, 658
            d.rounded_rectangle((bx0, by0, bx0 + bw, by0 + bh), radius=bh // 2, fill=(0, 120, 212, int(255 * clamp(bp))), outline=(96, 205, 255, int(240 * clamp(bp))), width=3)
            draw_centered_text(d, "Available on Microsoft Store", by0 + 19, get_font(FONT_BOLD, 30), (255, 255, 255, int(255 * clamp(bp))))

            draw_centered_text(d, "100% Offline Windows Desktop App  •  H.264 MP4 & GIF", 762, get_font(FONT_MONO, 19), (148, 163, 184, a_s))
            frame.alpha_composite(ov)

            # Soft cross-in from Scene 6
            if lt < 0.45:
                prev_fr, _ = compose_app_window(export_done, backdrop, 720, 460, 1.10, shadow_layer_cache=shadow_cache)
                frame = Image.blend(prev_fr, frame, ease_in_out_cubic(lt / 0.45))

            # Gentle fade to deep obsidian on last 0.4s
            if t > 29.6:
                fp = (t - 29.6) / 0.4
                frame = Image.blend(frame, Image.new("RGBA", (W, H), (8, 10, 15, 255)), clamp(fp))

        proc.stdin.write(frame.convert("RGB").tobytes())
        if fi % 150 == 0:
            print(f"[trailer] Rendered frame {fi}/{TOTAL_FRAMES} ({t:.1f}s)")

    proc.stdin.close()
    stderr_out = proc.stderr.read().decode("utf-8", errors="ignore")
    rc = proc.wait()
    if rc != 0:
        print("[trailer] ffmpeg error:\n", stderr_out)
        raise SystemExit(rc)

    sz_mb = OUT_VIDEO.stat().st_size / (1024 * 1024)
    print(f"[trailer] DONE! {OUT_VIDEO} ({sz_mb:.2f} MB) in {time.time() - t_start:.1f}s")


if __name__ == "__main__":
    main()
