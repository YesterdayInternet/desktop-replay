'use strict'
const $ = (id) => document.getElementById(id)
function element(tag, text, cls) {
  const node = document.createElement(tag)
  node.textContent = text
  if (cls) node.className = cls
  return node
}
const clear = (id = activePreset) => structuredClone(ExampleScenes[id] || SummerScene)
let activePreset = 'summer',
  forceCursor = false,
  scene = clear('summer'),
  readOnlyView = null,
  undoStack = [],
  redoStack = [],
  chatReadAt = [0, 0],
  film,
  seat = 0,
  at = 0,
  playing = false,
  lastFrame,
  animation,
  timer,
  edited = false
const MAX_HISTORY = 40
const activePeople = () => (readOnlyView ? readOnlyView.people : scene.people)
const activeTitle = () => (readOnlyView ? readOnlyView.title : scene.title)
function updateHistoryUi() {
  $('undo').disabled = Boolean(readOnlyView) || undoStack.length === 0
  $('redo').disabled = Boolean(readOnlyView) || redoStack.length === 0
}
function showRetakeHint(text, isReadOnly = false) {
  const bar = $('retakeBar')
  bar.textContent = text
  bar.classList.toggle('readonly', isReadOnly)
  bar.hidden = !text
}
function summarizeRetake(plan, people) {
  if (!plan.length) return '局部重拍提示：双视角画面均不受影响'
  if (plan.length === 1) {
    const p = plan[0]
    return (
      '局部重拍提示：仅「' +
      people[p.seat] +
      '」从 ' +
      seconds(p.from) +
      ' 起变化，「' +
      people[1 - p.seat] +
      '」不受影响'
    )
  }
  const p0 = plan.find((p) => p.seat === 0) || plan[0]
  const p1 = plan.find((p) => p.seat === 1) || plan[1]
  return (
    '局部重拍提示：「' +
    people[p0.seat] +
    '」从 ' +
    seconds(p0.from) +
    '、「' +
    people[p1.seat] +
    '」从 ' +
    seconds(p1.from) +
    ' 起变化'
  )
}
function syncModeUi() {
  const ro = Boolean(readOnlyView)
  $('first').disabled = ro && readOnlyView.seat !== 0
  $('second').disabled = ro && readOnlyView.seat !== 1
  $('first').title = $('first').disabled ? '防剧透单视角文件不含对方草稿' : ''
  $('second').title = $('second').disabled ? '防剧透单视角文件不含对方草稿' : ''
  $('add').disabled = ro || scene.lines.length >= 40
  $('settings').disabled = ro
  $('export').disabled = ro
  $('exitReadOnly').hidden = !ro
  updateHistoryUi()
}
let audio,
  sound = false,
  panes,
  seen = '',
  current = -1
const kinds = {
  send: '发送',
  erase: '打完删掉',
  post: '留言',
  shake: '窗口抖动',
  bubble: '托盘气泡',
  status: '在线状态',
}
const seconds = (t) => (t / 1000).toFixed(1) + 's'
const time = (t) =>
  '21:' +
  String(Math.floor(t / 60000)).padStart(2, '0') +
  ':' +
  String(Math.floor(t / 1000) % 60).padStart(2, '0')
function notify(text) {
  $('notice').textContent = text
  clearTimeout(timer)
  timer = setTimeout(() => ($('notice').textContent = ''), 3200)
}

