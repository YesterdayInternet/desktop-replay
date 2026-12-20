# `.yipack` 本地主题与素材包协议（Version 1）

**`.yipack`（YesterdayInternet Pack）** 是昨日互联网（YesterdayInternet）定义的开放式本地主题与素材包格式，采用 **BYOA（Bring Your Own Assets，用户自备素材）** 原则：

- 开源引擎主仓库只分发中立播放器与洁净室（Clean-room）默认皮肤，不托管也不分发任何第三方受版权保护的壁纸、图标或音频。
- 创作者与玩家可以在自己电脑本地将自定义壁纸、图标、头像、提示音和配色打包成一个 `.yipack` 文件，点击页面右上角「导入 .yipack」或**直接拖到桌面画面上**即可生效。
- 所有解析均在当前浏览器本地完成，**不上传服务器、不发起网络请求**，在线版与离线单文件版 `dist/desktop-replay.html` 均原生支持。

## 最小示例

点击页面上的「导出皮肤模板」可以直接获得一份完整的 `.yipack` 文件，也可以手动编写 UTF-8 JSON 保存为 `my-theme.yipack`：

```json
{
  "format": "yipack",
  "version": 1,
  "id": "summer-2004",
  "name": "2004 盛夏皮肤",
  "author": "Local Creator",
  "base": "xp-luna",
  "tokens": {
    "--yi-desktop-bg": "#2b5c8f"
  },
  "labels": {
    "start": "开始",
    "imTitle": "夏日传讯 2004",
    "bookTitle": "同学录 · 班级留言",
    "bookUrl": "http://class2004.tongxuelu.example/guestbook.html"
  },
  "wallpaper": "data:image/png;base64,...",
  "icons": {
    "pc": "data:image/png;base64,...",
    "talk": "data:image/png;base64,..."
  },
  "portraits": {
    "seat0": "data:image/png;base64,...",
    "seat1": "data:image/png;base64,..."
  },
  "sounds": {
    "send": "data:audio/wav;base64,...",
    "receive": "data:audio/wav;base64,...",
    "post": "data:audio/wav;base64,..."
  }
}
```

## 字段与安全边界

- **文件大小上限**：8 MiB（UTF-8 JSON）。
- **必填字段**：
  - `format`：固定为 `"yipack"`。
  - `version`：固定为 `1`。
  - `id`：1–48 个字符，仅允许字母、数字、`.`、`_`、`-`。
  - `name`：1–32 个可见字符，显示在皮肤选择器中。
- **可选字段**：
  - `author`：作者或备注（1–48 字）。
  - `base`：继承的内置基底皮肤，支持 `"xp-luna"`（默认）、`"xp-olive"`、`"classic-2000"`。
  - `tokens`：白名单 CSS 变量覆盖（如 `--yi-font`、`--yi-desktop-bg`、`--yi-pane-bg`、`--yi-pane-border`、`--yi-title-bg`、`--yi-taskbar-bg`、`--yi-start-bg`、`--yi-tray-bg`、`--yi-im-bg` 等）。禁止 `url(...)`、`@import`、分号与大括号等注入语法。
  - `font`：可选本地点阵/复古字体，仅接受 `font/woff2` 的 Base64 Data URL（如 `data:font/woff2;base64,...`，禁止外链），加载后自动注入为桌面字体 `YiLocalGrid12`。
  - `wallpaper`：桌面壁纸，仅接受 `png` / `jpeg` / `webp` / `gif` 的 Base64 Data URL（**禁止外链和 SVG**）。
  - `icons`：图标槽位覆盖，支持 `docs`、`pc`、`network`、`trash`、`world`、`talk`、`music`、`dial`、`pictures`、`pad`、`text`、`folder`、`drive`、`cd`、`desktop`、`person`、`game`、`house`、`calendar`、`mail`、`video`、`phone`、`image`、`gift`、`write`、`bell`、`cut`、`paste`、`speaker`、`shield`。
  - `portraits`：双方角色方形头像（`seat0`、`seat1`）与聊天窗右侧竖版虚拟形象秀（`show0`、`show1`，推荐 `110×140` 竖图）。
  - `sounds`：提示音覆盖（`send`、`receive`、`post`、`online`、`system`、`shake`），仅接受 `wav` / `mpeg` / `ogg` / `webm` 的 Base64 Data URL。
  - `labels`：界面文本槽位覆盖（`start`、`imTitle`、`bookTitle`、`bookUrl`），全部通过 `textContent` 渲染。

## 兼容本地 `yi-skin/1` 皮肤包

除标准 `.yipack` 外，导入器还自动兼容本地的 `format: "yi-skin/1"` JSON 皮肤包（包含 `grid12.woff2`、`slots`、`notify`、`sounds` 等字段），会在浏览器本地自动映射为 `.yipack` 结构并执行同等级别的安全校验（拒绝外链与非法脚本）。

## 在本地把图片/音频转成 Data URL

在 macOS / Linux 终端中，可以用一行命令把本地图片或音频转成可直接填进 `.yipack` 的 Data URL：

```bash
# 图片（PNG）
printf 'data:image/png;base64,%s\n' "$(base64 < wallpaper.png | tr -d '\n')"

# 提示音（WAV）
printf 'data:audio/wav;base64,%s\n' "$(base64 < notify.wav | tr -d '\n')"
```
