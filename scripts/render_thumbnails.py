#!/usr/bin/env python3
"""
Renders 3 high-impact, 1920x1080 PNG Microsoft Store / YouTube thumbnail variations
for RetroCut using Playwright + HTML/CSS 3D transforms, true Inter 900 typography,
and RetroCut's own high-res assets and real Fluent Studio captures.
"""
import base64
import shutil
from pathlib import Path
from playwright.sync_api import sync_playwright

REPO = Path("/home/antigravity/Yassir-Essabbahy/xp-editor-desktop-app")
RAW = Path("/tmp/retrocut_trailer_raw")
OUT = REPO / "trailer" / "thumbnails"
ART_OUT = Path(
    "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/"
    "823ec5cc-416a-4899-8fda-04b446952238/thumbnail_options"
)
INTER_DIR = REPO / "node_modules/@fontsource/inter/files"
MONO_DIR = REPO / "node_modules/@fontsource/jetbrains-mono/files"


def data_uri(path: Path, mime: str) -> str:
    b64 = base64.b64encode(path.read_bytes()).decode("ascii")
    return f"data:{mime};base64,{b64}"


def build_font_css() -> str:
    f700 = data_uri(INTER_DIR / "inter-latin-700-normal.woff2", "font/woff2")
    f800 = data_uri(INTER_DIR / "inter-latin-800-normal.woff2", "font/woff2")
    f900 = data_uri(INTER_DIR / "inter-latin-900-normal.woff2", "font/woff2")
    m500 = data_uri(MONO_DIR / "jetbrains-mono-latin-500-normal.woff2", "font/woff2")
    return f"""
    @font-face {{ font-family: 'Inter'; font-weight: 700; src: url('{f700}') format('woff2'); }}
    @font-face {{ font-family: 'Inter'; font-weight: 800; src: url('{f800}') format('woff2'); }}
    @font-face {{ font-family: 'Inter'; font-weight: 900; src: url('{f900}') format('woff2'); }}
    @font-face {{ font-family: 'JBMono'; font-weight: 500; src: url('{m500}') format('woff2'); }}
    * {{ box-sizing: border-box; margin: 0; padding: 0; }}
    html, body {{ width: 1920px; height: 1080px; overflow: hidden; font-family: 'Inter', sans-serif; }}
    """


def xp_error_dialog_html(title: str, msg: str, style: str = "", theme: str = "blue") -> str:
    if theme == "olive":
        border = "#5F7840"
        t_bg = "linear-gradient(180deg, #A9C086 0%, #86A060 22%, #6D8749 100%)"
        body_bg = "#F1EFE2"
    else:
        border = "#0046C7"
        t_bg = "linear-gradient(180deg, #3B9BFF 0%, #0C6AF2 18%, #0054E3 60%, #003EC2 100%)"
        body_bg = "#ECE9D8"
    return f"""
    <div style="
      position: absolute;
      width: 470px;
      border: 4px solid {border};
      border-top-left-radius: 12px;
      border-top-right-radius: 12px;
      background: {body_bg};
      box-shadow: 0 28px 65px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.28) inset;
      overflow: hidden;
      font-family: 'Inter', sans-serif;
      {style}
    ">
      <div style="
        height: 44px;
        background: {t_bg};
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 0 8px 0 14px;
        color: #fff;
        font-weight: 800;
        font-size: 19px;
        text-shadow: 0 1px 2px rgba(0,0,0,0.55);
      ">
        <div style="display:flex;align-items:center;gap:9px;">
          <span style="width:20px;height:20px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ff8787,#d91b1b 70%);border:2px solid #fff;display:inline-flex;align-items:center;justify-content:center;font-size:13px;font-weight:900;">×</span>
          <span>{title}</span>
        </div>
        <div style="
          width: 30px; height: 30px; border-radius: 5px;
          background: linear-gradient(180deg, #F07B60, #C93018);
          border: 2px solid rgba(255,255,255,0.7);
          display: flex; align-items: center; justify-content: center;
          font-size: 18px; font-weight: 900; line-height: 1;
        ">×</div>
      </div>
      <div style="padding: 24px 26px 22px; display: flex; flex-direction: column; gap: 20px;">
        <div style="display:flex;align-items:center;gap:18px;">
          <div style="
            width: 52px; height: 52px; flex-shrink: 0; border-radius: 50%;
            background: radial-gradient(circle at 32% 28%, #ff9b9b, #e02020 58%, #990d0d 100%);
            border: 3px solid #fff;
            box-shadow: 0 4px 10px rgba(0,0,0,0.28);
            display: flex; align-items: center; justify-content: center;
            color: #fff; font-size: 32px; font-weight: 900;
          ">×</div>
          <div style="color: #111827; font-size: 20px; font-weight: 700; line-height: 1.3;">{msg}</div>
        </div>
        <div style="display:flex;justify-content:center;">
          <div style="
            padding: 8px 42px;
            background: linear-gradient(180deg, #ffffff 0%, #e4e2d6 100%);
            border: 2px solid #003c74;
            border-radius: 5px;
            color: #111;
            font-weight: 700;
            font-size: 18px;
            box-shadow: inset 0 0 0 2px rgba(59,130,246,0.45);
          ">OK</div>
        </div>
      </div>
    </div>
    """