// Only the fixed, locally drawn shapes below are inserted as SVG markup.
const desk = $('desktop')
let activeTheme = YiPack.resolve('xp-luna')
const meadowCanvas = meadow()
desk.insertAdjacentHTML('afterbegin', sprites() + gradients)
desk.prepend(meadowCanvas)
function renderGlyph(node, name) {
  const custom = activeTheme.icons[name]
  if (custom) {
    const img = document.createElement('img')
    img.src = custom
    img.alt = ''
    node.replaceChildren(img)
    return
  }
  const shape = Object.hasOwn(shapes, name) ? shapes[name] : null
  node.innerHTML = shape
    ? '<svg width="100%" height="100%" stroke="#395274" viewBox="0 0 36 36">' + shape + '</svg>'
    : '<svg width="100%" height="100%"><use href="#g-' + name + '"/></svg>'
}
function glyph(name, size = 16) {
  const n = element('i', '')
  n.dataset.glyph = name
  n.style.width = n.style.height = size + 'px'
  renderGlyph(n, name)
  return n
}
function fit() {
  desk.style.transform = 'scale(' + $('screen').clientWidth / 1024 + ')'
}
new ResizeObserver(fit).observe($('screen'))
fit()
const shortcuts = [
  ['docs', '我的文档'],
  ['pc', '我的电脑'],
  ['network', '网上邻居'],
  ['trash', '回收站'],
  ['world', '网上冲浪', 'book'],
  ['talk', '夏日传讯', 'buddies'],
  ['music', '千禧听听', 'player'],
  ['dial', '宽带连接'],
  ['pictures', '毕业照片'],
  ['pad', '同学录', 'book'],
  ['write', '千禧转码器', 'transcoder'],
  ['text', '新建 文本文档'],
  ['folder', '下载的文件'],
]
function openFolder(name, show = true) {
  $('folder').textContent = name
  const area = $('folderlist')
  area.replaceChildren()
  if (name !== '我的电脑') {
    const bar = element('div', '', 'exp-bar')
    const back = element('button', '← 返回我的电脑')
    back.onclick = () => openFolder('我的电脑')
    bar.append(back, element('span', '位置：我的电脑 \\ ' + name))
    area.append(bar)
  }
  if (name === '我的电脑') {
    for (const [icon, label] of [
      ['drive', '本地磁盘 (C:)'],
      ['drive', '本地磁盘 (D:)'],
      ['cd', '光盘驱动器 (E:)'],
      ['docs', '我的文档'],
      ['pictures', '毕业照片'],
      ['folder', '下载的文件'],
    ]) {
      const b = element('button', label)
      b.prepend(glyph(icon, 32))
      b.onclick = () => openFolder(label)
      area.append(b)
    }
  } else if (name === '宽带连接') {
    area.append(element('div', '宽带连接　已连接　　速度 100.0 Mbps（模拟）', 'exp-note'))
  } else if (name === '网上邻居') {
    area.append(
      element('div', activePeople().join(' 的电脑　　　　　') + ' 的电脑', 'exp-note'),
    )
  } else if (name === '新建 文本文档') {
    area.append(
      element(
        'div',
        '2008-06-28 备忘：\n\n1. 毕业照底片存放在「毕业照片」文件夹。\n2. 最后一页，拿铅笔涂一下。\n3. 遇到乱码别慌，用桌面的「千禧转码器」试试 GBK 还原。',
        'exp-note',
      ),
    )
  } else if (name === '毕业照片') {
    const card = element('div', '', 'exp-photo')
    card.append(
      portrait(false),
      element(
        'div',
        'IMG_20080628_1845.JPG\n拍摄时间：2008年6月28日 傍晚\n分辨率：1024 × 768（本地布景底片）',
        'exp-note',
      ),
    )
    area.append(card)
  } else if (name === '下载的文件') {
    for (const [icon, label, detail] of [
      ['folder', '0628_backup.zip', '提示：压缩包已加密或文件头损坏，无法解压（需要正确密码）。'],
      ['text', 'readme_2008.txt', '如果聊天窗突然抖动或者头像变灰，记得先保存记录。'],
    ]) {
      const b = element('button', label)
      b.prepend(glyph(icon, 32))
      b.onclick = () => {
        area.querySelector('.exp-note')?.remove()
        area.append(element('div', label + '\n\n' + detail, 'exp-note'))
      }
      area.append(b)
    }
  } else if (name === '我的文档' || name.startsWith('本地磁盘')) {
    const b = element('button', '同学录')
    b.prepend(glyph('pad', 32))
    b.onclick = () => action('book', 'open')
    area.append(b)
  } else {
    area.append(element('div', '此文件夹为空。', 'exp-note'))
  }
  if (show) action('files', 'open')
}
for (const [icon, name, target] of shortcuts) {
  const b = element('button', ''),
    caption = element('span', name)
  const g = glyph(icon, 32)
  if (target || icon === 'dial') g.className = 'link'
  b.append(g, caption)
  b.title = name
  const open = () => (target ? action(target, 'open') : openFolder(name))
  b.ondblclick = open
  b.onclick = (e) => {
    if (!e.detail || e.pointerType === 'touch') open()
  }
  $('shortcuts').append(b)
  if (['docs', 'pc', 'talk', 'music', 'pad', 'write', 'dial'].includes(icon)) {
    const item = element('button', name)
    item.prepend(glyph(icon, 24))
    item.onclick = () => {
      open()
      $('launcher').hidden = true
    }
    $('programs').append(item)
  }
}
for (const [id, icons, size] of [
  ['badges', ['world', 'mail', 'music', 'gift', 'house'], 15],
  ['shortbar', ['person', 'game', 'house', 'calendar', 'mail', 'music', 'pad'], 22],
  ['toolbar', ['video', 'phone', 'folder', 'image', 'music', 'gift', 'game'], 27],
  ['format', ['write', 'bell', 'music', 'image', 'cut', 'paste'], 16],
  ['tray', ['speaker', 'shield', 'network', 'talk'], 17],
]) {
  for (const icon of icons) $(id).append(glyph(icon, size))
}
for (const [key, label] of [
  ['desktop', '显示桌面'],
  ['world', '同学录'],
  ['talk', '好友列表'],
]) {
  const b = element('button', '')
  b.title = label
  b.setAttribute('aria-label', label)
  b.append(glyph(key))
  b.onclick = () => {
    if (key !== 'desktop') return action(key === 'talk' ? 'buddies' : 'book', 'open')
    const list = panes[seat]
    if (list.some((p) => p.status === 'visible')) {
      for (const p of list) if (p.status === 'visible') action(p.id, 'minimize')
    } else for (const p of list) if (p.status === 'minimized') action(p.id, 'open')
  }
  $('quick').append(b)
}
for (const [id, key] of [
  ['chat', 'talk'],
  ['book', 'pad'],
  ['buddies', 'person'],
  ['files', 'pc'],
  ['transcoder', 'write'],
  ['player', 'music'],
]) {
  document.querySelector('[data-task="' + id + '"]').prepend(glyph(key))
  $(id).querySelector('.caption').prepend(glyph(key))
}
function toggleStart() {
  $('launcher').hidden = !$('launcher').hidden
}
$('start').onclick = $('hideStart').onclick = toggleStart
desk.addEventListener('pointerdown', (e) => {
  if (!e.target.closest('#launcher,#start')) $('launcher').hidden = true
})
$('listMenu').onclick = () => ($('launcher').hidden = false)
$('find').onclick = () => $('lookup').focus()
$('group').onclick = () => {
  $('away').hidden = !$('away').hidden
  $('friend').hidden = $('away').hidden
  $('group').textContent = ($('away').hidden ? '▶' : '▼') + '　我的好友 [1/5]'
}
$('lookup').oninput = () => {
  const filter = $('lookup').value.trim()
  $('friend').hidden = !activePeople()[1 - seat].includes(filter)
  $('away').hidden = false
  for (const el of $('away').children) el.hidden = !el.textContent.includes(filter)
}
for (const [name, icon] of [
  ['風の记忆', 'pictures'],
  ['小月亮', 'person'],
  ['蓝色星期五', 'music'],
  ['木头人', 'game'],
]) {
  const p = element('div', name)
  p.prepend(glyph(icon, 20))
  $('away').append(p)
}
$('transcript').onclick = () => {
  pause()
  $('messages').scrollTop = 0
}
function avatarNode(actor) {
  const custom = activeTheme.portraits['seat' + actor]
  if (custom) {
    const img = document.createElement('img')
    img.src = custom
    img.alt = ''
    return img
  }
  return portrait(Boolean(actor))
}
function figureNode(actor) {
  const custom = activeTheme.portraits['show' + actor]
  if (custom) {
    const img = document.createElement('img')
    img.src = custom
    img.alt = ''
    return img
  }
  return figureShow(actor)
}
function profiles() {
  for (const [id, actor] of [
    ['look', 1 - seat],
    ['self', seat],
  ]) {
    $(id).replaceChildren(figureNode(actor))
  }
  for (const [id, actor] of [
    ['portrait', 1 - seat],
    ['tiny', 1 - seat],
    ['myface', seat],
  ]) {
    $(id).replaceChildren(avatarNode(actor))
  }
  $('user').textContent = $('me').textContent = activePeople()[seat]
  $('buddy').textContent = activePeople()[1 - seat]
  $('lookup').value = ''
  $('lookup').oninput()
  $('signature').textContent = seat ? '风吹过操场的夏天' : '今天也是晴天…'
  document.querySelector('[data-task="chat"]').lastChild.textContent = activePeople()[1 - seat]
}
function action(id, kind, x, y) {
  panes[seat] = DesktopReplay.move(panes[seat], id, kind, x, y, { w: 1024, h: 738 })
  const pane = panes[seat].find((p) => p.id === id)
  if (id === 'chat' && pane?.status === 'visible' && ['open', 'focus', 'task'].includes(kind)) {
    chatReadAt[seat] = Math.max(chatReadAt[seat], at)
    document.querySelector('[data-task="chat"]')?.classList.remove('unread')
  }
  place()
}
function place() {
  const list = panes[seat],
    top = list.findLast((p) => p.status === 'visible')
  list.forEach((p, i) => {
    const node = $(p.id),
      task = document.querySelector('[data-task="' + p.id + '"]')
    node.hidden = p.status !== 'visible'
    node.classList.toggle('focused', p === top)
    task.hidden = p.status === 'closed'
    task.setAttribute('aria-pressed', String(p === top))
    const r = p.maximized ? { x: 0, y: 0, w: 1024, h: 738 } : p
    Object.assign(node.style, {
      zIndex: i + 1,
      left: r.x + 'px',
      top: r.y + 'px',
      width: r.w + 'px',
      height: r.h + 'px',
    })
  })
}
document
  .querySelectorAll('[data-open]')
  .forEach((b) => (b.onclick = () => action(b.dataset.open, 'open')))
document
  .querySelectorAll('[data-task]')
  .forEach((b) => (b.onclick = () => action(b.dataset.task, 'task')))
