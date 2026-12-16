const test = require('node:test')
const assert = require('node:assert/strict')
const YiPack = require('../docs/yipack.js')

const SAMPLE_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
const SAMPLE_WAV = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA='

test('内置三套千禧年皮肤均可解析且带完整 token 与文案', () => {
  for (const id of ['xp-luna', 'xp-olive', 'classic-2000']) {
    const theme = YiPack.resolve(id)
    assert.equal(theme.id, id)
    assert.equal(theme.isCustom, false)
    assert.ok(theme.tokens['--yi-title-bg'])
    assert.ok(theme.tokens['--yi-taskbar-bg'])
    assert.ok(theme.labels.start)
    assert.ok(theme.labels.bookUrl)
  }
})

test('合法 .yipack 能覆盖壁纸、图标、头像、音效、文案与样式变量', () => {
  const pack = {
    format: 'yipack',
    version: 1,
    id: 'summer-2004',
    name: '2004 盛夏自制皮肤',
    author: 'Tester',
    base: 'xp-olive',
    tokens: { '--yi-desktop-bg': '#224466' },
    wallpaper: SAMPLE_PNG,
    icons: { pc: SAMPLE_PNG, talk: SAMPLE_PNG },
    portraits: { seat0: SAMPLE_PNG },
    sounds: { receive: SAMPLE_WAV },
    labels: { imTitle: '老友传讯 2004', bookUrl: 'http://class2004.example/index.html' },
  }
  const resolved = YiPack.resolve(pack)
  assert.equal(resolved.isCustom, true)
  assert.equal(resolved.base, 'xp-olive')
  assert.equal(resolved.className, 'theme-xp-olive')
  assert.equal(resolved.tokens['--yi-desktop-bg'], '#224466')
  assert.ok(resolved.tokens['--yi-taskbar-bg'])
  assert.equal(resolved.wallpaper, SAMPLE_PNG)
  assert.equal(resolved.icons.pc, SAMPLE_PNG)
  assert.equal(resolved.portraits.seat0, SAMPLE_PNG)
  assert.equal(resolved.sounds.receive, SAMPLE_WAV)
  assert.equal(resolved.labels.imTitle, '老友传讯 2004')
  assert.equal(resolved.labels.start, '开始')
})

test('拒绝远程外链、SVG 脚本、不安全 CSS 注入和未知字段', () => {
  const base = YiPack.createTemplate('xp-luna')
  for (const bad of [
    { ...base, format: 'other' },
    { ...base, version: 2 },
    { ...base, extraField: 123 },
    { ...base, base: 'windows-99' },
    { ...base, wallpaper: 'https://example.com/evil.png' },
    { ...base, wallpaper: 'data:image/svg+xml;base64,PHN2Zy8+' },
    { ...base, icons: { pc: 'javascript:alert(1)' } },
    { ...base, icons: { unknownSlot: SAMPLE_PNG } },
    { ...base, sounds: { receive: 'https://example.com/a.wav' } },
    { ...base, tokens: { '--yi-desktop-bg': 'url(https://evil.example/x.png)' } },
    { ...base, tokens: { '--yi-desktop-bg': '#fff; background: red' } },
    { ...base, tokens: { '--not-allowed': '#000' } },
  ]) {
    assert.throws(() => YiPack.validate(bad))
  }
})

test('导出的 .yipack 模板可以直接原样重新导入', () => {
  const tpl = YiPack.createTemplate('classic-2000')
  const roundtrip = YiPack.resolve(JSON.parse(JSON.stringify(tpl)))
  assert.equal(roundtrip.base, 'classic-2000')
  assert.equal(roundtrip.isCustom, true)
  assert.equal(roundtrip.className, 'theme-classic-2000')
})