def html_option_1(assets: dict, font_css: str) -> str:
    """Option 1: Frutiger Aero Pop — Vivid nostalgia meadow + bold typography + Byte + readable Error Cascade."""
    cascade_html = "".join(
        xp_error_dialog_html(
            "Task Failed Successfully",
            "Too much 2001 nostalgia detected.",
            style=f"left: {790 + i * 38}px; top: {120 + i * 36}px; z-index: {10 + i}; transform: rotate(-2.5deg) scale({0.88 + i * 0.015:.3f}); opacity: {0.82 + i * 0.03:.2f};",
            theme="blue",
        )
        for i in range(6)
    )
    return f"""<!DOCTYPE html><html><head><style>{font_css}
    .canvas {{
      position: relative; width: 1920px; height: 1080px; overflow: hidden;
      background: #061b3a;
    }}
    .bg-meadow {{
      position: absolute; inset: -30px;
      background: url('{assets["meadow"]}') center/cover no-repeat;
      filter: saturate(1.22) contrast(1.06) brightness(0.95);
    }}
    .bg-scrim {{
      position: absolute; inset: 0;
      background:
        linear-gradient(102deg, rgba(4, 16, 40, 0.90) 0%, rgba(5, 28, 68, 0.72) 44%, rgba(6, 56, 128, 0.12) 76%, rgba(4, 24, 58, 0.35) 100%),
        radial-gradient(circle at 78% 28%, rgba(96, 205, 255, 0.42), transparent 52%);
    }}
    .scanlines {{
      position: absolute; inset: 0; pointer-events: none; z-index: 60;
      background: repeating-linear-gradient(to bottom, rgba(0,0,0,0.08) 0px, rgba(0,0,0,0.08) 2px, transparent 2px, transparent 6px);
    }}
    .aero-orb {{
      position: absolute; border-radius: 50%; pointer-events: none;
      background: radial-gradient(circle at 30% 30%, rgba(255,255,255,0.65), rgba(96,205,255,0.22) 55%, transparent 72%);
      filter: blur(1px);
    }}
    </style></head><body><div class="canvas">
      <div class="bg-meadow"></div>
      <div class="bg-scrim"></div>
      <div class="aero-orb" style="width:420px;height:420px;right:-100px;top:-110px;opacity:0.5;"></div>
      <div class="aero-orb" style="width:260px;height:260px;left:640px;bottom:-80px;opacity:0.35;"></div>

      <!-- Dramatic 3D-style readable Error Cascade -->
      <div style="position:absolute;inset:0;perspective:1400px;">
        {cascade_html}
      </div>

      <!-- Crisp cropped Fluent Studio mini badge peeking bottom-right -->
      <div style="
        position:absolute; right: 56px; bottom: 50px; width: 610px; height: 342px;
        border-radius: 18px; overflow: hidden; z-index: 25;
        border: 3px solid rgba(255,255,255,0.6);
        box-shadow: 0 28px 70px rgba(0,0,0,0.65), 0 0 36px rgba(96,205,255,0.35);
        transform: rotate(2.2deg);
      ">
        <img src="{assets['fluent_main']}" style="width:100%;height:100%;object-fit:cover;object-position:50% 42%;display:block;" />
      </div>

      <!-- Byte Mascot popping out BIG with crisp rim glow -->
      <img src="{assets['byte_cool']}" style="
        position: absolute; left: 660px; bottom: -16px; height: 470px; z-index: 35;
        filter: drop-shadow(0 0 28px rgba(96,205,255,0.65)) drop-shadow(0 24px 36px rgba(0,0,0,0.65));
        transform: rotate(-4deg);
      " />

      <!-- Left Hero Copy — HUGE, readable at 300px wide -->
      <div style="position:absolute; left: 96px; top: 118px; width: 760px; z-index: 40; display:flex; flex-direction:column;">
        <div style="display:flex;align-items:center;gap:20px;margin-bottom:34px;">
          <img src="{assets['logo']}" style="
            width: 96px; height: 96px; border-radius: 22px;
            box-shadow: 0 12px 32px rgba(0,0,0,0.5), 0 0 0 3px rgba(255,255,255,0.38);
          " />
          <div style="
            padding: 12px 26px; border-radius: 999px;
            background: rgba(0, 120, 212, 0.92);
            border: 2px solid rgba(156, 224, 255, 0.95);
            color: #fff; font-size: 22px; font-weight: 800; letter-spacing: 0.08em;
            box-shadow: 0 10px 26px rgba(0,120,212,0.55);
          ">WINDOWS 2000s EDITOR</div>
        </div>

        <div style="
          font-size: 158px; font-weight: 900; line-height: 0.92; letter-spacing: -0.045em;
          background: linear-gradient(180deg, #FFFFFF 0%, #E0F4FF 55%, #7DD3FC 100%);
          -webkit-background-clip: text; -webkit-text-fill-color: transparent;
          filter: drop-shadow(0 10px 0 rgba(0,48,118,0.85)) drop-shadow(0 20px 36px rgba(0,0,0,0.65));
        ">RetroCut</div>

        <div style="
          margin-top: 26px;
          font-size: 64px; font-weight: 900; line-height: 1.06; letter-spacing: -0.025em;
          color: #FDE047;
          text-shadow: 0 6px 0 rgba(120,53,15,0.85), 0 16px 32px rgba(0,0,0,0.7);
        ">MAKE IT 2001.</div>

        <div style="
          margin-top: 24px;
          font-size: 31px; font-weight: 700; color: rgba(241,245,249,0.96);
          text-shadow: 0 3px 14px rgba(0,0,0,0.75);
          max-width: 620px; line-height: 1.3;
        ">Error cascades, CRT glow, retro chats &amp; instant MP4 export.</div>

        <div style="margin-top: 44px; display:flex; align-items:center; gap: 18px;">
          <div style="
            padding: 18px 38px; border-radius: 999px;
            background: linear-gradient(180deg, #4ADE80 0%, #16A34A 100%);
            border: 3px solid rgba(255,255,255,0.8);
            color: #052e16; font-size: 27px; font-weight: 900; letter-spacing: 0.02em;
            box-shadow: 0 12px 30px rgba(22,163,74,0.55);
          ">FREE DOWNLOAD</div>
          <div style="
            font-family: 'JBMono', monospace; font-size: 22px; font-weight: 500;
            color: #bae6fd; text-shadow: 0 2px 10px rgba(0,0,0,0.7);
          ">Microsoft Store</div>
        </div>
      </div>

      <div class="scanlines"></div>
    </div></body></html>"""