for (const id of ['chat', 'book', 'files', 'buddies', 'transcoder', 'player']) {
  const pane = $(id),
    bar = pane.querySelector('.caption')
  for (const [label, glyph, kind] of [
    ['最小化', '−', 'minimize'],
    ['最大化或还原', '□', 'zoom'],
    ['关闭', '×', 'close'],
  ]) {
    const b = element('button', glyph)
    b.title = label
    b.setAttribute('aria-label', label)
    b.onclick = () => action(id, kind)
    bar.append(b)
  }
  pane.onpointerdown = () => action(id, 'focus')
  bar.ondblclick = (e) => {
    if (!e.target.closest('button')) action(id, 'zoom')
  }
  bar.onpointerdown = (e) => {
    if (e.target.closest('button') || e.button !== 0) return
    const p = panes[seat].find((w) => w.id === id),
      scale = 1024 / $('desktop').getBoundingClientRect().width
    bar.setPointerCapture(e.pointerId)
    bar.onpointermove = (m) =>
      action(
        id,
        'move',
        p.x + (m.clientX - e.clientX) * scale,
        p.y + (m.clientY - e.clientY) * scale,
      )
    bar.onlostpointercapture = () => {
      bar.onpointermove = null
    }
  }
}
document.querySelector('[data-do="close"]').onclick = () => action('chat', 'close')
function layout() {
  chatReadAt = [0, 0]
  panes = [0, 1].map(() => [
    { id: 'book', x: 126, y: 82, w: 590, h: 419, status: 'minimized' },
    { id: 'files', x: 96, y: 105, w: 614, h: 428, status: 'closed' },
    { id: 'transcoder', x: 164, y: 112, w: 468, h: 356, status: 'closed' },
    { id: 'player', x: 642, y: 392, w: 326, h: 222, status: 'closed' },
    { id: 'buddies', x: 802, y: 42, w: 206, h: 577, status: 'visible' },
    { id: 'chat', x: 203, y: 119, w: 555, h: 445, status: 'visible' },
  ])
}
// A manual change of viewpoint never sends a message or changes the clock.
function setSeat(id) {
  if (readOnlyView && id !== readOnlyView.seat) {
    notify('防剧透单视角文件不含对方视角')
    return
  }
  seat = id
  $('first').setAttribute('aria-pressed', String(!seat))
  $('second').setAttribute('aria-pressed', String(!!seat))
  $('other').textContent = '夏日传讯　·　与 ' + activePeople()[1 - id] + ' 聊天中'
  $('nick').textContent = activePeople()[1 - id]
  profiles()
  place()
  seen = ''
  paint(at)
}
// Only rebuild history when the visible message count or viewpoint changes.
// refresh() invalidates this cache after editing a line.
function paint(ms) {
  at = Math.max(0, Math.min(film.duration, Math.round(ms)))
  const view = film.seek(seat, at)
  const signature = seat + '-' + view.entries.length
  if (seen !== signature) {
    seen = signature
    const history = $('messages'),
      posts = $('posts')
    history.replaceChildren()
    posts.replaceChildren()
    for (const e of view.entries) {
      const header = activePeople()[e.actor] + '  2008-6-28 ' + time(e.at)
      if (e.kind === 'post') posts.append(element('strong', header), element('p', e.text))
      else if (e.kind === 'shake') {
        const who = e.actor === seat ? '你' : activePeople()[e.actor]
        history.append(element('div', '⚡ ' + who + ' ' + e.text, 'sysline'))
      } else
        history.append(
          element('span', header, e.actor === seat ? 'mine' : 'them'),
          element('p', e.text),
        )
    }
    if (!posts.children.length) posts.append(element('p', '还没有留言。'))
    history.scrollTop = history.scrollHeight
    updateThumb()
  }
  if ($('draft').textContent !== view.draft) {
    $('draft').textContent = view.draft
    $('draft').scrollTop = $('draft').scrollHeight
  }
  // Apply deterministic online/offline avatar state & chat window shake
  const peerOffline = view.status?.[1 - seat] === 'offline'
  for (const id of ['portrait', 'look', 'tiny']) {
    $(id)?.classList.toggle('offline-avatar', peerOffline)
  }
  const chatNode = $('chat')
  if (view.shakeAt !== null && view.shakeAt !== undefined) {
    const dt = at - view.shakeAt
    const damp = Math.max(0, 1 - dt / 520)
    const dx = Math.round(Math.sin(dt * 0.08) * 6 * damp)
    const dy = Math.round(Math.cos(dt * 0.11) * 4 * damp)
    chatNode.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'
  } else {
    chatNode.style.transform = ''
  }
  if (view.bubble) {
    $('bubbleTitle').textContent = activePeople()[view.bubble.actor] + ' · 系统提示'
    $('bubbleBody').textContent = view.bubble.text
    $('sysBubble').hidden = false
  } else if (!manualBubble) {
    $('sysBubble').hidden = true
  }
  if (at < chatReadAt[seat]) chatReadAt[seat] = at
  const chatPane = panes?.[seat]?.find((p) => p.id === 'chat')
  if (chatPane && chatPane.status === 'visible') {
    chatReadAt[seat] = Math.max(chatReadAt[seat], at)
  }
  const lastIncoming = view.entries.findLast((e) => e.kind === 'send' && e.actor !== seat)
  const hasUnread = Boolean(
    chatPane && chatPane.status !== 'visible' && lastIncoming && lastIncoming.at > chatReadAt[seat],
  )
  document.querySelector('[data-task="chat"]')?.classList.toggle('unread', hasUnread)
  $('clock').textContent = time(at).slice(0, 5)
  $('position').textContent = seconds(at)
  $('seek').value = at
  const ix = film.rows.findLastIndex((r) => r.start <= at)
  if (ix !== current) {
    current = ix
    if (
      playing &&
      ix >= 0 &&
      ['send', 'erase', 'post', 'shake'].includes(film.rows[ix].kind)
    )
      action(film.rows[ix].kind === 'post' ? 'book' : 'chat', 'open')
    const list = $('lines')
    Array.from(list.children).forEach((row, i) => row.classList.toggle('active', i === ix))
    const active = list.children[ix]
    if (active) {
      const y = active.getBoundingClientRect().top - list.getBoundingClientRect().top
      if (y < 0 || y + active.offsetHeight > list.clientHeight) list.scrollTop += y
    }
  }
  updateAtmosphere(at, view, ix)
}
function pause() {
  playing = false
  cancelAnimationFrame(animation)
  $('play').textContent = at === film.duration ? '重播' : '播放'
  $('cursor').hidden = true
}
function playCue(kind) {
  if (!sound) return
  const custom = activeTheme.sounds[kind]
  if (custom) {
    try {
      const clip = new Audio(custom)
      clip.volume = 0.65
      clip.play().catch(() => {})
      return
    } catch {}
  }
  if (!audio) return
  const start = audio.currentTime
  const notes =
    kind === 'receive'
      ? [
          [784, 0, 0.08],
          [1046, 0.09, 0.14],
        ]
      : kind === 'shake'
        ? [
            [180, 0, 0.06],
            [140, 0.07, 0.06],
            [190, 0.14, 0.08],
          ]
        : kind === 'post'
          ? [[620, 0, 0.16]]
          : [[480, 0, 0.11]]
  for (const [freq, offset, dur] of notes) {
    const tone = audio.createOscillator(),
      gain = audio.createGain()
    tone.type = kind === 'receive' || kind === 'shake' ? 'triangle' : 'sine'
    tone.frequency.value = freq
    gain.gain.setValueAtTime(0.055, start + offset)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + offset + dur)
    tone.connect(gain).connect(audio.destination)
    tone.start(start + offset)
    tone.stop(start + offset + dur + 0.01)
  }
}
function play() {
  if (playing) {
    pause()
    return
  }
  if (at === film.duration) paint(0)
  if (current >= 0 && film.rows[current])
    action(film.rows[current].kind === 'post' ? 'book' : 'chat', 'open')
  lastFrame = performance.now() - at
  playing = true
  $('play').textContent = '暂停'
  function tick(now) {
    const t = now - lastFrame
    for (let i = 0; i < film.rows.length; i++) {
      const r = film.rows[i]
      if (
        (r.kind === 'send' || r.kind === 'post' || r.kind === 'shake') &&
        r.end > at &&
        r.end <= Math.round(t)
      ) {
        if (sound)
          playCue(
            r.kind === 'shake'
              ? 'shake'
              : r.kind === 'post'
                ? 'post'
                : r.actor === seat
                  ? 'send'
                  : 'receive',
          )
        if (r.kind === 'send' && r.actor !== seat) {
          const chatPane = panes?.[seat]?.find((p) => p.id === 'chat')
          if (chatPane && chatPane.status !== 'visible') {
            const msgText = (readOnlyView ? r.text : scene.lines[i]?.text) || ''
            document.querySelector('[data-task="chat"]')?.classList.add('unread')
            showBubble(
              activePeople()[r.actor] + ' 发来一条消息',
              msgText.length > 26 ? msgText.slice(0, 26) + '…' : msgText,
            )
          }
        }
      }
    }
    paint(t)
    if (at >= film.duration) pause()
    else animation = requestAnimationFrame(tick)
  }
  animation = requestAnimationFrame(tick)
}
function jump(i) {
  const r = film.rows[i]
  if (!r) return
  pause()
  setSeat(r.actor)
  action(r.kind === 'post' ? 'book' : 'chat', 'open')
  paint(r.kind === 'erase' ? r.peak : r.end)
  pause()
}
function applySceneChange(nextScene, jumpIndex, pushUndo = true) {
  const plan = DesktopReplay.planRetake(scene, nextScene)
  if (pushUndo) {
    undoStack.push({ scene: structuredClone(scene), index: Math.max(0, current) })
    if (undoStack.length > MAX_HISTORY) undoStack.shift()
    redoStack = []
  }
  scene = nextScene
  edited = true
  const summary = summarizeRetake(plan, scene.people)
  refresh(jumpIndex)
  showRetakeHint(summary, false)
  notify(summary)
}
function moveLine(index, delta) {
  if (readOnlyView) return
  const target = index + delta
  if (index < 0 || index >= scene.lines.length || target < 0 || target >= scene.lines.length) return
  const next = structuredClone(scene)
  const tmp = next.lines[index]
  next.lines[index] = next.lines[target]
  next.lines[target] = tmp
  applySceneChange(next, target, true)
}
function performUndo() {
  if (readOnlyView || !undoStack.length) return
  const prev = undoStack.pop()
  redoStack.push({ scene: structuredClone(scene), index: Math.max(0, current) })
  const plan = DesktopReplay.planRetake(scene, prev.scene)
  scene = prev.scene
  edited = true
  refresh(Math.min(prev.index, scene.lines.length - 1))
  const summary = summarizeRetake(plan, scene.people)
  showRetakeHint('已撤销 · ' + summary, false)
  notify('已撤销上一步修改')
}
function performRedo() {
  if (readOnlyView || !redoStack.length) return
  const next = redoStack.pop()
  undoStack.push({ scene: structuredClone(scene), index: Math.max(0, current) })
  const plan = DesktopReplay.planRetake(scene, next.scene)
  scene = next.scene
  edited = true
  refresh(Math.min(next.index, scene.lines.length - 1))
  const summary = summarizeRetake(plan, scene.people)
  showRetakeHint('已重做 · ' + summary, false)
  notify('已重做修改')
}
function renderReadOnlyLines() {
  $('title').textContent = readOnlyView.title
  $('first').textContent = readOnlyView.people[0]
  $('second').textContent = readOnlyView.people[1]
  $('seek').max = film.duration
  $('length').textContent = seconds(film.duration)
  $('count').textContent = '只读 · ' + film.rows.length + ' 项'
  $('lines').replaceChildren()
  film.rows.forEach((r, i) => {
    const row = element('div', '', 'row ' + r.kind)
    const go = element('button', '', 'jump')
    go.title = '定位到这一刻'
    const meta = element('div', '')
    meta.append(
      element('span', seconds(r.start), 'stamp'),
      element('span', readOnlyView.people[r.actor], 'who'),
      element('span', kinds[r.kind], 'kind'),
    )
    go.append(meta, element('p', r.text))
    go.onclick = () => {
      pause()
      action(r.kind === 'post' ? 'book' : 'chat', 'open')
      paint(r.kind === 'erase' ? r.peak : r.end)
      pause()
    }
    row.append(go)
    $('lines').append(row)
  })
}
function enterReadOnlyView(bundle) {
  pause()
  readOnlyView = structuredClone(bundle)
  film = DesktopReplay.compileView(readOnlyView)
  undoStack = []
  redoStack = []
  edited = false
  layout()
  renderReadOnlyLines()
  current = -1
  seen = ''
  syncModeUi()
  showRetakeHint(
    '只读防剧透模式 · 仅包含「' + readOnlyView.people[readOnlyView.seat] + '」可见事件',
    true,
  )
  setSeat(readOnlyView.seat)
  paint(0)
  pause()
}
function exitReadOnlyMode() {
  if (!readOnlyView) return
  readOnlyView = null
  undoStack = []
  redoStack = []
  layout()
  refresh(null)
  showRetakeHint('', false)
  notify('已退出只读模式，返回双视角编辑。')
}
function refresh(index) {
  if (readOnlyView) {
    film = DesktopReplay.compileView(readOnlyView)
    renderReadOnlyLines()
    current = -1
    seen = ''
    syncModeUi()
    paint(0)
    setSeat(readOnlyView.seat)
    pause()
    return
  }
  film = DesktopReplay.compile(scene)
  $('title').textContent = scene.title
  $('first').textContent = scene.people[0]
  $('second').textContent = scene.people[1]
  $('seek').max = film.duration
  $('length').textContent = seconds(film.duration)
  $('count').textContent = scene.lines.length + ' / 40'
  $('lines').replaceChildren()
  scene.lines.forEach((line, i) => {
    const row = element('div', '', 'row ' + line.kind)
    const go = element('button', '', 'jump')
    go.title = '定位到这一行'
    const meta = element('div', '')
    meta.append(
      element('span', seconds(film.rows[i].start), 'stamp'),
      element('span', scene.people[line.actor], 'who'),
      element('span', kinds[line.kind], 'kind'),
    )
    go.append(meta, element('p', line.text))
    go.onclick = () => jump(i)
    const ops = element('div', '', 'row-ops')
    const upBtn = element('button', '↑', 'move')
    upBtn.title = '上移一行'
    upBtn.setAttribute('aria-label', '上移第 ' + (i + 1) + ' 行')
    upBtn.disabled = i === 0
    upBtn.onclick = () => moveLine(i, -1)
    const downBtn = element('button', '↓', 'move')
    downBtn.title = '下移一行'
    downBtn.setAttribute('aria-label', '下移第 ' + (i + 1) + ' 行')
    downBtn.disabled = i === scene.lines.length - 1
    downBtn.onclick = () => moveLine(i, 1)
    const edit = element('button', '改写', 'change')
    edit.setAttribute('aria-label', '改写第 ' + (i + 1) + ' 行')
    edit.onclick = () => editor(i)
    ops.append(upBtn, downBtn, edit)
    row.append(go, ops)
    $('lines').append(row)
  })
  current = -1
  seen = ''
  syncModeUi()
  if (index === null) {
    paint(0)
    setSeat(0)
    pause()
  } else jump(index)
}
function editor(index) {
  if (readOnlyView) {
    notify('只读防剧透模式下无法改写台本，请点击「退出只读」。')
    return
  }
  pause()
  const settings = index === -1,
    add = index === scene.lines.length
  const line = scene.lines[index] ?? { actor: seat, text: '', hold: 800, kind: 'send' }
  const box = $('editor'),
    fields = $('fields')
  fields.replaceChildren()
  $('error').textContent = ''
  $('editing').textContent = settings
    ? '片名和人名'
    : add
      ? '添加一行'
      : '改写第 ' + (index + 1) + ' 行'
  function field(key, label, value, options) {
    const wrap = element('label', label),
      control = document.createElement(options ? 'select' : 'input')
    control.name = key
    control.id = 'field-' + key
    if (options) for (const [id, name] of Object.entries(options)) control.add(new Option(name, id))
    if (key === 'hold') {
      control.type = 'number'
      control.min = 0
      control.max = 5000
    }
    control.required = true
    control.value = value
    wrap.append(control)
    fields.append(wrap)
  }
  if (settings) {
    field('title', '片名', scene.title)
    scene.people.forEach((name, i) => field('name' + i, '角色 ' + (i + 1), name))
  } else {
    field('actor', '谁在操作', line.actor, scene.people)
    field('kind', '动作', line.kind, kinds)
    field('text', '内容（最多 60 字）', line.text)
    field('hold', '停顿毫秒数（0–5000）', line.hold)
  }
  function save(next, idx) {
    try {
      DesktopReplay.compile(next)
    } catch (e) {
      $('error').textContent = e.message
      return
    }
    box.close()
    applySceneChange(next, idx, true)
  }
  $('form').onsubmit = (e) => {
    e.preventDefault()
    const next = structuredClone(scene),
      data = Object.fromEntries(new FormData(e.target))
    if (settings) {
      next.title = data.title
      next.people = [data.name0, data.name1]
      save(next, current)
    } else {
      next.lines[index] = { actor: +data.actor, kind: data.kind, text: data.text, hold: +data.hold }
      save(next, index)
    }
  }
  $('remove').hidden = settings || add || scene.lines.length === 1
  $('remove').onclick = () => {
    const next = structuredClone(scene)
    next.lines.splice(index, 1)
    save(next, Math.min(index, next.lines.length - 1))
  }
  box.showModal()
  if (!settings) $('field-text').select()
}
$('cancel').onclick = () => $('editor').close()
$('add').onclick = () => editor(scene.lines.length)
$('settings').onclick = () => editor(-1)
$('undo').onclick = performUndo
$('redo').onclick = performRedo
$('exitReadOnly').onclick = exitReadOnlyMode
$('first').onclick = () => setSeat(0)
$('second').onclick = () => setSeat(1)
$('play').onclick = play
$('back').onclick = () => {
  pause()
  paint(0)
  play()
}
document.addEventListener('keydown', (e) => {
  if (e.target?.matches?.('input, textarea, select')) return
  if (document.querySelector('dialog[open]')) return
  const mod = e.metaKey || e.ctrlKey
  if (!mod) return
  if (e.key.toLowerCase() === 'z' && !e.shiftKey) {
    e.preventDefault()
    performUndo()
  } else if ((e.key.toLowerCase() === 'z' && e.shiftKey) || e.key.toLowerCase() === 'y') {
    e.preventDefault()
    performRedo()
  }
})
function compose(send) {
  if (readOnlyView) return notify('只读防剧透模式下无法改写台本。')
  const existing =
    current >= 0 &&
    film.rows[current] &&
    film.rows[current].actor === seat &&
    film.rows[current].kind === 'erase' &&
    $('draft').textContent
  if (!existing && scene.lines.length >= 40) return notify('动作已满，请先删除一行')
  editor(existing ? current : scene.lines.length)
  if (send) $('field-kind').value = 'send'
}
$('next').onclick = () => compose(true)
$('draft').onclick = () => compose(false)
$('seek').oninput = (e) => {
  paint(+e.target.value)
  pause()
}
$('sound').onclick = async () => {
  try {
    audio ??= new AudioContext()
    await audio.resume()
    sound = !sound
    $('sound').textContent = sound ? '声音开' : '声音关'
    $('sound').setAttribute('aria-pressed', String(sound))
  } catch {
    notify('当前浏览器不支持声音')
  }
}
$('wide').onclick = () => {
  const focus = document.body.classList.toggle('focus')
  $('wide').textContent = focus ? '返回编辑' : '只看桌面'
}
$('draft').onkeydown = (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault()
    compose(false)
  }
}
const logArea = $('messages')
function updateThumb() {
  const h = $('track').clientHeight
  const size = Math.max(18, (h * logArea.clientHeight) / Math.max(1, logArea.scrollHeight))
  $('thumb').style.height = size + 'px'
  $('thumb').style.top =
    ((h - size) * logArea.scrollTop) / Math.max(1, logArea.scrollHeight - logArea.clientHeight) +
    'px'
}
logArea.onscroll = updateThumb
new ResizeObserver(updateThumb).observe(logArea)
$('up').onclick = () => {
  logArea.scrollTop -= 24
}
$('down').onclick = () => {
  logArea.scrollTop += 24
}
logArea.tabIndex = 0
logArea.addEventListener('keydown', (e) => {
  if (e.key === 'PageUp') {
    e.preventDefault()
    logArea.scrollTop -= Math.max(24, logArea.clientHeight - 24)
  } else if (e.key === 'PageDown') {
    e.preventDefault()
    logArea.scrollTop += Math.max(24, logArea.clientHeight - 24)
  }
})
$('thumb').onpointerdown = (e) => {
  const initial = logArea.scrollTop
  $('thumb').setPointerCapture(e.pointerId)
  $('thumb').onpointermove = (m) => {
    logArea.scrollTop =
      initial +
      ((m.clientY - e.clientY) * (logArea.scrollHeight - logArea.clientHeight)) /
        Math.max(
          1,
          $('track').getBoundingClientRect().height - $('thumb').getBoundingClientRect().height,
        )
  }
  $('thumb').onlostpointercapture = () => {
    $('thumb').onpointermove = null
  }
}
const replaceable = () => !edited || confirm('这会替换当前剧本。未导出的修改将丢失，继续吗？')
$('reset').onclick = () => {
  if (!readOnlyView && !replaceable()) return
  readOnlyView = null
  undoStack = []
  redoStack = []
  scene = clear()
  edited = false
  layout()
  const eraseIdx = scene.lines.findIndex((l) => l.kind === 'erase')
  refresh(eraseIdx >= 0 ? eraseIdx : 0)
  showRetakeHint('', false)
}
$('export').onclick = () => {
  if (readOnlyView) return notify('只读单视角模式请使用「导出单视角」。')
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(scene, null, 2)], { type: 'application/json' }),
  )
  const a = document.createElement('a')
  a.href = url
  a.download = 'desktop-replay.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
  notify('已请求下载剧本，包含两个角色的全部草稿。')
}
$('exportView').onclick = () => {
  const bundle = readOnlyView
    ? structuredClone(readOnlyView)
    : DesktopReplay.projectSeat(scene, seat)
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' }),
  )
  const a = document.createElement('a')
  a.href = url
  a.download = 'desktop-replay-seat-' + (bundle.seat + 1) + '.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
  notify(
    '已导出「' +
      bundle.people[bundle.seat] +
      '」的防剧透单视角文件（不含对方未发送草稿）。',
  )
}
$('import').onclick = () => {
  pause()
  $('file').click()
}
$('file').onchange = async (e) => {
  const file = e.target.files[0]
  e.target.value = ''
  if (!file) return
  try {
    if (file.size > 65536) throw Error('剧本不能超过 64 KiB')
    const next = JSON.parse(await file.text())
    if (next && next.format === 'desktop-replay-view') {
      DesktopReplay.compileView(next)
      if (!replaceable()) return
      enterReadOnlyView(next)
      notify('已导入单视角只读文件（防剧透模式）。')
      return
    }
    DesktopReplay.compile(next)
    if (!replaceable()) return
    readOnlyView = null
    undoStack = []
    redoStack = []
    scene = next
    edited = false
    layout()
    refresh(null)
    showRetakeHint('', false)
    notify('已导入，从头播放即可预览。')
  } catch (err) {
    notify(err instanceof SyntaxError ? '文件不是有效 JSON' : err.message)
  }
}
let localFontStyle = null
function applyLocalFont(fontDataUrl) {
  if (localFontStyle) {
    localFontStyle.remove()
    localFontStyle = null
  }
  if (fontDataUrl) {
    localFontStyle = document.createElement('style')
    localFontStyle.textContent =
      '@font-face{font-family:"YiLocalGrid12";src:url("' +
      fontDataUrl +
      '") format("woff2");font-display:swap;}'
    document.head.append(localFontStyle)
    desk.classList.add('has-local-font')
  } else {
    desk.classList.remove('has-local-font')
  }
}

