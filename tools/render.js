// Zero-dependency deterministic renderer (Node 22+ built-in WebSocket + local Chrome CDP + ffmpeg).
// Usage:
//   node tools/render.js --mode shots                     # Refresh crisp 2x preview.webp & 1:1 preview-skins.webp
//   node tools/render.js --mode webp --out preview-demo.webp
//   node tools/render.js --mode mp4 --demo folklore --crt 1 --out dist/demo.mp4
'use strict'
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const http = require('node:http')
const { spawn, execFileSync } = require('node:child_process')

const ROOT = path.resolve(__dirname, '..')
const DOCS = path.join(ROOT, 'docs')

function parseArgs(argv) {
  const opts = {
    mode: 'mp4',
    demo: 'folklore',
    theme: 'xp-luna',
    crt: false,
    fps: 10,
    seat: 0,
    start: 0,
    end: 0,
    out: '',
    pack: '',
    script: '',
    retakeFrom: '',
  }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    const v = argv[i + 1]
    if (a === '--mode' && v) { opts.mode = v; i++ }
    else if (a === '--demo' && v) { opts.demo = v; i++ }
    else if (a === '--theme' && v) { opts.theme = v; i++ }
    else if (a === '--crt' && v) { opts.crt = v !== '0' && v !== 'false'; i++ }
    else if (a === '--fps' && v) { opts.fps = Math.max(4, Math.min(30, Number(v) || 10)); i++ }
    else if (a === '--seat' && v) { opts.seat = Number(v) ? 1 : 0; i++ }
    else if (a === '--start' && v) { opts.start = Math.max(0, Number(v) || 0); i++ }
    else if (a === '--end' && v) { opts.end = Math.max(0, Number(v) || 0); i++ }
    else if (a === '--out' && v) { opts.out = v; i++ }
    else if (a === '--pack' && v) { opts.pack = v; i++ }
    else if (a === '--script' && v) { opts.script = v; i++ }
    else if (a === '--retake-from' && v) { opts.retakeFrom = v; i++ }
  }
  return opts
}

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean)
  for (const p of candidates) {
    if (fs.existsSync(p)) return p
  }
  throw new Error('未找到本地 Chrome/Chromium，请通过环境变量 CHROME_PATH 指定路径')
}

function startStaticServer() {
  const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.png': 'image/png' }
  const server = http.createServer((req, res) => {
    const clean = (req.url || '/').split('?')[0]
    const rel = clean === '/' ? 'index.html' : clean.replace(/^\/+/, '')
    const full = path.resolve(DOCS, rel)
    if (!full.startsWith(DOCS) || !fs.existsSync(full)) {
      res.writeHead(404)
      return res.end('Not found')
    }
    res.writeHead(200, { 'Content-Type': mime[path.extname(full)] || 'application/octet-stream' })
    fs.createReadStream(full).pipe(res)
  })
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address()
      resolve({ server, url: `http://127.0.0.1:${port}/index.html` })
    })
  })
}

async function launchCdp(chromePath, width, height, scaleFactor = 2) {
  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'yi-chrome-'))
  const proc = spawn(
    chromePath,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--hide-scrollbars',
      `--window-size=${width},${height}`,
      `--force-device-scale-factor=${scaleFactor}`,
      `--user-data-dir=${profileDir}`,
      '--remote-debugging-port=0',
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'pipe'] },
  )
  const wsUrl = await new Promise((resolve, reject) => {
    let stderr = ''
    const timer = setTimeout(() => reject(new Error('Chrome 启动超时: ' + stderr)), 15000)
    proc.stderr.on('data', (chunk) => {
      stderr += chunk.toString()
      const m = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/)
      if (m) {
        clearTimeout(timer)
        resolve(m[1])
      }
    })
    proc.on('exit', (code) => {
      clearTimeout(timer)
      reject(new Error('Chrome 提前退出: ' + code + ' ' + stderr))
    })
  })
  const port = new URL(wsUrl).port
  const pages = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()
  const target = pages.find((p) => p.type === 'page') || pages[0]
  const ws = new WebSocket(target.webSocketDebuggerUrl)
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true })
    ws.addEventListener('error', reject, { once: true })
  })
  let seq = 0
  const pending = new Map()
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data)
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id)
      pending.delete(msg.id)
      if (msg.error) reject(new Error(msg.error.message))
      else resolve(msg.result)
    }
  })
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = ++seq
      pending.set(id, { resolve, reject })
      ws.send(JSON.stringify({ id, method, params }))
    })
  await send('Page.enable')
  await send('Runtime.enable')
  await send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: scaleFactor,
    mobile: false,
  })

  async function setViewport(w, h, dpr) {
    await send('Emulation.setDeviceMetricsOverride', {
      width: w,
      height: h,
      deviceScaleFactor: dpr,
      mobile: false,
    })
  }
  async function evalJs(expression) {
    const res = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
    if (res.exceptionDetails) throw new Error(res.exceptionDetails.text || 'JS eval error')
    return res.result?.value
  }
  async function screenshot(outPath, clip) {
    const params = { format: 'png' }
    if (clip) params.clip = { ...clip, scale: 1 }
    const { data } = await send('Page.captureScreenshot', params)
    fs.writeFileSync(outPath, Buffer.from(data, 'base64'))
  }
  async function close() {
    try { ws.close() } catch {}
    try { proc.kill('SIGTERM') } catch {}
    try { fs.rmSync(profileDir, { recursive: true, force: true }) } catch {}
  }
  return { send, setViewport, evalJs, screenshot, close }
}

