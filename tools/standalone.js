// Assemble the same public app into a single file. Run from the repository root.
const fs = require('node:fs')
const read = (file) => fs.readFileSync(file, 'utf8')
const html = read('docs/index.html')
  .replace(
    '<link rel="stylesheet" href="style.css">',
    () => '<style>' + read('docs/style.css') + '</style>',
  )
  .replace(
    /<script src="(replay|example|art|yipack|transcoder|ime|app)\.js"><\/script>/g,
    (_, name) =>
      '<script>' + read('docs/' + name + '.js').replace(/<\/script/gi, '<\\/script') + '</script>',
  )
if (html.includes('<script src') || html.includes('rel="stylesheet"'))
  throw Error('检查离线页面的外部依赖')
fs.mkdirSync('dist', { recursive: true })
fs.writeFileSync('dist/desktop-replay.html', html + '\n<!--\n' + read('LICENSE') + '-->\n')
