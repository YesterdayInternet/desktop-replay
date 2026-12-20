const test = require('node:test')
const assert = require('node:assert/strict')
const MillenniumIme = require('../docs/ime.js')

test('为常见中文草稿生成真实的 2008 拼音音节与同音候选词', () => {
  const r1 = MillenniumIme.compose('把上面那串乱码复制进「千禧转码器」解')
  assert.ok(r1)
  assert.equal(r1.comp, 'jie')
  assert.equal(r1.candidates[0], '解')
  assert.equal(r1.candidates.length, 5)
  assert.ok(r1.candidates.includes('姐'))

  const r2 = MillenniumIme.compose('我怕写了就舍不得你走了')
  assert.ok(r2)
  assert.equal(r2.comp, "ni'zou'le")
  assert.equal(r2.candidates[0], '了')
})

test('末尾非汉字或空串时返回 null', () => {
  assert.equal(MillenniumIme.compose(''), null)
  assert.equal(MillenniumIme.compose('hello'), null)
  assert.equal(MillenniumIme.compose('解开了……'), null)
})

test('内置演示剧本的所有正常中文字符均具备真实拼音词条', () => {
  const { ExampleScenes } = require('../docs/example.js')
  const missing = []
  for (const [id, scene] of Object.entries(ExampleScenes)) {
    scene.lines.forEach((line, idx) => {
      if (line.kind !== 'send' && line.kind !== 'erase') return
      if (id === 'folklore' && idx === 4) return // skip intentional GBK mojibake clue
      for (const ch of Array.from(line.text)) {
        if (/[\u4e00-\u9fff]/.test(ch)) {
          const r = MillenniumIme.compose(ch)
          if (!r || r.comp === 'pin') missing.push(`${id}[${idx}]:${ch}`)
        }
      }
    })
  }
  assert.deepEqual(missing, [])
})

test('支持逐字渐进式拼音音节输入动画', () => {
  const mid = MillenniumIme.compose('我怕写了', 0.5)
  assert.ok(mid)
  assert.equal(mid.comp, "pa'xie'l")
  assert.equal(mid.candidates[0], '了')
  assert.equal(mid.candidates.length, 5)
  const full = MillenniumIme.compose('我怕写了', 1)
  assert.equal(full.comp, "pa'xie'le")
})
