// Expand edits once. A seek rebuilds the two views without replaying UI actions.
const DesktopReplay = (() => {
  const fail = (message) => {
    throw new Error(message)
  }
  function fields(obj, names) {
    if (
      !obj ||
      typeof obj !== 'object' ||
      Array.isArray(obj) ||
      Object.keys(obj).sort().join('|') !== names ||
      Object.keys(obj).some((key) => key.includes('|'))
    )
      fail('字段不符合版本 1 的剧本格式')
  }
  function text(value, limit) {
    if (
      typeof value !== 'string' ||
      !value.trim() ||
      Array.from(value).length > limit ||
      /[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(value)
    )
      fail('请输入 1–' + limit + ' 个可见字符')
    return value
  }
  function compile(input) {
    fields(input, 'lines|people|title|version')
    if (input.version !== 1) fail('仅支持版本 1')
    text(input.title, 28)
    if (!Array.isArray(input.people) || input.people.length !== 2) fail('需要两位角色')
    for (const name of input.people) text(name, 8)
    if (!Array.isArray(input.lines) || !input.lines.length || input.lines.length > 40)
      fail('需要 1–40 行动作')
    const events = [],
      rows = []
    let at = 0
    const ALLOWED_KINDS = ['send', 'erase', 'post', 'shake', 'bubble', 'status']
    for (const line of input.lines) {
      fields(line, 'actor|hold|kind|text')
      const { actor, kind, hold } = line
      if (![0, 1].includes(actor) || !ALLOWED_KINDS.includes(kind))
        fail('未知角色或动作')
      if (!Number.isInteger(hold) || hold < 0 || hold > 5000) fail('停顿范围为 0–5000 毫秒')
      const body = text(line.text, 60)
      const start = at
      let draft = ''
      const chars = Array.from(body)
      if (kind === 'send' || kind === 'erase') {
        for (const char of chars) {
          at += 110
          draft += char
          events.push({ kind: 'draft', actor, at, text: draft })
        }
      }
      const peak = at
      at += hold
      if (kind === 'erase') {
        while (chars.length) {
          chars.pop()
          at += 65
          events.push({ kind: 'draft', actor, at, text: chars.join('') })
        }
      } else events.push({ kind, actor, at, text: body })
      rows.push({ kind, actor, start, peak, end: at })
      at += 550
    }
    const duration = at + 1000
    function parseStatus(s) {
      const lower = s.toLowerCase()
      if (lower.includes('offline') || s.includes('离线') || s.includes('灰')) return 'offline'
      if (lower.includes('away') || s.includes('离开')) return 'away'
      return 'online'
    }
    function seek(seat, ms) {
      if (![0, 1].includes(seat) || !Number.isSafeInteger(ms) || ms < 0 || ms > duration)
        fail('视角或时间越界')
      const drafts = ['', ''],
        entries = [],
        status = ['online', 'online']
      let shakeAt = null,
        bubble = null
      for (const e of events) {
        if (e.at > ms) break
        if (e.kind === 'draft') {
          drafts[e.actor] = e.text
          continue
        }
        if (e.kind === 'status') {
          status[e.actor] = parseStatus(e.text)
          continue
        }
        if (e.kind === 'bubble') {
          if (ms - e.at < 4200) bubble = { actor: e.actor, text: e.text, at: e.at }
          continue
        }
        if (e.kind === 'shake') {
          if (ms - e.at < 520) shakeAt = e.at
        }
        entries.push({ ...e })
        if (e.kind === 'send') drafts[e.actor] = ''
      }
      return { draft: drafts[seat], entries, status, shakeAt, bubble }
    }
    return { duration, rows, seek }
  }
  // The last visible pane has focus. Keep the unmaximized rectangle for restoration.
  function move(panes, id, action, x, y, area) {
    const old = panes.find((p) => p.id === id)
    if (!old) fail('窗口不存在')
    const pane = { ...old }
    const top = panes.findLast((p) => p.status === 'visible')
    if (action === 'task') action = top?.id === id ? 'minimize' : 'open'
    if (action === 'minimize' || action === 'close') {
      pane.status = action === 'close' ? 'closed' : 'minimized'
      return panes.map((p) => (p.id === id ? pane : p))
    }
    if (action === 'open') pane.status = 'visible'
    if (pane.status !== 'visible') return panes
    if (action === 'zoom') pane.maximized = !pane.maximized
    if (!pane.maximized && action === 'move') {
      pane.x = Math.max(0, Math.min(x, area.w - pane.w))
      pane.y = Math.max(0, Math.min(y, area.h - pane.h))
    }
    return [...panes.filter((p) => p.id !== id), pane]
  }
  return { compile, move }
})()
if (typeof module !== 'undefined') module.exports = DesktopReplay