function applyTheme(packOrId) {
  activeTheme = YiPack.resolve(packOrId)
  desk.classList.remove('theme-xp-luna', 'theme-xp-olive', 'theme-classic-2000')
  desk.classList.add(activeTheme.className)
  for (const [key, val] of Object.entries(activeTheme.tokens)) desk.style.setProperty(key, val)
  applyLocalFont(activeTheme.font)

  const wall = $('wallpaper')
  if (activeTheme.wallpaper) {
    wall.src = activeTheme.wallpaper
    wall.hidden = false
    meadowCanvas.hidden = true
  } else {
    wall.removeAttribute('src')
    wall.hidden = true
    meadowCanvas.hidden = activeTheme.base === 'classic-2000'
  }

  $('startLabel').textContent = activeTheme.labels.start
  $('imTitle').textContent = activeTheme.labels.imTitle
  $('bookTitle').textContent = activeTheme.labels.bookTitle
  if (activeBookPage === 'guest') $('bookurl').value = activeTheme.labels.bookUrl

  desk.querySelectorAll('i[data-glyph]').forEach((node) => renderGlyph(node, node.dataset.glyph))
  profiles()

  const sel = $('theme')
  let customOpt = sel.querySelector('option[data-custom]')
  if (activeTheme.isCustom) {
    if (!customOpt) {
      customOpt = new Option('', '__custom__')
      customOpt.dataset.custom = '1'
      sel.add(customOpt)
    }
    customOpt.textContent = '本地包：' + activeTheme.name
    sel.value = '__custom__'
  } else {
    if (customOpt) customOpt.remove()
    sel.value = activeTheme.id
  }
}

