// Clean-room 2008-style Pinyin IME syllable & homophone composition helper.
// Runs offline with zero external dependencies.
const MillenniumIme = (() => {
  const DICT = {
    的: ['de', '的得地德'],
    了: ['le', '了乐勒'],
    在: ['zai', '在再载灾'],
    是: ['shi', '是时事十使'],
    我: ['wo', '我握卧窝'],
    你: ['ni', '你呢拟泥'],
    他: ['ta', '他她它踏'],
    她: ['ta', '她他它踏'],
    们: ['men', '们门闷'],
    有: ['you', '有又由友游'],
    和: ['he', '和合河何喝'],
    就: ['jiu', '就旧九酒究'],
    不: ['bu', '不步部布补'],
    人: ['ren', '人认任忍仁'],
    都: ['dou', '都斗豆抖'],
    一: ['yi', '一以已意衣'],
    上: ['shang', '上商伤尚'],
    下: ['xia', '下夏吓侠'],
    也: ['ye', '也业夜叶爷'],
    很: ['hen', '很恨狠痕'],
    到: ['dao', '到道倒岛导'],
    说: ['shuo', '说硕烁'],
    要: ['yao', '要药腰遥摇'],
    去: ['qu', '去区取趣曲'],
    会: ['hui', '会回灰汇挥'],
    着: ['zhe', '着这者折'],
    看: ['kan', '看砍刊勘'],
    好: ['hao', '好号豪毫浩'],
    这: ['zhe', '这着者浙'],
    那: ['na', '那拿哪纳'],
    里: ['li', '里理力立离'],
    么: ['me', '么末莫墨'],
    怎: ['zen', '怎谮'],
    没: ['mei', '没每美眉煤'],
    来: ['lai', '来莱赖'],
    走: ['zou', '走奏骤'],
    写: ['xie', '写些谢鞋协'],
    怕: ['pa', '怕爬帕趴'],
    舍: ['she', '舍社设涉'],
    得: ['de', '得的德地'],
    同: ['tong', '同通痛童铜'],
    学: ['xue', '学雪血穴'],
    录: ['lu', '录路陆绿露'],
    留: ['liu', '留流刘六柳'],
    言: ['yan', '言眼演烟研'],
    毕: ['bi', '毕比必闭笔'],
    业: ['ye', '业也夜叶'],
    夏: ['xia', '夏下吓侠'],
    天: ['tian', '天田甜填添'],
    风: ['feng', '风封丰峰疯'],
    吹: ['chui', '吹垂锤炊'],
    过: ['guo', '过国果锅郭'],
    操: ['cao', '操草槽曹'],
    场: ['chang', '场长常厂唱'],
    睡: ['shui', '睡水谁税'],
    吗: ['ma', '吗码妈马嘛'],
    刚: ['gang', '刚钢港岗杠'],
    才: ['cai', '才在菜猜采'],
    发: ['fa', '发法罚乏阀'],
    压: ['ya', '压呀牙鸭雅'],
    缩: ['suo', '缩所索锁梭'],
    包: ['bao', '包保报抱宝'],
    打: ['da', '打大达答搭'],
    开: ['kai', '开凯慨楷'],
    今: ['jin', '今进近金紧'],
    晚: ['wan', '晚万完玩碗'],
    根: ['gen', '根跟亘'],
    本: ['ben', '本奔笨苯'],
    电: ['dian', '电点店典垫'],
    脑: ['nao', '脑闹恼挠'],
    被: ['bei', '被北备背杯'],
    提: ['ti', '提体题替梯'],
    示: ['shi', '示是事市室'],
    音: ['yin', '音因引银印'],
    吵: ['chao', '吵超朝潮抄'],
    醒: ['xing', '醒行性星兴'],
    现: ['xian', '现先线县限'],
    聊: ['liao', '聊料疗辽了'],
    窗: ['chuang', '窗床创闯'],
    弹: ['tan', '弹谈探叹炭'],
    出: ['chu', '出处初除触'],
    什: ['shen', '什深身神审'],
    等: ['deng', '等灯登邓澄'],
    头: ['tou', '头偷投透'],
    像: ['xiang', '像想向象响'],
    灰: ['hui', '灰会回挥汇'],
    三: ['san', '三散伞叁'],
    秒: ['miao', '秒妙苗描庙'],
    把: ['ba', '把吧八爸巴'],
    面: ['mian', '面免棉眠绵'],
    串: ['chuan', '串穿传船喘'],
    乱: ['luan', '乱卵峦鸾'],
    码: ['ma', '码吗妈马嘛'],
    复: ['fu', '复副付附服'],
    制: ['zhi', '制只知之值'],
    进: ['jin', '进近今金紧'],
    千: ['qian', '千前钱签浅'],
    禧: ['xi', '禧喜西系细'],
    转: ['zhuan', '转专传砖赚'],
    器: ['qi', '器气起期奇'],
    解: ['jie', '解姐接结界'],
    门: ['men', '门们闷'],
    外: ['wai', '外歪崴'],
    快: ['kuai', '快块筷会'],
    锁: ['suo', '锁所索缩'],
    房: ['fang', '房方放防访'],
    真: ['zhen', '真针镇震珍'],
    敲: ['qiao', '敲桥巧悄壳'],
    可: ['ke', '可科客课刻'],
    给: ['gei', '给'],
    还: ['hai', '还海害孩'],
    能: ['neng', '能'],
    想: ['xiang', '想像向象响'],
    记: ['ji', '记几机级集'],
    道: ['dao', '道到倒岛导'],
    知: ['zhi', '知之只制直'],
    明: ['ming', '明名命鸣铭'],
    白: ['bai', '白百摆拜柏'],
    字: ['zi', '字自子紫仔'],
    句: ['ju', '句局具举聚'],
    话: ['hua', '话化花画华'],
    别: ['bie', '别憋鳖'],
    忘: ['wang', '忘望王往网'],
    回: ['hui', '回会灰挥汇'],
    家: ['jia', '家加假价架'],
    见: ['jian', '见件间建健'],
    最: ['zui', '最嘴罪醉'],
    后: ['hou', '后候厚猴喉'],
    页: ['ye', '页夜业也叶'],
    拿: ['na', '拿那哪纳'],
    铅: ['qian', '铅千前钱签'],
    笔: ['bi', '笔比必闭毕'],
    涂: ['tu', '涂图土突途'],
    试: ['shi', '试是事市室'],
    老: ['lao', '老劳牢捞佬'],
    地: ['di', '地第低底弟'],
    方: ['fang', '方放房防访'],
    搞: ['gao', '搞高告稿膏'],
    定: ['ding', '定顶订丁盯'],
  }

  const FALLBACK_POOL = ['的', '了', '在', '是', '我', '有', '和', '就']
  const HAN = /[\u4e00-\u9fff]/

  function compose(draft) {
    if (typeof draft !== 'string' || !draft) return null
    const chars = Array.from(draft)
    const last = chars[chars.length - 1]
    if (!HAN.test(last)) return null

    // Gather up to 3 trailing Chinese characters to form a realistic Pinyin buffer.
    const tail = []
    for (let i = chars.length - 1; i >= 0 && tail.length < 3; i--) {
      if (!HAN.test(chars[i])) break
      tail.unshift(chars[i])
    }

    const syllables = tail.map((ch) => (Object.hasOwn(DICT, ch) ? DICT[ch][0] : 'pin'))
    const entry = Object.hasOwn(DICT, last) ? DICT[last] : null
    const candidates = [last]
    if (entry) {
      for (const ch of Array.from(entry[1])) {
        if (!candidates.includes(ch) && candidates.length < 5) candidates.push(ch)
      }
    }
    const code = last.codePointAt(0) || 0
    for (let i = 0; candidates.length < 5 && i < FALLBACK_POOL.length; i++) {
      const alt = FALLBACK_POOL[(code + i) % FALLBACK_POOL.length]
      if (!candidates.includes(alt)) candidates.push(alt)
    }

    return {
      comp: syllables.join("'"),
      candidates,
    }
  }

  return { compose }
})()

if (typeof module !== 'undefined') module.exports = MillenniumIme