async function waitLoad(cdp, url) {
  await cdp.send('Page.navigate', { url })
  for (let i = 0; i < 60; i++) {
    const ok = await cdp.evalJs('Boolean(window.__desktopReplay)')
    if (ok) return
    await new Promise((r) => setTimeout(r, 100))
  }
  throw new Error('页面加载超时')
}

// Lock #screen to exact 1024x768 so #desktop renders at scale(1) with zero fractional blur.
async function lockNativeDesktop(cdp) {
  return cdp.evalJs(`(() => {
    const s = document.getElementById('screen');
    const d = document.getElementById('desktop');
    const layout = document.querySelector('.layout');
    if (layout) layout.style.maxWidth = 'none';
    s.style.width = '1024px';
    s.style.height = '768px';
    s.style.margin = '0 auto';
    d.style.transform = 'scale(1)';
    const r = s.getBoundingClientRect();
    return { x: Math.round(r.x), y: Math.round(r.y), width: 1024, height: 768 };
  })()`)
}

async function runShots(cdp, baseUrl) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'yi-shots-'))
  try {
    // 1. Main preview.webp: Full editor view at 1520x980 @2x Retina (3040x1960 crisp WebP, zero fractional blur)
    await cdp.setViewport(1520, 980, 2)
    await waitLoad(cdp, baseUrl + '?demo=folklore&theme=xp-luna&crt=0')
    await cdp.evalJs(`(() => {
      const api = window.__desktopReplay;
      api.setCursorVisible(true);
      api.setSeat(0);
      api.seek(16800);
      api.openPane('transcoder');
      api.movePane('transcoder', 18, 342);
      api.setTranscoder('闂ㄥ涓嶆槸鎴戯紝蹇攣濂芥埧闂紒', 'decode');
      api.openPane('chat');
      api.seek(16800);
    })()`)
    await new Promise((r) => setTimeout(r, 150))
    const rawPreview = path.join(tmpDir, 'preview.png')
    await cdp.screenshot(rawPreview)
    execFileSync('ffmpeg', [
      '-y',
      '-i', rawPreview,
      '-c:v', 'libwebp',
      '-quality', '90',
      '-compression_level', '6',
      path.join(ROOT, 'preview.webp'),
    ], { stdio: 'inherit' })

    // 2. 4-panel showcase grid (preview-skins.webp): exact 1024x768 @1x per panel -> 2048x1536 native 1:1 WebP
    await cdp.setViewport(1100, 920, 1)
    const panels = [
      {
        file: 'p1.png',
        q: '?demo=summer&theme=xp-luna&crt=0&focus=1',
        js: 'api.setSeat(0); api.setCursorVisible(true); api.seek(8900);',
      },
      {
        file: 'p2.png',
        q: '?demo=summer&theme=xp-olive&crt=0&focus=1',
        js: 'api.setSeat(1); api.setCursorVisible(false); api.seek(12600); api.openPane("player"); api.movePane("player", 654, 412); api.setPlayerState(0, true, 24);',
      },
      {
        file: 'p3.png',
        q: '?demo=summer&theme=classic-2000&crt=0&focus=1',
        js: 'api.setSeat(0); api.setCursorVisible(false); api.openPane("book"); api.setBookPage("portal"); api.seek(14500);',
      },
      {
        file: 'p4.png',
        q: '?demo=folklore&theme=xp-luna&crt=1&focus=1',
        js: 'api.setSeat(0); api.setCursorVisible(true); api.seek(16800); api.openPane("transcoder"); api.movePane("transcoder", 18, 342); api.setTranscoder("闂ㄥ涓嶆槸鎴戯紝蹇攣濂芥埧闂紒", "decode"); api.openPane("chat"); api.showBubble("系统提示 · 异常连接", "检测到来自 2008-06-28 的未签名消息", 0); api.seek(16800);',
      },
    ]
    const panelPaths = []
    for (const p of panels) {
      await waitLoad(cdp, baseUrl + p.q)
      const clip = await lockNativeDesktop(cdp)
      await cdp.evalJs(`(() => { const api = window.__desktopReplay; ${p.js} })()`)
      await new Promise((r) => setTimeout(r, 120))
      const out = path.join(tmpDir, p.file)
      await cdp.screenshot(out, clip)
      panelPaths.push(out)
    }
    execFileSync('ffmpeg', [
      '-y',
      '-i', panelPaths[0],
      '-i', panelPaths[1],
      '-i', panelPaths[2],
      '-i', panelPaths[3],
      '-filter_complex',
      '[0:v][1:v]hstack=inputs=2[top];[2:v][3:v]hstack=inputs=2[bot];[top][bot]vstack=inputs=2[out]',
      '-map', '[out]',
      '-frames:v', '1',
      '-c:v', 'libwebp',
      '-quality', '90',
      '-compression_level', '6',
      path.join(ROOT, 'preview-skins.webp'),
    ], { stdio: 'inherit' })
    console.log('Generated crisp 2x preview.webp and native 2048x1536 preview-skins.webp')
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true })
  }
}

