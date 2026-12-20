const test = require('node:test')
const assert = require('node:assert/strict')
const { compile, compileView, projectSeat, planRetake, planEdit, move } = require('../docs/replay.js')
const scene = require('../docs/example.js')
const { FolkloreScene } = scene
const copy = () => structuredClone(scene)
test('删掉的草稿只在自己屏幕上出现', () => {
  const film = compile(copy())
  const t = film.rows.find((x) => x.kind === 'erase').peak
  assert.equal(film.seek(0, t).draft, scene.lines[4].text)
  assert.equal(film.seek(1, t).draft, '')
  for (const seat of [0, 1]) {
    const end = film.seek(seat, film.duration)
    assert(!end.entries.some((e) => e.text === scene.lines[4].text))
    assert.equal(end.draft, '')
    assert.equal(end.entries.length, scene.lines.length - 1)
  }
})
test('任意跳转和复拍得到同一结果，包括发送当刻', () => {
  const s = copy(),
    f = compile(s),
    t = f.rows[0].end
  assert.equal(f.seek(1, t - 1).entries.length, 0)
  assert.deepEqual(f.seek(1, t).entries, f.seek(0, t).entries)
  const at = f.seek(0, t)
  for (let i = 0; i < 10; i++) {
    f.seek(1, f.duration)
    assert.deepEqual(at, f.seek(0, t))
  }
  s.lines[0].text = '改过了'
  assert.notEqual(f.seek(0, t).entries[0].text, s.lines[0].text)
  assert.equal(compile(s).seek(1, compile(s).duration).entries[0].text, '改过了')
  assert.throws(() => f.seek(2, t))
  assert.throws(() => f.seek(0, -1))
})
test('拒绝不符合格式、超限或含额外字段的剧本', () => {
  for (const patch of [
    { version: 2 },
    { lines: [] },
    { extra: true },
    { people: ['甲'] },
    { lines: Array(41).fill(scene.lines[0]) },
  ])
    assert.throws(() => compile({ ...copy(), ...patch }))
  for (const patch of [
    { kind: 'exec' },
    { text: ' ' },
    { actor: 2 },
    { hold: 6000 },
    { hold: NaN },
    { text: '长'.repeat(61) },
  ]) {
    const s = copy()
    Object.assign(s.lines[0], patch)
    assert.throws(() => compile(s))
  }
})
test('窗口位置限制在桌面内，最小化后能复原', () => {
  const panes = [{ id: 'a', x: 0, y: 0, w: 40, h: 10, status: 'visible' }]
  const r = move(panes, 'a', 'move', 100, -1, { w: 70, h: 35 })
  assert.equal(r[0].x, 30)
  assert.equal(r[0].y, 0)
  assert.equal(panes[0].x, 0)
  assert.deepEqual(move(move(r, 'a', 'minimize'), 'a', 'open'), r)
})
test('导出的文本可以原样再演，包含空白和非 BMP 字符', () => {
  const s = copy()
  s.lines = [{ actor: 1, kind: 'erase', text: '🌅 <script> & ', hold: 0 }]
  const film = compile(JSON.parse(JSON.stringify(s)))
  const t = film.rows[0].peak
  assert.equal(film.seek(1, t).draft, s.lines[0].text)
  assert.equal(film.seek(1, 110).draft, '🌅')
  assert.equal(film.seek(0, t).draft, '')
  assert.equal(film.seek(1, film.duration).draft, '')
})
test('支持窗口抖动、托盘气泡与在线状态变灰的确定性回放', () => {
  const s = {
    version: 1,
    title: '多动作测试',
    people: ['林舟', '陈默'],
    lines: [
      { actor: 1, kind: 'shake', text: '发送了一个窗口抖动。', hold: 200 },
      { actor: 1, kind: 'status', text: 'offline', hold: 200 },
      { actor: 1, kind: 'bubble', text: '检测到异常登录', hold: 200 },
      { actor: 1, kind: 'status', text: 'online', hold: 200 },
    ],
  }
  const film = compile(s)
  const shakeEnd = film.rows[0].end
  const offEnd = film.rows[1].end
  const bubbleEnd = film.rows[2].end
  const onEnd = film.rows[3].end
  assert.equal(film.seek(0, shakeEnd).shakeAt, shakeEnd)
  assert.equal(film.seek(0, shakeEnd + 600).shakeAt, null)
  assert.deepEqual(film.seek(0, offEnd).status, ['online', 'offline'])
  assert.equal(film.seek(0, bubbleEnd).bubble.text, '检测到异常登录')
  assert.deepEqual(film.seek(0, onEnd).status, ['online', 'online'])
})

