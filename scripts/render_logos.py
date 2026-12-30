#!/usr/bin/env python3
"""
Renders 3 modern, vector-sharp 1024x1024 RetroCut app logos via Playwright + SVG
(Fluent 2 Prism Cut, Kinetic R-Play, Modernized 2001 Glass Window) plus a scale preview sheet.
"""
import shutil
from pathlib import Path
from playwright.sync_api import sync_playwright

REPO = Path("/home/antigravity/Yassir-Essabbahy/xp-editor-desktop-app")
OUT_DIR = REPO / "trailer" / "logos"
ART_DIR = Path(
    "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/"
    "823ec5cc-416a-4899-8fda-04b446952238/logo_options"
)

LOGO_A_SVG = """
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
  <defs>
    <linearGradient id="bgA" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0EA5E9"/>
      <stop offset="48%" stop-color="#0078D4"/>
      <stop offset="100%" stop-color="#1E1B4B"/>
    </linearGradient>
    <radialGradient id="glowA" cx="0.28" cy="0.18" r="0.78">
      <stop offset="0%" stop-color="#67E8F9" stop-opacity="0.65"/>
      <stop offset="50%" stop-color="#38BDF8" stop-opacity="0.12"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="winGlass" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.26"/>
      <stop offset="100%" stop-color="#93C5FD" stop-opacity="0.09"/>
    </linearGradient>
    <linearGradient id="playTop" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FFFFFF"/>
      <stop offset="100%" stop-color="#BAE6FD"/>
    </linearGradient>
    <linearGradient id="playCut" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#4ADE80"/>
      <stop offset="100%" stop-color="#06B6D4"/>
    </linearGradient>
    <linearGradient id="cutLine" x1="0" y1="1" x2="1" y2="0">
      <stop offset="0%" stop-color="#FDE047"/>
      <stop offset="100%" stop-color="#FB7185"/>
    </linearGradient>
    <filter id="shA" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="22" stdDeviation="24" flood-color="#020617" flood-opacity="0.48"/>
    </filter>
    <filter id="shPlay" x="-25%" y="-25%" width="150%" height="150%">
      <feDropShadow dx="0" dy="14" stdDeviation="16" flood-color="#020617" flood-opacity="0.42"/>
    </filter>
    <clipPath id="squircleA">
      <rect x="44" y="44" width="936" height="936" rx="224"/>
    </clipPath>
    <clipPath id="halfTop">
      <polygon points="0,0 1024,0 1024,250 0,774"/>
    </clipPath>
    <clipPath id="halfBot">
      <polygon points="0,774 1024,250 1024,1024 0,1024"/>
    </clipPath>
  </defs>

  <!-- Main Fluent Squircle -->
  <g clip-path="url(#squircleA)">
    <rect x="44" y="44" width="936" height="936" fill="url(#bgA)"/>
    <rect x="44" y="44" width="936" height="936" fill="url(#glowA)"/>
    <!-- Subtle geometric sheen band -->
    <polygon points="0,0 640,0 240,1024 0,1024" fill="#FFFFFF" fill-opacity="0.06"/>

    <!-- Modern Retro OS Window Frame inside -->
    <g filter="url(#shA)">
      <rect x="164" y="196" width="696" height="632" rx="64" fill="url(#winGlass)" stroke="#FFFFFF" stroke-opacity="0.42" stroke-width="10"/>
      <!-- Top Titlebar -->
      <path d="M164 260 a64 64 0 0 1 64 -64 h568 a64 64 0 0 1 64 64 v56 h-696 z" fill="#FFFFFF" fill-opacity="0.22"/>
      <!-- Minimal Traffic Dots -->
      <circle cx="776" cy="256" r="20" fill="#FB7185"/>
      <circle cx="712" cy="256" r="20" fill="#FDE047"/>
      <circle cx="648" cy="256" r="20" fill="#4ADE80"/>
      <!-- Subtle filmstrip ticks on titlebar left -->
      <rect x="220" y="240" width="96" height="32" rx="16" fill="#FFFFFF" fill-opacity="0.5"/>
    </g>

    <!-- Sliced Play Arrow (Video Cut Concept) -->
    <g filter="url(#shPlay)">
      <!-- Upper slice shifted subtly up-left -->
      <g clip-path="url(#halfTop)" transform="translate(-14, -14)">
        <path d="M376 382 C376 350 412 332 438 350 L720 532 C744 548 744 584 720 600 L438 782 C412 800 376 782 376 750 Z" fill="url(#playTop)"/>
      </g>
      <!-- Lower slice shifted subtly down-right -->
      <g clip-path="url(#halfBot)" transform="translate(18, 16)">
        <path d="M376 382 C376 350 412 332 438 350 L720 532 C744 548 744 584 720 600 L438 782 C412 800 376 782 376 750 Z" fill="url(#playCut)"/>
      </g>
    </g>

    <!-- Razor Diagonal Timeline Cut Beam -->
    <line x1="252" y1="686" x2="778" y2="394" stroke="url(#cutLine)" stroke-width="18" stroke-linecap="round"/>
    <circle cx="778" cy="394" r="18" fill="#FFFFFF"/>
  </g>

  <!-- Crisp inner specular border -->
  <rect x="44" y="44" width="936" height="936" rx="224" fill="none" stroke="#FFFFFF" stroke-opacity="0.34" stroke-width="8"/>
</svg>
"""

