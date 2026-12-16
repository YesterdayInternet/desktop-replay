// Zero-dependency UTF-8 <-> GBK mojibake transcoder (CP936 / GBK).
// Runs identically in modern browsers and Node.js without static lookup tables.
const MillenniumTranscoder = (() => {
  let gbkEncodeMap = null

  function getGbkEncodeMap() {
    if (gbkEncodeMap) return gbkEncodeMap
    const map = new Map()
    const decoder = new TextDecoder('gbk', { fatal: false })
    const pair = new Uint8Array(2)
    for (let hi = 0x81; hi <= 0xfe; hi++) {
      pair[0] = hi
      for (let lo = 0x40; lo <= 0xfe; lo++) {
        if (lo === 0x7f) continue
        pair[1] = lo
        const ch = decoder.decode(pair)
        if (ch && ch !== '\uFFFD' && ch.length === 1 && !map.has(ch)) {
          map.set(ch, (hi << 8) | lo)
        }
      }
    }
    gbkEncodeMap = map
    return map
  }

  function encodeGbkBytes(text) {
    const map = getGbkEncodeMap()
    const out = []
    for (const ch of text) {
      const code = ch.charCodeAt(0)
      if (ch.length === 1 && code < 0x80) {
        out.push(code)
      } else {
        const gbk = map.get(ch)
        if (gbk !== undefined) {
          out.push((gbk >> 8) & 0xff, gbk & 0xff)
        } else {
          out.push(0x3f) // '?'
        }
      }
    }
    return new Uint8Array(out)
  }

  // Turn normal UTF-8 text into classic GBK-misread mojibake (e.g. "我这里搞定了" -> "鎴戣繖閲屾悶瀹氫簡").
  function toMojibake(text) {
    const input = String(text ?? '')
    const utf8 = new TextEncoder().encode(input)
    const decoded = new TextDecoder('gbk', { fatal: false }).decode(utf8)
    return { output: decoded, bytes: utf8.length }
  }

  // Recover original UTF-8 text from GBK-misread mojibake.
  function fromMojibake(text) {
    const input = String(text ?? '')
    const gbkBytes = encodeGbkBytes(input)
    const decoded = new TextDecoder('utf-8', { fatal: false }).decode(gbkBytes)
    return { output: decoded, bytes: gbkBytes.length }
  }

  return { toMojibake, fromMojibake }
})()
if (typeof module !== 'undefined') module.exports = MillenniumTranscoder