def html_option_2(assets: dict, font_css: str) -> str:
    """Option 2: Viral Creator Split — Electric neon cyber-aero contrast, huge hook, 9:16 phone + terminal + cascade."""
    return f"""<!DOCTYPE html><html><head><style>{font_css}
    .canvas {{
      position: relative; width: 1920px; height: 1080px; overflow: hidden;
      background:
        radial-gradient(circle at 22% 20%, rgba(0,120,212,0.55), transparent 48%),
        radial-gradient(circle at 82% 76%, rgba(16,185,129,0.42), transparent 52%),
        radial-gradient(circle at 70% 18%, rgba(245,158,11,0.28), transparent 40%),
        #070b14;
    }}
    .bg-crystal {{
      position: absolute; inset: 0;
      background: url('{assets["crystal"]}') center/cover no-repeat;
      opacity: 0.34;
      filter: saturate(1.4) contrast(1.15);
    }}
    .grid {{
      position: absolute; inset: 0;
      background-image:
        linear-gradient(rgba(96,205,255,0.08) 1px, transparent 1px),
        linear-gradient(90deg, rgba(96,205,255,0.08) 1px, transparent 1px);
      background-size: 72px 72px;
      mask-image: radial-gradient(circle at 50% 50%, black 30%, transparent 88%);
    }}
    .stripe {{
      position: absolute; width: 2200px; height: 120px; left: -140px; top: 470px;
      background: linear-gradient(90deg, rgba(0,120,212,0.0), rgba(96,205,255,0.18), rgba(250,204,21,0.14), rgba(0,120,212,0.0));
      transform: rotate(-7deg); filter: blur(18px);
    }}
    </style></head><body><div class="canvas">
      <div class="bg-crystal"></div>
      <div class="grid"></div>
      <div class="stripe"></div>

      <!-- Back floating card: 4:3 CRT Terminal -->
      <div style="
        position:absolute; left: 820px; top: 82px; width: 650px; height: 420px;
        border-radius: 20px; overflow: hidden;
        border: 3px solid rgba(74, 222, 128, 0.72);
        box-shadow: 0 30px 70px rgba(0,0,0,0.75), 0 0 40px rgba(74,222,128,0.28);
        transform: rotate(-5.5deg);
      ">
        <img src="{assets['terminal']}" style="width:100%;height:100%;object-fit:cover;object-position:50% 38%;display:block;" />
      </div>

      <!-- Front-right floating card: Olive Error Cascade -->
      <div style="
        position:absolute; left: 950px; top: 425px; width: 680px; height: 430px;
        border-radius: 22px; overflow: hidden; z-index: 15;
        border: 4px solid rgba(250, 204, 21, 0.9);
        box-shadow: 0 34px 80px rgba(0,0,0,0.82), 0 0 45px rgba(250,204,21,0.32);
        transform: rotate(3.2deg);
      ">
        <img src="{assets['cascade']}" style="width:100%;height:100%;object-fit:cover;object-position:50% 38%;display:block;" />
      </div>

      <!-- 9:16 Vertical Phone Mockup floating far right -->
      <div style="
        position:absolute; right: 56px; top: 105px; width: 325px; height: 610px;
        border-radius: 38px; overflow: hidden; z-index: 25;
        background: #0b1020; padding: 10px;
        border: 4px solid rgba(255,255,255,0.85);
        box-shadow: 0 36px 90px rgba(0,0,0,0.85), 0 0 50px rgba(96,205,255,0.45);
        transform: rotate(6deg);
      ">
        <img src="{assets['vertical']}" style="width:100%;height:100%;border-radius:26px;object-fit:cover;object-position:50% 38%;transform:scale(1.65);display:block;" />
      </div>

      <!-- Byte Mascot bottom-center -->
      <img src="{assets['byte_cool']}" style="
        position: absolute; left: 660px; bottom: 0px; height: 340px; z-index: 32;
        filter: drop-shadow(0 0 28px rgba(96,205,255,0.75)) drop-shadow(0 20px 30px rgba(0,0,0,0.8));
        transform: rotate(-6deg);
      " />

      <!-- Bold YouTube / Store Hook Left -->
      <div style="position:absolute; left: 86px; top: 112px; width: 760px; z-index: 40; display:flex; flex-direction:column;">
        <div style="display:flex;align-items:center;gap:18px;margin-bottom:44px;">
          <img src="{assets['logo']}" style="width:82px;height:82px;border-radius:20px;box-shadow:0 10px 28px rgba(0,0,0,0.6), 0 0 0 3px rgba(96,205,255,0.65);" />
          <div>
            <div style="font-size:38px;font-weight:900;color:#fff;letter-spacing:-0.02em;line-height:1;">RetroCut</div>
            <div style="font-family:'JBMono',monospace;font-size:17px;color:#60cdff;margin-top:4px;letter-spacing:0.06em;">OFFICIAL TRAILER</div>
          </div>
        </div>

        <div style="
          font-size: 132px; font-weight: 900; line-height: 0.90; letter-spacing: -0.045em;
          color: #FFFFFF;
          text-shadow: 0 10px 0 #0b3a82, 0 22px 45px rgba(0,0,0,0.85);
        ">EDIT</div>
        <div style="
          font-size: 126px; font-weight: 900; line-height: 0.90; letter-spacing: -0.045em;
          color: #FFFFFF;
          text-shadow: 0 10px 0 #0b3a82, 0 22px 45px rgba(0,0,0,0.85);
        ">LIKE IT'S</div>
        <div style="
          display: inline-block; align-self: flex-start;
          margin-top: 12px;
          padding: 6px 28px 10px;
          background: linear-gradient(135deg, #FACC15 0%, #F59E0B 100%);
          border-radius: 20px;
          transform: rotate(-2.5deg);
          box-shadow: 0 14px 36px rgba(245,158,11,0.48), 0 0 0 4px rgba(255,255,255,0.65);
        ">
          <span style="font-size: 140px; font-weight: 900; line-height: 0.95; letter-spacing: -0.045em; color: #090d16;">2001</span>
        </div>

        <div style="
          margin-top: 48px;
          display: inline-flex; align-items: center; gap: 16px;
          font-size: 28px; font-weight: 800; color: #e2e8f0;
          text-shadow: 0 4px 16px rgba(0,0,0,0.8);
        ">
          <span style="color:#4ade80;">●</span> 16:9 &nbsp;
          <span style="color:#60cdff;">●</span> 9:16 &nbsp;
          <span style="color:#facc15;">●</span> CRT FX &nbsp;
          <span style="color:#f87171;">●</span> BSOD
        </div>
      </div>
    </div></body></html>"""