test('planRetake 精确区分未发送草稿与投递影响，且不泄露正文', () => {
  const base = copy()
  const baseFilm = compile(base)
  assert.deepEqual(planRetake(base, copy()), [])

  // 同长度修改 erase 草稿：仅影响作者席位，对端完全不受影响
  const sameLenErase = copy()
  const eraseIdx = sameLenErase.lines.findIndex((l) => l.kind === 'erase')
  const origLen = Array.from(sameLenErase.lines[eraseIdx].text).length
  sameLenErase.lines[eraseIdx].text = '改'.repeat(origLen)
  const eraseStart = baseFilm.rows[eraseIdx].start
  const p1 = planRetake(base, sameLenErase, [0, eraseStart, eraseStart + 110])
  assert.deepEqual(p1, [{ seat: 0, from: eraseStart + 110, restore: eraseStart }])
  assert.doesNotMatch(JSON.stringify(p1), /改改|我怕写了/)

  // 不同长度修改 erase 草稿：对端仅在后续可见事件时间偏移处失效
  const diffLenErase = copy()
  diffLenErase.lines[eraseIdx].text = '算了'
  const nextVisibleAt = baseFilm.rows[eraseIdx + 1].end
  const p2 = planRetake(base, diffLenErase, [0, eraseStart, nextVisibleAt])
  assert.equal(p2.length, 2)
  assert.equal(p2[0].seat, 0)
  assert.equal(p2[0].from, eraseStart + 110)
  assert.equal(p2[1].seat, 1)
  assert.ok(p2[1].from > eraseStart)

  // 同长度修改 send 正文：作者在打字首刻失效，收件人在送达时刻失效
  const editSend = copy()
  const sendIdx = 0
  const sIdx = editSend.lines.findIndex((l) => l.kind === 'send')
  const sOrig = Array.from(editSend.lines[sIdx].text).length
  editSend.lines[sIdx].text = '甲'.repeat(sOrig)
  const sRow = baseFilm.rows[sIdx]
  const p3 = planRetake(base, editSend, [0, sRow.start, sRow.end])
  assert.deepEqual(p3, [
    { seat: 1 - editSend.lines[sIdx].actor, from: sRow.end, restore: sRow.start },
    { seat: editSend.lines[sIdx].actor, from: sRow.start + 110, restore: sRow.start },
  ].sort((a, b) => a.seat - b.seat))

  // 修改角色名：双视角从 t=0 起失效
  const renamed = copy()
  renamed.people[0] = '林知夏'
  assert.deepEqual(planRetake(base, renamed, [0, 100]), [
    { seat: 0, from: 0, restore: null },
    { seat: 1, from: 0, restore: null },
  ])

  // 非法检查点抛出异常
  for (const bad of [[-1], [baseFilm.duration + 1], [1.5], [10, 5], [5, 5]]) {
    assert.throws(() => planRetake(base, copy(), bad))
  }
})

test('projectSeat 与 compileView 实现防剧透单视角导出与只读校验', () => {
  for (const demo of [scene, FolkloreScene]) {
    const full = compile(demo)
    const eraseLine = demo.lines.find((l) => l.kind === 'erase')
    const eraseRow = full.rows.find((r) => r.kind === 'erase')
    const viewerSeat = 1 - eraseLine.actor
    const projected = projectSeat(demo, viewerSeat)
    assert.equal(projected.format, 'desktop-replay-view')
    assert.equal(projected.seat, viewerSeat)
    assert.equal(JSON.stringify(projected).includes(eraseLine.text), false)

    const compiledView = compileView(projected)
    assert.equal(compiledView.readOnly, true)
    assert.equal(compiledView.seat, viewerSeat)
    assert.throws(() => compiledView.seek(eraseLine.actor, 0))
    for (const t of [0, eraseRow.peak, full.rows[0].end, full.duration]) {
      assert.deepEqual(compiledView.seek(viewerSeat, t), full.seek(viewerSeat, t))
    }

    // 篡改：混入对方草稿事件必须被拒绝
    const tampered = structuredClone(projected)
    tampered.events.unshift({ kind: 'draft', actor: eraseLine.actor, at: 0, text: '偷渡草稿' })
    assert.throws(() => compileView(tampered))
  }
})

test('planEdit 总是至少回删并重打一个字符，保留犹豫感', () => {
  assert.deepEqual(planEdit('明天见', '明天见'), { prefix: '明天', erase: 1, append: '见' })
  assert.deepEqual(planEdit('你好', '你好啊'), { prefix: '你', erase: 1, append: '好啊' })
  assert.deepEqual(planEdit('你好啊', '你好'), { prefix: '你', erase: 2, append: '好' })
  assert.deepEqual(planEdit('早安', '晚安'), { prefix: '', erase: 2, append: '晚安' })
  assert.throws(() => planEdit('', '你好'))
  assert.throws(() => planEdit('你'.repeat(61), '你好'))
  assert.throws(() => planEdit('你\n好', '你好'))
})

test('刚好 40 行剧本两侧结尾各只出现一次，第 41 行被拒绝', () => {
  const s40 = copy()
  s40.lines = Array.from({ length: 40 }, (_, i) => ({
    actor: i % 2,
    kind: 'send',
    text: i === 39 ? '最后一句' : '消息' + i,
    hold: 0,
  }))
  const f40 = compile(s40)
  for (const seat of [0, 1]) {
    const end = f40.seek(seat, f40.duration)
    assert.equal(end.entries.filter((e) => e.text === '最后一句').length, 1)
  }
  const s41 = structuredClone(s40)
  s41.lines.push({ actor: 0, kind: 'send', text: '越界', hold: 0 })
  assert.throws(() => compile(s41))
})

test('FolkloreScene 离线灰头像精确持续 3 秒并重新亮起后再打字询问', () => {
  const f = compile(FolkloreScene)
  const offIdx = FolkloreScene.lines.findIndex((l) => l.kind === 'status' && l.text === 'offline')
  const onIdx = FolkloreScene.lines.findIndex((l) => l.kind === 'status' && l.text === 'online')
  const eraseIdx = FolkloreScene.lines.findIndex((l) => l.kind === 'erase')
  assert.ok(offIdx >= 0 && onIdx > offIdx && eraseIdx > onIdx)
  assert.equal(f.rows[onIdx].end - f.rows[offIdx].end, 3000)
  assert.equal(f.seek(0, f.rows[offIdx].end).status[1], 'offline')
  assert.equal(f.seek(0, f.rows[onIdx].end - 1).status[1], 'offline')
  assert.equal(f.seek(0, f.rows[onIdx].end).status[1], 'online')
  assert.ok(f.rows[eraseIdx].start > f.rows[onIdx].end)
  assert.equal(f.seek(0, f.rows[eraseIdx].start).status[1], 'online')
})