async function applyLocalPack(cdp, packPath) {
  if (!packPath) return
  const raw = JSON.parse(fs.readFileSync(path.resolve(packPath), 'utf8'))
  await cdp.evalJs(`(() => { window.__desktopReplay.applyTheme(${JSON.stringify(raw)}); })()`)
  await cdp.evalJs(`Promise.all(Array.from(document.images).filter((img) => img.src).map((img) => img.decode().catch(() => {})))`)
  await new Promise((r) => setTimeout(r, 180))
}

async function runCompare(cdp, baseUrl, opts) {
  if (!opts.pack) throw new Error('--mode compare 需要通过 --pack <本地.yipack或yi-skin.json路径> 指定皮肤包')
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'yi-compare-'))
  try {
    await cdp.setViewport(1100, 920, 1)
    await waitLoad(cdp, `${baseUrl}?demo=${opts.demo}&theme=${opts.theme}&crt=${opts.crt ? 1 : 0}&focus=1`)
    const clip = await lockNativeDesktop(cdp)
    const seekMs = opts.demo === 'folklore' ? 16800 : 8900
    const setupJs = opts.demo === 'folklore'
      ? `(() => {
          const api = window.__desktopReplay;
          api.setSeat(0);
          api.setCursorVisible(true);
          api.seek(${seekMs});
          api.openPane('transcoder');
          api.movePane('transcoder', 18, 342);
          api.setTranscoder('闂ㄥ涓嶆槸鎴戯紝蹇攣濂芥埧闂紒', 'decode');
          api.openPane('chat');
          api.seek(${seekMs});
        })()`
      : `(() => {
          const api = window.__desktopReplay;
          api.setSeat(0);
          api.setCursorVisible(true);
          api.seek(${seekMs});
        })()`
    await cdp.evalJs(setupJs)
    await new Promise((r) => setTimeout(r, 150))
    const leftPath = path.join(tmpDir, 'left-default.png')
    await cdp.screenshot(leftPath, clip)

    await applyLocalPack(cdp, opts.pack)
    await cdp.evalJs(`window.__desktopReplay.seek(${seekMs})`)
    await new Promise((r) => setTimeout(r, 150))
    const rightPath = path.join(tmpDir, 'right-pack.png')
    await cdp.screenshot(rightPath, clip)

    const outPath = path.resolve(ROOT, opts.out || 'preview-yipack-compare.webp')
    fs.mkdirSync(path.dirname(outPath), { recursive: true })
    execFileSync('ffmpeg', [
      '-y',
      '-i', leftPath,
      '-i', rightPath,
      '-filter_complex', '[0:v]pad=iw+4:ih:0:0:color=#1b2430[l];[l][1:v]hstack=inputs=2[out]',
      '-map', '[out]',
      '-frames:v', '1',
      '-c:v', 'libwebp',
      '-quality', '92',
      '-compression_level', '6',
      outPath,
    ], { stdio: 'inherit' })
    console.log(`Generated native 2052x768 side-by-side comparison -> ${outPath}`)
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true })
  }
}