async function loadPackFile(file) {
  if (!file) return
  try {
    if (file.size > YiPack.MAX_BYTES) throw Error('.yipack 文件不能超过 8 MiB')
    const parsed = JSON.parse(await file.text())
    applyTheme(parsed)
    notify('已在本地加载皮肤包：' + activeTheme.name + '（不上传服务器）')
  } catch (err) {
    notify(err instanceof SyntaxError ? '.yipack 文件不是有效 JSON' : err.message)
  }
}

$('theme').onchange = (e) => {
  if (e.target.value !== '__custom__') {
    applyTheme(e.target.value)
    notify('已切换皮肤：' + activeTheme.name)
  }
}
$('importPack').onclick = () => $('packfile').click()
$('packfile').onchange = async (e) => {
  const file = e.target.files[0]
  e.target.value = ''
  await loadPackFile(file)
}
$('exportPack').onclick = () => {
  const template = YiPack.createTemplate(activeTheme.base)
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(template, null, 2)], { type: 'application/json' }),
  )
  const a = document.createElement('a')
  a.href = url
  a.download = template.id + '.yipack'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
  notify('已导出 .yipack 皮肤模板，可在本地替换壁纸、图标与音效后再导入。')
}
$('screen').addEventListener('dragover', (e) => {
  e.preventDefault()
  desk.classList.add('dragover')
})
$('screen').addEventListener('dragleave', (e) => {
  if (!e.currentTarget.contains(e.relatedTarget)) desk.classList.remove('dragover')
})
$('screen').addEventListener('drop', async (e) => {
  e.preventDefault()
  desk.classList.remove('dragover')
  const file = e.dataTransfer?.files?.[0]
  if (file) await loadPackFile(file)
})