LOGO_B_SVG = """
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
  <defs>
    <linearGradient id="bgB" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0F172A"/>
      <stop offset="55%" stop-color="#0C1F3E"/>
      <stop offset="100%" stop-color="#0B2E3B"/>
    </linearGradient>
    <radialGradient id="auraB1" cx="0.2" cy="0.18" r="0.7">
      <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="#38BDF8" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="auraB2" cx="0.88" cy="0.85" r="0.65">
      <stop offset="0%" stop-color="#10B981" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="#10B981" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="stemB" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FFFFFF"/>
      <stop offset="100%" stop-color="#BAE6FD"/>
    </linearGradient>
    <linearGradient id="playB" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#60CDFF"/>
      <stop offset="55%" stop-color="#34D399"/>
      <stop offset="100%" stop-color="#FACC15"/>
    </linearGradient>
    <filter id="shB" x="-25%" y="-25%" width="150%" height="150%">
      <feDropShadow dx="0" dy="18" stdDeviation="20" flood-color="#000000" flood-opacity="0.5"/>
    </filter>
    <clipPath id="sqB"><rect x="44" y="44" width="936" height="936" rx="224"/></clipPath>
  </defs>
  <g clip-path="url(#sqB)">
    <rect x="44" y="44" width="936" height="936" fill="url(#bgB)"/>
    <rect x="44" y="44" width="936" height="936" fill="url(#auraB1)"/>
    <rect x="44" y="44" width="936" height="936" fill="url(#auraB2)"/>

    <!-- Subtle rounded pixel-grid texture -->
    <g opacity="0.12" stroke="#93C5FD" stroke-width="2">
      <line x1="256" y1="44" x2="256" y2="980"/><line x1="512" y1="44" x2="512" y2="980"/><line x1="768" y1="44" x2="768" y2="980"/>
      <line x1="44" y1="256" x2="980" y2="256"/><line x1="44" y1="512" x2="980" y2="512"/><line x1="44" y1="768" x2="980" y2="768"/>
    </g>

    <!-- Bold Geometric Monogram "R" merging with Play Arrow -->
    <g filter="url(#shB)">
      <!-- Left vertical pillar of R (filmstrip notches inside) -->
      <rect x="228" y="208" width="156" height="608" rx="44" fill="url(#stemB)"/>
      <rect x="272" y="268" width="68" height="44" rx="14" fill="#0C1F3E" opacity="0.88"/>
      <rect x="272" y="368" width="68" height="44" rx="14" fill="#0C1F3E" opacity="0.88"/>
      <rect x="272" y="468" width="68" height="44" rx="14" fill="#0C1F3E" opacity="0.88"/>
      <rect x="272" y="568" width="68" height="44" rx="14" fill="#0C1F3E" opacity="0.88"/>
      <rect x="272" y="668" width="68" height="44" rx="14" fill="#0C1F3E" opacity="0.88"/>

      <!-- Upper bowl of R shaped like a crisp modern play wedge -->
      <path d="M430 226 C430 202 456 188 478 202 L788 386 C810 399 810 431 788 444 L478 628 C456 642 430 628 430 604 Z" fill="url(#playB)"/>

      <!-- Crisp bottom-right leg of R (dynamic video cut slant) -->
      <polygon points="444,578 584,522 798,816 632,816" fill="url(#stemB)"/>
    </g>
  </g>
  <rect x="44" y="44" width="936" height="936" rx="224" fill="none" stroke="url(#playB)" stroke-opacity="0.55" stroke-width="10"/>
</svg>
"""

