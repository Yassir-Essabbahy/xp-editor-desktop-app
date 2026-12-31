# RetroCut — Microsoft Store Launch & Monetization Guide

## 1. Monetization Strategy (Built for a First Indie App with Minimal Marketing)

**Chosen Model: Freemium (Free Download) + One-Time "RetroCut Pro" Lifetime Unlock (Store-supplied price)**

Why this wins for your first Microsoft Store release:
1. **Organic Store Search Discovery:** Free apps receive 10–30× more installs from Microsoft Store search (*"retro video editor"*, *"2000s video maker"*, *"meme video editor"*) than paid-upfront apps with 0 reviews.
2. **Organic Viral Distribution:** Creators posting 9:16 TikTok/Shorts/Reels exported on the Free tier carry a subtle, tasteful `Made with RetroCut` corner badge — turning every exported video into free word-of-mouth marketing.
3. **High Conversion, Zero Subscription Fatigue:** Indie video makers dislike monthly subscriptions. A one-time **Microsoft Store Durable Add-On** (Store-supplied pricing) converts reliably while keeping Store ratings high (4.5★+).

| Feature | Free Edition | RetroCut Pro (one-time) |
| :--- | :---: | :---: |
| Full timeline, keyframes, Byte mascot, BSOD, Terminal, Messenger, Progress Dialog | ✅ | ✅ |
| 720p & 1080p @ 30fps MP4, Animated GIF & WebM export | ✅ | ✅ |
| 16:9, 9:16 Vertical (Reels/Shorts), 1:1 Square, 4:3 CRT ratios | ✅ | ✅ |
| 4K UHD & 60 FPS high-bitrate export | — | ✅ |
| Zero corner watermark (clean commercial export) | — | ✅ |
| CRT Scanlines / Vignette / Chromatic Post-FX & Error Cascade Generator | — | ✅ |
| All 4 Retro OS Themes (Olive, Silver, Classic 2000) & all 8 Wallpapers | Classic Blue + 4 | All 4 + All 8 |
| Unlimited Custom Timeline Tracks | 4 Tracks | Unlimited |

---

## 2. Pre-Submission Steps in Microsoft Partner Center

1. **Reserve App Name:** Reserve **RetroCut** (or *RetroCut — Retro Desktop Video Editor*) in Partner Center. Do **not** include the trademarked words "Microsoft" or "Windows XP" in the title.
2. **Create Durable Add-On:** In Partner Center → *Add-ons* → Durable Add-On **`RetroCut.Pro.Lifetime`** (Store ID **`9MZ9GBKC21MK`**, configured in `src/utils/licensing.ts` and `src-tauri/src/store_license.rs`). Pricing is read dynamically from the Microsoft Store at runtime.
3. **Update MSIX Identity:** Edit `packaging/msix/AppxManifest.xml` and replace `Name` and `Publisher="CN=..."` with the exact values from Partner Center → *Product Identity*.
4. **Build the MSIX:**
   - Automatically via GitHub Actions (`.github/workflows/build-windows-msix.yml`), OR
   - Locally on Windows 10/11:
     ```powershell
     .\packaging\msix\build-msix.ps1 -Version "1.0.0.0"
     ```
5. **Run Windows App Certification Kit (WACK):** Test `dist-msix\RetroCut_x64.msix` in WACK before uploading to Partner Center. Partner Center automatically signs your MSIX for Store distribution (no paid EV code-signing certificate needed for Store MSIX!).

---

## 3. Ready-to-Use Microsoft Store Listing Copy

**Short Description:**
> Create nostalgic early-2000s desktop videos, error cascades, terminal stories, and retro social clips with built-in offline MP4 and GIF export.

**Search Keywords (7 max):**
`retro video editor`, `2000s video maker`, `meme editor`, `bsod maker`, `crt filter`, `desktop animation`, `gif maker`

**Privacy Policy (host on GitHub Pages / your site):**
> RetroCut editing, rendering, and export operate offline on your Windows device. Projects and media you import are stored locally on your device. RetroCut does not collect, transmit, store on external servers, or sell personal data, media files, project files, or usage telemetry. Optional Microsoft Store license checks, localized pricing lookup, and in-app purchases use Microsoft Store OS services and are processed exclusively by the Microsoft Store.