function updateAtmosphere(ms, view, ix) {
  const row = ix >= 0 ? film.rows[ix] : null
  const chatPane = panes?.[seat]?.find((p) => p.id === 'chat')
  const bookPane = panes?.[seat]?.find((p) => p.id === 'book')
  const ime = $('ime')
  const isTypingHere =
    row &&
    row.actor === seat &&
    row.kind !== 'post' &&
    ms > row.start &&
    ms < row.peak &&
    view.draft.length > 0 &&
    chatPane?.status === 'visible'

  if (isTypingHere) {
    const elapsed = Math.max(0, ms - row.start)
    const phase = (elapsed % 110) / 110
    const prog = Math.min(1, 0.34 + phase * 0.66)
    const composed = MillenniumIme.compose(view.draft, prog)
    if (composed) {
      $('imeComp').textContent = composed.comp
      const cands = $('imeCands')
      cands.replaceChildren()
      composed.candidates.forEach((ch, idx) => {
        cands.append(element('span', idx + 1 + '.' + ch, idx === 0 ? 'first' : ''))
      })
      ime.hidden = false
      const draftEl = $('draft')
      const deskRect = desk.getBoundingClientRect()
      const scale = deskRect.width / 1024 || 1
      let caretX, caretTop, caretBottom
      const textNode = draftEl.firstChild
      if (textNode && textNode.nodeType === Node.TEXT_NODE && textNode.length > 0) {
        const range = document.createRange()
        range.setStart(textNode, textNode.length - 1)
        range.setEnd(textNode, textNode.length)
        const rect = range.getBoundingClientRect()
        if (rect.width > 0 || rect.height > 0) {
          caretX = (rect.right - deskRect.left) / scale
          caretTop = (rect.top - deskRect.top) / scale
          caretBottom = (rect.bottom - deskRect.top) / scale
        }
      }
      if (caretX === undefined) {
        const dRect = draftEl.getBoundingClientRect()
        caretX = (dRect.left - deskRect.left) / scale + 8
        caretTop = (dRect.top - deskRect.top) / scale + 5
        caretBottom = caretTop + 18
      }
      const imeW = ime.offsetWidth || 192
      const imeH = ime.offsetHeight || 48
      const left = Math.max(8, Math.min(Math.round(caretX - 6), 1024 - imeW - 8))
      let top = Math.round(caretBottom + 4)
      if (top + imeH > 734) {
        top = Math.max(8, Math.round(caretTop - imeH - 4))
      }
      ime.style.left = left + 'px'
      ime.style.top = top + 'px'
    } else {
      ime.hidden = true
    }
  } else {
    ime.hidden = true
  }

  const cursor = $('cursor')
  if ((!playing && !forceCursor) || !chatPane) {
    cursor.hidden = true
    return
  }
  const cRect = chatPane.maximized ? { x: 0, y: 0, w: 1024, h: 738 } : chatPane
  const bRect = bookPane?.maximized ? { x: 0, y: 0, w: 1024, h: 738 } : bookPane
  const draftPos = { x: cRect.x + 148, y: cRect.y + cRect.h - 78 }
  const sendPos = { x: cRect.x + cRect.w - 46, y: cRect.y + cRect.h - 18 }
  const postPos = bRect
    ? { x: bRect.x + bRect.w * 0.52, y: bRect.y + bRect.h * 0.48 }
    : draftPos
  const ease = (p) => {
    const t = Math.max(0, Math.min(1, p))
    return t * t * (3 - 2 * t)
  }
  const lerp = (a, b, p) => {
    const e = ease(p)
    return { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e }
  }
  const endPosOf = (r) =>
    !r ? draftPos : r.kind === 'send' ? sendPos : r.kind === 'post' ? postPos : draftPos

  const ownRows = film.rows.filter(
    (r) => r.actor === seat && ['send', 'erase', 'post'].includes(r.kind),
  )
  let pos = draftPos
  let clicking = false
  let lastIdx = -1
  for (let i = 0; i < ownRows.length; i++) {
    if (ownRows[i].start <= ms) lastIdx = i
    else break
  }
  if (lastIdx >= 0) {
    const cur = ownRows[lastIdx]
    const beforePos = endPosOf(lastIdx > 0 ? ownRows[lastIdx - 1] : null)
    if (ms > cur.end) {
      // Other person's turn or pause: cursor stays calmly where this user last left it.
      pos = endPosOf(cur)
    } else if (cur.kind === 'post') {
      pos = lerp(beforePos, postPos, (ms - cur.start) / 350)
      clicking = cur.end - ms < 120
    } else if (cur.kind === 'erase') {
      pos = lerp(beforePos, draftPos, (ms - cur.start) / 350)
    } else {
      const glideDur = Math.min(420, Math.max(160, cur.end - cur.peak))
      const glideStart = cur.end - glideDur
      if (ms < glideStart) {
        const settleDur = Math.max(120, Math.min(350, glideStart - cur.start))
        pos = lerp(beforePos, draftPos, (ms - cur.start) / settleDur)
      } else {
        pos = lerp(draftPos, sendPos, (ms - glideStart) / glideDur)
        clicking = cur.end - ms < 120
      }
    }
  }
  cursor.hidden = false
  cursor.classList.toggle('clicking', clicking)
  lastCursorPos = { x: Math.round(pos.x), y: Math.round(pos.y), visible: true }
  cursor.style.transform = 'translate(' + lastCursorPos.x + 'px,' + lastCursorPos.y + 'px)'
}

