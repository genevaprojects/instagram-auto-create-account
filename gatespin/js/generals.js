// The 24 heroes: legends of the Three Kingdoms, four for each class, in four rarities.
// One hero of each class makes a team. Plain data, plus the small table of forms the rules read.
(() => {
const MM = globalThis.MM, { FAMS } = MM;

// Rarity. `k` is how much stronger the hero is, `p` the chance per scroll, `dup` the crystals paid once a hero is at its highest rank.
const RAR = {
  R:   { name: 'R',   col: '#6fb4ff', k: 1,    p: .6,  dup: 3 },
  SR:  { name: 'SR',  col: '#c58bff', k: 1.1,  p: .28, dup: 8 },
  SSR: { name: 'SSR', col: '#ffc83d', k: 1.22, p: .1,  dup: 25 },
  UR:  { name: 'UR',  col: '#ff5f7e', k: 1.36, p: .02, dup: 60 },
};
const PITY = { SSR: 10, UR: 60 };   // at the latest
const PLUS = 5, PLUSK = .06;        // ranks above the first, and what each one adds

// Heroes of one kingdom help each other.
const KINGS = {
  shu:  { name: 'Shu',      zh: '蜀', col: '#4fc27a', key: 'dmg',   v: [.12, .3],  icon: 'sword',  text: v => `All heroes deal +${v}% damage` },
  wei:  { name: 'Wei',      zh: '魏', col: '#6f8dff', key: 'armor', v: [.1, .22],  icon: 'shield', text: v => `All heroes take ${v}% less damage` },
  wu:   { name: 'Wu',       zh: '吴', col: '#ff6a5a', key: 'aspd',  v: [.1, .25],  icon: 'bolt',   text: v => `All heroes act ${v}% faster` },
  lone: { name: 'Warlords', zh: '群', col: '#d9a5ff', key: 'hp',    v: [.15, .36], icon: 'heart',  text: v => `All heroes have +${v}% health` },
};
const KING_AT = [2, 4];

// k: what the hero can do at 1, 2 and 3 stars. d: the same in words.
// ult: the named ultimate. do: arrows [n, power], big [n, power] (toughest first), hit, zap [n, power], burn, freeze, vuln, slow, exec, knock, shield, heal, wake, wall, heat, haste.
const GENS = {
  xiahouyuan: { name: 'Xiahou Yuan', zh: '夏侯渊', fam: 'archer', rar: 'R', king: 'wei', title: 'The Swift General', bio: 'Marched five hundred miles in three days and was annoyed that it took so long.',
    k: [{ spdMul: 1.12 }, { spdMul: 1.15, shots: 2, atkMul: .66 }, { spdMul: 1.2, shots: 3, atkMul: .56 }], d: ['Shoots faster than other archers.', 'Shoots 2 arrows at once, fast.', 'Shoots 3 arrows at once, very fast.'],
    ult: { name: 'Three Day March', desc: '10 arrows hit monsters at random. Every hero speeds up.', v: 'arrows', do: { arrows: [10, 1.4], haste: 3 } } },
  taishici: { name: 'Taishi Ci', zh: '太史慈', fam: 'archer', rar: 'SR', king: 'wu', title: 'The Man of His Word', bio: 'Rode out of a siege, twice, because he had promised to fetch help.',
    k: [{ pierce: 1 }, { pierce: 2, atkMul: 1.12 }, { pierce: 3, atkMul: 1.2, crit: .15 }], d: ['His arrow goes through 1 monster.', 'His arrow goes through 2 monsters.', 'His arrow goes through 3 monsters and often hits hard.'],
    ult: { name: 'Promise Kept', desc: 'Heavy arrows for the 5 toughest monsters.', v: 'arrows', do: { big: [5, 4.2] } } },
  huangzhong: { name: 'Huang Zhong', zh: '黄忠', fam: 'archer', rar: 'SSR', king: 'shu', title: 'The Old Tiger', bio: 'Past sixty, and still the best shot on any field. Please do not offer him a chair.',
    k: [{ atkMul: 1.12, crit: .12, rngMul: 1.1 }, { pierce: 2, atkMul: 1.3, spdMul: .88, rngMul: 1.15, crit: .2 }, { pierce: 4, atkMul: 1.4, spdMul: .88, rngMul: 1.2, crit: .3, execute: .15 }], d: ['Sees far and hits weak spots.', 'One heavy arrow through 2 monsters.', 'One heavy arrow through 4 monsters. Finishes anything under 15% health.'],
    ult: { name: 'Hundred Paces', desc: 'One perfect shot at each of the 3 toughest monsters. Weak ones fall at once.', v: 'arrows', do: { big: [3, 9], exec: .2 } } },
  sunshangxiang: { name: 'Sun Shangxiang', zh: '孙尚香', fam: 'archer', rar: 'UR', king: 'wu', title: 'The Bow Princess', bio: 'Her maids carried swords, her bedroom was an armoury, and her brothers knocked first.',
    k: [{ shots: 2, atkMul: .66 }, { shots: 3, atkMul: .56, burn: .15 }, { shots: 5, atkMul: .46, burn: .25 }], d: ['Shoots 2 arrows at once.', 'Shoots 3 burning arrows at once.', 'Shoots 5 burning arrows at once.'],
    ult: { name: 'Rain of Red Arrows', desc: '20 burning arrows hit monsters at random.', v: 'arrows', do: { arrows: [20, 1.5], burn: .5 } } },

  zhoutai: { name: 'Zhou Tai', zh: '周泰', fam: 'guard', rar: 'R', king: 'wu', title: 'Twelve Scars', bio: 'His lord once counted his scars out loud and poured him a drink for each. It was a long night.',
    k: [{ revive: 1 }, { revive: 1, taunt: 2, hpMul: 1.2 }, { revive: 1, taunt: 3, hpMul: 1.4, armor: .15 }], d: ['Gets back up once in every fight.', 'Tougher. Pulls monsters to him.', 'Very tough. Pulls monsters to him and still gets back up.'],
    ult: { name: 'Still Standing', desc: 'Shields every hero.', v: 'shield', do: { shield: .35 } } },
  zhangfei: { name: 'Zhang Fei', zh: '张飞', fam: 'guard', rar: 'SR', king: 'shu', title: 'The Roar at the Bridge', bio: 'Stopped an army by shouting at it. Shouts at most things.',
    k: [{ splash: 46, atkMul: 1.2 }, { splash: 66, atkMul: 1.5, stun: .1, taunt: 2 }, { splash: 90, atkMul: 1.75, stun: .2, taunt: 2, hpMul: 1.15 }], d: ['Hits everything around him.', 'Wider hits that can stun.', 'Huge hits that often stun.'],
    ult: { name: 'Roar at Changban', desc: 'Every monster is stunned and thrown back.', v: 'quake', do: { hit: 1, freeze: 1.6, knock: 60 } } },
  caocao: { name: 'Cao Cao', zh: '曹操', fam: 'guard', rar: 'SSR', king: 'wei', title: 'Hero of Troubled Times', bio: 'Poet, planner, ruler of the north. Would rather let the world down than the other way round.',
    k: [{ armor: .12, shieldAll: .06 }, { taunt: 2, armor: .2, hpMul: 1.2, shieldAll: .14 }, { taunt: 3, armor: .3, hpMul: 1.35, shieldAll: .24, auraDmg: .1 }], d: ['Starts each wave by shielding every hero a little.', 'Tougher, with bigger shields for every hero.', 'A fortress. Big shields, and every hero deals 10% more damage.'],
    ult: { name: 'Banner of Wei', desc: 'Shields every hero. All of them hit harder until the wave ends.', v: 'shield', do: { shield: .5, heat: .1 } } },
  zhaoyun: { name: 'Zhao Yun', zh: '赵云', fam: 'guard', rar: 'UR', king: 'shu', title: 'The Dragon of Changshan', bio: 'Rode through an army alone, seven times, with a baby inside his armour. The baby slept.',
    k: [{ splash: 52, atkMul: 1.5, rngMul: 1.1 }, { splash: 72, atkMul: 1.85, rngMul: 1.2, armor: .14, taunt: 2 }, { splash: 98, atkMul: 2.1, rngMul: 1.35, armor: .24, taunt: 2, stun: .15, leech: .08 }], d: ['A tank who hits like a fighter.', 'Wide spear sweeps, and he takes less damage.', 'Huge spear sweeps that stun and heal him.'],
    ult: { name: 'Seven Charges', desc: 'Seven charges through the crowd. Shields every hero.', v: 'slash', do: { arrows: [7, 4], shield: .35, freeze: .6 } } },

  huaxiong: { name: 'Hua Xiong', zh: '华雄', fam: 'breaker', rar: 'R', king: 'lone', title: 'Gatekeeper of Sishui', bio: 'Beat four champions before breakfast. The fifth finished before the wine went cold.',
    k: [{}, { splash: 60, atkMul: 1.18 }, { splash: 80, atkMul: 1.32, knock: 16 }], d: ['A heavy smash with splash.', 'A bigger smash.', 'A huge smash that knocks monsters back.'],
    ult: { name: 'Gate Breaker', desc: 'Hits every monster and throws it back.', v: 'quake', do: { hit: 1.9, knock: 55 } } },
  dianwei: { name: 'Dian Wei', zh: '典韦', fam: 'breaker', rar: 'SR', king: 'wei', title: 'The Last Bodyguard', bio: 'Held one gate alone so that his lord could get away. Nobody ever got past him.',
    k: [{ thorns: .35, hpMul: 1.2 }, { thorns: .7, hpMul: 1.5, taunt: 1 }, { thorns: 1.2, hpMul: 1.65, taunt: 2, leech: .18 }], d: ['Hurts whatever hits him.', 'Tougher, and hits back harder.', 'Returns all damage and heals when he strikes.'],
    ult: { name: 'Hold the Gate', desc: 'Hits every monster and shields every hero.', v: 'quake', do: { hit: 2, shield: .25, knock: 30 } } },
  guanyu: { name: 'Guan Yu', zh: '关羽', fam: 'breaker', rar: 'SSR', king: 'shu', title: 'The Green Dragon Blade', bio: 'Had an arrow wound cut open during a board game. He won the game.',
    k: [{ execute: .08, atkMul: 1.08 }, { splash: 62, atkMul: 1.32, execute: .12 }, { splash: 86, atkMul: 1.5, execute: .18, knock: 18 }], d: ['Finishes monsters under 8% health.', 'Wide cuts. Finishes monsters under 12% health.', 'Huge cuts. Finishes monsters under 18% health.'],
    ult: { name: 'Green Dragon Slash', desc: 'One great cut across the whole field. Weak monsters fall at once.', v: 'slash', do: { hit: 3.6, exec: .22 } } },
  lubu: { name: 'Lu Bu', zh: '吕布', fam: 'breaker', rar: 'UR', king: 'lone', title: 'Strongest Under Heaven', bio: 'Fought three heroes at once and went home for dinner. Loyal to exactly one person.',
    k: [{ splash: 56, atkMul: 1.15 }, { splash: 78, atkMul: 1.5, leech: .08 }, { splash: 104, atkMul: 1.75, leech: .14, stun: .14, knock: 16 }], d: ['The strongest smash there is.', 'Wider, and every hit heals him.', 'Hits half the field, stuns and heals himself.'],
    ult: { name: 'Peerless', desc: 'An enormous hit on every monster on the field.', v: 'slash', do: { hit: 6, knock: 40, freeze: .7 } } },

  zhurong: { name: 'Zhu Rong', zh: '祝融', fam: 'pyro', rar: 'R', king: 'lone', title: 'Lady of the Southern Fire', bio: 'Never missed with a throwing knife. Never explained the fire either.',
    k: [{}, { burn: .6 }, { burn: .95, splash: 58 }], d: ['Her knives set monsters on fire.', 'A stronger burn.', 'A fierce burn over a wide area.'],
    ult: { name: 'Knives of Flame', desc: '8 burning knives hit monsters at random.', v: 'fire', do: { arrows: [8, 1.2], burn: .6 } } },
  zhangjiao: { name: 'Zhang Jiao', zh: '张角', fam: 'pyro', rar: 'SR', king: 'lone', title: 'The Yellow Sky', bio: 'Healed villages for free, then asked them one question: why is the sky blue?',
    k: [{ zap: .18 }, { zap: .3, splash: 48 }, { zap: .5, splash: 56, chain: 1 }], d: ['His hits can call lightning.', 'More lightning, wider blasts.', 'Half of his hits call lightning.'],
    ult: { name: 'Yellow Sky', desc: '9 bolts of lightning strike the field.', v: 'bolt', do: { zap: [9, 2.2] } } },
  luxun: { name: 'Lu Xun', zh: '陆逊', fam: 'pyro', rar: 'SSR', king: 'wu', title: 'The Scholar Who Waited', bio: 'Let them call him a coward all summer. In autumn he burned seven hundred miles of camps.',
    k: [{ burn: .5 }, { burn: .85, splash: 52 }, { burn: 1.25, splash: 74, atkMul: 1.12 }], d: ['A strong burn.', 'A stronger burn over a wider area.', 'A terrible burn over a huge area.'],
    ult: { name: 'Burn the Camps', desc: 'Every monster catches a fierce fire.', v: 'fire', do: { burn: 2, hit: .8 } } },
  zhouyu: { name: 'Zhou Yu', zh: '周瑜', fam: 'pyro', rar: 'UR', king: 'wu', title: 'Master of Red Cliffs', bio: 'Musician and admiral. Would turn round in the middle of a battle if somebody played a wrong note.',
    k: [{ vuln: .1, burn: .45 }, { vuln: .2, splash: 54, burn: .5, chain: 1 }, { vuln: .3, splash: 62, burn: .7, chain: 3 }], d: ['Monsters he burns take 10% more damage.', 'Fire jumps to 1 more monster. They take 20% more damage.', 'Fire jumps to 3 more monsters. They take 30% more damage.'],
    ult: { name: 'Red Cliffs', desc: 'The whole field burns. Every monster takes 35% more damage for a while.', v: 'fire', do: { hit: 2.2, burn: 1.8, vuln: .35 } } },

  xiaoqiao: { name: 'Xiao Qiao', zh: '小乔', fam: 'cleric', rar: 'R', king: 'wu', title: 'Song of the South', bio: 'Two sisters, two generals, one duet the whole south still hums.',
    k: [{ auraSpd: .05 }, { auraSpd: .12, heal: 1.4 }, { auraSpd: .24, heal: 1.5 }], d: ['Heals. Every hero acts 5% faster.', 'Every hero acts 12% faster.', 'Every hero acts 24% faster.'],
    ult: { name: 'Evening Song', desc: 'Heals every hero and speeds them up.', v: 'petals', do: { heal: .3, haste: 4 } } },
  huatuo: { name: 'Hua Tuo', zh: '华佗', fam: 'cleric', rar: 'SR', king: 'lone', title: 'The Miracle Doctor', bio: 'Suggested brain surgery to the wrong patient. Still thinks he was right.',
    k: [{ heal: 1.8 }, { heal: 2.2, over: .25 }, { heal: 1.9, over: .4, healN: 3 }], d: ['Stronger heals.', 'Much stronger heals. Extra healing becomes a shield.', 'Heals 3 heroes at once. Extra healing becomes a shield.'],
    ult: { name: 'Hands of Mercy', desc: 'Heals every hero, wakes a fallen one and repairs 2 barrier health.', v: 'petals', do: { heal: .45, wake: 1, wall: 2 } } },
  liubei: { name: 'Liu Bei', zh: '刘备', fam: 'cleric', rar: 'SSR', king: 'shu', title: 'The Kind King', bio: 'Sold straw sandals, swore an oath under some peach trees, and ended up with a kingdom.',
    k: [{ heal: 1.5, auraDmg: .06 }, { heal: 1.5, healN: 2, auraDmg: .14 }, { heal: 1.7, healN: 3, auraDmg: .28 }], d: ['Heals. Every hero deals 6% more damage.', 'Heals 2 heroes at once. Every hero deals 14% more damage.', 'Heals 3 heroes at once. Every hero deals 28% more damage.'],
    ult: { name: 'For the People', desc: 'Heals every hero, wakes a fallen one. All of them hit harder until the wave ends.', v: 'petals', do: { heal: .5, wake: 1, wall: 1, heat: .12 } } },
  diaochan: { name: 'Diaochan', zh: '貂蝉', fam: 'cleric', rar: 'UR', king: 'lone', title: 'Beauty That Hid the Moon', bio: 'Ended a tyrant with a dance and two letters. No army had managed it.',
    k: [{ heal: 1.5, auraSpd: .1 }, { heal: 1.6, healN: 2, auraSpd: .2, both: 1, stun: .15 }, { heal: 1.8, healN: 3, auraSpd: .36, both: 1, stun: .3 }], d: ['Heals. Every hero acts 10% faster.', 'Heals 2 heroes, charms monsters. Every hero acts 20% faster.', 'Heals 3 heroes, charms monsters. Every hero acts 36% faster.'],
    ult: { name: 'Dance Under the Moon', desc: 'Every monster is charmed and stands still. Every hero heals and speeds up.', v: 'petals', do: { freeze: 2.2, heal: .4, wake: 1, haste: 5, wall: 1 } } },

  pangtong: { name: 'Pang Tong', zh: '庞统', fam: 'frost', rar: 'R', king: 'shu', title: 'The Fledgling Phoenix', bio: 'Told the enemy to chain their ships together. They thanked him for the advice.',
    k: [{ chain: 1 }, { chain: 2, atkMul: 1.1 }, { chain: 3, atkMul: 1.25, slow: .45 }], d: ['Slows 2 monsters at a time.', 'Slows 3 monsters at a time.', 'Slows 4 monsters at a time.'],
    ult: { name: 'Chain the Ships', desc: 'Hits every monster and slows all of them.', v: 'ice', do: { hit: 1.2, slow: .55, freeze: .8 } } },
  zhenji: { name: 'Zhen Ji', zh: '甄姬', fam: 'frost', rar: 'SR', king: 'wei', title: 'Spirit of the Luo River', bio: 'A poet saw her once by the water and wrote about nothing else.',
    k: [{ slow: .4, splash: 40 }, { slow: .45, splash: 62 }, { slow: .55, splash: 90, atkMul: 1.3 }], d: ['Slows a small group.', 'Slows a whole group.', 'Slows a wide area and hits hard.'],
    ult: { name: 'Frozen Luo River', desc: 'Freezes every monster.', v: 'ice', do: { hit: .8, freeze: 2 } } },
  simayi: { name: 'Sima Yi', zh: '司马懿', fam: 'frost', rar: 'SSR', king: 'wei', title: 'The Patient Wolf', bio: 'Pretended to be ill for years. Everyone who believed it is gone.',
    k: [{ freeze: .12, atkMul: 1.1 }, { freeze: .25, atkMul: 1.4 }, { freeze: .42, atkMul: 1.6, shatter: 1 }], d: ['Can freeze a monster solid.', 'Freezes 1 hit in 4.', 'Freezes often. Hits on frozen monsters deal double damage.'],
    ult: { name: 'Patience of the Wolf', desc: 'Freezes every monster, hits hard, and weak ones fall at once.', v: 'ice', do: { freeze: 2, hit: 1.8, exec: .15 } } },
  zhugeliang: { name: 'Zhuge Liang', zh: '诸葛亮', fam: 'frost', rar: 'UR', king: 'shu', title: 'The Sleeping Dragon', bio: 'Borrowed a hundred thousand arrows and the east wind. Returned neither.',
    k: [{ splash: 46, slow: .4, atkMul: 1.05 }, { splash: 68, slow: .48, freeze: .1, atkMul: 1.2 }, { splash: 98, slow: .6, freeze: .22, atkMul: 1.45 }], d: ['Slows a whole group.', 'Slows a bigger group and can freeze it.', 'Slows and freezes half the field, and hits hard.'],
    ult: { name: 'Borrow the East Wind', desc: 'A storm hits every monster, throws it back and freezes it.', v: 'ice', do: { hit: 3.2, freeze: 1.8, knock: 45 } } },
};
for (const id in GENS) GENS[id].id = id;

// Heroes who know each other. Works while all of them are on the field.
const OATHS = [
  { id: 'peach',  name: 'Oath of the Peach Garden', who: ['liubei', 'guanyu', 'zhangfei'], text: 'All heroes deal +25% damage and have +15% health', m: { dmg: .25, hp: .15 } },
  { id: 'moon',   name: 'Lovers of Chang\'an', who: ['lubu', 'diaochan'], text: 'All heroes deal +22% damage', m: { dmg: .22 } },
  { id: 'tigers', name: 'Tiger Generals', who: ['huangzhong', 'zhaoyun', 'guanyu'], text: 'All heroes act 22% faster', m: { aspd: .22 } },
  { id: 'cliffs', name: 'Fire and Wind', who: ['zhugeliang', 'zhouyu'], text: 'All heroes deal +20% damage', m: { dmg: .2 } },
  { id: 'chains', name: 'Chained Ships', who: ['pangtong', 'zhouyu'], text: 'All heroes deal +12% damage', m: { dmg: .12 } },
  { id: 'cottage', name: 'Three Visits', who: ['liubei', 'zhugeliang'], text: 'All heroes act 14% faster', m: { aspd: .14 } },
  { id: 'duet',   name: 'Duet of the South', who: ['zhouyu', 'xiaoqiao'], text: 'All heroes act 14% faster', m: { aspd: .14 } },
  { id: 'shadow', name: 'Lord and Shield', who: ['caocao', 'dianwei'], text: 'All heroes take 12% less damage', m: { armor: .12 } },
  { id: 'wolf',   name: 'Uneasy Trust', who: ['caocao', 'simayi'], text: 'All heroes deal +12% damage', m: { dmg: .12 } },
  { id: 'wedding', name: 'Wedding in Wu', who: ['sunshangxiang', 'liubei'], text: 'All heroes have +20% health', m: { hp: .2 } },
  { id: 'duel',   name: 'Honest Duel', who: ['taishici', 'zhoutai'], text: 'All heroes have +12% health', m: { hp: .12 } },
  { id: 'surgery', name: 'The Quiet Patient', who: ['huatuo', 'guanyu'], text: 'All heroes heal 1% health a second', m: { regen: .01 } },
  { id: 'rebels', name: 'Outlaws', who: ['huaxiong', 'zhurong'], text: 'All heroes have +8% health', m: { hp: .08 } },
];

// The forms the rules read: `id` is 1 star, `id2` 2 stars, `id3` 3 stars.
const FORMS = {}, MUL = [1, 2.35, 6.2];
for (const id in GENS) { const G = GENS[id]; G.k.forEach((k, i) => { const f = id + (i ? i + 1 : ''); FORMS[f] = { id: f, gen: id, fam: G.fam, star: i + 1, mul: MUL[i], name: G.name, desc: G.d[i], ...k }; }); }
const STARTERS = FAMS.map(f => Object.keys(GENS).find(id => GENS[id].fam === f && GENS[id].rar === 'R'));
const FIRST = ['guanyu', 'caocao', 'luxun'];   // the first legend is a choice between these
const byRar = r => Object.keys(GENS).filter(id => GENS[id].rar === r);

// New rules arrive one run at a time. `at` is how many runs were played before.
const FEATS = [
  { id: 'doors',  at: 1, name: 'Doors', desc: 'After every second wave you pick 1 of 3 doors. Each one changes the next wave.', icon: 'door' },
  { id: 'quests', at: 1, name: 'Quests', desc: 'A small goal under your coins. Finish it for more coins.', icon: 'tick' },
  { id: 'twists', at: 2, name: 'Twists', desc: 'Some waves have a special rule. You see it before the fight.', icon: 'redo' },
  { id: 'marks',  at: 3, name: 'Marked runes', desc: 'A rune with a badge pays extra when it is part of a line.', icon: 'star' },
  { id: 'omens',  at: 4, name: 'Omens', desc: 'Before the first wave you pick 1 of 3 rules for the whole run.', icon: 'eye' },
];

Object.assign(MM, { RAR, PITY, PLUS, PLUSK, KINGS, KING_AT, GENS, OATHS, FORMS, STARTERS, FIRST, FEATS, byRar });
})();