async function runSequence(cdp, baseUrl, opts, scriptObj) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'yi-frames-'))
  try {
    await cdp.setViewport(1100, 920, 1)
    await waitLoad(cdp, `${baseUrl}?demo=${opts.demo}&theme=${opts.theme}&crt=${opts.crt ? 1 : 0}&focus=1`)
    const clip = await lockNativeDesktop(cdp)
    await applyLocalPack(cdp, opts.pack)
    if (scriptObj) {
      await cdp.evalJs(`window.__desktopReplay.loadScene(${JSON.stringify(scriptObj)})`)
    }
    const targetSeat = scriptObj && scriptObj.format === 'desktop-replay-view' ? scriptObj.seat : opts.seat
    const totalMs = await cdp.evalJs('window.__desktopReplay.duration()')
    const startMs = opts.start || 0
    const endMs = opts.end > startMs ? Math.min(opts.end, totalMs) : totalMs
    const stepMs = Math.round(1000 / opts.fps)
    await cdp.evalJs(`(() => {
      const api = window.__desktopReplay;
      api.setSeat(${targetSeat});
      api.setCursorVisible(true);
    })()`)
    let idx = 0
    for (let t = startMs; t <= endMs; t += stepMs) {
      await cdp.evalJs(`window.__desktopReplay.seek(${t})`)
      const framePath = path.join(tmpDir, `f_${String(idx).padStart(5, '0')}.png`)
      await cdp.screenshot(framePath, clip)
      idx++
    }
    const defaultOut =
      opts.mode === 'webp'
        ? 'preview-demo.webp'
        : opts.mode === 'gif'
          ? 'preview-demo.gif'
          : 'dist/desktop-replay.mp4'
    const outPath = path.resolve(ROOT, opts.out || defaultOut)
    fs.mkdirSync(path.dirname(outPath), { recursive: true })
    if (opts.mode === 'webp') {
      // Native 1024x768 animated WebP with libwebp_anim inter-frame delta compression.
      execFileSync('ffmpeg', [
        '-y',
        '-framerate', String(opts.fps),
        '-i', path.join(tmpDir, 'f_%05d.png'),
        '-c:v', 'libwebp_anim',
        '-lossless', '0',
        '-quality', '82',
        '-compression_level', '5',
        '-loop', '0',
        outPath,
      ], { stdio: 'inherit' })
    } else if (opts.mode === 'gif') {
      execFileSync('ffmpeg', [
        '-y',
        '-framerate', String(opts.fps),
        '-i', path.join(tmpDir, 'f_%05d.png'),
        '-vf', 'split[s0][s1];[s0]palettegen=max_colors=256:stats_mode=diff[p];[s1][p]paletteuse=dither=none',
        '-loop', '0',
        outPath,
      ], { stdio: 'inherit' })
    } else {
      execFileSync('ffmpeg', [
        '-y',
        '-framerate', String(opts.fps),
        '-i', path.join(tmpDir, 'f_%05d.png'),
        '-c:v', 'libx264',
        '-pix_fmt', 'yuv420p',
        '-crf', '18',
        outPath,
      ], { stdio: 'inherit' })
    }
    console.log(`Rendered ${idx} native 1024x768 frames -> ${outPath}`)
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true })
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2))
  let scriptObj = null
  if (opts.script) {
    const DesktopReplay = require(path.join(DOCS, 'replay.js'))
    scriptObj = JSON.parse(fs.readFileSync(path.resolve(opts.script), 'utf8'))
    if (scriptObj && scriptObj.format === 'desktop-replay-view') {
      DesktopReplay.compileView(scriptObj)
    } else {
      DesktopReplay.compile(scriptObj)
    }
    if (opts.retakeFrom) {
      if (scriptObj && scriptObj.format === 'desktop-replay-view') {
        throw new Error('--retake-from 仅支持完整的 version: 1 剧本 JSON')
      }
      const beforeObj = JSON.parse(fs.readFileSync(path.resolve(opts.retakeFrom), 'utf8'))
      const plan = DesktopReplay.planRetake(beforeObj, scriptObj)
      console.log('Retake plan:', JSON.stringify(plan))
      if (!plan.some((p) => p.seat === opts.seat)) {
        console.log(`Seat ${opts.seat} unaffected (0 frames to re-render).`)
        return
      }
    }
  } else if (opts.retakeFrom) {
    throw new Error('--retake-from 需要同时通过 --script 指定新剧本路径')
  }
  const chromePath = findChrome()
  const { server, url } = await startStaticServer()
  const cdp = await launchCdp(chromePath, 1520, 980, 2)
  try {
    if (opts.mode === 'shots') await runShots(cdp, url)
    else if (opts.mode === 'compare') await runCompare(cdp, url, opts)
    else await runSequence(cdp, url, opts, scriptObj)
  } finally {
    await cdp.close()
    server.close()
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
