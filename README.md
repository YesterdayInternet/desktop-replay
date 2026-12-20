# 昨日互联网 · 桌面重演

**有些话，在两台电脑上有两种结局。**

2008 年 6 月 28 日，晚上九点。拨号声刚停，头像亮了。

> 阿夏　你怎么没在我的同学录上留言？<br>
> 小满　我怕写了就舍不得你走了。▏

现在，点一下「阿夏」。她的屏幕上有第二句话吗？

[**打开两台电脑，亲手试试**](https://yesterdayinternet.github.io/desktop-replay/)　·　[**直达《深夜乱码 · 2008》怪谈 Demo**](https://yesterdayinternet.github.io/desktop-replay/?demo=folklore&crt=1)　·　[下载单文件离线版](https://github.com/YesterdayInternet/desktop-replay/releases/latest/download/desktop-replay.html)　·　[聊聊你的上网记忆](https://github.com/YesterdayInternet/desktop-replay/discussions)

![10 秒实机动态演示：《深夜乱码 · 2008》怪谈剧本，真实 2008 拼音候选条、XP 鼠标轨迹滑向发送并点击、以及打完又删掉的瞬间。](preview-demo.webp)

![实机界面总览：左侧《深夜乱码 · 2008》双视角桌面，真实 2008 拼音候选条，内置「千禧转码器」正把聊天窗里的真实 GBK 乱码还原为“门外不是我，快锁好房门！”。](preview.webp)

### 三套原创千禧皮肤 × 复古套件实战

![四宫格对比：XP 经典蓝 Luna、XP 橄榄绿 Olive + 千禧听听音乐盒、Win2000 经典灰 + 离线千禧门户、以及 CRT 扫描线 + 千禧转码器 + XP 托盘气泡。](preview-skins.webp)

### 能力上限：默认原创皮肤 vs 本地 `.yipack` 换肤实测对比

![左：仓库默认原创合规皮肤（XP 经典蓝）｜右：浏览器纯本地加载自定义 .yipack / yi-skin/1 皮肤包后的实机渲染对比（仅作本地加载能力上限演示，仓库本身不包含任何第三方原厂素材）。](preview-yipack-compare.webp)

> **边界说明**：右图为开发者在本地浏览器拖入自备 `.yipack` / `yi-skin/1` 皮肤包后的实机渲染对比（壁纸、桌面图标、聊天工具栏图标与双角色头像均实时替换，全程纯本地零上传）。本开源仓库**不包含**任何第三方原厂素材包或原视频帧；想自定义属于自己的怀旧桌面，点击页面顶部「**制作皮肤包**」即可在浏览器内本地打包预览，详见 [`YIPACK.md`](YIPACK.md)。

Desktop Replay is a tiny, offline-friendly editor & deterministic renderer for telling stories across two early-2000s Chinese desktops. Scrub through a conversation, switch sides, decode real UTF-8↔GBK mojibake clues, or render MP4/GIF clips locally. No account or installation required. [English guide](ENGLISH.md)

## 换你来拍这十几秒

1. 在小满的电脑上点「播放」。看她打完、停顿、删掉，又写了什么。
2. 点击台本里橙色的「打完删掉」。切到阿夏，再切回来。试着拖开窗口，点任务栏里的同学录。
3. 点「改写」，把那句改成「发送」，停顿填 3000。再看一遍阿夏的电脑。结尾还说得通吗？
4. 导出 JSON，把文件发给朋友。对方打开试玩页导入，就能接着改。文件里包含**两边的全部草稿**，请用虚构内容。

电脑上体验最好。也可以下载整个仓库，双击 `docs/index.html`。页面不需要构建，不调用模型，不上传剧本。刷新会丢掉未导出的修改。

## 为什么想做这个

这个项目的创意思路和全部动力，都缘起于 **jadespart** 创作的《千禧网络怪谈》系列视频——当时追着看非常上瘾，也很激动，越看越觉得千禧年桌面叙事本身就有着迷人的生命力。

我自己不做视频，也不是视频博主，只是想动手做一套这样的开源引擎与互动平台，给平淡的生活带来一点点新的乐趣。如果你也喜欢这种藏在老电脑屏幕里的故事感，欢迎一起来玩、一起聊、一起把它搭得更像记忆里的样子。

> 说明：本项目是受《千禧网络怪谈》启发而诞生的独立开源实验，与原作者无隶属或授权关系，仓库内不包含任何原视频内容或第三方原厂素材。

## 想一起找回那些小动作

老网吧里，隔壁那台电脑响了一声，你怎么知道响的是谁的？
一条消息来了，你先看右下角，还是先把正在玩的窗口最小化？

希望有一天，短片作者能在一台旧电脑前讲完一个故事，观众还能坐到另一台电脑前，发现自己错过的半句话。这个小项目先把两台桌面交给你。

| 你想做什么 | 可以从这里开始 |
| --- | --- |
| 我记得当年不是这样 | [讲一个细节](https://github.com/YesterdayInternet/desktop-replay/issues/new?template=memory.yml)。说说哪年、做了什么、屏幕怎样回应。记不清也欢迎来讨论。 |
| 我想写一个结局 | [试试 AI 改编练习](CONTRIBUTING.md#用-ai-写一段能演的对话)。改成亲情、友情或悬疑，看看哪一个停顿最让人着急。 |
| 我想做界面或声音 | 给快捷方式、窗口失焦、好友上线设计一处原创反馈。附上相同时间点的前后对照。 |
| 我想提代码 | [从三个小问题选一个](CONTRIBUTING.md#可以认领的小改动)。先写下复现步骤，再带着测试发 PR。 |

## 目前能演到哪一步

- 两位角色、多动作时间轴（`send` 发送、`erase` 打完删掉、`post` 留言、`shake` 窗口抖动、`bubble` 托盘气泡、`status` 头像上线/变灰）。可以拖动时间轴、切换视角、重排桌面窗口、上移/下移台本并支持撤销/重做（`Ctrl/Cmd+Z`）。打开声音后，正常播放时会听到合成提示音。
- **防剧透单视角分享与局部重拍规划**：点击「**导出单视角**」可生成仅含当前角色可见事件的 `desktop-replay-view` 只读 JSON（物理剔除对方未发送草稿，导入后自动锁定为只读防剧透模式）；编辑台本时，核心引擎 `DesktopReplay.planRetake()` 会自动计算每个视角真正受影响的起始时刻（仅返回 `{ seat, from, restore }`，不泄露正文）并实时提示重拍范围。
- 内置三套纯 CSS 原创千禧年桌面皮肤（XP 经典蓝 Luna、XP 橄榄绿 Olive、Win2000 经典灰），带窗口聚焦/失焦层次、复古浏览器地址栏与可选 **CRT 显示器扫描线**开关；支持使用页面内置的**「制作皮肤包」可视化打包器**或拖入本地 `.yipack` 自定义壁纸、`.woff2` 点阵字体、图标、头像与音效（纯浏览器本地加载，不上传服务器）。
- 播放时自动演出现场细节：拟真 XP 鼠标轨迹（连续平滑无跳变）、覆盖内置剧本全词条并支持**逐字渐进组字**的 2008 拼音输入法条、经典 XP 浅黄托盘气泡与**确定性最小化未读提醒**（随时间轴前进/倒带精确同步，切回聊天窗后熄灭）；桌面内置零依赖 **「千禧转码器」**（UTF-8 ↔ GBK 乱码互转）、可返回导航的交互式 **「我的电脑」**（含毕业照片预览、压缩包彩蛋与记事本）、多页面离线 IE6 浏览器、支持 `PageUp`/`PageDown` 按行翻页的聊天记录框以及 **「千禧听听 2008」** 迷你合成器音乐盒。
- 这里的桌面是为叙事制作的原创网页布景，借鉴了 XP 年代的中文电脑。程序名称、壁纸、图标、头像和声音用于这部虚构小品。没有安装系统、连接真实聊天服务或读取你的文件夹。
- 时间轴重演的是消息与输入。手动摆放的窗口按视角保留在当页，未写入 JSON。输入法状态条和部分工具栏是布景。双视角编辑模式下切换视角便于创作，需要防剧透分享给朋友时请使用「导出单视角」。
- **零依赖程序化离线出片与视觉回归自检**：不需要手动录屏或 `npm install`，只要本机有 Node.js 22+、Chrome/Chromium 与 `ffmpeg`，即可按确定性时间点 `t` 逐帧渲染自定义剧本、基于 `--retake-from` 跳过未受影响的席位，或运行涵盖倒带一致性、跨席隔离、只读视图、未读提醒、重排撤销和单文件完整性的自检：
  ```bash
  node tools/render.js --mode mp4 --demo folklore --crt 1 --fps 24 --out dist/demo.mp4
  node tools/render.js --mode mp4 --script next.json --retake-from prev.json --seat 1 --out dist/seat1.mp4
  node tools/render.js --mode webp --demo folklore --crt 0 --fps 10 --out preview-demo.webp
  node tools/verify.js
  ```

[剧本格式和示例](FORMAT.md) · [`.yipack` 本地皮肤包协议](YIPACK.md) · [贡献方式](CONTRIBUTING.md) · [MIT 许可](LICENSE)
