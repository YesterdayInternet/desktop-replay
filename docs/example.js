const SummerScene = {
  version: 1,
  title: '同学录的最后一页',
  people: ['小满', '阿夏'],
  lines: [
    { actor: 1, kind: 'post', text: '高三（2）班 · 明早八点，车站见。', hold: 400 },
    { actor: 1, kind: 'send', text: '在吗？', hold: 300 },
    { actor: 0, kind: 'send', text: '嗯，刚连上。行李收好了？', hold: 500 },
    { actor: 1, kind: 'send', text: '你怎么没在我的同学录上留言？', hold: 550 },
    { actor: 0, kind: 'erase', text: '我怕写了就舍不得你走了。', hold: 2000 },
    { actor: 0, kind: 'send', text: '最后一页，拿铅笔涂一下。', hold: 700 },
    { actor: 1, kind: 'send', text: '……看见了。', hold: 1200 },
    { actor: 1, kind: 'send', text: '笨蛋，我也喜欢你。', hold: 900 },
  ],
}
const FolkloreScene = {
  version: 1,
  title: '深夜乱码 · 2008',
  people: ['林舟', '陈默'],
  lines: [
    { actor: 1, kind: 'post', text: '2008-11-04 02:13 · 系统提示：本机将于三分钟后自动注销。', hold: 400 },
    { actor: 1, kind: 'send', text: '睡了吗？你刚才发来的压缩包打不开。', hold: 400 },
    { actor: 0, kind: 'send', text: '？我今晚根本没开过电脑，刚被提示音吵醒。', hold: 600 },
    { actor: 1, kind: 'send', text: '那我现在聊天窗里刚弹出来的是什么：', hold: 500 },
    { actor: 1, kind: 'send', text: '闂ㄥ涓嶆槸鎴戯紝蹇攣濂芥埧闂紒', hold: 700 },
    { actor: 1, kind: 'shake', text: '给你发送了一个窗口抖动。', hold: 250 },
    { actor: 1, kind: 'status', text: 'offline', hold: 200 },
    { actor: 1, kind: 'status', text: 'online', hold: 2450 },
    { actor: 0, kind: 'erase', text: '等等，你头像刚才灰了三秒，现在亮的是谁？', hold: 2200 },
    { actor: 0, kind: 'send', text: '把上面那串乱码复制进「千禧转码器」解一下。', hold: 700 },
    { actor: 1, kind: 'bubble', text: '安全提醒：检测到局域网未签名连接 (2008-06-28)', hold: 250 },
    { actor: 1, kind: 'send', text: '解开了……可我门外刚才真的有人在敲门。', hold: 1200 },
  ],
}
const ExampleScenes = { summer: SummerScene, folklore: FolkloreScene }
if (typeof module !== 'undefined') {
  Object.defineProperties(SummerScene, {
    FolkloreScene: { value: FolkloreScene, enumerable: false },
    ExampleScenes: { value: ExampleScenes, enumerable: false },
  })
  module.exports = SummerScene
}
