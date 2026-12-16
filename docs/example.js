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
if (typeof module !== 'undefined') module.exports = SummerScene
