#!/usr/bin/env python3
"""
Captures real RetroCut Fluent Studio UI sequences and DOM coordinates via Playwright
for the 1920x1080 Microsoft Store Launch Trailer and visual showcase.
"""
import json
import os
import socket
import subprocess
import sys
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

REPO_DIR = Path("/home/antigravity/Yassir-Essabbahy/xp-editor-desktop-app")
OUT_DIR = Path("/tmp/retrocut_trailer_raw")
PORT = 5173
BASE_URL = f"http://127.0.0.1:{PORT}/"


def port_open(port: int) -> bool:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.settimeout(0.5)
        return s.connect_ex(("127.0.0.1", port)) == 0


def start_preview_server():
    if port_open(PORT):
        print(f"[capture] Preview server already listening on {PORT}")
        return None
    print(f"[capture] Starting npx vite preview on port {PORT}...")
    proc = subprocess.Popen(
        ["npx", "vite", "preview", "--port", str(PORT), "--host", "127.0.0.1", "--strictPort"],
        cwd=str(REPO_DIR),
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
    )
    for _ in range(40):
        if port_open(PORT):
            print("[capture] Preview server ready.")
            return proc
        time.sleep(0.25)
    raise RuntimeError("Vite preview server did not start in time")


def wait_images(page, timeout_ms=8000):
    page.wait_for_function(
        """() => Array.from(document.images).every(img => img.complete && img.naturalWidth > 0)""",
        timeout=timeout_ms,
    )


def bbox_center(locator):
    box = locator.bounding_box()
    if not box:
        return None
    return {"x": round(box["x"] + box["width"] / 2, 1), "y": round(box["y"] + box["height"] / 2, 1), "w": round(box["width"], 1), "h": round(box["height"], 1)}


