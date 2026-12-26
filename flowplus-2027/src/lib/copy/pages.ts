import type { Lang } from './types'

interface Doc { title: string; intro: string; parts: { title: string; body: string[] }[] }

export const METHOD: Record<Lang, Doc> = {
  en: {
    title: 'How your 2027 is worked out',
    intro: 'The chart is arithmetic, and the same birth details always give the same answer. What it means is a reading, written to help you plan.',
    parts: [
      { title: 'The four pillars', body: [
        'Your year, month, day and hour of birth each become a pair of characters: a stem and a branch. The year changes at the start of spring (立春, around 4 February) and months change at the solar terms, to the minute. Someone born in January or early February can belong to the previous year’s pillar.',
        'The day and hour use true solar time. We correct the clock for how far east or west you were born and for the equation of time. The day changes at midnight.',
        'Without a birth time we leave the hour pillar out. Without a birth city we assume Kuala Lumpur time, and the reading says so.',
      ] },
      { title: 'What helps you', body: [
        'We weigh how much support your Day Master has from the season, from the other branches and from the visible stems. A chart with little support is helped by what feeds it. A chart with plenty is helped by what it can produce.',
        'For people born in the hottest and coldest months, season comes first: water for deep summer, fire for deep winter.',
      ] },
      { title: 'What 2027 adds', body: [
        '2027 is 丁未, Yin Fire over the Goat. We compare it, and each of its twelve solar months, with your chart: which of the Ten Gods arrives, and whether a branch clashes, combines, forms a trine, harms or punishes one of yours.',
        'January 2027 still belongs to the previous year’s pillar, 丙午. The Goat year opens on 4 February.',
      ] },
      { title: 'The movement line', body: [
        'The score from 0 to 100 is our own index. It adds up the support and friction above so you can compare one month with another. It is not a classical measure and it does not predict events. A low month is a month for rest and finishing, and it still has good days in it.',
        'Practitioners differ on strength and helpful elements. Where schools disagree we picked one rule and use it for everybody.',
      ] },
      { title: 'Who writes the words', body: [
        'Every reading has text written by us for each outcome. When AI writing is switched on, a language model fits that text more closely to your chart. It receives the calculated chart only, never your birth date, time, city, name or email.',
      ] },
    ],
  },
  zh: {
    title: '你的 2027 是怎么算出来的',
    intro: '排盘是算术，同样的出生资料永远得到同样的结果。含义则是一份解读，写来帮你做计划。',
    parts: [
      { title: '四柱', body: [
        '你出生的年、月、日、时，各自换成一个天干和一个地支。年柱以立春（约 2 月 4 日）为界，月柱以节气为界，精确到分钟。所以一月或二月初出生的人，可能属于上一年的年柱。',
        '日柱和时柱用真太阳时。我们按出生地的经度和均时差校正钟表时间，并以午夜换日。',
        '没有出生时间，就不列时柱。没有出生城市，就按吉隆坡时间计算，解读里会写明。',
      ] },
      { title: '什么对你有帮助', body: [
        '我们衡量日主从月令、其他地支和天干得到多少支持。支持少的命盘，宜取生扶；支持多的命盘，宜取泄耗。',
        '生在最热和最冷月份的人，先看调候：盛夏取水，深冬取火。',
      ] },
      { title: '2027 带来什么', body: [
        '2027 是丁未年，丁火坐未羊。我们拿它和十二个节气月，逐一对照你的命盘：来的是哪个十神，地支之间是冲、合、三合、害还是刑。',
        '2027 年 1 月仍属上一年的丙午。羊年从 2 月 4 日开始。',
      ] },
      { title: '走势线', body: [
        '0 到 100 的分数是我们自己的指数，把上面的助力和摩擦加总，方便你比较不同月份。它不是古籍里的算法，也不预测事件。低的月份适合休息和收尾，里面一样有好日子。',
        '各派对强弱和用神的看法不同。遇到分歧，我们选定一条规则，对每个人都一样。',
      ] },
      { title: '文字是谁写的', body: [
        '每一种结果都有我们写好的文字。开启 AI 撰写时，语言模型会让文字更贴合你的命盘。它只收到算好的命盘，不会收到你的出生日期、时间、城市、姓名或邮箱。',
      ] },
    ],
  },
}

export const PRIVACY: Record<Lang, Doc> = {
  en: {
    title: 'Privacy, in plain words',
    intro: 'This page covers the 2027 app. The Flow+ privacy policy at joinflowplus.com covers your Flow+ account.',
    parts: [
      { title: 'Your birth details', body: [
        'They are encrypted into your private reading link. If you do not sign in, we do not store them. Anyone who has the link can open the reading, so share the card and keep the link to yourself.',
        'If you save a chart to your account, we store that encrypted link.',
      ] },
      { title: 'What a shared card shows', body: ['Your headline, your Day Master and the shape of your year. No date, time, city, name or email.'] },
      { title: 'Who else is involved', body: [
        'Supabase holds accounts and saved charts. Stripe takes payments; we never see your card number. When AI writing is on, Anthropic receives the calculated chart without birth details, and we keep the finished text to reuse for the same chart.',
        'To stop abuse we count requests against a scrambled form of your network address, kept for about a day.',
      ] },
      { title: 'On your device', body: ['Cookies remember your language, light or dark, your sign-in and what you have unlocked. Daily check-ins stay on your device. There are no advertising trackers.'] },
      { title: 'Removing things', body: ['You can remove saved charts from your account page at any time. To close your account, use your Flow+ account settings.'] },
    ],
  },
  zh: {
    title: '隐私，直白地说',
    intro: '本页说明 2027 应用。你的 Flow+ 账户适用 joinflowplus.com 的隐私政策。',
    parts: [
      { title: '你的出生资料', body: [
        '它会加密放进你的私人解读链接。如果你没有登录，我们不会储存。拿到链接的人都能打开解读，所以请分享卡片，链接自己留着。',
        '如果你把命盘存到账户，我们会储存那个加密链接。',
      ] },
      { title: '分享卡片显示什么', body: ['只有你的主题、日主和全年走势。没有日期、时间、城市、姓名或邮箱。'] },
      { title: '还有谁参与', body: [
        'Supabase 保存账户和已存命盘。Stripe 处理付款，我们看不到你的卡号。开启 AI 撰写时，Anthropic 会收到不含出生资料的命盘，写好的文字会留下来给相同命盘重用。',
        '为了防止滥用，我们会用打乱后的网络地址计算请求次数，保留约一天。',
      ] },
      { title: '在你的设备上', body: ['Cookie 用来记住语言、深浅色、登录状态和已解锁的内容。每日记录只留在你的设备上。没有广告追踪。'] },
      { title: '移除资料', body: ['你可以随时在账户页移除保存的命盘。要关闭账户，请使用 Flow+ 的账户设置。'] },
    ],
  },
}
