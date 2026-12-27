// The 24 heroes: legends of the Three Kingdoms, four for each class, in four rarities.
// One hero of each class makes a team. Two of them at 3 stars fuse into one of 15 mythic heroes.
// Plain data, plus the small table of forms the rules read.
(() => {
const MM = globalThis.MM, { FAMS } = MM;

// Rarity. `k` is how much stronger the hero is, `p` the chance per scroll, `dup` the silver paid once a hero is at its highest rank.
const RAR = {
  R:   { name: 'R',   col: '#6fb4ff', k: 1,    p: .6,  dup: 30 },
  SR:  { name: 'SR',  col: '#c58bff', k: 1.1,  p: .28, dup: 80 },
  SSR: { name: 'SSR', col: '#ffc83d', k: 1.22, p: .1,  dup: 250 },
  UR:  { name: 'UR',  col: '#ff5f7e', k: 1.36, p: .02, dup: 600 },
  M:   { name: 'Mythic', col: '#4fe3b0', k: 1.5, p: 0, dup: 0 },   // never drawn, only fused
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
  xiahouyuan: { name: 'Xiahou Yuan', zh: '夏侯渊', fam: 'archer', rar: 'R', king: 'wei', title: 'The Swift General', role: 'Fast shooter', why: 'The quickest bow you can start with. Good with anything that adds an effect to every hit.', bio: 'Marched five hundred miles in three days and was annoyed that it took so long.',
    k: [{ spdMul: 1.12 }, { spdMul: 1.15, shots: 2, atkMul: .66 }, { spdMul: 1.2, shots: 3, atkMul: .56 }], d: ['Shoots faster than other archers.', 'Shoots 2 arrows at once, fast.', 'Shoots 3 arrows at once, very fast.'],
    ult: { name: 'Three Day March', desc: '10 arrows hit enemies at random. Every hero speeds up.', v: 'arrows', do: { arrows: [10, 1.4], haste: 3 } } },
  taishici: { name: 'Taishi Ci', zh: '太史慈', fam: 'archer', rar: 'SR', king: 'wu', title: 'The Man of His Word', role: 'Line shooter', why: 'His arrows go straight through a whole line of enemies. The longer the queue, the better he gets.', bio: 'Rode out of a siege, twice, because he had promised to fetch help.',
    k: [{ pierce: 1 }, { pierce: 2, atkMul: 1.12 }, { pierce: 3, atkMul: 1.2, crit: .15 }], d: ['His arrow goes through 1 enemy.', 'His arrow goes through 2 enemies.', 'His arrow goes through 3 enemies and often hits hard.'],
    ult: { name: 'Promise Kept', desc: 'Heavy arrows for the 5 toughest enemies.', v: 'arrows', do: { big: [5, 4.2] } } },
  huangzhong: { name: 'Huang Zhong', zh: '黄忠', fam: 'archer', rar: 'SSR', king: 'shu', title: 'The Old Tiger', role: 'Boss killer', why: 'Biggest single shot of all archers. Bring him when one tough enemy ruins your day.', bio: 'Past sixty, and still the best shot on any field. Please do not offer him a chair.',
    k: [{ atkMul: 1.12, crit: .12, rngMul: 1.1 }, { pierce: 2, atkMul: 1.3, spdMul: .88, rngMul: 1.15, crit: .2 }, { pierce: 4, atkMul: 1.4, spdMul: .88, rngMul: 1.2, crit: .3, execute: .15 }], d: ['Sees far and hits weak spots.', 'One heavy arrow through 2 enemies.', 'One heavy arrow through 4 enemies. Finishes anything under 15% health.'],
    ult: { name: 'Hundred Paces', desc: 'One perfect shot at each of the 3 toughest enemies. Weak ones fall at once.', v: 'arrows', do: { big: [3, 9], exec: .2 } } },
  sunshangxiang: { name: 'Sun Shangxiang', zh: '孙尚香', fam: 'archer', rar: 'UR', king: 'wu', title: 'The Bow Princess', role: 'Crowd shooter', why: 'Five burning arrows at once. Clears big waves of weak enemies before they arrive.', bio: 'Her maids carried swords, her bedroom was an armoury, and her brothers knocked first.',
    k: [{ shots: 2, atkMul: .66 }, { shots: 3, atkMul: .56, burn: .15 }, { shots: 5, atkMul: .46, burn: .25 }], d: ['Shoots 2 arrows at once.', 'Shoots 3 burning arrows at once.', 'Shoots 5 burning arrows at once.'],
    ult: { name: 'Rain of Red Arrows', desc: '20 burning arrows hit enemies at random.', v: 'arrows', do: { arrows: [20, 1.5], burn: .5 } } },

  zhoutai: { name: 'Zhou Tai', zh: '周泰', fam: 'guard', rar: 'R', king: 'wu', title: 'Twelve Scars', role: 'Second life', why: 'He falls, he gets up. The safest tank for a new army.', bio: 'His lord once counted his scars out loud and poured him a drink for each. It was a long night.',
    k: [{ revive: 1 }, { revive: 1, taunt: 2, hpMul: 1.2 }, { revive: 1, taunt: 3, hpMul: 1.4, armor: .15 }], d: ['Gets back up once in every fight.', 'Tougher. Pulls enemies to him.', 'Very tough. Pulls enemies to him and still gets back up.'],
    ult: { name: 'Still Standing', desc: 'Shields every hero.', v: 'shield', do: { shield: .35 } } },
  zhangfei: { name: 'Zhang Fei', zh: '张飞', fam: 'guard', rar: 'SR', king: 'shu', title: 'The Roar at the Bridge', role: 'Stun tank', why: 'Stops whole groups with a shout. Buys time for slow, heavy heroes behind him.', bio: 'Stopped an army by shouting at it. Shouts at most things.',
    k: [{ splash: 46, atkMul: 1.2 }, { splash: 66, atkMul: 1.5, stun: .1, taunt: 2 }, { splash: 90, atkMul: 1.75, stun: .2, taunt: 2, hpMul: 1.15 }], d: ['Hits everything around him.', 'Wider hits that can stun.', 'Huge hits that often stun.'],
    ult: { name: 'Roar at Changban', desc: 'Every enemy is stunned and thrown back.', v: 'quake', do: { hit: 1, freeze: 1.6, knock: 60 } } },
  caocao: { name: 'Cao Cao', zh: '曹操', fam: 'guard', rar: 'SSR', king: 'wei', title: 'Hero of Troubled Times', role: 'Team shield', why: 'Gives every hero a shield at the start of each fight. The best tank for a fragile team.', bio: 'Poet, planner, ruler of the north. Would rather let the world down than the other way round.',
    k: [{ armor: .12, shieldAll: .06 }, { taunt: 2, armor: .2, hpMul: 1.2, shieldAll: .14 }, { taunt: 3, armor: .3, hpMul: 1.35, shieldAll: .24, auraDmg: .1 }], d: ['Starts each fight by shielding every hero a little.', 'Tougher, with bigger shields for every hero.', 'A fortress. Big shields, and every hero deals 10% more damage.'],
    ult: { name: 'Banner of Wei', desc: 'Shields every hero. All of them hit harder until the fight ends.', v: 'shield', do: { shield: .5, heat: .1 } } },
  zhaoyun: { name: 'Zhao Yun', zh: '赵云', fam: 'guard', rar: 'UR', king: 'shu', title: 'The Dragon of Changshan', role: 'Fighting tank', why: 'The only tank who also kills. Fills two jobs, so you can field one more shooter.', bio: 'Rode through an army alone, seven times, with a baby inside his armour. The baby slept.',
    k: [{ splash: 52, atkMul: 1.5, rngMul: 1.1 }, { splash: 72, atkMul: 1.85, rngMul: 1.2, armor: .14, taunt: 2 }, { splash: 98, atkMul: 2.1, rngMul: 1.35, armor: .24, taunt: 2, stun: .15, leech: .08 }], d: ['A tank who hits like a fighter.', 'Wide spear sweeps, and he takes less damage.', 'Huge spear sweeps that stun and heal him.'],
    ult: { name: 'Seven Charges', desc: 'Seven charges through the crowd. Shields every hero.', v: 'slash', do: { arrows: [7, 4], shield: .35, freeze: .6 } } },

  huaxiong: { name: 'Hua Xiong', zh: '华雄', fam: 'breaker', rar: 'R', king: 'lone', title: 'Gatekeeper of Sishui', role: 'Crowd breaker', why: 'Simple and strong: one big swing that hits a group.', bio: 'Beat four champions before breakfast. The fifth finished before the wine went cold.',
    k: [{}, { splash: 60, atkMul: 1.18 }, { splash: 80, atkMul: 1.32, knock: 16 }], d: ['A heavy smash with splash.', 'A bigger smash.', 'A huge smash that knocks enemies back.'],
    ult: { name: 'Gate Breaker', desc: 'Hits every enemy and throws it back.', v: 'quake', do: { hit: 1.9, knock: 55 } } },
  dianwei: { name: 'Dian Wei', zh: '典韦', fam: 'breaker', rar: 'SR', king: 'wei', title: 'The Last Bodyguard', role: 'Thorns', why: 'Enemies hurt themselves on him. Put him where the crowd is thickest.', bio: 'Held one gate alone so that his lord could get away. Nobody ever got past him.',
    k: [{ thorns: .35, hpMul: 1.2 }, { thorns: .7, hpMul: 1.5, taunt: 1 }, { thorns: 1.2, hpMul: 1.65, taunt: 2, leech: .18 }], d: ['Hurts whatever hits him.', 'Tougher, and hits back harder.', 'Returns all damage and heals when he strikes.'],
    ult: { name: 'Hold the Gate', desc: 'Hits every enemy and shields every hero.', v: 'quake', do: { hit: 2, shield: .25, knock: 30 } } },
  guanyu: { name: 'Guan Yu', zh: '关羽', fam: 'breaker', rar: 'SSR', king: 'shu', title: 'The Green Dragon Blade', role: 'Finisher', why: 'Cuts down any enemy that is already weak, however big it is. Other heroes do half the work, he ends it.', bio: 'Had an arrow wound cut open during a board game. He won the game.',
    k: [{ execute: .08, atkMul: 1.08 }, { splash: 62, atkMul: 1.32, execute: .12 }, { splash: 86, atkMul: 1.5, execute: .18, knock: 18 }], d: ['Finishes enemies under 8% health.', 'Wide cuts. Finishes enemies under 12% health.', 'Huge cuts. Finishes enemies under 18% health.'],
    ult: { name: 'Green Dragon Slash', desc: 'One great cut across the whole field. Weak enemies fall at once.', v: 'slash', do: { hit: 3.6, exec: .22 } } },
  lubu: { name: 'Lu Bu', zh: '吕布', fam: 'breaker', rar: 'UR', king: 'lone', title: 'Strongest Under Heaven', role: 'One man army', why: 'The highest damage in the game, and every hit heals him. Build the whole team around him.', bio: 'Fought three heroes at once and went home for dinner. Loyal to exactly one person.',
    k: [{ splash: 56, atkMul: 1.15 }, { splash: 78, atkMul: 1.5, leech: .08 }, { splash: 104, atkMul: 1.75, leech: .14, stun: .14, knock: 16 }], d: ['The strongest smash there is.', 'Wider, and every hit heals him.', 'Hits half the field, stuns and heals himself.'],
    ult: { name: 'Peerless', desc: 'An enormous hit on every enemy on the field.', v: 'slash', do: { hit: 6, knock: 40, freeze: .7 } } },

  zhurong: { name: 'Zhu Rong', zh: '祝融', fam: 'pyro', rar: 'R', king: 'lone', title: 'Lady of the Southern Fire', role: 'Fire starter', why: 'Cheap, steady burn. Fire also melts shield bearers.', bio: 'Never missed with a throwing knife. Never explained the fire either.',
    k: [{}, { burn: .6 }, { burn: .95, splash: 58 }], d: ['Her knives set enemies on fire.', 'A stronger burn.', 'A fierce burn over a wide area.'],
    ult: { name: 'Knives of Flame', desc: '8 burning knives hit enemies at random.', v: 'fire', do: { arrows: [8, 1.2], burn: .6 } } },
  zhangjiao: { name: 'Zhang Jiao', zh: '张角', fam: 'pyro', rar: 'SR', king: 'lone', title: 'The Yellow Sky', role: 'Lightning', why: 'Calls bolts on random enemies. Great with fast merges, because every hit can strike.', bio: 'Healed villages for free, then asked them one question: why is the sky blue?',
    k: [{ zap: .18 }, { zap: .3, splash: 48 }, { zap: .5, splash: 56, chain: 1 }], d: ['His hits can call lightning.', 'More lightning, wider blasts.', 'Half of his hits call lightning.'],
    ult: { name: 'Yellow Sky', desc: '9 bolts of lightning strike the field.', v: 'bolt', do: { zap: [9, 2.2] } } },
  luxun: { name: 'Lu Xun', zh: '陆逊', fam: 'pyro', rar: 'SSR', king: 'wu', title: 'The Scholar Who Waited', role: 'Long burn', why: 'The strongest fire over time. Toughest enemies lose the most to him.', bio: 'Let them call him a coward all summer. In autumn he burned seven hundred miles of camps.',
    k: [{ burn: .5 }, { burn: .85, splash: 52 }, { burn: 1.25, splash: 74, atkMul: 1.12 }], d: ['A strong burn.', 'A stronger burn over a wider area.', 'A terrible burn over a huge area.'],
    ult: { name: 'Burn the Camps', desc: 'Every enemy catches a fierce fire.', v: 'fire', do: { burn: 2, hit: .8 } } },
  zhouyu: { name: 'Zhou Yu', zh: '周瑜', fam: 'pyro', rar: 'UR', king: 'wu', title: 'Master of Red Cliffs', role: 'Weakness', why: 'Enemies he burns take up to 30% more damage from everybody. He makes the other five better.', bio: 'Musician and admiral. Would turn round in the middle of a battle if somebody played a wrong note.',
    k: [{ vuln: .1, burn: .45 }, { vuln: .2, splash: 54, burn: .5, chain: 1 }, { vuln: .3, splash: 62, burn: .7, chain: 3 }], d: ['Enemies he burns take 10% more damage.', 'Fire jumps to 1 more enemy. They take 20% more damage.', 'Fire jumps to 3 more enemies. They take 30% more damage.'],
    ult: { name: 'Red Cliffs', desc: 'The whole field burns. Every enemy takes 35% more damage for a while.', v: 'fire', do: { hit: 2.2, burn: 1.8, vuln: .35 } } },

  xiaoqiao: { name: 'Xiao Qiao', zh: '小乔', fam: 'cleric', rar: 'R', king: 'wu', title: 'Song of the South', role: 'Tempo', why: 'Her song makes the whole team faster. More speed, more hits, more ultimates.', bio: 'Two sisters, two generals, one duet the whole south still hums.',
    k: [{ auraSpd: .05 }, { auraSpd: .12, heal: 1.4 }, { auraSpd: .24, heal: 1.5 }], d: ['Heals. Every hero acts 5% faster.', 'Every hero acts 12% faster.', 'Every hero acts 24% faster.'],
    ult: { name: 'Evening Song', desc: 'Heals every hero and speeds them up.', v: 'petals', do: { heal: .3, haste: 4 } } },
  huatuo: { name: 'Hua Tuo', zh: '华佗', fam: 'cleric', rar: 'SR', king: 'lone', title: 'The Miracle Doctor', role: 'Big heals', why: 'Keeps one tank standing through anything, and spare healing turns into a shield.', bio: 'Suggested brain surgery to the wrong patient. Still thinks he was right.',
    k: [{ heal: 1.8 }, { heal: 2.2, over: .25 }, { heal: 1.9, over: .4, healN: 3 }], d: ['Stronger heals.', 'Much stronger heals. Extra healing becomes a shield.', 'Heals 3 heroes at once. Extra healing becomes a shield.'],
    ult: { name: 'Hands of Mercy', desc: 'Heals every hero, wakes a fallen one and repairs 2 wall health.', v: 'petals', do: { heal: .45, wake: 1, wall: 2 } } },
  liubei: { name: 'Liu Bei', zh: '刘备', fam: 'cleric', rar: 'SSR', king: 'shu', title: 'The Kind King', role: 'Leader', why: 'Heals three at once and gives every hero up to 28% more damage. Never a wasted place.', bio: 'Sold straw sandals, swore an oath under some peach trees, and ended up with a kingdom.',
    k: [{ heal: 1.5, auraDmg: .06 }, { heal: 1.5, healN: 2, auraDmg: .14 }, { heal: 1.7, healN: 3, auraDmg: .28 }], d: ['Heals. Every hero deals 6% more damage.', 'Heals 2 heroes at once. Every hero deals 14% more damage.', 'Heals 3 heroes at once. Every hero deals 28% more damage.'],
    ult: { name: 'For the People', desc: 'Heals every hero, wakes a fallen one. All of them hit harder until the fight ends.', v: 'petals', do: { heal: .5, wake: 1, wall: 1, heat: .12 } } },
  diaochan: { name: 'Diaochan', zh: '貂蝉', fam: 'cleric', rar: 'UR', king: 'lone', title: 'Beauty That Hid the Moon', role: 'Charm', why: 'Enemies stand still and stare while your team acts 36% faster. The best support there is.', bio: 'Ended a tyrant with a dance and two letters. No army had managed it.',
    k: [{ heal: 1.5, auraSpd: .1 }, { heal: 1.6, healN: 2, auraSpd: .2, both: 1, stun: .15 }, { heal: 1.8, healN: 3, auraSpd: .36, both: 1, stun: .3 }], d: ['Heals. Every hero acts 10% faster.', 'Heals 2 heroes, charms enemies. Every hero acts 20% faster.', 'Heals 3 heroes, charms enemies. Every hero acts 36% faster.'],
    ult: { name: 'Dance Under the Moon', desc: 'Every enemy is charmed and stands still. Every hero heals and speeds up.', v: 'petals', do: { freeze: 2.2, heal: .4, wake: 1, haste: 5, wall: 1 } } },

  pangtong: { name: 'Pang Tong', zh: '庞统', fam: 'frost', rar: 'R', king: 'shu', title: 'The Fledgling Phoenix', role: 'Chain slow', why: 'Slows four enemies at a time. Keeps fast riders away from the wall.', bio: 'Told the enemy to chain their ships together. They thanked him for the advice.',
    k: [{ chain: 1 }, { chain: 2, atkMul: 1.1 }, { chain: 3, atkMul: 1.25, slow: .45 }], d: ['Slows 2 enemies at a time.', 'Slows 3 enemies at a time.', 'Slows 4 enemies at a time.'],
    ult: { name: 'Chain the Ships', desc: 'Hits every enemy and slows all of them.', v: 'ice', do: { hit: 1.2, slow: .55, freeze: .8 } } },
  zhenji: { name: 'Zhen Ji', zh: '甄姬', fam: 'frost', rar: 'SR', king: 'wei', title: 'Spirit of the Luo River', role: 'Wide slow', why: 'Slows everything in a big circle. Pairs well with fire and heavy swings.', bio: 'A poet saw her once by the water and wrote about nothing else.',
    k: [{ slow: .4, splash: 40 }, { slow: .45, splash: 62 }, { slow: .55, splash: 90, atkMul: 1.3 }], d: ['Slows a small group.', 'Slows a whole group.', 'Slows a wide area and hits hard.'],
    ult: { name: 'Frozen Luo River', desc: 'Freezes every enemy.', v: 'ice', do: { hit: .8, freeze: 2 } } },
  simayi: { name: 'Sima Yi', zh: '司马懿', fam: 'frost', rar: 'SSR', king: 'wei', title: 'The Patient Wolf', role: 'Freezer', why: 'Freezes, then deals double damage to anything frozen. Slow to start, terrifying at 3 stars.', bio: 'Pretended to be ill for years. Everyone who believed it is gone.',
    k: [{ freeze: .12, atkMul: 1.1 }, { freeze: .25, atkMul: 1.4 }, { freeze: .42, atkMul: 1.6, shatter: 1 }], d: ['Can freeze an enemy solid.', 'Freezes 1 hit in 4.', 'Freezes often. Hits on frozen enemies deal double damage.'],
    ult: { name: 'Patience of the Wolf', desc: 'Freezes every enemy, hits hard, and weak ones fall at once.', v: 'ice', do: { freeze: 2, hit: 1.8, exec: .15 } } },
  zhugeliang: { name: 'Zhuge Liang', zh: '诸葛亮', fam: 'frost', rar: 'UR', king: 'shu', title: 'The Sleeping Dragon', role: 'Half the field', why: 'Slows, freezes and hurts half the field at once. When he is awake, nothing reaches the wall.', bio: 'Borrowed a hundred thousand arrows and the east wind. Returned neither.',
    k: [{ splash: 46, slow: .4, atkMul: 1.05 }, { splash: 68, slow: .48, freeze: .1, atkMul: 1.2 }, { splash: 98, slow: .6, freeze: .22, atkMul: 1.45 }], d: ['Slows a whole group.', 'Slows a bigger group and can freeze it.', 'Slows and freezes half the field, and hits hard.'],
    ult: { name: 'Borrow the East Wind', desc: 'A storm hits every enemy, throws it back and freezes it.', v: 'ice', do: { hit: 3.2, freeze: 1.8, knock: 45 } } },
};
// Mythic heroes. Nobody can summon them: they are born when two heroes of different classes, both with 3 stars, fuse.
// `of` names the two classes, `b` is the body they get, `k` what they can do.
const MYTHS = {
  machao:      { of: ['archer', 'guard'], name: 'Ma Chao', zh: '马超', king: 'shu', title: 'The Splendid', role: 'Cavalry', bio: 'So handsome in silver armour that Cao Cao had to throw away his own beard to escape him.', b: [205, 18, 1.1, 105],
    k: { splash: 74, pierce: 4, taunt: 2, armor: .2, crit: .25 }, d: 'Rides in front like a tank and runs a whole line through.', why: 'A tank with the reach of an archer.', ult: { name: 'Ten Thousand Hooves', desc: 'A cavalry charge hits every enemy and throws it back.', v: 'slash', do: { hit: 5, knock: 70, freeze: .8 } } },
  ganning:     { of: ['archer', 'breaker'], name: 'Gan Ning', zh: '甘宁', king: 'wu', title: 'Pirate of the Silk Sails', role: 'Raider', bio: 'Raided an army of thousands with a hundred men and came home before the soup was cold.', b: [150, 15, 1.1, 250],
    k: { shots: 3, atkMul: .8, splash: 46, crit: .25, midas: .5 }, d: 'Throws 3 blades that burst, and robs what he kills.', why: 'Smashes groups from the back row and earns coins doing it.', ult: { name: 'Hundred Riders at Night', desc: '16 blades rain on the field.', v: 'arrows', do: { arrows: [16, 3], burn: .3 } } },
  huanggai:    { of: ['archer', 'pyro'], name: 'Huang Gai', zh: '黄盖', king: 'wu', title: 'The Burning Fleet', role: 'Fire archer', bio: 'Took a real beating to make a fake surrender look good. Then he brought the fire ships.', b: [115, 13, 1, 290],
    k: { shots: 4, atkMul: .62, burn: .9, splash: 44 }, d: 'Shoots 4 fire arrows that burst.', why: 'Sets the whole field on fire from far away.', ult: { name: 'Fire Ships', desc: 'Every enemy is hit and burns fiercely.', v: 'fire', do: { hit: 3, burn: 2.4 } } },
  caiwenji:    { of: ['archer', 'cleric'], name: 'Cai Wenji', zh: '蔡文姬', king: 'wei', title: 'Eighteen Songs', role: 'Battle music', bio: 'Rewrote four hundred lost books from memory. The songs were her own.', b: [115, 13, 1, 280],
    k: { heal: 1.7, healN: 3, both: 1, chain: 3, auraSpd: .15 }, d: 'Heals 3 heroes and her music jumps between 4 enemies.', why: 'A healer who never stops attacking.', ult: { name: 'Song of the Nomad Flute', desc: 'Hits and slows every enemy, heals and speeds up every hero.', v: 'petals', do: { hit: 2.6, slow: .5, heal: .4, haste: 4 } } },
  huangyueying:{ of: ['archer', 'frost'], name: 'Huang Yueying', zh: '黄月英', king: 'shu', title: 'The Inventor', role: 'Machines', bio: 'Built a wooden ox that carried rice by itself. Her husband got the credit for a while.', b: [110, 11, 1.45, 290],
    k: { shots: 4, atkMul: .58, pierce: 1, slow: .5, freeze: .1 }, d: 'Her repeating crossbow shoots 4 freezing bolts, very fast.', why: 'The most hits in the game, and every one slows.', ult: { name: 'Repeating Crossbows', desc: '24 icy bolts hit enemies at random.', v: 'arrows', do: { arrows: [24, 2], freeze: 1.2 } } },
  zhangliao:   { of: ['guard', 'breaker'], name: 'Zhang Liao', zh: '张辽', king: 'wei', title: 'Terror of Hefei', role: 'Front line', bio: 'Eight hundred men against a hundred thousand. Children in the south still stop crying at his name.', b: [280, 20, .85, 105],
    k: { taunt: 3, splash: 100, armor: .22, stun: .25 }, d: 'Pulls enemies in and stuns them with huge swings.', why: 'One hero who holds the front alone.', ult: { name: 'Eight Hundred at Hefei', desc: 'Hits, stuns and throws back every enemy. Shields every hero.', v: 'quake', do: { hit: 4, freeze: 1.8, knock: 50, shield: .3 } } },
  sunce:       { of: ['guard', 'pyro'], name: 'Sun Ce', zh: '孙策', king: 'wu', title: 'The Little Conqueror', role: 'Burning tank', bio: 'Took the whole south before he was twenty five, mostly by going first.', b: [235, 17, .95, 105],
    k: { taunt: 2, splash: 82, burn: 1.1, armor: .14, thorns: .5 }, d: 'Burns everything around him, and whatever hits him.', why: 'A tank the crowd burns up on.', ult: { name: 'Conqueror of the South', desc: 'Fire bursts over the field. Every hero hits harder until the fight ends.', v: 'fire', do: { hit: 3.6, burn: 2, heat: .15 } } },
  sunquan:     { of: ['guard', 'cleric'], name: 'Sun Quan', zh: '孙权', king: 'wu', title: 'Emperor of Wu', role: 'Guardian king', bio: 'Shot a tiger from horseback, then told everyone it was a small tiger.', b: [260, 12, .85, 210],
    k: { taunt: 2, armor: .3, heal: 1.8, healN: 3, both: 1, shieldAll: .3, auraDmg: .16 }, d: 'Shields everyone, heals 3 heroes, and every hero deals 16% more damage.', why: 'Keeps any team alive.', ult: { name: 'The Emperor Stands', desc: 'Big shields and heals for every hero, a fallen one wakes, and the wall is repaired.', v: 'shield', do: { shield: .7, heal: .5, wake: 1, wall: 3, heat: .1 } } },
  pangde:      { of: ['guard', 'frost'], name: 'Pang De', zh: '庞德', king: 'wei', title: 'The Coffin Bearer', role: 'Ice wall', bio: 'Carried his own coffin into battle so that nobody would ask him to give up.', b: [300, 15, .8, 105],
    k: { taunt: 3, armor: .3, splash: 72, freeze: .28, slow: .5, revive: 1 }, d: 'Freezes what he hits and gets back up once.', why: 'Nothing gets past him, and he comes back.', ult: { name: 'I Brought My Coffin', desc: 'Freezes every enemy and shields every hero.', v: 'ice', do: { hit: 2.4, freeze: 2.6, shield: .45 } } },
  weiyan:      { of: ['breaker', 'pyro'], name: 'Wei Yan', zh: '魏延', king: 'shu', title: 'The Rebel Bone', role: 'Reckless', bio: 'Always had a faster plan. Nobody ever let him try it.', b: [170, 24, .88, 112],
    k: { splash: 112, burn: 1, leech: .14 }, d: 'Enormous burning swings that heal him.', why: 'The biggest area damage of all.', ult: { name: 'Through Ziwu Valley', desc: 'An enormous burning hit on every enemy.', v: 'fire', do: { hit: 6.5, burn: 1.6 } } },
  xiahoudun:   { of: ['breaker', 'cleric'], name: 'Xiahou Dun', zh: '元让', king: 'wei', title: 'One Eye', role: 'Never stops', bio: 'Lost an eye to an arrow and carried on. The arrow regretted it.', b: [225, 22, .82, 108],
    k: { splash: 84, leech: .3, revive: 1, taunt: 1, execute: .15 }, d: 'Heals with every hit, gets up once and finishes weak enemies.', why: 'He heals himself, so your healer is free for the others.', ult: { name: 'Nothing Wasted', desc: 'Hits every enemy. Weak ones fall, and every hero heals.', v: 'slash', do: { hit: 4.6, exec: .2, heal: .4 } } },
  jiangwei:    { of: ['breaker', 'frost'], name: 'Jiang Wei', zh: '姜维', king: 'shu', title: 'The Last Student', role: 'Ice spear', bio: 'Inherited an impossible war and fought it nine more times.', b: [180, 21, .92, 130],
    k: { splash: 96, slow: .5, freeze: .24, shatter: 1 }, d: 'Freezes groups, then deals double damage to them.', why: 'He sets up his own finishing blow.', ult: { name: 'Nine Campaigns', desc: 'Nine ice strikes, and every enemy freezes.', v: 'ice', do: { arrows: [9, 4.5], freeze: 2 } } },
  daqiao:      { of: ['pyro', 'cleric'], name: 'Da Qiao', zh: '大乔', king: 'wu', title: 'Lanterns on the River', role: 'Warm light', bio: 'The older sister. She writes the words, Xiao Qiao writes the tune.', b: [125, 13, .9, 250],
    k: { heal: 1.7, healN: 3, both: 1, burn: 1, splash: 58, auraSpd: .24 }, d: 'Heals 3 heroes, burns groups, and every hero acts 24% faster.', why: 'Fire, healing and speed in one place.', ult: { name: 'River of Lanterns', desc: 'Every enemy burns. Every hero heals and speeds up.', v: 'fire', do: { hit: 2, burn: 2, heal: .5, haste: 6 } } },
  zuoci:       { of: ['pyro', 'frost'], name: 'Zuo Ci', zh: '左慈', king: 'lone', title: 'The Trickster', role: 'Wild magic', bio: 'Arrested twice, escaped three times. He still has not explained the extra one.', b: [120, 15, .9, 260],
    k: { splash: 88, burn: .9, slow: .45, freeze: .16, zap: .45 }, d: 'Fire, ice and lightning, all in one hit.', why: 'Every effect at once. Loves any relic that helps fire or frost.', ult: { name: 'Now You See Me', desc: '12 bolts strike, then everything freezes.', v: 'bolt', do: { zap: [12, 2.8], freeze: 1.8, burn: 1 } } },
  guojia:      { of: ['cleric', 'frost'], name: 'Guo Jia', zh: '郭嘉', king: 'wei', title: 'Heaven\'s Favourite', role: 'Mastermind', bio: 'Won wars from a couch with a cup of wine. Drank the medicine last.', b: [115, 12, .92, 250],
    k: { heal: 1.6, healN: 3, both: 1, slow: .55, freeze: .2, splash: 50, vuln: .3, auraDmg: .2 }, d: 'Heals 3 heroes. Slowed enemies take 30% more damage, and every hero deals 20% more.', why: 'Makes every other hero hit much harder.', ult: { name: 'Ten Reasons to Win', desc: 'Freezes every enemy, which then take 45% more damage. Every hero hits harder.', v: 'ice', do: { hit: 1.8, freeze: 2, vuln: .45, heat: .15, heal: .25 } } },
};
for (const id in MYTHS) { const M = MYTHS[id]; GENS[id] = { ...M, fam: M.of[0], fam2: M.of[1], rar: 'M', k: [M.k], d: [M.d] }; }
for (const id in GENS) GENS[id].id = id;
const HEROES = Object.keys(GENS).filter(id => GENS[id].rar !== 'M'), MYTH = Object.keys(MYTHS);
const mythOf = (a, b) => MYTH.find(id => MYTHS[id].of.includes(a) && MYTHS[id].of.includes(b) && a !== b);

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
  // These need a mythic hero. A fused hero still counts as both heroes it was made of.
  { id: 'brothers', name: 'Brothers of Wu', who: ['sunce', 'sunquan'], text: 'All heroes deal +40% damage', m: { dmg: .4 } },
  { id: 'lanterns', name: 'Young Hearts', who: ['sunce', 'daqiao'], text: 'All heroes act 30% faster', m: { aspd: .3 } },
  { id: 'student', name: 'Last Student', who: ['jiangwei', 'zhugeliang'], text: 'All heroes deal +30% damage', m: { dmg: .3 } },
  { id: 'genius', name: 'Two of a Mind', who: ['huangyueying', 'zhugeliang'], text: 'All heroes act 25% faster', m: { aspd: .25 } },
  { id: 'favourite', name: 'The Favourite', who: ['guojia', 'caocao'], text: 'All heroes take 20% less damage', m: { armor: .2 } },
  { id: 'sides', name: 'Friends on Two Sides', who: ['zhangliao', 'guanyu'], text: 'All heroes have +30% health', m: { hp: .3 } },
  { id: 'peers', name: 'Honourable Fight', who: ['pangde', 'guanyu'], text: 'All heroes deal +25% damage', m: { dmg: .25 } },
];

// The forms the rules read: `id` is 1 star, `id2` 2 stars, `id3` 3 stars.
const FORMS = {}, MUL = [1, 2.35, 6.2];
for (const id of HEROES) { const G = GENS[id]; G.k.forEach((k, i) => { const f = id + (i ? i + 1 : ''); FORMS[f] = { id: f, gen: id, fam: G.fam, star: i + 1, mul: MUL[i], name: G.name, desc: G.d[i], ...k }; }); }
// A mythic hero has one form, its own body and both classes. It keeps growing by levels.
for (const id of MYTH) { const G = GENS[id], [hp, atk, spd, rng] = G.b; FORMS[id] = { id, gen: id, fam: G.fam, fam2: G.fam2, star: 4, mul: 13.5, name: G.name, desc: G.d[0], base: { hp, atk, spd, rng }, ...G.k[0] }; }
// The generals who hold the first two acts of a campaign are heroes too. As enemies their names start with x_.
const FOE = { archer: ['Shoots your whole back row.', 25], guard: ['Raises a shield again and again.', 24], breaker: ['A stomp that stuns the front row.', 32], pyro: ['Sets a marked lane on fire.', 27], cleric: ['Heals every enemy.', 24], frost: ['Slows all your heroes.', 26] };
for (const g of new Set(MM.STAGES.flatMap(s => s.mid))) { const G = GENS[g], f = FOE[G.fam]; MM.MONS['x_' + g] = { name: G.name, zh: G.zh, gen: g, hp: G.fam === 'guard' ? 1050 : 930, atk: f[1], spd: 9.5, boss: 1, armor: G.fam === 'guard' ? .15 : 0, desc: f[0] }; }
const STARTERS = FAMS.map(f => HEROES.find(id => GENS[id].fam === f && GENS[id].rar === 'R'));
const FIRST = ['guanyu', 'caocao', 'luxun'];   // the first legend is a choice between these
const byRar = r => HEROES.filter(id => GENS[id].rar === r);

// New rules arrive one run at a time. `at` is how many runs were played before.
const FEATS = [
  { id: 'quests', at: 1, name: 'Quests', desc: 'A small goal under your coins. Finish it for more coins.', icon: 'tick' },
  { id: 'twists', at: 2, name: 'Twists', desc: 'Some battles have a special rule. You see it before the fight.', icon: 'redo' },
  { id: 'marks',  at: 3, name: 'Marked tiles', desc: 'A tile with a badge pays extra when it is part of a line.', icon: 'star' },
  { id: 'omens',  at: 4, name: 'Omens', desc: 'Before the first step you pick 1 of 3 rules for the whole journey.', icon: 'eye' },
];

Object.assign(MM, { RAR, PITY, PLUS, PLUSK, KINGS, KING_AT, GENS, OATHS, FORMS, MYTHS, MYTH, HEROES, mythOf, STARTERS, FIRST, FEATS, byRar });
})();
