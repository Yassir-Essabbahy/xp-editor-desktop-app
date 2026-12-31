# RetroCut — Retro 2000s Desktop Video Editor

**RetroCut** is an offline-first desktop video editor built with **Tauri v2, React 18, TypeScript, and WebCodecs**, designed specifically for crafting early-2000s retro desktop videos, meme error cascades, live-typing terminal stories, nostalgic instant messenger skits, and 9:16/16:9/4:3 creator clips.

## Highlights
- **16 First-Class Retro Elements:** Retro Desktop Wallpapers, Live-Typing Notepad, Retro Web Browser, Retro Paint, Picture Viewer, Critical/Warning Dialogs, Interactive Taskbar + Start Menu, Desktop Icons, Animated Mouse Cursors with Click Ripples, Byte Desktop Buddy (6 poses + 16-frame animated sprite sheet + dialogue keyframes), Blue Screen of Death (BSOD), Animated File Copy Progress Dialog, Command Prompt (`cmd.exe`), 2000s Instant Messenger, Error Cascade Trail Generator, plus Video & Audio clips.
- **4 Retro OS Themes:** Classic Blue, Olive Homestead, Silver Metallic, and Classic 2000 Gray.
- **CRT & Analog Post-FX:** Live & exported scanlines, vignette, chromatic fringe, and subtle flicker.
- **Deterministic Offline Export:** Built-in H.264/AAC `.mp4` (WebCodecs + `mp4-muxer`), Animated `.gif` (`gifenc`), and `.webm` — zero external FFmpeg CLI required.
- **Portable `.rcproj` Project Bundles:** ZIP-based project archives bundling all imported images, video, and audio clips safely (backwards-compatible with legacy `.xpproj` files).
- **100% Original, Store-Safe Assets:** Custom-generated wallpapers, icons, cursors, Byte mascot, and 16 royalty-free synthesized WAV sound effects.
- **Microsoft Store Ready:** MSIX manifest (`packaging/msix/AppxManifest.xml`), PowerShell packager (`packaging/msix/build-msix.ps1`), GitHub Actions CI, and Freemium + One-Time Pro Durable Add-On licensing (`RetroCut.Pro.Lifetime` / `9MZ9GBKC21MK`, Store-supplied pricing).

## Development
```bash
npm install
npm run dev      # Web preview
npm run build    # TypeScript check + production Vite bundle
npm run tauri dev
```

See [MICROSOFT_STORE_GUIDE.md](./MICROSOFT_STORE_GUIDE.md) for MSIX packaging, WACK certification, and Microsoft Partner Center submission instructions.
