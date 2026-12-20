// Zero-dependency automated visual, cursor-continuity & runtime regression checker.
// Usage: node tools/verify.js
'use strict'
const fs = require('node:fs')
const http = require('node:http')
const os = require('node:os')
const path = require('node:path')
const { spawn } = require('node:child_process')

const ROOT = path.resolve(__dirname, '..')
const DOCS = path.join(ROOT, 'docs')
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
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
  throw new Error('未找到本地 Chrome / Chromium，请设置 CHROME_PATH')
}

function startStaticServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqPath = (req.url || '/').split('?')[0]
      if (reqPath === '/favicon.ico') {
        res.writeHead(204)
        res.end()
        return
      }
      const rel = reqPath === '/' ? 'index.html' : reqPath.replace(/^\/+/, '')
      const full = path.resolve(DOCS, rel)
      if (!full.startsWith(DOCS) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
        res.writeHead(404)
        res.end('Not found')
        return
      }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(full)] || 'application/octet-stream' })
      fs.createReadStream(full).pipe(res)
    })
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address()
      resolve({ server, url: `http://127.0.0.1:${port}/` })
    })
  })
}

async function launchCdp(chromePath) {
  const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), 'yi-verify-'))
  const proc = spawn(
    chromePath,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--disable-dev-shm-usage',
      '--remote-debugging-port=0',
      `--user-data-dir=${profileDir}`,
      '--window-size=1280,900',
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'pipe'] },
  )
  const wsUrl = await new Promise((resolve, reject) => {
    let stderr = ''
    const timer = setTimeout(() => reject(new Error('Chrome CDP 启动超时')), 15000)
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
      reject(new Error(`Chrome 提前退出 (${code})`))
    })
  })
  const port = new URL(wsUrl).port
  const pages = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()
  const page = pages.find((p) => p.type === 'page') || pages[0]
  const ws = new WebSocket(page.webSocketDebuggerUrl)
  await new Promise((res, rej) => {
    ws.addEventListener('open', res, { once: true })
    ws.addEventListener('error', rej, { once: true })
  })
  let seq = 0
  const pending = new Map()
  const runtimeErrors = []
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data)
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id)
      pending.delete(msg.id)
      if (msg.error) reject(new Error(msg.error.message))
      else resolve(msg.result)
    } else if (msg.method === 'Runtime.exceptionThrown') {
      runtimeErrors.push(msg.params?.exceptionDetails?.text || 'Uncaught exception')
    } else if (msg.method === 'Log.entryAdded' && msg.params?.entry?.level === 'error') {
      runtimeErrors.push(msg.params.entry.text || 'Console error')
    }
  })
  function send(method, params = {}) {
    const id = ++seq
    return new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject })
      ws.send(JSON.stringify({ id, method, params }))
    })
  }
  await send('Page.enable')
  await send('Runtime.enable')
  await send('Log.enable')
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1280,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  })
  async function evalJs(expression) {
    const res = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text || 'JS eval error')
    }
    return res.result?.value
  }
  async function close() {
    try { ws.close() } catch {}
    try { proc.kill('SIGTERM') } catch {}
    try { fs.rmSync(profileDir, { recursive: true, force: true }) } catch {}
  }
  return { send, evalJs, close, runtimeErrors }
}

async function waitLoad(cdp, url) {
  await cdp.send('Page.navigate', { url })
  for (let i = 0; i < 60; i++) {
    if (await cdp.evalJs('Boolean(window.__desktopReplay)')) return
    await new Promise((r) => setTimeout(r, 100))
  }
  throw new Error('页面加载超时')
}