LOGO_C_SVG = """
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
  <defs>
    <linearGradient id="bgC" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#38BDF8"/>
      <stop offset="52%" stop-color="#0284C7"/>
      <stop offset="100%" stop-color="#1E3A8A"/>
    </linearGradient>
    <linearGradient id="grassC" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#4ADE80"/>
      <stop offset="100%" stop-color="#15803D"/>
    </linearGradient>
    <linearGradient id="barBlue" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#60CDFF"/>
      <stop offset="100%" stop-color="#0057C8"/>
    </linearGradient>
    <linearGradient id="barAmber" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FDE047"/>
      <stop offset="100%" stop-color="#F59E0B"/>
    </linearGradient>
    <filter id="shC" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="20" stdDeviation="20" flood-color="#0F172A" flood-opacity="0.45"/>
    </filter>
    <clipPath id="sqC"><rect x="44" y="44" width="936" height="936" rx="224"/></clipPath>
  </defs>
  <g clip-path="url(#sqC)">
    <!-- Frutiger Aero Sky + Hill nod -->
    <rect x="44" y="44" width="936" height="936" fill="url(#bgC)"/>
    <ellipse cx="260" cy="180" rx="460" ry="300" fill="#FFFFFF" fill-opacity="0.22"/>
    <path d="M44 740 Q380 560 720 680 T980 620 L980 980 L44 980 Z" fill="url(#grassC)"/>
    <path d="M44 820 Q520 680 980 790 L980 980 L44 980 Z" fill="#166534" fill-opacity="0.35"/>

    <!-- Modernized Stacked Retro Cascade Windows -->
    <g filter="url(#shC)">
      <!-- Back window -->
      <rect x="176" y="196" width="520" height="390" rx="44" fill="#FFFFFF" fill-opacity="0.82" stroke="#FFFFFF" stroke-width="6"/>
      <path d="M176 240 a44 44 0 0 1 44 -44 h432 a44 44 0 0 1 44 44 v34 h-520 z" fill="url(#barAmber)"/>

      <!-- Mid window -->
      <rect x="252" y="294" width="520" height="390" rx="44" fill="#F8FAFC" fill-opacity="0.92" stroke="#FFFFFF" stroke-width="6"/>
      <path d="M252 338 a44 44 0 0 1 44 -44 h432 a44 44 0 0 1 44 44 v34 h-520 z" fill="#22C55E"/>

      <!-- Hero Front Window -->
      <rect x="328" y="392" width="520" height="404" rx="48" fill="#FFFFFF" stroke="#0057C8" stroke-width="8"/>
      <path d="M328 440 a48 48 0 0 1 48 -48 h424 a48 48 0 0 1 48 48 v46 h-520 z" fill="url(#barBlue)"/>
      <circle cx="792" cy="439" r="18" fill="#EF4444" stroke="#FFFFFF" stroke-width="4"/>

      <!-- Crisp Play Circle inside Front Window -->
      <circle cx="588" cy="634" r="108" fill="url(#bgC)"/>
      <path d="M554 580 C554 564 572 554 586 562 L666 616 C678 624 678 644 666 652 L586 706 C572 714 554 704 554 688 Z" fill="#FFFFFF"/>
    </g>
  </g>
  <rect x="44" y="44" width="936" height="936" rx="224" fill="none" stroke="#FFFFFF" stroke-opacity="0.5" stroke-width="10"/>
</svg>
"""


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    ART_DIR.mkdir(parents=True, exist_ok=True)

    svgs = {
        "logo_a_fluent_prism": LOGO_A_SVG,
        "logo_b_kinetic_r": LOGO_B_SVG,
        "logo_c_aero_cascade": LOGO_C_SVG,
    }

    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path="/usr/bin/google-chrome",
            headless=True,
            args=["--no-sandbox", "--disable-dev-shm-usage"],
        )
        page = browser.new_page(viewport={"width": 1024, "height": 1024}, device_scale_factor=1)
        for name, svg in svgs.items():
            svg_path = OUT_DIR / f"{name}.svg"
            svg_path.write_text(svg.strip(), encoding="utf-8")
            html = f"<!DOCTYPE html><html><body style='margin:0;background:transparent;width:1024px;height:1024px;overflow:hidden;'>{svg}</body></html>"
            page.set_content(html, wait_until="load")
            png_path = OUT_DIR / f"{name}.png"
            page.screenshot(path=str(png_path), omit_background=True)
            shutil.copy2(png_path, ART_DIR / f"{name}.png")
            print(f"[logo] Rendered {png_path.name} ({png_path.stat().st_size // 1024} KB)")

        # Render side-by-side comparison sheet (dark + light + small sizes)
        page.set_viewport_size({"width": 1680, "height": 760})
        import base64
        def b64(p_file):
            return "data:image/png;base64," + base64.b64encode(p_file.read_bytes()).decode("ascii")
        cards_html = ""
        labels = [
            ("logo_a_fluent_prism", "Logo A — Fluent Prism Cut", "Recommended • Native Win11 glass window + diagonal cut play"),
            ("logo_b_kinetic_r", "Logo B — Kinetic R-Play", "Minimal SaaS monogram • Filmstrip R + gradient play"),
            ("logo_c_aero_cascade", "Logo C — Modern 2001 Cascade", "Playful nostalgia • Stacked acrylic windows + meadow hill"),
        ]
        for key, title, sub in labels:
            uri = b64(OUT_DIR / f"{key}.png")
            cards_html += f"""
            <div style="flex:1;background:#161a24;border:1px solid rgba(255,255,255,0.1);border-radius:20px;padding:28px;display:flex;flex-direction:column;align-items:center;gap:18px;">
              <img src="{uri}" style="width:280px;height:280px;filter:drop-shadow(0 18px 34px rgba(0,0,0,0.55));" />
              <div style="text-align:center;">
                <div style="font-size:22px;font-weight:800;color:#fff;">{title}</div>
                <div style="font-size:13px;color:#94a3b8;margin-top:4px;">{sub}</div>
              </div>
              <div style="display:flex;align-items:center;gap:18px;background:#0b0e14;padding:12px 18px;border-radius:12px;border:1px solid rgba(255,255,255,0.07);">
                <img src="{uri}" style="width:64px;height:64px;" />
                <img src="{uri}" style="width:32px;height:32px;" />
                <div style="display:flex;align-items:center;gap:7px;padding:5px 10px;border-radius:7px;background:#1c202a;border:1px solid rgba(255,255,255,0.08);">
                  <img src="{uri}" style="width:20px;height:20px;" />
                  <span style="font-size:13px;font-weight:700;color:#f1f5f9;">RetroCut</span>
                </div>
              </div>
            </div>
            """
        comp_html = f"""<!DOCTYPE html><html><body style="margin:0;background:#0c1018;font-family:Inter,-apple-system,sans-serif;width:1680px;height:760px;padding:44px;box-sizing:border-box;display:flex;flex-direction:column;gap:28px;">
          <div style="text-align:center;">
            <div style="font-size:32px;font-weight:800;color:#fff;letter-spacing:-0.02em;">RetroCut — 3 Modern Logo Concepts</div>
            <div style="font-size:15px;color:#94a3b8;margin-top:6px;">Shown at 280px hero, 64px taskbar, 32px icon, and 20px titlebar scale</div>
          </div>
          <div style="display:flex;gap:24px;flex:1;align-items:stretch;">{cards_html}</div>
        </body></html>"""
        page.set_content(comp_html, wait_until="load")
        sheet_path = OUT_DIR / "logo_comparison_sheet.png"
        page.screenshot(path=str(sheet_path))
        shutil.copy2(sheet_path, ART_DIR / "logo_comparison_sheet.png")
        print(f"[logo] Rendered {sheet_path.name}")
        browser.close()


if __name__ == "__main__":
    main()
