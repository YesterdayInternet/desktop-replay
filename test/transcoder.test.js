const test = require('node:test')
const assert = require('node:assert/strict')
const MillenniumTranscoder = require('../docs/transcoder.js')

test('encodes Chinese text to classic UTF-8->GBK mojibake', () => {
  const res = MillenniumTranscoder.toMojibake('我这里搞定了')
  assert.equal(res.output, '鎴戣繖閲屾悶瀹氫簡')
  assert.equal(res.bytes, 18)
})

test('recovers original Chinese text from GBK mojibake', () => {
  const res = MillenniumTranscoder.fromMojibake('鎴戣繖閲屾悶瀹氫簡')
  assert.equal(res.output, '我这里搞定了')
  assert.equal(res.bytes, 18)
})

test('preserves ASCII and even-length Chinese runs round-trip', () => {
  const sample = '2008-06-28 21:00 老地方见!'
  const encoded = MillenniumTranscoder.toMojibake(sample)
  assert.notEqual(encoded.output, sample)
  const decoded = MillenniumTranscoder.fromMojibake(encoded.output)
  assert.equal(decoded.output, sample)
})
