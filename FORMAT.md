# 写一段可以导入的剧本

把下面的 JSON 保存成 UTF-8 文件，点「导入剧本」。先切到阿夏，等一句没有发来的回复。

```json
{
  "version": 1,
  "title": "最后一次换座位",
  "people": ["小满", "阿夏"],
  "lines": [
    {"actor": 1, "kind": "post", "text": "明天换座位。", "hold": 600},
    {"actor": 1, "kind": "send", "text": "还当同桌吗？", "hold": 800},
    {"actor": 0, "kind": "erase", "text": "我已经办转学了。", "hold": 2000},
    {"actor": 0, "kind": "send", "text": "好啊。", "hold": 500}
  ]
}
```

- 仅接受以上字段。文件最多 64 KiB，片名 1–28 字，两个名字各 1–8 字，1–40 个动作。文字按 Unicode 码点计数，单行、非空白，每条最多 60 字。不要放网址、联系方式或真实聊天记录。
- `actor` 为数字 0 或 1，对应名字顺序。每行按数组顺序执行，`hold` 是 0 到 5000 之间的整数，单位为毫秒。
- `send` 每 110 毫秒写一个字，写完停顿后发送。`erase` 写完停顿后每 65 毫秒删除一个字。`post` 停顿后直接写入同学录。
- 扩展演出动作：`shake` 触发经典窗口抖动并写入系统提示；`bubble` 在右下角托盘弹出 XP 浅黄提示气泡（持续 4.2 秒）；`status` 切换该角色的在线状态（填 `offline`/`离线` 让头像变灰，填 `online`/`在线` 恢复亮起）。动作间隔 550 毫秒，结尾再多留 1 秒。
- 台本上的时间表示动作起点。点「打完删掉」定位到写完、删除之前，点「留言」或「发送」定位到该动作生效时。
- 要看程序如何计算某一刻，打开 [replay.js](docs/replay.js)。`compile(scene).seek(0, 2500)` 返回第一台电脑在 2.5 秒时的草稿和已发生的消息、留言。超出时长会报错。

## 防剧透单视角只读文件（`desktop-replay-view` v1）

完整的剧本 JSON 包含双方的全部草稿。如果要把故事发给朋友「只看其中一台电脑」，请点击右上角「**导出单视角**」（或调用 `DesktopReplay.projectSeat(scene, seat)`），生成如下只读格式：

```json
{
  "format": "desktop-replay-view",
  "version": 1,
  "seat": 1,
  "title": "最后一次换座位",
  "people": ["小满", "阿夏"],
  "duration": 12450,
  "events": [
    { "kind": "post", "actor": 1, "at": 600, "text": "明天换座位。" }
  ]
}
```

- 仅包含 `seat` 自身可见的事件：对方所有未发送的 `draft` 草稿已在导出阶段物理剔除。
- 导入时 `DesktopReplay.compileView(view)` 会严格校验格式与时间戳，拒绝任何混入 `1 - seat` 草稿的文件，并自动锁定页面为只读单视角模式。

## 局部重拍范围计算（`planRetake` 与 `planEdit`）

- `DesktopReplay.planRetake(before, after, cuts)`：按席位比较可见事件序列，返回真正发生变化的 `{ seat, from, restore }` 数组（不含任何正文或草稿），`restore` 严格选取 `cuts` 中早于 `from` 的最近检查点。改稿只动一方未发送草稿且总时长不变时，另一方不会出现在结果中。
- 配合渲染器使用 `node tools/render.js --mode mp4 --script next.json --retake-from prev.json --seat 1 --out dist/seat1.mp4`，若席位 1 未受影响会直接跳过重渲。
- `DesktopReplay.planEdit(beforeText, afterText)`：按 Unicode 码点计算保留前缀、回删字数与追加文本，即使前后一致或纯追加也会至少回删并重打 1 个字符，保留输入犹豫感。