async function main() {
  const failures = []
  const assert = (cond, msg) => {
    if (!cond) failures.push(msg)
  }

  // 1. Check WebP preview size budgets
  const previews = ['preview.webp', 'preview-skins.webp', 'preview-demo.webp', 'preview-yipack-compare.webp']
  for (const name of previews) {
    const full = path.join(ROOT, name)
    if (!fs.existsSync(full)) {
      failures.push(`缺少预览图：${name}`)
    } else {
      const kb = Math.round(fs.statSync(full).size / 1024)
      assert(kb > 10 && kb <= 700, `${name} 体积异常：${kb} KB (期望 10~700 KB)`)
      console.log(`  [asset] ${name}: ${kb} KB`)
    }
  }

  const chromePath = findChrome()
  const { server, url } = await startStaticServer()
  const cdp = await launchCdp(chromePath)
  try {
    // 2. Cursor continuity & theme/preset smoke checks
    for (const demo of ['summer', 'folklore']) {
      await waitLoad(cdp, `${url}?demo=${demo}&theme=xp-luna&crt=0&focus=1`)
      for (const theme of ['xp-luna', 'xp-olive', 'classic-2000']) {
        await cdp.evalJs(`window.__desktopReplay.applyTheme(${JSON.stringify(theme)})`)
      }
      await cdp.evalJs(`window.__desktopReplay.applyTheme('xp-luna')`)

      for (const seat of [0, 1]) {
        const res = await cdp.evalJs(`(() => {
          const api = window.__desktopReplay;
          api.setSeat(${seat});
          api.setCursorVisible(true);
          const dur = api.duration();
          let prev = null;
          let maxJump = 0;
          let maxJumpAt = 0;
          for (let t = 0; t <= dur; t += 50) {
            api.seek(t);
            const pos = api.getCursorPos();
            if (prev && pos.visible && prev.visible) {
              const d = Math.hypot(pos.x - prev.x, pos.y - prev.y);
              if (d > maxJump) { maxJump = d; maxJumpAt = t; }
            }
            prev = pos;
          }
          return { dur, maxJump: Math.round(maxJump), maxJumpAt };
        })()`)
        console.log(`  [cursor] ${demo} seat=${seat}: maxJump=${res.maxJump}px/50ms @ ${res.maxJumpAt}ms (dur=${res.dur}ms)`)
        assert(
          res.maxJump <= 95,
          `光标跳变过大 (${demo} seat=${seat}): ${res.maxJump}px/50ms @ ${res.maxJumpAt}ms > 95px`,
        )
      }
    }

    // 3. Folklore multi-action & interactive UI checks
    await waitLoad(cdp, `${url}?demo=folklore&theme=xp-luna&crt=0`)
    const checks = await cdp.evalJs(`(() => {
      const api = window.__desktopReplay;
      const rows = api.rows();
      const statusRows = rows.filter((r) => r.kind === 'status');
      const offlineRow = statusRows[0];
      const onlineRow = statusRows[1];
      const eraseRow = rows.find((r) => r.kind === 'erase');
      const bubbleRow = rows.find((r) => r.kind === 'bubble');
      api.setSeat(0);
      api.seek(offlineRow.end + 100);
      const isGray = document.getElementById('portrait').classList.contains('offline-avatar');
      api.seek(onlineRow.end + 100);
      const isBack = !document.getElementById('portrait').classList.contains('offline-avatar');
      api.seek(eraseRow.start + 500);
      const onlineDuringErase = !document.getElementById('portrait').classList.contains('offline-avatar');
      const lookCanvas = document.querySelector('#look canvas');
      const selfCanvas = document.querySelector('#self canvas');
      const figuresAreVertical = Boolean(
        lookCanvas && selfCanvas && lookCanvas.height > lookCanvas.width && selfCanvas.height > selfCanvas.width,
      );
      api.seek(bubbleRow.end + 50);
      const bubbleVisible = !document.getElementById('sysBubble').hidden;

      document.getElementById('openPackBuilder').click();
      const builderOpen = document.getElementById('packBuilder').open;
      document.getElementById('pbCancel').click();

      api.openPane('files');
      const filesHasContent = document.getElementById('folderlist').children.length > 0;

      // Check visible panes inside 1024x738
      const overflow = [];
      for (const el of document.querySelectorAll('#desktop .pane:not([hidden])')) {
        const x = parseFloat(el.style.left) || 0;
        const y = parseFloat(el.style.top) || 0;
        const w = parseFloat(el.style.width) || el.offsetWidth;
        const h = parseFloat(el.style.height) || el.offsetHeight;
        if (x < -8 || y < -8 || x + w > 1032 || y + h > 746) {
          overflow.push(el.id + ':' + [x, y, w, h].join(','));
        }
      }
      return {
        isGray,
        isBack,
        onlineDuringErase,
        offlineDuration: onlineRow.end - offlineRow.end,
        eraseAfterOnline: eraseRow.start > onlineRow.end,
        figuresAreVertical,
        bubbleVisible,
        builderOpen,
        filesHasContent,
        overflow,
      };
    })()`)
    assert(checks.isGray, 'Folklore 离线状态未触发头像变灰 (.offline-avatar)')
    assert(checks.isBack, 'Folklore 上线状态未恢复头像色彩')
    assert(checks.offlineDuration === 3000, `Folklore 离线灰头像时长应为 3000ms，实际为 ${checks.offlineDuration}ms`)
    assert(checks.eraseAfterOnline && checks.onlineDuringErase, 'Folklore 打字询问“现在亮的是谁”时对方头像必须已经重新亮起')
    assert(checks.figuresAreVertical, '右侧对方/我的形象栏应为竖版形象秀（height > width）')
    assert(checks.bubbleVisible, 'Folklore bubble 动作未触发托盘气泡显示')
    assert(checks.builderOpen, '#openPackBuilder 未正常打开皮肤制作弹窗')
    assert(checks.filesHasContent, '交互式文件浏览器 (#files) 内容为空')
    assert(checks.overflow.length === 0, '存在越界窗口: ' + checks.overflow.join('; '))

    // 4. Rewind determinism on folklore seat 0
    await waitLoad(cdp, `${url}?demo=folklore&theme=xp-luna&crt=0`)
    const rewind = await cdp.evalJs(`(() => {
      const api = window.__desktopReplay;
      api.setSeat(0);
      api.setCursorVisible(true);
      api.seek(12000);
      const before = { state: api.getState(), cursor: api.getCursorPos() };
      api.seek(api.duration());
      api.seek(12000);
      const after = { state: api.getState(), cursor: api.getCursorPos() };
      return { same: JSON.stringify(before) === JSON.stringify(after), before, after };
    })()`)
    assert(rewind.same, '倒带重演状态不一致')

    // 5. Cross-seat draft isolation & spoiler-free single-seat export/import
    await waitLoad(cdp, `${url}?demo=summer&theme=xp-luna&crt=0`)
    const isolation = await cdp.evalJs(`(() => {
      const api = window.__desktopReplay;
      const eraseRow = api.rows().find((r) => r.kind === 'erase');
      api.setSeat(0);
      api.seek(eraseRow.peak);
      const seat0Draft = api.getState().draft;
      api.setSeat(1);
      api.seek(eraseRow.peak);
      const seat1Draft = api.getState().draft;
      const seat1Dom = (document.getElementById('messages').textContent || '') + (document.getElementById('draft').textContent || '');
      const view1 = api.exportView(1);
      const view1Leaked = Boolean(seat0Draft) && JSON.stringify(view1).includes(seat0Draft);
      api.loadScene(view1);
      const roState = api.getState();
      const firstDisabled = document.getElementById('first').disabled;
      const secondDisabled = document.getElementById('second').disabled;
      api.seek(Math.floor(api.duration() / 2));
      api.seek(api.duration());
      return {
        seat0HasDraft: seat0Draft.length > 0,
        seat1Empty: seat1Draft === '' && !seat1Dom.includes(seat0Draft),
        view1Leaked,
        readOnly: roState.readOnly,
        firstDisabled,
        secondDisabled,
      };
    })()`)
    assert(isolation.seat0HasDraft, 'summer erase 峰值时席位 0 应有草稿')
    assert(isolation.seat1Empty, 'summer erase 草稿泄露到了席位 1')
    assert(!isolation.view1Leaked, '导出的单视角 JSON 泄露了对方已删除草稿')
    assert(isolation.readOnly && isolation.firstDisabled && !isolation.secondDisabled, '单视角只读模式未正确锁定席位按钮')

    // 6. Deterministic unread taskbar badge
    await waitLoad(cdp, `${url}?demo=summer&theme=xp-luna&crt=0`)
    const unreadCheck = await cdp.evalJs(`(() => {
      const api = window.__desktopReplay;
      api.setSeat(0);
      api.seek(0);
      document.querySelector('[data-task="chat"]').click(); // minimize chat while focused
      const incoming = api.rows().find((r) => r.kind === 'send' && r.actor === 1);
      api.seek(incoming.end + 50);
      const afterIncoming = api.getState().unread;
      api.seek(0);
      const afterRewind = api.getState().unread;
      api.seek(incoming.end + 50);
      const afterForward = api.getState().unread;
      api.openPane('chat');
      const afterOpen = api.getState().unread;
      return { afterIncoming, afterRewind, afterForward, afterOpen };
    })()`)
    assert(unreadCheck.afterIncoming, '聊天窗后台收到消息时任务栏应亮起未读')
    assert(!unreadCheck.afterRewind, '拖回起点后未读状态应熄灭')
    assert(unreadCheck.afterForward, '重新前进到消息后应再次亮起未读')
    assert(!unreadCheck.afterOpen, '打开聊天窗后未读状态应熄灭')

    // 7. Reorder + Undo/Redo + Retake hint
    await waitLoad(cdp, `${url}?demo=summer&theme=xp-luna&crt=0`)
    const historyCheck = await cdp.evalJs(`(() => {
      const api = window.__desktopReplay;
      api.moveLine(1, 1);
      const moved = api.getState();
      api.undo();
      const undone = api.getState();
      api.redo();
      const redone = api.getState();
      return {
        canUndoAfterMove: moved.canUndo,
        hasHint: Boolean(moved.retakeHint),
        canRedoAfterUndo: undone.canRedo,
        canUndoAfterRedo: redone.canUndo,
      };
    })()`)
    assert(historyCheck.canUndoAfterMove && historyCheck.hasHint, '上移/下移台本后未记录撤销或未显示重拍提示')
    assert(historyCheck.canRedoAfterUndo && historyCheck.canUndoAfterRedo, '撤销/重做状态异常')

    // 8. Standalone offline HTML integrity
    const standalonePath = path.join(ROOT, 'dist', 'desktop-replay.html')
    assert(fs.existsSync(standalonePath), '缺少 dist/desktop-replay.html，请先运行 node tools/standalone.js')
    if (fs.existsSync(standalonePath)) {
      const html = fs.readFileSync(standalonePath, 'utf8')
      assert(!html.includes('<script src') && !html.includes('rel="stylesheet"'), '单文件 HTML 仍包含外部资源引用')
    }

    // 9. IME caret-anchoring check (line 1 on folklore + wrapped line 2)
    await waitLoad(cdp, `${url}?demo=folklore&theme=xp-luna&crt=0&focus=1`)
    const imeCheck = await cdp.evalJs(`(() => {
      const api = window.__desktopReplay;
      const measure = () => {
        const deskRect = document.getElementById('desktop').getBoundingClientRect();
        const scale = deskRect.width / 1024 || 1;
        const ime = document.getElementById('ime');
        const imeRect = ime.getBoundingClientRect();
        const draftEl = document.getElementById('draft');
        const tn = draftEl.firstChild;
        const range = document.createRange();
        range.setStart(tn, tn.length - 1);
        range.setEnd(tn, tn.length);
        const cRect = range.getBoundingClientRect();
        return {
          hidden: ime.hidden,
          comp: document.getElementById('imeComp').textContent,
          imeLeft: (imeRect.left - deskRect.left) / scale,
          imeTop: (imeRect.top - deskRect.top) / scale,
          caretRight: (cRect.right - deskRect.left) / scale,
          caretBottom: (cRect.bottom - deskRect.top) / scale,
        };
      };
      api.setSeat(0);
      api.seek(19880);
      const line1 = measure();

      const wrapText = '等等你头像刚才灰了三秒现在亮的是谁明天早上八点车站见我先去收一下行李';
      api.loadScene({
        version: 1,
        title: '输入法换行校验',
        people: ['甲', '乙'],
        lines: [{ actor: 0, kind: 'send', text: wrapText, hold: 800 }],
      });
      api.setSeat(0);
      api.seek(32 * 110 + 90);
      const line2 = measure();
      return { line1, line2 };
    })()`)
    const checkIme = (label, m) => {
      assert(!m.hidden, `${label} 输入法候选框未显示`)
      assert(!m.comp.includes('pin'), `${label} 出现占位拼音: ${m.comp}`)
      assert(
        m.imeTop >= m.caretBottom && m.imeTop <= m.caretBottom + 10,
        `${label} 输入法纵向偏移异常: imeTop=${Math.round(m.imeTop)} caretBottom=${Math.round(m.caretBottom)}`,
      )
      assert(
        Math.abs(m.imeLeft - (m.caretRight - 6)) <= 16,
        `${label} 输入法横向偏移异常: imeLeft=${Math.round(m.imeLeft)} caretRight=${Math.round(m.caretRight)}`,
      )
    }
    checkIme('IME line1', imeCheck.line1)
    assert(imeCheck.line1.comp === "liang'de'shi", `IME line1 拼音应为 liang'de'shi，实际为 ${imeCheck.line1.comp}`)
    checkIme('IME line2', imeCheck.line2)
    assert(imeCheck.line2.caretBottom > imeCheck.line1.caretBottom + 10, 'IME line2 校验未换行')

    assert(cdp.runtimeErrors.length === 0, '页面存在运行时错误: ' + cdp.runtimeErrors.join('; '))
    console.log('  [ui] status/bubble/packBuilder/explorer/bounds/errors: ALL OK')
    console.log('  [engine] rewind/isolation/readOnlyView/unread/reorder/undo/standalone/imeCaret: ALL OK')
  } finally {
    await cdp.close()
    server.close()
  }

  if (failures.length > 0) {
    console.error('\nVerification FAILED:')
    for (const f of failures) console.error('  ✗', f)
    process.exit(1)
  }
  console.log('\nVerification PASSED ✓')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