def seek_timeline(page, seconds: float, pps: float = 54.0):
    # Target the rulerRef element (second child of first row in .timeline-tracks-container)
    ruler = page.locator(".timeline-tracks-container > div").first.locator("> div").nth(1)
    box = ruler.bounding_box()
    if not box:
        raise RuntimeError("Timeline ruler not found")
    target_x = box["x"] + max(0.0, seconds) * pps
    target_y = box["y"] + box["height"] / 2
    page.mouse.click(target_x, target_y)
    page.wait_for_timeout(130)


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    server = start_preview_server()
    bad_responses = []
    console_errors = []
    coords = {}

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(
                executable_path="/usr/bin/google-chrome",
                headless=True,
                args=[
                    "--no-sandbox",
                    "--disable-setuid-sandbox",
                    "--disable-dev-shm-usage",
                    "--use-gl=angle",
                    "--use-angle=swiftshader-webgl",
                    "--enable-webgl",
                    "--enable-unsafe-swiftshader",
                    "--ignore-gpu-blocklist",
                ],
            )
            context = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1)
            page = context.new_page()

            def on_response(resp):
                if resp.status >= 400:
                    bad_responses.append({"url": resp.url, "status": resp.status})

            def on_console(msg):
                if msg.type == "error":
                    console_errors.append(msg.text)

            page.on("response", on_response)
            page.on("console", on_console)

            print("[capture] Opening", BASE_URL)
            page.goto(BASE_URL, wait_until="networkidle", timeout=30000)
            wait_images(page)
            page.wait_for_timeout(350)

            # Clear any leftover license state so initial screenshot is clean Free default
            page.evaluate("() => localStorage.removeItem('retrocut_license_v1')")
            page.reload(wait_until="networkidle")
            wait_images(page)
            page.wait_for_timeout(350)

            # Record key button coordinates in 1440x900 UI space
            coords["templates_btn"] = bbox_center(page.locator('button:has-text("Templates")').first)
            coords["go_pro_btn"] = bbox_center(page.locator('button:has-text("Go Pro")').first)
            coords["export_btn"] = bbox_center(page.locator('button:has-text("Export MP4")').first)
            coords["crt_pill_btn"] = bbox_center(page.locator('.stage-acrylic-pill button:has-text("CRT FX")').first)
            coords["themes_rail_btn"] = bbox_center(page.locator('button[aria-label="Themes"]').first)
            coords["crt_rail_btn"] = bbox_center(page.locator('button[aria-label="CRT FX"]').first)
            coords["elements_rail_btn"] = bbox_center(page.locator('button[aria-label="Elements"]').first)
            coords["layers_rail_btn"] = bbox_center(page.locator('button[aria-label="Layers"]').first)
            coords["play_btn"] = bbox_center(page.locator('button.play-btn').first)
            coords["motion_tab_btn"] = bbox_center(page.locator('button[role="tab"]:has-text("Motion")').first)

            # Capture Intro UI sequence (Classic Retro Desktop Intro, 0.6s -> 5.8s)
            print("[capture] Capturing intro_ui_00..15...")
            for i in range(16):
                t = 0.6 + (i / 15.0) * 5.2
                seek_timeline(page, t)
                if i == 10:
                    # Clean main showcase frame with live typing & Byte dialogue
                    page.screenshot(path=str(OUT_DIR / "fluent_01_main.png"))
                page.screenshot(path=str(OUT_DIR / f"intro_ui_{i:02d}.png"))

            # Showcase 2: Motion tab in right inspector
            seek_timeline(page, 3.8)
            page.locator('button[role="tab"]:has-text("Motion")').click()
            page.wait_for_timeout(160)
            page.screenshot(path=str(OUT_DIR / "fluent_04_motion_inspector.png"))

            # Showcase 3: Collapsed left drawer (wide canvas mode)
            page.locator('button[title="Collapse Sidebar"]').click()
            page.wait_for_timeout(160)
            page.screenshot(path=str(OUT_DIR / "fluent_02_collapsed_rail.png"))

            # Unlock Pro for Themes & CRT FX shots
            print("[capture] Unlocking Pro preview...")
            page.locator('button:has-text("Go Pro")').click()
            page.wait_for_timeout(200)
            page.locator('button:has-text("Unlock RetroCut Pro")').click()
            page.wait_for_timeout(250)
            # Close Pro modal by clicking backdrop top-left
            page.mouse.click(20, 20)
            page.wait_for_timeout(200)

            # Switch to Themes rail & apply Olive Homestead
            page.locator('button[aria-label="Themes"]').click()
            page.wait_for_timeout(220)
            wait_images(page)
            olive_btn = page.locator('button:has-text("Olive Homestead")').first
            coords["olive_theme_btn"] = bbox_center(olive_btn)
            olive_btn.click()
            page.wait_for_timeout(220)
            page.screenshot(path=str(OUT_DIR / "rail_themes.png"))

            # Switch to CRT FX rail & enable CRT
            page.locator('button[aria-label="CRT FX"]').click()
            page.wait_for_timeout(200)
            crt_toggle = page.locator('.fluent-drawer button:has-text("OFF")').first
            if crt_toggle.count() > 0:
                crt_toggle.click()
                page.wait_for_timeout(200)
            page.screenshot(path=str(OUT_DIR / "rail_crt.png"))
            page.screenshot(path=str(OUT_DIR / "fluent_03_themes_crt_drawer.png"))

            # Open Templates Hub and record card positions
            print("[capture] Capturing Templates Hub...")
            page.locator('button:has-text("Templates")').click()
            page.wait_for_timeout(260)
            wait_images(page)
            coords["tpl_cascade"] = bbox_center(page.locator('text="Error Cascade + BSOD Meme"').first)
            coords["tpl_terminal"] = bbox_center(page.locator('text="CRT Terminal & File Transfer"').first)
            coords["tpl_vertical"] = bbox_center(page.locator('text="9:16 Retro Messenger Story"').first)
            page.screenshot(path=str(OUT_DIR / "templates_modal.png"))

            # Load Error Cascade + BSOD Meme
            print("[capture] Capturing Error Cascade + BSOD...")
            page.locator('text="Error Cascade + BSOD Meme"').first.click()
            page.wait_for_timeout(280)
            wait_images(page)
            # Re-apply Olive Homestead for vivid visual variety in trailer
            page.locator('button[aria-label="Themes"]').click()
            page.wait_for_timeout(180)
            page.locator('button:has-text("Olive Homestead")').first.click()
            page.wait_for_timeout(180)
            page.locator('button[aria-label="CRT FX"]').click()
            page.wait_for_timeout(150)

            for i in range(18):
                t = 2.6 + (i / 17.0) * 2.7
                seek_timeline(page, t)
                page.screenshot(path=str(OUT_DIR / f"cascade_{i:02d}.png"))

            for i in range(5):
                t = 5.65 + (i / 4.0) * 1.85
                seek_timeline(page, t)
                page.screenshot(path=str(OUT_DIR / f"bsod_{i:02d}.png"))

            # Load CRT Terminal & File Transfer (4:3 CRT)
            print("[capture] Capturing 4:3 CRT Terminal...")
            page.locator('button:has-text("Templates")').click()
            page.wait_for_timeout(220)
            page.locator('text="CRT Terminal & File Transfer"').first.click()
            page.wait_for_timeout(260)
            wait_images(page)
            for i in range(14):
                t = 0.8 + (i / 13.0) * 6.0
                seek_timeline(page, t)
                page.screenshot(path=str(OUT_DIR / f"terminal_{i:02d}.png"))

            # Load 9:16 Retro Messenger Story
            print("[capture] Capturing 9:16 Vertical Messenger...")
            page.locator('button:has-text("Templates")').click()
            page.wait_for_timeout(220)
            page.locator('text="9:16 Retro Messenger Story"').first.click()
            page.wait_for_timeout(260)
            wait_images(page)
            for i in range(12):
                t = 0.6 + (i / 11.0) * 7.6
                seek_timeline(page, t)
                page.screenshot(path=str(OUT_DIR / f"vertical_{i:02d}.png"))

            # Load Classic Retro Desktop Intro briefly? Actually let's switch to Error Cascade or Classic Intro for Export modal
            page.locator('button:has-text("Templates")').click()
            page.wait_for_timeout(200)
            page.locator('text="Classic Retro Desktop Intro"').first.click()
            page.wait_for_timeout(250)
            seek_timeline(page, 3.2)

            # Open Export Modal
            print("[capture] Capturing Export Modal...")
            page.locator('button:has-text("Export MP4")').first.click()
            page.wait_for_timeout(260)
            modal_btn = page.locator('button:has-text("Export MP4")').last
            coords["modal_export_btn"] = bbox_center(modal_btn)
            page.screenshot(path=str(OUT_DIR / "export_modal.png"))

            # Trigger fast export to capture real Render Complete state
            print("[capture] Triggering real offline MP4 export...")
            # Select 1280x720 (default for Classic Intro) and click Export MP4
            modal_btn.click()
            try:
                page.wait_for_selector('text="Render Complete!"', timeout=45000)
                page.wait_for_timeout(250)
                print("[capture] Export completed cleanly!")
            except Exception as exc:
                print(f"[capture] Export wait timed out/fallback: {exc}")
            page.screenshot(path=str(OUT_DIR / "export_done.png"))

            browser.close()
    finally:
        if server is not None:
            server.terminate()
            try:
                server.wait(timeout=5)
            except subprocess.TimeoutExpired:
                server.kill()

    (OUT_DIR / "coords.json").write_text(json.dumps(coords, indent=2))
    print(f"[capture] Saved coords.json ({len(coords)} anchors)")

    if bad_responses:
        print(f"[capture] WARNING — {len(bad_responses)} HTTP >=400 responses:")
        for item in bad_responses[:20]:
            print("  ", item["status"], item["url"])
    else:
        print("[capture] OK — zero HTTP >=400 responses across all assets!")

    if console_errors:
        print(f"[capture] Console errors ({len(console_errors)}):")
        for e in console_errors[:10]:
            print("  ", e)
    else:
        print("[capture] OK — zero console errors!")

    pngs = sorted(OUT_DIR.glob("*.png"))
    print(f"[capture] Total captured PNGs: {len(pngs)}")


if __name__ == "__main__":
    main()