let lastCursorPos = { x: 0, y: 0, visible: false }

// Classic XP yellow tray notification balloon
let bubbleTimer = null
let manualBubble = false
function showBubble(title, body, durationMs = 4200) {
  manualBubble = true
  $('bubbleTitle').textContent = title
  $('bubbleBody').textContent = body
  $('sysBubble').hidden = false
  clearTimeout(bubbleTimer)
  if (durationMs > 0) {
    bubbleTimer = setTimeout(() => {
      manualBubble = false
      $('sysBubble').hidden = true
    }, durationMs)
  }
}
$('bubbleClose').onclick = () => {
  clearTimeout(bubbleTimer)
  manualBubble = false
  $('sysBubble').hidden = true
}

// Multi-page offline IE6 browser inside #book
let activeBookPage = 'guest'
function setBookPage(page) {
  const valid = ['guest', 'portal', '403'].includes(page) ? page : 'guest'
  activeBookPage = valid
  $('bookPageGuest').hidden = valid !== 'guest'
  $('bookPagePortal').hidden = valid !== 'portal'
  $('bookPage403').hidden = valid !== '403'
  document.querySelectorAll('#ienav button').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.page === valid))
  })
  if (valid === 'guest') {
    $('bookurl').value = activeTheme.labels.bookUrl
    $('ieStatus').textContent = '完成'
  } else if (valid === 'portal') {
    $('bookurl').value = 'http://www.qianxi2008.example/index.html'
    $('ieStatus').textContent = '完成 · 离线门户布景'
  } else {
    $('bookurl').value = 'http://class2008.tongxuelu.example/admin/'
    $('ieStatus').textContent = 'HTTP 403 · 禁止访问'
  }
}
document.querySelectorAll('#ienav button').forEach((b) => {
  b.onclick = () => setBookPage(b.dataset.page)
})

// Retro mini music player (千禧听听 2008) with 3 original procedural Web Audio synth tracks
const DECK_TRACKS = [
  {
    title: '01. 操场晚风 (8-Bit 怀旧)',
    dur: '01:28',
    tempo: 260,
    notes: [523, 659, 784, 659, 880, 784, 659, 587, 523, 587, 659, 784, 659, 587, 523, 0],
  },
  {
    title: '02. 拨号连接 · 56K 午夜',
    dur: '01:12',
    tempo: 220,
    notes: [392, 440, 523, 659, 587, 523, 440, 392, 330, 392, 440, 523, 440, 392, 330, 0],
  },
  {
    title: '03. 2008 仲夏夜电台',
    dur: '01:45',
    tempo: 300,
    notes: [440, 523, 659, 523, 698, 659, 587, 523, 494, 523, 587, 659, 587, 523, 440, 0],
  },
]
let deckTrack = 0
let deckPlaying = false
let deckStep = 0
let deckTimer = null
let deckSec = 0
const deckBars = []
for (let i = 0; i < 24; i++) {
  const bar = document.createElement('span')
  $('deckBars').append(bar)
  deckBars.push(bar)
}
function renderDeckList() {
  const list = $('deckList')
  list.replaceChildren()
  DECK_TRACKS.forEach((tr, idx) => {
    const b = element('button', '')
    b.type = 'button'
    b.setAttribute('aria-current', String(idx === deckTrack))
    b.append(element('span', tr.title), element('span', tr.dur))
    b.onclick = () => {
      deckTrack = idx
      deckStep = 0
      deckSec = 0
      updateDeckUi()
      if (deckPlaying) startDeckLoop()
    }
    list.append(b)
  })
}
function renderSpectrum(seed, active) {
  deckBars.forEach((bar, i) => {
    const h = active
      ? 6 + Math.round((Math.sin(seed * 0.7 + i * 0.55) * 0.5 + 0.5) * 20 + ((i * 7 + seed * 3) % 5))
      : 4 + ((i * 3) % 4)
    bar.style.height = Math.min(28, h) + 'px'
  })
}
function updateDeckUi() {
  const tr = DECK_TRACKS[deckTrack]
  $('deckTitle').textContent = tr.title
  $('deckPlay').textContent = deckPlaying ? '❚❚ 暂停' : '▶ 播放'
  $('deckState').textContent =
    (deckPlaying ? '正在播放' : '已暂停') + ' · 128kbps 44kHz 立体声'
  const mm = String(Math.floor(deckSec / 60)).padStart(2, '0')
  const ss = String(deckSec % 60).padStart(2, '0')
  $('deckTime').textContent = mm + ':' + ss
  renderDeckList()
  renderSpectrum(deckStep, deckPlaying)
}
function playDeckNote(freq, durMs) {
  if (!sound || !audio || !freq) return
  try {
    const now = audio.currentTime
    const osc = audio.createOscillator()
    const gain = audio.createGain()
    osc.type = 'triangle'
    osc.frequency.value = freq
    gain.gain.setValueAtTime(0.03, now)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durMs / 1000)
    osc.connect(gain).connect(audio.destination)
    osc.start(now)
    osc.stop(now + durMs / 1000 + 0.02)
  } catch {}
}
function startDeckLoop() {
  clearInterval(deckTimer)
  const tr = DECK_TRACKS[deckTrack]
  deckPlaying = true
  updateDeckUi()
  deckTimer = setInterval(() => {
    const freq = tr.notes[deckStep % tr.notes.length]
    playDeckNote(freq, tr.tempo * 0.85)
    deckStep++
    if (deckStep % 4 === 0) deckSec++
    updateDeckUi()
  }, tr.tempo)
}
function stopDeck(resetTime) {
  clearInterval(deckTimer)
  deckPlaying = false
  if (resetTime) {
    deckStep = 0
    deckSec = 0
  }
  updateDeckUi()
}
$('deckPlay').onclick = () => (deckPlaying ? stopDeck(false) : startDeckLoop())
$('deckStop').onclick = () => stopDeck(true)
$('deckPrev').onclick = () => {
  deckTrack = (deckTrack - 1 + DECK_TRACKS.length) % DECK_TRACKS.length
  deckStep = 0
  deckSec = 0
  deckPlaying ? startDeckLoop() : updateDeckUi()
}
$('deckNext').onclick = () => {
  deckTrack = (deckTrack + 1) % DECK_TRACKS.length
  deckStep = 0
  deckSec = 0
  deckPlaying ? startDeckLoop() : updateDeckUi()
}
updateDeckUi()

function setCrt(on) {
  $('screen').classList.toggle('crt', Boolean(on))
  $('crt').textContent = on ? 'CRT 开' : 'CRT 关'
  $('crt').setAttribute('aria-pressed', String(Boolean(on)))
}
$('crt').onclick = () => setCrt(!$('screen').classList.contains('crt'))

