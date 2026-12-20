// Local BYOA (.yipack) theme & asset pack validator and resolver.
// Runs entirely in-browser with zero network calls; rejects remote URLs and unsafe payloads.
const YiPack = (() => {
  const MAX_BYTES = 8 * 1024 * 1024 // 8 MiB local pack cap

  const BUILTIN_THEMES = {
    'xp-luna': {
      id: 'xp-luna',
      name: 'XP 经典蓝 (Luna)',
      className: 'theme-xp-luna',
      tokens: {
        '--yi-font': '12px / 1.35 Tahoma, "SimSun", "NSimSun", "Songti SC", serif',
        '--yi-desktop-bg': '#3a6ea5',
        '--yi-pane-bg': '#ece9d8',
        '--yi-pane-border': '#0055ea',
        '--yi-pane-inactive-border': '#7a96df',
        '--yi-pane-radius': '8px 8px 2px 2px',
        '--yi-title-bg':
          'linear-gradient(180deg, #0997ff 0%, #0053ee 8%, #0050ee 40%, #06f 88%, #06f 93%, #005bff 95%, #003dd7 96%, #003dd7 100%)',
        '--yi-title-inactive-bg':
          'linear-gradient(180deg, #a5bef7 0%, #7a96df 10%, #7d9be3 85%, #6d8ad6 100%)',
        '--yi-title-fg': '#ffffff',
        '--yi-title-inactive-fg': '#d8e4f8',
        '--yi-taskbar-bg':
          'linear-gradient(180deg, #3168d5 0%, #4993e6 8%, #2157d7 18%, #2663e0 85%, #1941a5 100%)',
        '--yi-start-bg':
          'linear-gradient(180deg, #8fd37e 0%, #3ca63f 14%, #379238 82%, #246a26 100%)',
        '--yi-tray-bg':
          'linear-gradient(180deg, #1690e6 0%, #199bf0 12%, #0d8ae1 85%, #0c6fc1 100%)',
        '--yi-im-bg': 'linear-gradient(180deg, #5fc6ff 0%, #b8e6ff 155px, #9ad0f1 100%)',
        '--yi-im-border': '#3183bb',
        '--yi-im-title-bg':
          'linear-gradient(180deg, #d0f0ff 0%, #8fd8ff 12%, #52baff 68%, #5dc6fc 100%)',
      },
      labels: {
        start: '开始',
        imTitle: '夏日传讯 2008',
        bookTitle: '同学录 · 班级留言',
        bookUrl: 'http://class2008.tongxuelu.example/guestbook.html',
      },
    },
    'xp-olive': {
      id: 'xp-olive',
      name: 'XP 橄榄绿 (Olive)',
      className: 'theme-xp-olive',
      tokens: {
        '--yi-font': '12px / 1.35 Tahoma, "SimSun", "NSimSun", "Songti SC", serif',
        '--yi-desktop-bg': '#5c7848',
        '--yi-pane-bg': '#f3f1e5',
        '--yi-pane-border': '#8aa169',
        '--yi-pane-inactive-border': '#b5c29e',
        '--yi-pane-radius': '8px 8px 2px 2px',
        '--yi-title-bg':
          'linear-gradient(180deg, #c6d69d 0%, #a5b97d 12%, #92a96b 55%, #7e9756 90%, #6f864a 100%)',
        '--yi-title-inactive-bg':
          'linear-gradient(180deg, #dbe2c6 0%, #c4cdb0 15%, #b8c2a3 85%, #a7b292 100%)',
        '--yi-title-fg': '#ffffff',
        '--yi-title-inactive-fg': '#f1f4e8',
        '--yi-taskbar-bg':
          'linear-gradient(180deg, #b8c694 0%, #a4b47e 12%, #93a66c 82%, #758750 100%)',
        '--yi-start-bg':
          'linear-gradient(180deg, #e5a365 0%, #d47b2c 18%, #c76d21 82%, #9f5213 100%)',
        '--yi-tray-bg':
          'linear-gradient(180deg, #c4cf9e 0%, #aebb87 18%, #9cad75 85%, #84965d 100%)',
        '--yi-im-bg': 'linear-gradient(180deg, #b7d79a 0%, #e1f1cf 155px, #cbe2b4 100%)',
        '--yi-im-border': '#6d8b4e',
        '--yi-im-title-bg':
          'linear-gradient(180deg, #e7f3d7 0%, #c4df9e 16%, #a3c875 72%, #b1d288 100%)',
      },
      labels: {
        start: '开始',
        imTitle: '夏日传讯 2008',
        bookTitle: '同学录 · 班级留言',
        bookUrl: 'http://class2008.tongxuelu.example/guestbook.html',
      },
    },
    'classic-2000': {
      id: 'classic-2000',
      name: 'Win2000 经典灰',
      className: 'theme-classic-2000',
      tokens: {
        '--yi-font': '12px / 1.35 "MS Sans Serif", Tahoma, "SimSun", "NSimSun", serif',
        '--yi-desktop-bg': '#3a6ea5',
        '--yi-pane-bg': '#d4d0c8',
        '--yi-pane-border': '#808080',
        '--yi-pane-inactive-border': '#808080',
        '--yi-pane-radius': '0px',
        '--yi-title-bg': 'linear-gradient(90deg, #0a246a 0%, #a6caf0 100%)',
        '--yi-title-inactive-bg': 'linear-gradient(90deg, #808080 0%, #c0c0c0 100%)',
        '--yi-title-fg': '#ffffff',
        '--yi-title-inactive-fg': '#d4d0c8',
        '--yi-taskbar-bg': '#d4d0c8',
        '--yi-start-bg': '#d4d0c8',
        '--yi-tray-bg': '#d4d0c8',
        '--yi-im-bg': '#d4d0c8',
        '--yi-im-border': '#808080',
        '--yi-im-title-bg': 'linear-gradient(90deg, #0a246a 0%, #a6caf0 100%)',
      },
      labels: {
        start: '开始',
        imTitle: '夏日传讯 2001',
        bookTitle: '同学录 · 班级留言',
        bookUrl: 'http://class2008.tongxuelu.example/guestbook.html',
      },
    },
  }

  const ALLOWED_TOKENS = new Set(Object.keys(BUILTIN_THEMES['xp-luna'].tokens))
  const ALLOWED_ICONS = new Set([
    'docs',
    'pc',
    'network',
    'trash',
    'world',
    'talk',
    'music',
    'dial',
    'pictures',
    'pad',
    'text',
    'folder',
    'drive',
    'cd',
    'desktop',
    'person',
    'game',
    'house',
    'calendar',
    'mail',
    'video',
    'phone',
    'image',
    'gift',
    'write',
    'bell',
    'cut',
    'paste',
    'speaker',
    'shield',
  ])
  const ALLOWED_PORTRAITS = new Set(['seat0', 'seat1', 'show0', 'show1'])
  const ALLOWED_SOUNDS = new Set(['send', 'receive', 'post', 'online', 'system', 'shake'])
  const ALLOWED_LABELS = new Set(['start', 'imTitle', 'bookTitle', 'bookUrl'])
  const ALLOWED_TOP_KEYS = new Set([
    'format',
    'version',
    'id',
    'name',
    'author',
    'base',
    'tokens',
    'font',
    'wallpaper',
    'icons',
    'portraits',
    'sounds',
    'labels',
  ])

  const SAFE_IMAGE_DATA_URL = /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/
  const SAFE_AUDIO_DATA_URL = /^data:audio\/(wav|mpeg|ogg|webm);base64,[A-Za-z0-9+/=]+$/
  const SAFE_FONT_DATA_URL = /^data:(?:font\/woff2|application\/font-woff2);base64,[A-Za-z0-9+/=]+$/
  const RAW_BASE64 = /^[A-Za-z0-9+/=]+$/
  const UNSAFE_CSS = /(url\s*\(|expression\s*\(|@import|<\/?style|javascript:|behavior\s*:|[;{}])/i
  const CONTROL_CHARS = /[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u

  const YI_SKIN_ICON_MAP = {
    pc: 'pc',
    folder: 'folder',
    world: 'world',
    bin: 'trash',
    trash: 'trash',
    talk: 'talk',
    myDocs: 'docs',
    docs: 'docs',
    noteFile: 'text',
    text: 'text',
    dialLink: 'dial',
    dial: 'dial',
    playerApp: 'music',
    music: 'music',
    network: 'network',
    pictures: 'pictures',
    pad: 'pad',
    write: 'write',
    video: 'video',
    game: 'game',
    picture: 'image',
    cut: 'cut',
    shake: 'bell',
    groupmail: 'mail',
  }

  const fail = (msg) => {
    throw new Error(msg)
  }

  function isPlainObject(v) {
    return Boolean(v) && typeof v === 'object' && !Array.isArray(v)
  }

  function checkText(v, min, max, field) {
    if (typeof v !== 'string') fail(field + ' 必须是字符串')
    const trimmed = v.trim()
    const len = Array.from(trimmed).length
    if (len < min || len > max || CONTROL_CHARS.test(v))
      fail(field + ' 长度需为 ' + min + '–' + max + ' 个可见字符')
    return trimmed
  }

  function validate(input) {
    if (!isPlainObject(input)) fail('主题包必须是 JSON 对象')
    for (const key of Object.keys(input)) {
      if (!ALLOWED_TOP_KEYS.has(key)) fail('不支持的主题包字段：' + key)
    }
    if (input.format !== 'yipack') fail('format 必须为 "yipack"')
    if (input.version !== 1) fail('仅支持 version: 1 的 .yipack 协议')

    const id = checkText(input.id, 1, 48, 'id')
    if (!/^[a-z0-9][a-z0-9._-]*$/i.test(id)) fail('id 仅允许字母、数字、点、下划线和连字符')
    const name = checkText(input.name, 1, 32, 'name')
    const author = input.author === undefined ? '' : checkText(input.author, 1, 48, 'author')
    const base = input.base === undefined ? 'xp-luna' : input.base
    if (!Object.hasOwn(BUILTIN_THEMES, base)) fail('未知的基底皮肤 base：' + base)

    const tokens = {}
    if (input.tokens !== undefined) {
      if (!isPlainObject(input.tokens)) fail('tokens 必须是对象')
      for (const [k, v] of Object.entries(input.tokens)) {
        if (!ALLOWED_TOKENS.has(k)) fail('不允许覆盖的样式变量：' + k)
        if (typeof v !== 'string' || !v.trim() || v.length > 260 || UNSAFE_CSS.test(v))
          fail('样式变量值不合法或包含不安全语法：' + k)
        tokens[k] = v.trim()
      }
    }

    let font = null
    if (input.font !== undefined && input.font !== null) {
      if (typeof input.font !== 'string' || !SAFE_FONT_DATA_URL.test(input.font))
        fail('font 必须是 font/woff2 的 Base64 Data URL（禁止外链）')
      font = input.font
    }

    let wallpaper = null
    if (input.wallpaper !== undefined && input.wallpaper !== null) {
      if (typeof input.wallpaper !== 'string' || !SAFE_IMAGE_DATA_URL.test(input.wallpaper))
        fail('wallpaper 必须是 png/jpeg/webp/gif 的 Base64 Data URL（禁止外链与 SVG）')
      wallpaper = input.wallpaper
    }

    const icons = {}
    if (input.icons !== undefined) {
      if (!isPlainObject(input.icons)) fail('icons 必须是对象')
      for (const [k, v] of Object.entries(input.icons)) {
        if (!ALLOWED_ICONS.has(k)) fail('未知图标槽位：' + k)
        if (typeof v !== 'string' || !SAFE_IMAGE_DATA_URL.test(v))
          fail('图标 ' + k + ' 必须是 png/jpeg/webp/gif 的 Base64 Data URL')
        icons[k] = v
      }
    }

    const portraits = {}
    if (input.portraits !== undefined) {
      if (!isPlainObject(input.portraits)) fail('portraits 必须是对象')
      for (const [k, v] of Object.entries(input.portraits)) {
        if (!ALLOWED_PORTRAITS.has(k)) fail('未知头像槽位：' + k)
        if (typeof v !== 'string' || !SAFE_IMAGE_DATA_URL.test(v))
          fail('头像 ' + k + ' 必须是 png/jpeg/webp/gif 的 Base64 Data URL')
        portraits[k] = v
      }
    }

    const sounds = {}
    if (input.sounds !== undefined) {
      if (!isPlainObject(input.sounds)) fail('sounds 必须是对象')
      for (const [k, v] of Object.entries(input.sounds)) {
        if (!ALLOWED_SOUNDS.has(k)) fail('未知音效槽位：' + k)
        if (typeof v !== 'string' || !SAFE_AUDIO_DATA_URL.test(v))
          fail('音效 ' + k + ' 必须是 wav/mpeg/ogg/webm 的 Base64 Data URL')
        sounds[k] = v
      }
    }

    const labels = {}
    if (input.labels !== undefined) {
      if (!isPlainObject(input.labels)) fail('labels 必须是对象')
      for (const [k, v] of Object.entries(input.labels)) {
        if (!ALLOWED_LABELS.has(k)) fail('未知文案槽位：' + k)
        labels[k] = checkText(v, 1, k === 'bookUrl' ? 96 : 24, 'labels.' + k)
      }
    }

    return {
      format: 'yipack',
      version: 1,
      id,
      name,
      author,
      base,
      tokens,
      font,
      wallpaper,
      icons,
      portraits,
      sounds,
      labels,
    }
  }

  function toBase64DataUrl(raw, mime, label) {
    if (typeof raw !== 'string') fail(label + ' 必须是字符串')
    if (raw.startsWith('data:')) return raw
    const clean = raw.replace(/\s+/g, '')
    if (!clean || !RAW_BASE64.test(clean)) fail(label + ' 不是有效的 Base64 数据')
    return 'data:' + mime + ';base64,' + clean
  }

  function adaptYiSkin(skin) {
    if (!isPlainObject(skin) || skin.format !== 'yi-skin/1')
      fail('不是有效的 yi-skin/1 皮肤包')
    const out = {
      format: 'yipack',
      version: 1,
      id: typeof skin.id === 'string' && skin.id.trim() ? skin.id.trim() : 'local-yi-skin',
      name: typeof skin.name === 'string' && skin.name.trim() ? skin.name.trim() : '本地 yi-skin 皮肤',
      base: typeof skin.base === 'string' && Object.hasOwn(BUILTIN_THEMES, skin.base) ? skin.base : 'xp-luna',
      icons: {},
      portraits: {},
      sounds: {},
    }
    if (isPlainObject(skin.grid12) && skin.grid12.woff2) {
      out.font = toBase64DataUrl(skin.grid12.woff2, 'font/woff2', 'grid12.woff2')
    }
    if (isPlainObject(skin.slots)) {
      for (const [slotKey, entry] of Object.entries(skin.slots)) {
        const raw = typeof entry === 'string' ? entry : isPlainObject(entry) ? entry.png || entry.webp || entry.data : null
        if (!raw) continue
        const mime = isPlainObject(entry) && entry.webp ? 'image/webp' : 'image/png'
        const dataUrl = toBase64DataUrl(raw, mime, 'slots.' + slotKey)
        if (slotKey === 'wallpaper') out.wallpaper = dataUrl
        else if (slotKey === 'headA') out.portraits.seat0 = dataUrl
        else if (slotKey === 'headB') out.portraits.seat1 = dataUrl
        else if (slotKey === 'showA') out.portraits.show0 = dataUrl
        else if (slotKey === 'showB') out.portraits.show1 = dataUrl
        else if (Object.hasOwn(YI_SKIN_ICON_MAP, slotKey)) {
          out.icons[YI_SKIN_ICON_MAP[slotKey]] = dataUrl
        }
      }
    }
    if (skin.notify) {
      const raw = typeof skin.notify === 'string' ? skin.notify : isPlainObject(skin.notify) ? skin.notify.wav || skin.notify.data : null
      if (raw) out.sounds.receive = toBase64DataUrl(raw, 'audio/wav', 'notify')
    }
    if (isPlainObject(skin.sounds)) {
      const soundMap = { online: 'online', system: 'system', login: 'send', shake: 'shake', send: 'send', receive: 'receive', post: 'post' }
      for (const [k, entry] of Object.entries(skin.sounds)) {
        if (!Object.hasOwn(soundMap, k)) continue
        const raw = typeof entry === 'string' ? entry : isPlainObject(entry) ? entry.wav || entry.data : null
        if (raw) out.sounds[soundMap[k]] = toBase64DataUrl(raw, 'audio/wav', 'sounds.' + k)
      }
    }
    return validate(out)
  }

  function resolve(packOrThemeId) {
    if (typeof packOrThemeId === 'string') {
      const preset = BUILTIN_THEMES[packOrThemeId]
      if (!preset) fail('未知内置皮肤：' + packOrThemeId)
      return {
        id: preset.id,
        name: preset.name,
        author: 'YesterdayInternet',
        base: preset.id,
        className: preset.className,
        isCustom: false,
        tokens: { ...preset.tokens },
        font: null,
        wallpaper: null,
        icons: {},
        portraits: {},
        sounds: {},
        labels: { ...preset.labels },
      }
    }
    const clean =
      isPlainObject(packOrThemeId) && packOrThemeId.format === 'yi-skin/1'
        ? adaptYiSkin(packOrThemeId)
        : validate(packOrThemeId)
    const preset = BUILTIN_THEMES[clean.base]
    return {
      id: clean.id,
      name: clean.name,
      author: clean.author,
      base: clean.base,
      className: preset.className,
      isCustom: true,
      tokens: { ...preset.tokens, ...clean.tokens },
      font: clean.font,
      wallpaper: clean.wallpaper,
      icons: { ...clean.icons },
      portraits: { ...clean.portraits },
      sounds: { ...clean.sounds },
      labels: { ...preset.labels, ...clean.labels },
    }
  }

  function createTemplate(themeId = 'xp-luna') {
    const base = BUILTIN_THEMES[themeId] ? themeId : 'xp-luna'
    const preset = BUILTIN_THEMES[base]
    return {
      format: 'yipack',
      version: 1,
      id: 'my-custom-' + base,
      name: '我的千禧年皮肤',
      author: 'Local Creator',
      base,
      tokens: { ...preset.tokens },
      labels: { ...preset.labels },
      icons: {},
      portraits: {},
      sounds: {},
    }
  }

  return { MAX_BYTES, BUILTIN_THEMES, validate, adaptYiSkin, resolve, createTemplate }
})()

if (typeof module !== 'undefined') module.exports = YiPack