def html_option_3(assets: dict, font_css: str) -> str:
    """Option 3: Clean Studio Hero — Apple / Screen Studio / Microsoft Store Featured editorial aesthetic."""
    return f"""<!DOCTYPE html><html><head><style>{font_css}
    .canvas {{
      position: relative; width: 1920px; height: 1080px; overflow: hidden;
      background:
        radial-gradient(ellipse at 50% -10%, rgba(0,120,212,0.52), transparent 55%),
        radial-gradient(circle at 14% 85%, rgba(96,205,255,0.22), transparent 45%),
        radial-gradient(circle at 90% 80%, rgba(16,185,129,0.20), transparent 45%),
        linear-gradient(180deg, #0b1019 0%, #06090f 100%);
    }}
    .dots {{
      position: absolute; inset: 0;
      background-image: radial-gradient(rgba(255,255,255,0.09) 1.5px, transparent 1.5px);
      background-size: 38px 38px;
      mask-image: linear-gradient(180deg, rgba(0,0,0,0.9), rgba(0,0,0,0.1));
    }}
    </style></head><body><div class="canvas">
      <div class="dots"></div>

      <!-- Top Centered Crisp Brand Header -->
      <div style="
        position:absolute; top: 46px; left: 0; right: 0;
        display:flex; flex-direction:column; align-items:center; gap: 18px; z-index: 30;
      ">
        <div style="display:flex;align-items:center;gap:20px;">
          <img src="{assets['logo']}" style="width:76px;height:76px;border-radius:18px;box-shadow:0 12px 32px rgba(0,120,212,0.45), 0 0 0 2px rgba(255,255,255,0.24);" />
          <span style="
            font-size: 86px; font-weight: 900; letter-spacing: -0.04em;
            background: linear-gradient(180deg, #FFFFFF 0%, #CBD5E1 100%);
            -webkit-background-clip: text; -webkit-text-fill-color: transparent;
          ">RetroCut</span>
          <span style="
            margin-left: 8px; padding: 10px 22px; border-radius: 999px;
            background: rgba(96,205,255,0.14); border: 2px solid rgba(96,205,255,0.55);
            color: #60cdff; font-size: 20px; font-weight: 800; letter-spacing: 0.08em;
          ">FREE FOR WINDOWS</span>
        </div>
        <div style="
          font-size: 34px; font-weight: 700; color: #94a3b8; letter-spacing: -0.01em;
        ">The modern studio for <span style="color:#f8fafc;">nostalgic 2000s videos</span></div>
      </div>

      <!-- Giant Centered 3D-Lifted Fluent Studio Hero Window -->
      <div style="position:absolute; left: 170px; right: 170px; top: 248px; height: 800px; perspective: 1800px; z-index: 20;">
        <div style="
          width: 100%; height: 100%;
          border-radius: 24px; overflow: hidden;
          border: 2px solid rgba(255,255,255,0.24);
          box-shadow:
            0 48px 110px rgba(0,0,0,0.88),
            0 0 80px rgba(0,120,212,0.32),
            0 0 0 1px rgba(96,205,255,0.32) inset;
          transform: rotateX(7deg);
          transform-origin: center top;
        ">
          <img src="{assets['cascade']}" style="width:100%;height:100%;object-fit:cover;object-position:50% 0%;display:block;" />
        </div>
      </div>

      <!-- Glossy Play Button Overlay -->
      <div style="
        position:absolute; left: 50%; top: 575px; transform: translate(-50%, -50%);
        width: 148px; height: 148px; border-radius: 50%; z-index: 35;
        background: linear-gradient(180deg, rgba(0,136,240,0.95) 0%, rgba(0,90,180,0.95) 100%);
        border: 4px solid rgba(255,255,255,0.92);
        box-shadow: 0 24px 60px rgba(0,0,0,0.65), 0 0 60px rgba(96,205,255,0.65);
        display:flex; align-items:center; justify-content:center;
      ">
        <div style="
          width: 0; height: 0; margin-left: 14px;
          border-top: 30px solid transparent;
          border-bottom: 30px solid transparent;
          border-left: 52px solid #ffffff;
        "></div>
      </div>

      <!-- Byte Peeking Bottom-Right -->
      <img src="{assets['byte_idle']}" style="
        position:absolute; right: 54px; bottom: 0px; height: 330px; z-index: 40;
        filter: drop-shadow(0 0 26px rgba(96,205,255,0.55)) drop-shadow(0 20px 30px rgba(0,0,0,0.85));
      " />
      <div style="
        position:absolute; right: 270px; bottom: 215px; z-index: 41;
        background: #FFFFE1; color: #111; border: 3px solid #111; border-radius: 16px;
        padding: 14px 22px; font-size: 22px; font-weight: 800;
        box-shadow: 0 14px 32px rgba(0,0,0,0.5);
        transform: rotate(-3deg);
      ">Zero subscriptions! ✨</div>
    </div></body></html>"""


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    ART_OUT.mkdir(parents=True, exist_ok=True)

    assets = {
        "logo": data_uri(REPO / "public/assets/retro/ui/retrocut_logo.png", "image/png"),
        "meadow": data_uri(REPO / "public/assets/retro/wallpapers/meadow_hills.jpg", "image/jpeg"),
        "crystal": data_uri(REPO / "public/assets/retro/wallpapers/cyber_crystal.jpg", "image/jpeg"),
        "byte_cool": data_uri(REPO / "public/assets/retro/assistants/byte/byte_cool.png", "image/png"),
        "byte_idle": data_uri(REPO / "public/assets/retro/assistants/byte/byte_idle.png", "image/png"),
        "fluent_main": data_uri(RAW / "fluent_01_main.png", "image/png"),
        "cascade": data_uri(RAW / "cascade_14.png", "image/png"),
        "terminal": data_uri(RAW / "terminal_10.png", "image/png"),
        "vertical": data_uri(RAW / "vertical_10.png", "image/png"),
    }
    font_css = build_font_css()

    variants = [
        ("thumb_01_frutiger_aero_pop.png", html_option_1(assets, font_css)),
        ("thumb_02_viral_creator_split.png", html_option_2(assets, font_css)),
        ("thumb_03_clean_studio_hero.png", html_option_3(assets, font_css)),
    ]

    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path="/usr/bin/google-chrome",
            headless=True,
            args=["--no-sandbox", "--disable-dev-shm-usage"],
        )
        page = browser.new_page(viewport={"width": 1920, "height": 1080}, device_scale_factor=1)
        for fname, html in variants:
            page.set_content(html, wait_until="load")
            page.evaluate("() => document.fonts.ready")
            page.wait_for_timeout(120)
            out_path = OUT / fname
            page.screenshot(path=str(out_path))
            shutil.copy2(out_path, ART_OUT / fname)
            print(f"[thumb] Rendered {out_path.name} ({out_path.stat().st_size // 1024} KB)")
        browser.close()

    # Copy Option 1 as default active Store thumbnail until user picks
    default_src = OUT / "thumb_01_frutiger_aero_pop.png"
    shutil.copy2(default_src, REPO / "trailer" / "RetroCut_Trailer_Thumbnail_1080p.png")
    print("[thumb] Updated trailer/RetroCut_Trailer_Thumbnail_1080p.png with Option 1.")


if __name__ == "__main__":
    main()