function loadPreset(id, skipConfirm = false) {
  if (!Object.hasOwn(ExampleScenes, id)) return
  if (!skipConfirm && !readOnlyView && !replaceable()) {
    $('preset').value = activePreset
    return
  }
  readOnlyView = null
  undoStack = []
  redoStack = []
  activePreset = id
  $('preset').value = id
  scene = clear(id)
  edited = false
  layout()
  const eraseIdx = scene.lines.findIndex((l) => l.kind === 'erase')
  refresh(eraseIdx >= 0 ? eraseIdx : 0)
  showRetakeHint('', false)
  if (id === 'folklore' && !skipConfirm) {
    setCrt(true)
    notify('已切换《深夜乱码 · 2008》：含窗口抖动、头像变灰与系统气泡，可把乱码复制进「千禧转码器」解开！')
  }
}
$('preset').onchange = (e) => loadPreset(e.target.value)

// Pure-browser .yipack visual pack builder (zero server upload)
function readFileAsDataUrl(file, maxBytes) {
  if (!file) return Promise.resolve('')
  if (file.size > maxBytes) {
    return Promise.reject(Error(file.name + ' 超过单文件体积上限'))
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(Error('读取文件失败：' + file.name))
    reader.readAsDataURL(file)
  })
}

async function buildPackFromForm() {
  const fd = new FormData($('pbForm'))
  const base = String(fd.get('base') || 'xp-luna')
  const pack = YiPack.createTemplate(base)
  pack.name = String(fd.get('name') || '我的 2008 桌面').trim().slice(0, 32) || '我的 2008 桌面'
  pack.id =
    String(fd.get('id') || 'my-2008-pack')
      .trim()
      .replace(/[^a-zA-Z0-9._-]/g, '-')
      .slice(0, 48) || 'my-2008-pack'

  const [wallpaper, seat0, seat1, show0, show1, receive, font] = await Promise.all([
    readFileAsDataUrl($('pbWallpaper').files[0], 3 * 1024 * 1024),
    readFileAsDataUrl($('pbSeat0').files[0], 1024 * 1024),
    readFileAsDataUrl($('pbSeat1').files[0], 1024 * 1024),
    readFileAsDataUrl($('pbShow0')?.files[0], 1024 * 1024),
    readFileAsDataUrl($('pbShow1')?.files[0], 1024 * 1024),
    readFileAsDataUrl($('pbReceive').files[0], 1024 * 1024),
    readFileAsDataUrl($('pbFont').files[0], 2 * 1024 * 1024),
  ])
  if (wallpaper) pack.wallpaper = wallpaper
  if (seat0) pack.portraits.seat0 = seat0
  if (seat1) pack.portraits.seat1 = seat1
  if (show0) pack.portraits.show0 = show0
  if (show1) pack.portraits.show1 = show1
  if (receive) pack.sounds.receive = receive
  if (font) pack.font = font
  YiPack.resolve(pack)
  return pack
}

$('openPackBuilder').onclick = () => {
  $('pbStatus').textContent = ''
  $('packBuilder').showModal()
}
$('pbCancel').onclick = () => $('packBuilder').close()
$('pbPreview').onclick = async () => {
  try {
    const pack = await buildPackFromForm()
    applyTheme(pack)
    $('pbStatus').textContent = '已在当前桌面应用预览（纯本地，未上传）。'
    notify('已预览本地皮肤包：' + pack.name)
  } catch (err) {
    $('pbStatus').textContent = err.message
  }
}
$('pbForm').onsubmit = async (e) => {
  e.preventDefault()
  try {
    const pack = await buildPackFromForm()
    applyTheme(pack)
    const blob = new Blob([JSON.stringify(pack, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = pack.id + '.yipack'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 30000)
    $('pbStatus').textContent = '已生成并下载 ' + pack.id + '.yipack（' + Math.round(blob.size / 1024) + ' KiB）。'
    notify('已导出本地皮肤包：' + pack.id + '.yipack')
  } catch (err) {
    $('pbStatus').textContent = err.message
  }
}

function runTranscode(mode) {
  const src = $('transIn').value
  if (!src) {
    $('transOut').value = ''
    $('transStatus').textContent = '请输入文本或乱码'
    return
  }
  const res =
    mode === 'encode'
      ? MillenniumTranscoder.toMojibake(src)
      : MillenniumTranscoder.fromMojibake(src)
  $('transOut').value = res.output
  $('transStatus').textContent =
    (mode === 'encode' ? '已加密为 GBK 乱码' : '已还原为 UTF-8 中文') +
    ' · ' +
    res.bytes +
    ' 字节'
}
$('transEncode').onclick = () => runTranscode('encode')
$('transDecode').onclick = () => runTranscode('decode')
$('transSample').onclick = () => {
  $('transIn').value = '我这里搞定了，晚上老地方见！'
  runTranscode('encode')
}
$('transCopy').onclick = async () => {
  const val = $('transOut').value
  if (!val) return notify('还没有可复制的转码结果')
  try {
    await navigator.clipboard.writeText(val)
    notify('已复制转码结果')
  } catch {
    $('transOut').select()
    notify('已选中结果，请按 Ctrl+C / Cmd+C 复制')
  }
}

window.__desktopReplay = {
  duration: () => film.duration,
  rows: () => film.rows.map((r) => ({ ...r })),
  getCursorPos: () => ({ ...lastCursorPos }),
  seek: (ms) => paint(ms),
  setSeat: (id) => setSeat(id ? 1 : 0),
  applyTheme: (id) => applyTheme(id),
  setCrt,
  setPreset: (id) => loadPreset(id, true),
  openPane: (id) => action(id, 'open'),
  movePane: (id, x, y) => action(id, 'move', x, y),
  setBookPage,
  showBubble,
  setPlayerState: (trackIdx, playingState, sec = 24) => {
    deckTrack = Math.max(0, Math.min(DECK_TRACKS.length - 1, Number(trackIdx) || 0))
    deckSec = Math.max(0, Number(sec) || 0)
    deckStep = deckSec * 3 + 7
    deckPlaying = Boolean(playingState)
    clearInterval(deckTimer)
    updateDeckUi()
  },
  setCursorVisible: (on) => {
    forceCursor = Boolean(on)
    paint(at)
  },
  setTranscoder: (text, mode) => {
    $('transIn').value = text
    runTranscode(mode === 'encode' ? 'encode' : 'decode')
  },
  loadScene: (obj) => {
    if (obj && obj.format === 'desktop-replay-view') {
      DesktopReplay.compileView(obj)
      enterReadOnlyView(obj)
      return
    }
    DesktopReplay.compile(obj)
    readOnlyView = null
    undoStack = []
    redoStack = []
    scene = structuredClone(obj)
    edited = false
    layout()
    refresh(null)
    showRetakeHint('', false)
  },
  exportView: (seatId = seat) =>
    readOnlyView ? structuredClone(readOnlyView) : DesktopReplay.projectSeat(scene, seatId),
  moveLine,
  undo: performUndo,
  redo: performRedo,
  getState: () => ({
    readOnly: Boolean(readOnlyView),
    seat,
    at,
    draft: $('draft').textContent,
    entryCount: $('messages').querySelectorAll('p,.sysline').length,
    unread: document.querySelector('[data-task="chat"]')?.classList.contains('unread') || false,
    canUndo: undoStack.length > 0,
    canRedo: redoStack.length > 0,
    retakeHint: $('retakeBar').textContent,
  }),
}

layout()
openFolder('我的电脑', false)
const qp = new URLSearchParams(location.search)
const initDemo = qp.get('demo')
if (initDemo && Object.hasOwn(ExampleScenes, initDemo)) {
  loadPreset(initDemo, true)
} else {
  refresh(4)
}
const initTheme = qp.get('theme')
applyTheme(initTheme && Object.hasOwn(YiPack.BUILTIN_THEMES, initTheme) ? initTheme : 'xp-luna')
if (qp.get('crt') === '1') setCrt(true)
if (qp.get('focus') === '1') {
  document.body.classList.add('focus')
  $('wide').textContent = '返回编辑'
  fit()
}
if (qp.get('open')) action(qp.get('open'), 'open')
