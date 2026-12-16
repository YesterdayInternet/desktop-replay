const test = require('node:test')
const assert = require('node:assert/strict')
const { compile, move } = require('../docs/replay.js')
const scene = require('../docs/example.js')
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
