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
  const ALLOWED_KINDS = ['send', 'erase', 'post', 'shake', 'bubble', 'status']
  const ALLOWED_VIEW_KINDS = ['draft', ...ALLOWED_KINDS]
  const CONTROL_CHARS = /[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u

  function text(value, limit) {
    if (
      typeof value !== 'string' ||
      !value.trim() ||
      Array.from(value).length > limit ||
      CONTROL_CHARS.test(value)
    )
      fail('请输入 1–' + limit + ' 个可见字符')
    return value
  }
  function draftText(value, limit) {
    if (typeof value !== 'string' || Array.from(value).length > limit || CONTROL_CHARS.test(value))
      fail('草稿长度超出限制或包含控制字符')
    return value
  }
  function checkSeat(seat) {
    if (![0, 1].includes(seat)) fail('视角或时间越界')
    return seat
  }
  function visibleEvents(events, seat) {
    return events.filter((e) => e.kind !== 'draft' || e.actor === seat)
  }
  function parseStatus(s) {
    const lower = s.toLowerCase()
    if (lower.includes('offline') || s.includes('离线') || s.includes('灰')) return 'offline'
    if (lower.includes('away') || s.includes('离开')) return 'away'
    return 'online'
  }
  function expand(input) {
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
    return { duration, events, rows }
  }
  function replayAt(events, seat, duration, ms) {
    if (!Number.isSafeInteger(ms) || ms < 0 || ms > duration) fail('视角或时间越界')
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
  function compile(input) {
    const { duration, events, rows } = expand(input)
    function seek(seat, ms) {
      checkSeat(seat)
      return replayAt(events, seat, duration, ms)
    }
    return { duration, rows, seek }
  }
  function sameEvent(x, y) {
    return x.kind === y.kind && x.actor === y.actor && x.at === y.at && x.text === y.text
  }
  // Compare visible events per seat. Never leak draft or message text in the returned plan.
  function planRetake(before, after, cuts = []) {
    const a = expand(before)
    const b = expand(after)
    if (!Array.isArray(cuts)) fail('检查点时间无效')
    let last = -1
    for (const t of cuts) {
      if (!Number.isSafeInteger(t) || t <= last || t > a.duration) fail('检查点时间无效')
      last = t
    }
    const peopleChanged =
      before.people[0] !== after.people[0] || before.people[1] !== after.people[1]
    const plan = []
    for (const seat of [0, 1]) {
      if (peopleChanged) {
        plan.push({ seat, from: 0, restore: null })
        continue
      }
      const left = visibleEvents(a.events, seat)
      const right = visibleEvents(b.events, seat)
      let matched = true
      for (let i = 0; i < Math.max(left.length, right.length); i++) {
        const x = left[i],
          y = right[i]
        if (x && y && sameEvent(x, y)) continue
        const from = Math.min(x ? x.at : Infinity, y ? y.at : Infinity)
        plan.push({ seat, from, restore: cuts.findLast((t) => t < from) ?? null })
        matched = false
        break
      }
      if (matched && a.duration !== b.duration) {
        const from = Math.min(a.duration, b.duration)
        plan.push({ seat, from, restore: cuts.findLast((t) => t < from) ?? null })
      }
    }
    return plan
  }
  function projectSeat(input, seat) {
    checkSeat(seat)
    const expanded = expand(input)
    return {
      format: 'desktop-replay-view',
      version: 1,
      seat,
      title: input.title,
      people: [...input.people],
      duration: expanded.duration,
      events: visibleEvents(expanded.events, seat).map((e) => ({ ...e })),
    }
  }
  function compileView(input) {
    fields(input, 'duration|events|format|people|seat|title|version')
    if (input.format !== 'desktop-replay-view' || input.version !== 1)
      fail('仅支持 version: 1 的单视角只读文件')
    const seat = checkSeat(input.seat)
    text(input.title, 28)
    if (!Array.isArray(input.people) || input.people.length !== 2) fail('需要两位角色')
    for (const name of input.people) text(name, 8)
    if (!Number.isSafeInteger(input.duration) || input.duration < 1000 || input.duration > 600000)
      fail('单视角时长越界')
    if (!Array.isArray(input.events) || input.events.length > 6000) fail('单视角事件列表无效')
    const events = []
    let lastAt = 0
    for (const e of input.events) {
      fields(e, 'actor|at|kind|text')
      if (![0, 1].includes(e.actor) || !ALLOWED_VIEW_KINDS.includes(e.kind))
        fail('单视角事件类型或角色无效')
      if (!Number.isSafeInteger(e.at) || e.at < lastAt || e.at > input.duration)
        fail('单视角事件时间戳无效')
      if (e.kind === 'draft' && e.actor !== seat) fail('单视角文件不允许包含对方草稿')
      if (e.kind === 'draft') draftText(e.text, 60)
      else text(e.text, 60)
      lastAt = e.at
      events.push({ kind: e.kind, actor: e.actor, at: e.at, text: e.text })
    }
    const rows = []
    let burst = null
    for (const e of events) {
      if (e.kind === 'draft') {
        if (!burst) {
          burst = {
            kind: 'erase',
            actor: seat,
            start: Math.max(0, e.at - 110),
            peak: e.at,
            end: e.at,
            text: e.text,
            peakLen: Array.from(e.text).length,
          }
        } else {
          burst.end = e.at
          const len = Array.from(e.text).length
          if (len >= burst.peakLen) {
            burst.peak = e.at
            burst.peakLen = len
            burst.text = e.text
          }
        }
        continue
      }
      if (e.kind === 'send' && e.actor === seat && burst) {
        rows.push({
          kind: 'send',
          actor: e.actor,
          start: burst.start,
          peak: burst.peak,
          end: e.at,
          text: e.text,
        })
        burst = null
        continue
      }
      if (burst && burst.end < e.at && burst.text) {
        rows.push({
          kind: 'erase',
          actor: seat,
          start: burst.start,
          peak: burst.peak,
          end: burst.end,
          text: burst.text,
        })
        burst = null
      }
      rows.push({
        kind: e.kind,
        actor: e.actor,
        start: e.at,
        peak: e.at,
        end: e.at,
        text: e.text,
      })
    }
    if (burst && burst.text) {
      rows.push({
        kind: 'erase',
        actor: seat,
        start: burst.start,
        peak: burst.peak,
        end: burst.end,
        text: burst.text,
      })
    }
    rows.sort((a, b) => a.start - b.start)
    function seek(requestedSeat, ms) {
      if (requestedSeat !== seat) fail('单视角只读文件仅允许查看对应席位')
      return replayAt(events, seat, input.duration, ms)
    }
    return { duration: input.duration, rows, seek, seat, readOnly: true }
  }
  // Deliberately hesitate and retype at least one code point, even when keeping or extending text.
  function planEdit(beforeText, afterText) {
    text(beforeText, 60)
    text(afterText, 60)
    const a = Array.from(beforeText)
    const b = Array.from(afterText)
    let n = 0
    const cap = Math.min(a.length, b.length) - 1
    while (n < cap && a[n] === b[n]) n++
    return {
      prefix: a.slice(0, n).join(''),
      erase: a.length - n,
      append: b.slice(n).join(''),
    }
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
  return { compile, compileView, projectSeat, planRetake, planEdit, move }
})()
if (typeof module !== 'undefined') module.exports = DesktopReplay
