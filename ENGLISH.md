# Desktop Replay

[Try the editor](https://yesterdayinternet.github.io/desktop-replay/) or open `docs/index.html` locally. This is an original, fictional desktop set inspired by the early Chinese web—sparked by the *Millennium Internet Urban Legends* (《千禧网络怪谈》) video series by **jadespart**. Built not by a video creator, but as an independent open-source engine to bring a little extra fun to everyday life. It runs entirely in a modern browser and is unaffiliated with the original video series.

1. The two names above the desktop switch viewpoints. The orange line is a draft its author deletes. The other person never sees it.
2. Press 播放 to play. Click a line in the script to jump to its key moment. Click 改写 to change its text or turn 打完删掉 (erase) into 发送 (send).
3. 导出 JSON exports the entire scene, including both people's drafts. 导入剧本 loads it again. Use fictional data. A reload discards unsaved changes.
4. Switch between three built-in clean-room millennium skins (XP Luna, XP Olive, Win2000 Classic), toggle the retro **CRT scanline** filter, open the browser-local **`.yipack` Visual Pack Builder** (`制作皮肤包`), or drop any local `.yipack` / `yi-skin/1` pack to customize wallpaper, `.woff2` bitmap fonts, icons, portraits, and sounds with zero server uploads.
5. Script multi-action timelines (`send`, `erase`, `post`, `shake` window nudge, `bubble` XP tray balloon, `status` online/offline grayscale avatar); explore the interactive File Explorer (`我的电脑`), multi-page offline IE6 browser, **Millennium Player** (`千禧听听 2008`) mini synth deck, or try the *Midnight Mojibake · 2008* (`深夜乱码 · 2008`) folklore demo ([direct link](https://yesterdayinternet.github.io/desktop-replay/?demo=folklore&crt=1)) and decode the real UTF-8↔GBK clue inside **Millennium Transcoder** (`千禧转码器`).
6. Need deterministic video/WebP/GIF output, side-by-side `.yipack` before/after comparison shots, or automated visual & cursor-continuity regression checks without npm installs? Run `node tools/render.js --mode mp4 --demo folklore --crt 1 --out dist/demo.mp4`, `node tools/render.js --mode compare --pack /path/to/local.yipack`, or `node tools/verify.js` (Node.js 22+ with local Chrome/Chromium and `ffmpeg`). See [`preview-yipack-compare.webp`](preview-yipack-compare.webp) for a local-only `.yipack` rendering ceiling comparison (no third-party assets are bundled in this repository).

The editor is in Chinese. [Scene example](FORMAT.md) · [`.yipack` spec](YIPACK.md) · [Discussion](https://github.com/YesterdayInternet/desktop-replay/discussions) · [MIT](LICENSE)

Contributions in English or Chinese are welcome. For a first PR, try reordering script lines or adding a timeline boundary test. Use Node.js 22+ and run `node --test test/*.test.js`. No dependency installation is required.
