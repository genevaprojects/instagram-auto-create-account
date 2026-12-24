// All game content lives here: heroes, monsters, relics, skills, gates, upgrades.
// Plain data only, so numbers can be tuned without touching the engine.
(() => {
const MM = globalThis.MM = globalThis.MM || {};

const FAMS = ['archer', 'guard', 'breaker', 'pyro', 'cleric', 'frost'];
const SYMS = [...FAMS, 'wild', 'coin', 'curse'];
const RANKS = ['E', 'D', 'C', 'B', 'A', 'S'];
const RANK_AT = [0, 8, 24, 48, 78, 115];
const RANK_COL = ['#8d97b5', '#6fcf8a', '#4fb3ff', '#b98cff', '#ff7a6b', '#ffc83d'];

// Each class carries two bonds. Fusions carry the bonds of both parents.
const FAM = {
  archer:  { name: 'Archer',     role: 'Long range damage',  fl: ['fury', 'iron'],  hp: 62,  atk: 13, spd: 1.05, rng: 235, col: '#7fd069' },
  guard:   { name: 'Guardian',   role: 'Front row tank',     fl: ['iron', 'ward'],  hp: 230, atk: 9,  spd: 0.8,  rng: 62,  col: '#6fa8ff', taunt: 1 },
  breaker: { name: 'Breaker',    role: 'Close range smash',  fl: ['life', 'ward'],  hp: 150, atk: 21, spd: 0.72, rng: 84,  col: '#ff9d4a', splash: 46 },
  pyro:    { name: 'Pyromancer', role: 'Burning blasts',     fl: ['fury', 'life'],  hp: 64,  atk: 13, spd: 0.62, rng: 200, col: '#ff5a4a', splash: 40, burn: 0.35 },
  cleric:  { name: 'Cleric',     role: 'Healer',             fl: ['swift', 'life'], hp: 78,  atk: 8,  spd: 0.7,  rng: 190, col: '#ffd97a', heal: 1.5 },
  frost:   { name: 'Frost Mage', role: 'Slows monsters',     fl: ['swift', 'ward'], hp: 66,  atk: 9,  spd: 0.85, rng: 200, col: '#7be0ff', slow: 0.35 },
};

const BOND = {
  fury:  { name: 'Fury',  col: '#ff5a4a', key: 'dmg',   v: [0.14, 0.34], text: v => `All heroes deal +${v}% damage` },
  iron:  { name: 'Iron',  col: '#9aa8c9', key: 'hp',    v: [0.16, 0.4],  text: v => `All heroes have +${v}% health` },
  ward:  { name: 'Ward',  col: '#5b8dff', key: 'armor', v: [0.1, 0.22],  text: v => `All heroes take ${v}% less damage` },
  life:  { name: 'Life',  col: '#5fd38a', key: 'regen', v: [0.012, 0.03],text: v => `All heroes heal ${v}% health a second` },
  swift: { name: 'Swift', col: '#ffd34d', key: 'aspd',  v: [0.12, 0.28], text: v => `All heroes act ${v}% faster` },
};
const BOND_AT = [2, 4];

// form: star 1 (base), star 2 (pick one of two), star 3 (continues the path),
// fusion (two star 2 heroes of different classes), legend (three wild runes).
const FORMS = {};
const form = (id, o) => { FORMS[id] = { id, ...o }; };
const M2 = 2.35, M3 = 6.2, MF = 5.5, MC = 7.5;
for (const f of FAMS) form(f, { fam: f, star: 1, mul: 1, name: FAM[f].name, desc: FAM[f].role + '.' });

const branch = (f, a, b) => [a, b].forEach((x, i) => {
  const k = f + (i ? 'B' : 'A');
  form(k + '2', { fam: f, star: 2, mul: M2, next: k + '3', ...x[0] });
  form(k + '3', { fam: f, star: 3, mul: M3, ...x[1] });
});
branch('archer',
  [{ name: 'Volley Archer', desc: 'Fires 3 arrows at once.', shots: 3, atkMul: 0.5 },
   { name: 'Arrow Storm', desc: 'Fires 5 arrows at once.', shots: 5, atkMul: 0.42 }],
  [{ name: 'Sharpshooter', desc: 'One heavy arrow that pierces 2 monsters behind.', pierce: 2, atkMul: 1.25, spdMul: 0.85, rngMul: 1.15, crit: 0.15 },
   { name: 'Deadeye', desc: 'Pierces 4 monsters and finishes any monster under 15% health.', pierce: 4, atkMul: 1.3, spdMul: 0.85, rngMul: 1.2, crit: 0.25, execute: 0.15 }]);
branch('guard',
  [{ name: 'Bulwark', desc: 'Pulls in nearby monsters and takes 20% less damage.', taunt: 2, armor: 0.2, hpMul: 1.2 },
   { name: 'Living Fortress', desc: 'Pulls in monsters, takes 30% less damage and shields every hero at the start of a wave.', taunt: 3, armor: 0.3, hpMul: 1.3, shieldAll: 0.2 }],
  [{ name: 'Blade Dancer', desc: 'Spins and hits every monster around.', splash: 70, atkMul: 1.7, rngMul: 1.15 },
   { name: 'Cyclone Knight', desc: 'A wide spin that can stun.', splash: 95, atkMul: 1.9, rngMul: 1.35, stun: 0.22 }]);
branch('breaker',
  [{ name: 'Crusher', desc: 'Bigger smash, bigger splash.', splash: 64, atkMul: 1.25 },
   { name: 'Earthshaker', desc: 'Huge smash that knocks monsters back.', splash: 88, atkMul: 1.35, knock: 26 }],
  [{ name: 'Spike Brute', desc: 'Hurts whatever hits it.', thorns: 0.6, hpMul: 1.45, taunt: 1 },
   { name: 'Spike Tyrant', desc: 'Returns most damage and drains health when it hits.', thorns: 1.1, hpMul: 1.55, taunt: 2, leech: 0.2 }]);
branch('pyro',
  [{ name: 'Hexfire Witch', desc: 'Cursed flames. Monsters hit take 20% more damage.', vuln: 0.2, splash: 50 },
   { name: 'Hexstorm Witch', desc: 'Flames jump to 3 more monsters, who all take 30% more damage.', vuln: 0.3, splash: 50, chain: 3 }],
  [{ name: 'Burnblade', desc: 'Much stronger burn.', burn: 0.8, splash: 48 },
   { name: 'Infernal', desc: 'Fierce burn over a wide area.', burn: 1.2, splash: 72, atkMul: 1.1 }]);
branch('cleric',
  [{ name: 'Lightkeeper', desc: 'Strong heals. Extra healing becomes a shield.', heal: 2.1, over: 0.3 },
   { name: 'High Priest', desc: 'Heals 3 heroes at once. Extra healing becomes a shield.', heal: 1.8, over: 0.45, healN: 3 }],
  [{ name: 'Bard', desc: 'Every hero acts 18% faster.', auraSpd: 0.18, heal: 0.9 },
   { name: 'War Bard', desc: 'Every hero acts 38% faster.', auraSpd: 0.38, heal: 0.9 }]);
branch('frost',
  [{ name: 'Snowcaller', desc: 'Slows a whole group.', slow: 0.42, splash: 62 },
   { name: 'Blizzard Sage', desc: 'Slows a wide area and hits hard.', slow: 0.55, splash: 95, atkMul: 1.35 }],
  [{ name: 'Ice Lancer', desc: 'Has a 25% chance to freeze solid.', freeze: 0.25, atkMul: 1.35 },
   { name: 'Zero Lancer', desc: 'Often freezes. Hits on frozen monsters deal double damage.', freeze: 0.42, atkMul: 1.5, shatter: 1 }]);

// Fusion classes: what you get from combining two star 2 heroes.
const FUSE = {};
const fuse = (a, b, name, base, desc, x) => {
  const id = `${a}_${b}`;
  form(id, { fam: a, fam2: b, star: 4, mul: MF, name, desc, base, ...x });
  FUSE[a + '+' + b] = FUSE[b + '+' + a] = id;
};
fuse('archer','guard','Siege Knight',{hp:220,atk:11,spd:1,rng:215},'A tank that fires 3 bolts.',{taunt:2,shots:3,atkMul:.55,armor:.1});
fuse('archer','breaker','Bombardier',{hp:95,atk:17,spd:.85,rng:235},'Launches exploding shells.',{shots:2,splash:52,atkMul:.75});
fuse('archer','pyro','Flame Ranger',{hp:70,atk:13,spd:1.05,rng:235},'3 arrows that set monsters on fire.',{shots:3,atkMul:.55,burn:.5});
fuse('archer','cleric','Dawn Archer',{hp:78,atk:14,spd:1.1,rng:235},'3 arrows, and every hero acts 20% faster.',{shots:3,atkMul:.5,auraSpd:.2});
fuse('archer','frost','Frost Ranger',{hp:70,atk:14,spd:1,rng:240},'Piercing arrows that slow and may freeze.',{pierce:3,slow:.4,freeze:.12});
fuse('guard','breaker','Juggernaut',{hp:270,atk:17,spd:.75,rng:80},'A tank that smashes and hits back.',{taunt:2,splash:62,thorns:.5});
fuse('guard','pyro','Magma Knight',{hp:235,atk:13,spd:.8,rng:95},'A tank that burns everything around it.',{taunt:2,splash:80,burn:.6,armor:.1});
fuse('guard','cleric','Paladin',{hp:250,atk:9,spd:.8,rng:180},'A tank that heals 2 heroes at a time.',{taunt:2,heal:1.7,healN:2});
fuse('guard','frost','Glacier Knight',{hp:245,atk:11,spd:.8,rng:85},'A tank that chills whole groups.',{taunt:2,splash:80,slow:.45,freeze:.1});
fuse('breaker','pyro','Meteor Smith',{hp:120,atk:23,spd:.55,rng:195},'Throws molten rock. Monsters hit take 30% more damage.',{splash:78,vuln:.3});
fuse('breaker','cleric','Battle Monk',{hp:175,atk:22,spd:.8,rng:88},'Smashes, then takes back the health.',{splash:62,leech:.3,auraSpd:.1});
fuse('breaker','frost','Avalanche',{hp:160,atk:21,spd:.75,rng:88},'An ice smash that often freezes.',{splash:66,freeze:.3,shatter:1});
fuse('pyro','cleric','Phoenix Priest',{hp:82,atk:14,spd:.72,rng:210},'Fire jumps between monsters while its warmth heals the team.',{chain:4,burn:.3,heal:1,both:1});
fuse('pyro','frost','Twin Sage',{hp:78,atk:16,spd:.7,rng:210},'Burns, slows and shatters frozen monsters.',{splash:62,burn:.5,slow:.35,freeze:.12,shatter:1});
fuse('cleric','frost','Moon Oracle',{hp:88,atk:12,spd:.8,rng:210},'Speeds up the team and chills a crowd.',{auraSpd:.25,splash:70,slow:.4,heal:1,both:1});

form('sunEmpress', { star: 5, mul: MC, name: 'Sun Empress', fl: ['iron','fury'], base:{hp:180,atk:22,spd:.9,rng:210}, desc:'Drops sun after sun. Burns everything.', splash:80, burn:.5, legend:1 });
form('dawnSaint',  { star: 5, mul: MC, name: 'Saint of Dawn', fl: ['swift','life'], base:{hp:190,atk:13,spd:.9,rng:240}, desc:'Heals 3 heroes at a time. The whole team deals 25% more damage.', heal:1.6, healN:3, both:1, auraDmg:.25, legend:1 });
form('swordLord',  { star: 5, mul: MC, name: 'Dragon Duelist', fl: ['ward','iron'], base:{hp:300,atk:26,spd:1,rng:92}, desc:'Owns the front row. Heavy cuts that finish weak monsters.', taunt:2, splash:70, execute:.18, leech:.12, legend:1 });
const LEGENDS = ['sunEmpress', 'dawnSaint', 'swordLord'];

// One random trait per hero. Merging a hero passes its traits on (up to 3).
const TRAITS = {
  bold:   { name: 'Bold',     desc: '+20% damage', m: { dmg: .2 } },
  hearty: { name: 'Hearty',   desc: '+25% health', m: { hp: .25 } },
  brisk:  { name: 'Brisk',    desc: '+16% speed', m: { aspd: .16 } },
  sharp:  { name: 'Sharp',    desc: '+15% critical chance', m: { crit: .15 } },
  thick:  { name: 'Tough',    desc: 'Takes 12% less damage', m: { armor: .12 } },
  drain:  { name: 'Drain',    desc: 'Heals for 10% of damage dealt', m: { leech: .1 } },
  slayer: { name: 'Slayer',   desc: '+30% damage to bosses and elites', m: { boss: .3 } },
  prickly:{ name: 'Prickly',  desc: 'Returns 25% of damage taken', m: { thorns: .25 } },
  lucky:  { name: 'Lucky',    desc: '15% chance of an extra coin on a kill', m: { coin: .15 } },
  early:  { name: 'Ready',    desc: 'Starts each wave with a 25% shield', m: { shield: .25 } },
  far:    { name: 'Far sight',desc: '+18% range', m: { rng: .18 } },
  stagger:{ name: 'Stagger',  desc: '8% chance to stun', m: { stun: .08 } },
  mentor: { name: 'Mentor',   desc: 'Counts double when merged into another hero', m: { feed: 1 } },
  fresh:  { name: 'Mending',  desc: 'Heals 1.5% health a second', m: { regen: .015 } },
  stubborn:{name: 'Stubborn', desc: 'Survives one knockout each wave', m: { revive: 1 } },
};

// Your own hunter fights beside the heroes and picks a skill every second level.
// Mods starting with h_ change the hunter, s_ the shades, the rest help everyone.
const SKILLS = {
  edge:   { name: 'Keen Edge',   max: 3, desc: 'You deal +45% damage.', m: { h_dmg: .45 } },
  step:   { name: 'Quick Step',  max: 3, desc: 'You strike 30% faster.', m: { h_spd: .3 } },
  vital:  { name: 'Weak Spot',   max: 3, desc: '+18% critical chance for you.', m: { h_crit: .18 } },
  cleave: { name: 'Wide Cut',    max: 3, desc: 'Your strikes hit a wider area.', m: { h_splash: 34 } },
  ember:  { name: 'Ember Blade', max: 2, desc: 'Your strikes set monsters on fire.', m: { h_burn: .55 } },
  cold:   { name: 'Cold Steel',  max: 2, desc: 'Your strikes slow monsters by 28%.', m: { h_slow: .28 } },
  final:  { name: 'Final Cut',   max: 2, desc: 'You finish monsters under 12% health. Bosses are immune.', m: { h_exec: .12 } },
  giant:  { name: 'Giant Slayer',max: 2, desc: 'You deal +50% damage to elites and bosses.', m: { h_boss: .5 } },
  over:   { name: 'Overload',    max: 3, desc: 'Overdrive hits 50% harder.', m: { u_dmg: .5 } },
  focus:  { name: 'Focus',       max: 2, desc: 'Overdrive charges 35% faster.', m: { u_rate: .35 } },
  wind:   { name: 'Second Wind', max: 2, desc: 'Overdrive heals every hero for 25% health.', m: { u_heal: .25 } },
  lead:   { name: 'Commander',   max: 3, desc: 'All heroes deal +12% damage.', m: { dmg: .12 } },
  rally:  { name: 'Rally',       max: 3, desc: 'All heroes have +15% health.', m: { hp: .15 } },
  pact:   { name: 'Shade Pact',  max: 3, desc: 'Shades have +40% damage and health.', m: { s_pow: .4 } },
  long:   { name: 'Long Shadow', max: 1, desc: 'Command 1 more shade.', m: { shades: 1 } },
  loot:   { name: 'Scavenger',   max: 2, desc: '+9 coins after each wave.', m: { waveCoin: 9 } },
};

// Relic mods are summed into one table that the engine reads.
const RELICS = {
  banner:  { r: 1, name: 'War Banner', desc: 'Heroes deal +12% damage.', m: { dmg: .12 } },
  bread:   { r: 1, name: 'Travel Rations', desc: 'Heroes have +15% health.', m: { hp: .15 } },
  boots:   { r: 1, name: 'Light Boots', desc: 'Heroes act 10% faster.', m: { aspd: .1 } },
  pin:     { r: 1, name: 'Rune Pin', desc: 'Hold 1 more rune.', m: { holds: 1 } },
  crank:   { r: 1, name: 'Oiled Crank', desc: '+1 nudge each wave.', m: { nudges: 1 } },
  token:   { r: 1, name: 'Free Token', desc: 'Your first spin each wave is free.', m: { free: 1 } },
  purse:   { r: 1, name: 'Guild Purse', desc: 'Every winning line pays 5 coins.', m: { lineCoin: 5 } },
  wage:    { r: 1, name: 'Hunter Wage', desc: '+14 coins after each wave.', m: { waveCoin: 14 } },
  quiver:  { r: 1, name: 'Deep Quiver', desc: 'Archers deal +45% damage.', m: { fam_archer: .45 } },
  crest:   { r: 1, name: 'Knight Crest', desc: 'Guardians deal +60% damage and have +25% health.', m: { fam_guard: .6, famhp_guard: .25 } },
  gauntlet:{ r: 1, name: 'Iron Gauntlet', desc: 'Breakers deal +45% damage.', m: { fam_breaker: .45 } },
  coal:    { r: 1, name: 'Living Coal', desc: 'Pyromancers deal +45% damage.', m: { fam_pyro: .45 } },
  chalice: { r: 1, name: 'Silver Chalice', desc: 'Healing is 45% stronger.', m: { heal: .45 } },
  icicle:  { r: 1, name: 'Black Icicle', desc: 'Frost Mages deal +45% damage and slow more.', m: { fam_frost: .45, slowMul: .25 } },
  sandbag: { r: 1, name: 'Sandbags', desc: 'The barrier gains 6 health, now and at most.', m: { wall: 6 }, now: { wall: 6 } },
  horn:    { r: 1, name: 'Call Horn', desc: 'The first line of each wave summons one extra hero.', m: { firstExtra: 1 } },
  whet:    { r: 1, name: 'Whetstone', desc: 'You deal +40% damage.', m: { h_dmg: .4 } },
  beacon:  { r: 2, name: 'Soul Beacon', desc: 'The free summon fills one spin sooner.', m: { gift: 1 } },
  star:    { r: 2, name: 'Falling Star', desc: 'Add 2 wild runes to your deck.', m: {}, add: { wild: 2 } },
  permit:  { r: 2, name: 'Guild Discount', desc: 'Spins cost 3 less.', m: { spinDisc: 3 } },
  bond:    { r: 2, name: 'War Bonds', desc: 'Interest can pay up to 15 more coins.', m: { interest: 15 } },
  mirror:  { r: 2, name: 'Twin Mirror', desc: '18% chance that a line summons a second hero.', m: { double: .18 } },
  tent:    { r: 2, name: 'Bigger Party', desc: 'Field 1 more hero.', m: { hands: 1 } },
  medal:   { r: 2, name: 'Veteran Medal', desc: '16% chance that a hero arrives at 2 stars.', m: { star2: .16 } },
  fang:    { r: 2, name: 'Cracked Fang', desc: '+18% critical chance. Criticals hit harder.', m: { crit: .18, critDmg: .4 } },
  drum:    { r: 2, name: 'Quake Drum', desc: 'Splash areas are 30% wider.', m: { splash: .3, dmg: .06 } },
  oil:     { r: 2, name: 'Dragon Oil', desc: 'Burns are 80% stronger.', m: { burn: .8 } },
  sigil:   { r: 2, name: 'Fusion Sigil', desc: 'Fusions deal +35% damage.', m: { fusion: .35 } },
  frontline:{r: 2, name: 'Front Line', desc: 'The front row has +40% health.', m: { frontHp: .4 } },
  tower:   { r: 2, name: 'High Ground', desc: 'The back row deals +25% damage.', m: { backDmg: .25 } },
  tar:     { r: 2, name: 'Tar Pit', desc: 'Monsters walk 14% slower.', m: { monSlow: .14 } },
  greed:   { r: 2, name: 'Greedy Idol', desc: '+4% damage for every 25 coins you hold, up to 40%.', m: { hoard: .04 } },
  comet:   { r: 2, name: 'Comet Dust', desc: '+5% damage for each wild rune in your deck.', m: { wildDmg: .05 } },
  feather: { r: 2, name: 'Phoenix Feather', desc: 'Each hero survives one knockout per wave.', m: { revive: 1 } },
  tome:    { r: 2, name: 'Old Tome', desc: 'Heroes arrive with 2 traits.', m: { traits: 1 } },
  solo:    { r: 2, name: 'Lone Path', desc: 'With 4 heroes or fewer on the field, they deal +55% damage and you deal +80%.', m: { solo: .55, h_solo: .8 } },
  lantern: { r: 2, name: 'Grave Lantern', desc: 'Command 1 more shade. Shades are 15% stronger.', m: { shades: 1, s_pow: .15 } },
  core:    { r: 2, name: 'Unstable Core', desc: 'Overdrive charges 40% faster and hits 25% harder.', m: { u_rate: .4, u_dmg: .25 } },
  seal:    { r: 3, name: 'Fifth Seal', desc: 'Every fifth spin each wave, all lines summon 2 star heroes.', m: { fifth: 1 } },
  charter: { r: 3, name: 'Guild Charter', desc: 'Field 1 more hero. All heroes act 12% faster.', m: { hands: 1, aspd: .12 } },
  crown:   { r: 3, name: 'Broken Crown', desc: 'Three lines in one spin also summon a legend.', m: { crown: 1 } },
  oath:    { r: 3, name: 'Shared Oath', desc: 'Bond bonuses are 60% stronger.', m: { bond: .6 } },
  heart:   { r: 3, name: 'Dragon Heart', desc: 'Heroes deal +30% damage and heal 1.5% a second.', m: { dmg: .3, regen: .015 } },
  throne:  { r: 3, name: 'Hollow Throne', desc: 'Command 2 more shades. They return twice as fast.', m: { shades: 2, s_back: 1 } },
  cursed:  { r: 3, name: 'Cursed Blade', desc: 'Heroes deal +60% damage. The barrier loses 5 health.', m: { dmg: .6, wall: -5 }, now: { wall: -5 } },
  debt:    { r: 3, name: 'Blood Contract', desc: 'Gain 160 coins now. No more interest.', m: { interest: -999 }, now: { coins: 160 } },
  // These change how the game works instead of adding to a number. They join the pool one run at a time, in this order.
  domino:  { r: 2, name: 'Domino Charm', desc: 'Monsters explode when they fall and hurt the ones around them.', m: { domino: .22 } },
  rails:   { r: 2, name: 'Crooked Rails', desc: 'Two more lines can win: the V and the upside down V.', m: { rails: 1 } },
  thunder: { r: 1, name: 'Thunder Lever', desc: 'Every spin in a fight strikes a monster with lightning.', m: { thunder: 1 } },
  spot:    { r: 1, name: 'Stage Light', desc: 'Each wave one place on the field is lit. The hero on it deals double damage.', m: { spot: 1 } },
  snow:    { r: 2, name: 'Snowball', desc: 'Every winning spin gives heroes +6% damage until the wave ends.', m: { snow: .06 } },
  tilt:    { r: 2, name: 'Tilt Switch', desc: 'Out of nudges? Buy more for 4 coins each.', m: { tilt: 4 } },
  fuse:    { r: 2, name: 'Spell Fuse', desc: 'Spells are 60% stronger.', m: { spell: .6 } },
  bell:    { r: 1, name: 'Merge Bell', desc: 'Every merge counts as 2 kills for your next Rush spin.', m: { bell: 2 } },
  hexed:   { r: 3, name: 'Cursed Crown', desc: 'Curses count as wild runes. Every wave starts with 1 curse.', m: { hexwild: 1, hexEach: 1 } },
  breath:  { r: 2, name: 'Last Breath', desc: 'When a hero falls, every monster is struck.', m: { breath: 4 } },
  quick:   { r: 2, name: 'Quick Lever', desc: 'Rush spins charge 35% faster.', m: { rush: .35 } },
  tooth:   { r: 1, name: 'Gold Tooth', desc: 'Monsters you finish with Overdrive drop 4 coins each.', m: { tooth: 4 } },
  corners: { r: 3, name: 'Four Corners', desc: 'Two more lines can win: the L on the left and the L on the right.', m: { corners: 1 } },
  blood:   { r: 2, name: 'Blood Lever', desc: 'Out of coins? A spin costs 2 barrier health instead.', m: { blood: 1 } },
  choir:   { r: 3, name: 'Echo Chamber', desc: 'Every spell is cast twice.', m: { choir: 1 } },
};
// Relics found by playing. A new hunter starts with the first three.
const NEWR = ['domino', 'rails', 'thunder', 'spot', 'snow', 'tilt', 'fuse', 'bell', 'hexed', 'breath', 'quick', 'tooth', 'corners', 'blood', 'choir'];

// Two relics that do something extra when you hold both.
const DUOS = [
  { id: 'wildfire', a: 'domino', b: 'oil', name: 'Wildfire', desc: 'Explosions also set monsters on fire.', m: { dominoBurn: 1 } },
  { id: 'engine', a: 'thunder', b: 'core', name: 'Storm Engine', desc: 'Lightning strikes 3 monsters, not 1.', m: { thunder: 2 } },
  { id: 'parade', a: 'lantern', b: 'throne', name: 'Night Parade', desc: 'Shades are 60% stronger.', m: { s_pow: .6 } },
  { id: 'golden', a: 'greed', b: 'purse', name: 'Golden Age', desc: 'Interest can pay up to 20 more coins.', m: { interest: 20 } },
  { id: 'steam', a: 'coal', b: 'icicle', name: 'Steam', desc: 'Heroes deal +25% damage.', m: { dmg: .25 } },
  { id: 'encore', a: 'mirror', b: 'horn', name: 'Encore', desc: '20% more chance that a line summons a second hero.', m: { double: .2 } },
  { id: 'phoenix', a: 'feather', b: 'breath', name: 'Ashes', desc: 'Last Breath strikes twice as hard.', m: { breath: 4 } },
  { id: 'duelist', a: 'fang', b: 'whet', name: 'Executioner', desc: 'You finish monsters under 15% health.', m: { h_exec: .15 } },
  { id: 'avalanche', a: 'snow', b: 'token', name: 'Downhill', desc: 'Every winning spin counts double for Snowball.', m: { snow: .06 } },
  { id: 'wizard', a: 'fuse', b: 'quick', name: 'Full Moon', desc: 'Rush spins charge 25% faster and spells are 40% stronger.', m: { rush: .25, spell: .4 } },
  { id: 'pilgrim', a: 'star', b: 'comet', name: 'Shooting Stars', desc: 'Heroes deal 4% more damage for each wild rune in your deck.', m: { wildDmg: .04 } },
  { id: 'fortress', a: 'crest', b: 'frontline', name: 'Living Wall', desc: 'The front row has +40% health.', m: { frontHp: .4 } },
];

// Marks sit on single runes. They pay when the rune is part of a winning line.
const MARKS = {
  gild:   { name: 'Gilded', desc: 'pays 10 coins', icon: 'coin', col: '#ffc83d', n: 3 },
  echo:   { name: 'Echo', desc: 'summons one more hero', icon: 'merge', col: '#7be8ff', n: 2 },
  star:   { name: 'Starlit', desc: 'makes the hero arrive with 2 stars', icon: 'star', col: '#fff1a8', n: 2 },
  spark:  { name: 'Charged', desc: 'fills a quarter of Overdrive, and strikes 2 monsters in a fight', icon: 'bolt', col: '#c79bff', n: 3 },
  mend:   { name: 'Mending', desc: 'repairs 1 barrier health', icon: 'heart', col: '#ff8a9a', n: 3 },
  clover: { name: 'Lucky', desc: 'makes your next spin free', icon: 'redo', col: '#8fe08a', n: 2 },
  anchor: { name: 'Anchored', desc: 'stays on the reels until it wins', icon: 'lock', col: '#b4c2ff', n: 3, stay: 1 },
};

// Every merge rolls for luck. The chance grows a little each time nothing special happens.
const LUCK = { great: .2, perfect: .09, wonder: .03, pity: .04 };
// Powers are rolled at random: at 3 stars, on a fusion, at every second level and on a Wonder merge.
const POWERS = {
  storm:  { name: 'Stormtouched', desc: 'Hits can call lightning on another monster.', col: '#c79bff', m: { zap: .25 } },
  blast:  { name: 'Explosive', desc: 'Hits also hurt everything close by.', col: '#ff9d4a', m: { splash: 48 } },
  frozen: { name: 'Frostbound', desc: 'Hits slow monsters and sometimes freeze them.', col: '#7be0ff', m: { slow: .3, freeze: .1 } },
  blaze:  { name: 'Blazing', desc: 'Hits set monsters on fire.', col: '#ff6a4a', m: { burn: .5 } },
  titan:  { name: 'Colossal', desc: 'Grows in size. +70% health and +30% damage.', col: '#ffc83d', m: { hp: .7, dmg: .3 } },
  vampire:{ name: 'Hungry', desc: 'Heals for 18% of the damage it deals.', col: '#ff5a7d', m: { leech: .18 } },
  gale:   { name: 'Windborne', desc: 'Acts 40% faster.', col: '#8fe08a', m: { aspd: .4 } },
  midas:  { name: 'Golden Touch', desc: 'Every second kill drops 2 more coins.', col: '#ffe27a', m: { midas: .5 } },
  bastion:{ name: 'Bastion', desc: 'Starts each wave with a 50% shield and hits back.', col: '#6fa8ff', m: { shield: .5, thorns: .35 } },
  reaper: { name: 'Reaper', desc: 'Finishes monsters under 14% health.', col: '#b4bde6', m: { execute: .14 } },
  double: { name: 'Twinned', desc: 'Often strikes twice.', col: '#ff8ab8', m: { again: .4 } },
  leader: { name: 'Inspiring', desc: 'Every hero acts 12% faster.', col: '#fff1a8', m: { aura: .12 } },
};

// Omens: one is picked before the first wave and bends the rules for the whole run.
const OMENS = {
  twins:  { name: 'Twins', desc: 'Every line summons 2 heroes. Field 1 fewer.', m: { double: 1, hands: -1 } },
  lone:   { name: 'Lone Wolf', desc: 'You deal +150% damage. Field 1 fewer hero.', m: { h_dmg: 1.5, hands: -1 } },
  school: { name: 'Three Schools', desc: 'Your deck keeps only its 3 biggest classes. Heroes deal 15% less damage.', m: { dmg: -.15 }, now: { school: 3 } },
  glass:  { name: 'Glass Hearts', desc: 'Heroes deal +55% damage and have 35% less health.', m: { dmg: .55, hp: -.35 } },
  storm:  { name: 'Storm Season', desc: 'Spells are twice as strong. Heroes deal 15% less damage.', m: { spell: 1, dmg: -.15 } },
  vault:  { name: 'Open Vault', desc: 'Start with 130 more coins. No interest.', m: { interest: -999 }, now: { coins: 130 } },
  loan:   { name: "The Old King's Loan", desc: 'Start with a legend. The barrier loses 7 health.', m: { wall: -7 }, now: { legend: 1 } },
  cursed: { name: 'Cursed Luck', desc: 'Start with 3 more wild runes. Every wave starts with 1 curse.', m: { hexEach: 1 }, now: { wild: 3 } },
  parade: { name: 'Night Shift', desc: 'Start with a Fallen Knight as a shade, and command 1 more. Heroes have 15% less health.', m: { shades: 1, hp: -.15 }, now: { shade: 'knight' } },
  gilded: { name: 'Gold Fever', desc: 'Start with 6 gilded runes. Monsters have 12% more health.', m: { monHp: .12 }, now: { marks: { gild: 6 } } },
  echoes: { name: 'Hall of Echoes', desc: 'Start with 3 echo runes and 2 starlit runes. The barrier loses 4 health.', m: { wall: -4 }, now: { marks: { echo: 3, star: 2 } } },
  loose:  { name: 'Loose Lever', desc: '4 more nudges each wave. You cannot hold runes.', m: { nudges: 4, holds: -9 } },
  hunter: { name: 'Early Find', desc: 'Start with a rare relic. Monsters have 15% more health.', m: { monHp: .15 }, now: { relic: 2 } },
  rush:   { name: 'Rush Hour', desc: 'Rush spins charge 60% faster. Monsters are 20% faster too.', m: { rush: .6, monSlow: -.2 } },
};

// Twists: something different about a wave, shown before it starts.
const TWISTS = {
  swarm:    { name: 'Swarm', desc: 'Twice as many monsters, each about half as tough.', icon: 'skull', w: 3 },
  giants:   { name: 'Giants', desc: 'Half as many monsters, each twice as tough.', icon: 'up', w: 2 },
  stampede: { name: 'Stampede', desc: 'Monsters are 35% faster, with less health.', icon: 'bolt', w: 2 },
  shields:  { name: 'Shielded', desc: 'Every monster has a shield. A spell breaks all of them.', icon: 'lock', w: 2 },
  unstable: { name: 'Unstable', desc: 'Monsters explode when they fall and hurt the ones around them.', icon: 'flame', w: 2.5 },
  gold:     { name: 'Golden Imp', desc: 'Catch it before it slips away. It drops 45 coins and a Rush spin.', icon: 'coin', w: 2.5 },
  lucky:    { name: 'Lucky Hour', desc: 'Every line pays 12 coins this wave.', icon: 'gem', w: 2 },
  fog:      { name: 'Fog', desc: 'Heroes see less far. Every kill counts double for Rush.', icon: 'help', w: 1.5 },
};

// What a winning line does during a fight, on top of summoning.
const SPELLS = {
  archer:  { name: 'Volley', desc: '9 arrows hit monsters at random.' },
  guard:   { name: 'Shield Wall', desc: 'Shields every hero.' },
  breaker: { name: 'Quake', desc: 'Hits every monster and throws it back.' },
  pyro:    { name: 'Firestorm', desc: 'Sets every monster on fire.' },
  cleric:  { name: 'Blessing', desc: 'Heals every hero, wakes a fallen one and repairs 1 barrier health.' },
  frost:   { name: 'Deep Freeze', desc: 'Freezes every monster.' },
  coin:    { name: 'Gold Rain', desc: 'Every monster on the field drops 2 coins.' },
  legend:  { name: 'Starfall', desc: 'A heavy hit on everything.' },
};

// Depths: for hunters who find Raid easy. Each one keeps the rules of all the ones above it, and adds 10% monster health of its own.
const DEPTHS = [
  { desc: 'Monsters have 15% more health.', m: { monHp: .15 } },
  { desc: 'Spins cost 1 more.', m: { spinDisc: -1 } },
  { desc: 'The barrier loses 4 health.', m: { wall: -4 } },
  { desc: 'Every wave starts with 1 curse.', m: { hexEach: 1 } },
  { desc: 'Monsters are 10% faster.', m: { monSlow: -.1 } },
  { desc: 'Elites and bosses have 40% more health.', m: { bigHp: .4 } },
  { desc: 'Monsters hit 30% harder.', m: { monDmg: .3 } },
  { desc: 'Every normal wave has a twist.', m: { allTwist: 1 } },
  { desc: 'One fewer reward to choose from.', m: { choices: -1 } },
  { desc: 'Monsters have another 50% more health.', m: { monHp: .5 } },
];

const MONS = {
  slime:   { name: 'Slime', hp: 34, atk: 6, spd: 26, c: 1, w: 10, from: 1, desc: 'Weak, but always in a crowd.' },
  goblin:  { name: 'Goblin', hp: 62, atk: 9, spd: 21, c: 1.7, w: 8, from: 1, desc: 'Slow and steady.' },
  hound:   { name: 'Rift Hound', hp: 36, atk: 8, spd: 46, c: 1.5, w: 6, from: 2, run: 1, desc: 'Runs straight past your heroes. Only a tank can stop it.' },
  bigslime:{ name: 'Mother Slime', hp: 84, atk: 8, spd: 19, c: 2.6, w: 5, from: 4, split: 2, desc: 'Breaks into two slimes.' },
  spider:  { name: 'Venom Spider', hp: 48, atk: 11, spd: 22, c: 2.1, w: 5, from: 3, rng: 130, desc: 'Spits from a distance.' },
  beetle:  { name: 'Iron Beetle', hp: 92, atk: 9, spd: 20, c: 2.7, w: 5, from: 5, armor: .4, desc: 'Takes 40% less damage until it is slowed, burned or stunned.' },
  thief:   { name: 'Loot Imp', hp: 56, atk: 0, spd: 38, c: 1.9, w: 3, from: 4, thief: 14, desc: 'Ignores heroes and steals 14 coins.' },
  bat:     { name: 'Night Bat', hp: 50, atk: 10, spd: 33, c: 2.1, w: 5, from: 6, fly: 1, desc: 'Flies over the front row and bites the back.' },
  shaman:  { name: 'Bone Shaman', hp: 62, atk: 6, spd: 19, c: 2.5, w: 3, from: 6, healer: .06, desc: 'Heals monsters nearby.' },
  ogre:    { name: 'Ogre', hp: 260, atk: 21, spd: 13, c: 6, w: 3, from: 6, big: 1, dmg: 3, desc: 'Huge and angry. Costs 3 barrier health.' },
  drummer: { name: 'Orc Drummer', hp: 74, atk: 7, spd: 19, c: 2.9, w: 3, from: 8, haste: .3, desc: 'Monsters nearby move and hit faster.' },
  knight:  { name: 'Fallen Knight', hp: 118, atk: 19, spd: 27, c: 3.6, w: 4, from: 9, desc: 'Hits hard.' },
  slimeking:{ name: 'The Slime King', hp: 900, atk: 24, spd: 9, boss: 1, desc: 'Keeps splitting off new slimes.' },
  titan:   { name: 'The Drowned Titan', hp: 1000, atk: 28, spd: 9, boss: 1, desc: 'Its stomp stuns your front row.' },
  conductor:{name: 'The Last Conductor', hp: 1050, atk: 30, spd: 10, boss: 1, desc: 'Calls a dead train through a lane.' },
  queen:   { name: 'The Storm Queen', hp: 1000, atk: 30, spd: 9, boss: 1, armor: .2, desc: 'Raises a fresh shield again and again.' },
  dragon:  { name: 'The Eclipse Dragon', hp: 1250, atk: 34, spd: 9, boss: 1, desc: 'Puts curses on your reels and slows your heroes.' },
  king:    { name: 'The Hollow King', hp: 1300, atk: 36, spd: 9, boss: 1, desc: 'Raises the monsters you already beat.' },
};

const STAGES = [
  { id: 'city',   rank: 'E', name: 'Neon Street',    boss: 'slimeking', pow: 1,    rule: 'The weakest gate in the city. No surprises.', like: ['slime','goblin','hound'], pal: ['#141a3d','#2b3a78','#ffb84d','#ff4f7b','#5ff0ff'] },
  { id: 'harbour',rank: 'D', name: 'Sunken Harbour', boss: 'titan',     pow: 1.35, rule: 'High tide floods a lane for a few seconds. Everything in it moves slower.', like: ['bigslime','spider','goblin'], pal: ['#0c2438','#1b5a72','#8ff0d8','#ff8f5a','#58ffd0'] },
  { id: 'metro',  rank: 'C', name: 'Dead Metro',     boss: 'conductor', pow: 1.75, rule: 'A dead train runs down a marked lane and hits everyone in it.', like: ['hound','knight','ogre'], pal: ['#231628','#51304f','#ffc46b','#e8503f','#ff7de0'] },
  { id: 'spire',  rank: 'B', name: 'Storm Spire',    boss: 'queen',     pow: 2.25, rule: 'Lightning strikes the toughest monster and energises one hero.', like: ['beetle','bat','drummer'], pal: ['#1a2440','#41557f','#ffe66b','#7a8cff','#a6d8ff'] },
  { id: 'keep',   rank: 'A', name: 'Blood Moon Keep',boss: 'dragon',    pow: 3.0,  rule: 'Monsters that fall in the moonlit lane get back up once.', like: ['knight','shaman','bat'], pal: ['#2a0f24','#5e2140','#ff9b7a','#ff4a5a','#ff5a7d'] },
  { id: 'throne', rank: 'S', name: 'Hollow Throne',  boss: 'king',      pow: 3.3,  rule: 'Rifts tear open in a marked lane and more monsters step out.', like: ['knight','ogre','beetle'], pal: ['#0d0a22','#2e2260','#c9b6ff','#6a48e0','#b07bff'] },
];
const DIFFS = [
  { id: 'easy',   name: 'Scout',     waves: 10, hp: 1,    dmg: 1,    gems: 1 },
  { id: 'normal', name: 'Raid',      waves: 15, hp: 1.35, dmg: 1.15, gems: 1.6 },
  { id: 'hard',   name: 'Nightmare', waves: 20, hp: 1.62, dmg: 1.34, gems: 2.4 },
];

// Starting decks. Each one changes how a run is played.
const LOADS = [
  { id: 'rookie', name: 'Rookie Kit', desc: 'A bit of everything. Good for learning.', perk: 'Starts with 1 extra wild rune.', deck: { archer:4, guard:4, breaker:3, pyro:3, cleric:3, frost:3, wild:2, coin:1 }, m: {} },
  { id: 'ranger', name: 'Ranger Squad', desc: 'Archers and Guardians, done fast.', perk: 'Heroes with 1 star deal +30% damage.', deck: { archer:7, guard:5, breaker:2, pyro:3, cleric:2, frost:2, wild:1, coin:1 }, m: { star1: .3 }, need: { a: 'clear0', text: 'Clear Neon Street' } },
  { id: 'crush',  name: 'Wrecking Crew', desc: 'Breakers first, questions later.', perk: 'Hold 1 more rune. Breakers deal +60% damage.', deck: { archer:2, guard:4, breaker:7, pyro:2, cleric:3, frost:3, wild:1, coin:1 }, m: { holds: 1, fam_breaker: .6 }, need: { a: 'fuse5', text: 'Discover 5 different fusions' } },
  { id: 'cinder', name: 'Cinder Coven', desc: 'Everything is on fire.', perk: 'Burns are 50% stronger.', deck: { archer:3, guard:4, breaker:2, pyro:7, cleric:3, frost:2, wild:1, coin:1 }, m: { burn: .5 }, need: { a: 'clear1', text: 'Clear Sunken Harbour' } },
  { id: 'shade',  name: 'Shade Caller', desc: 'Let the fallen do the work.', perk: 'Starts with a Goblin shade. Command 1 more shade.', deck: { archer:3, guard:4, breaker:2, pyro:2, cleric:5, frost:5, wild:1, coin:2 }, m: { shades: 1 }, shade: 'goblin', need: { a: 'clear2', text: 'Clear Dead Metro' } },
  { id: 'fate',   name: 'Wild Fate', desc: 'For people who trust the runes.', perk: 'Starts with 4 wild runes. No holds, but 2 extra nudges.', deck: { archer:3, guard:3, breaker:3, pyro:3, cleric:3, frost:3, wild:4, coin:1 }, m: { holds: -9, nudges: 2 }, need: { a: 'five', text: 'Win 5 lines in one spin' } },
];

// Quests: small goals during a run. ev = engine event to count.
const ORDERS = [
  { id: 'lines2', text: 'Win 2 lines in one spin', ev: 'multi2', n: 1 },
  { id: 'lines3', text: 'Win 3 lines in one spin', ev: 'multi3', n: 1, hard: 1 },
  { id: 'fuse', text: 'Fuse two heroes', ev: 'fuse', n: 1, hard: 1 },
  { id: 'feed', text: 'Merge 5 heroes', ev: 'feed', n: 5 },
  { id: 'clean', text: 'Clear a wave with no barrier damage', ev: 'clean', n: 1 },
  { id: 'allup', text: 'Clear a wave with every hero standing', ev: 'allup', n: 1 },
  { id: 'save', text: 'End a wave with 120 coins', ev: 'save120', n: 1 },
  { id: 'kills', text: 'Defeat 40 monsters', ev: 'kill', n: 40 },
  { id: 'star2', text: 'Raise 2 heroes to 2 stars', ev: 'star2', n: 2 },
  { id: 'hold', text: 'Win 3 lines using held runes', ev: 'heldline', n: 3 },
  { id: 'nudge', text: 'Win a line with a nudge', ev: 'nudgeline', n: 1 },
  { id: 'wild', text: 'Win 3 lines that use a wild rune', ev: 'wildline', n: 3 },
  { id: 'midspin', text: 'Spin 4 times during a fight', ev: 'battlespin', n: 4 },
  { id: 'bond', text: 'Reach 4 heroes in one bond', ev: 'bond4', n: 1, hard: 1 },
  { id: 'hunt', text: 'Defeat 12 monsters yourself', ev: 'mykill', n: 12 },
  { id: 'ult', text: 'Use Overdrive 2 times', ev: 'ult', n: 2 },
  { id: 'cast', text: 'Cast 4 spells in fights', ev: 'cast', n: 4 },
];

// Permanent stats, bought with crystals.
const UPS = [
  { id: 'hdmg',  g: 'Strength', name: 'Blade training', desc: 'You deal +12% damage', max: 5, cost: [5, 10, 20, 34, 52], m: { h_dmg: .12 } },
  { id: 'dmg',   g: 'Strength', name: 'Team drills', desc: 'Heroes deal +5% damage', max: 6, cost: [6, 12, 20, 32, 48, 70], m: { dmg: .05 } },
  { id: 'ult',   g: 'Strength', name: 'Inner fire', desc: 'Overdrive charges 10% faster', max: 3, cost: [14, 28, 50], m: { u_rate: .1 } },
  { id: 'hp',    g: 'Vitality', name: 'Tough love', desc: 'Heroes have +6% health', max: 6, cost: [6, 12, 20, 32, 48, 70], m: { hp: .06 } },
  { id: 'wall',  g: 'Vitality', name: 'Stronger barrier', desc: '+4 barrier health', max: 4, cost: [8, 16, 30, 50], m: { wall: 4 } },
  { id: 'heal',  g: 'Vitality', name: 'Repair crew', desc: 'Repair 1 barrier health after each wave', max: 2, cost: [20, 48], m: { mend: 1 } },
  { id: 'spd',   g: 'Agility', name: 'Footwork', desc: 'Heroes act 3% faster', max: 5, cost: [10, 18, 30, 46, 66], m: { aspd: .03 } },
  { id: 'hands', g: 'Agility', name: 'Bigger party', desc: 'Field 1 more hero', max: 2, cost: [30, 90], m: { hands: 1 } },
  { id: 'hold',  g: 'Agility', name: 'Steady hand', desc: 'Hold 1 more rune', max: 1, cost: [36], m: { holds: 1 } },
  { id: 'nudge', g: 'Agility', name: 'Quick fingers', desc: '+1 nudge each wave', max: 2, cost: [24, 64], m: { nudges: 1 } },
  { id: 'trait', g: 'Sense', name: 'Talent scout', desc: '15% chance of a second trait', max: 3, cost: [16, 32, 56], m: { trait2: .15 } },
  { id: 'star',  g: 'Sense', name: 'Eye for power', desc: '4% chance that a hero arrives at 2 stars', max: 3, cost: [20, 40, 70], m: { star2: .04 } },
  { id: 'shade', g: 'Sense', name: 'Dark command', desc: 'Command 1 more shade', max: 1, cost: [70], m: { shades: 1 } },
  { id: 'pick',  g: 'Sense', name: 'Wider choice', desc: 'Choose from 4 rewards, not 3', max: 1, cost: [75], m: { choices: 1 } },
  { id: 'coins', g: 'Luck', name: 'Signing bonus', desc: '+12 starting coins', max: 4, cost: [8, 16, 30, 50], m: { startCoin: 12 } },
  { id: 'wave',  g: 'Luck', name: 'Guild salary', desc: '+4 coins after each wave', max: 3, cost: [12, 24, 44], m: { waveCoin: 4 } },
  { id: 'inter', g: 'Luck', name: 'Savings', desc: 'Interest can pay up to 5 more coins', max: 3, cost: [14, 28, 50], m: { interest: 5 } },
  { id: 'rer',   g: 'Luck', name: 'Second look', desc: '1 free reroll of rewards each run', max: 3, cost: [10, 22, 40], m: { rerolls: 1 } },
  { id: 'gift',  g: 'Luck', name: 'Good karma', desc: 'The free summon fills one spin sooner', max: 1, cost: [60], m: { gift: 1 } },
  { id: 'wild',  g: 'Luck', name: 'Born lucky', desc: 'Start with 1 more wild rune', max: 2, cost: [28, 80], m: { startWild: 1 } },
  { id: 'relic', g: 'Luck', name: 'Family heirloom', desc: 'Pick a relic at the start of a run', max: 1, cost: [60], m: { heirloom: 1 } },
];

const ACH = [
  { id: 'line1', name: 'Awakened', desc: 'Win your first line', s: 2 },
  { id: 'double', name: 'Two at once', desc: 'Win 2 lines in one spin', s: 3 },
  { id: 'feast', name: 'Triple summon', desc: 'Win 3 lines in one spin', s: 5 },
  { id: 'five', name: 'Broken machine', desc: 'Win 5 lines in one spin', s: 15 },
  { id: 'star2', name: 'Promotion', desc: 'Raise a hero to 2 stars', s: 3 },
  { id: 'star3', name: 'Elite squad', desc: 'Raise a hero to 3 stars', s: 6 },
  { id: 'fuse1', name: 'Dual class', desc: 'Fuse two heroes', s: 5 },
  { id: 'fuse5', name: 'Fusion scholar', desc: 'Discover 5 different fusions', s: 12 },
  { id: 'fuse15', name: 'Every combination', desc: 'Discover all 15 fusions', s: 40 },
  { id: 'legend', name: 'Out of legend', desc: 'Summon a legend', s: 10 },
  { id: 'legend3', name: 'Hall of legends', desc: 'Meet all 3 legends', s: 25 },
  { id: 'lv5', name: 'Over the limit', desc: 'Bring a hero to level 5', s: 12 },
  { id: 'shade1', name: 'On your feet', desc: 'Raise your first shade', s: 5 },
  { id: 'shadeboss', name: 'New management', desc: 'Raise a boss as a shade', s: 15 },
  { id: 'shades4', name: 'Army of one', desc: 'Command 4 shades at once', s: 20 },
  { id: 'hunter10', name: 'Not so weak', desc: 'Reach hunter level 10 in a run', s: 8 },
  { id: 'hunter20', name: 'One person raid', desc: 'Reach hunter level 20 in a run', s: 25 },
  { id: 'clear0', name: 'First gate', desc: 'Clear Neon Street', s: 8 },
  { id: 'clear1', name: 'Low tide', desc: 'Clear Sunken Harbour', s: 10 },
  { id: 'clear2', name: 'End of the line', desc: 'Clear Dead Metro', s: 12 },
  { id: 'clear3', name: 'Eye of the storm', desc: 'Clear Storm Spire', s: 15 },
  { id: 'clear4', name: 'Moonset', desc: 'Clear Blood Moon Keep', s: 20 },
  { id: 'clear5', name: 'Empty throne', desc: 'Clear Hollow Throne', s: 30 },
  { id: 'normal', name: 'Raid leader', desc: 'Clear any gate on Raid', s: 12 },
  { id: 'hard', name: 'Wide awake', desc: 'Clear any gate on Nightmare', s: 25 },
  { id: 'hardall', name: 'The strongest', desc: 'Clear every gate on Nightmare', s: 80 },
  { id: 'endless20', name: 'No way out', desc: 'Reach wave 20 in Endless', s: 15 },
  { id: 'endless40', name: 'No need for one', desc: 'Reach wave 40 in Endless', s: 40 },
  { id: 'clean5', name: 'Untouched', desc: 'Clear 5 waves in a row with no barrier damage', s: 8 },
  { id: 'close', name: 'One hit left', desc: 'Win a run with 3 barrier health or less', s: 10 },
  { id: 'rich', name: 'Guild treasurer', desc: 'Hold 300 coins', s: 8 },
  { id: 'bond4', name: 'Sworn together', desc: 'Reach 4 heroes in one bond', s: 6 },
  { id: 'small', name: 'Small party', desc: 'Win a run with 4 heroes or fewer on the field', s: 20 },
  { id: 'kill500', name: 'Crowd control', desc: 'Defeat 500 monsters', s: 10 },
  { id: 'kill5000', name: 'Extinction event', desc: 'Defeat 5,000 monsters', s: 40 },
  { id: 'daily', name: 'Daily habit', desc: 'Clear a daily gate', s: 10 },
  { id: 'orders20', name: 'Quest board', desc: 'Complete 20 quests', s: 12 },
  { id: 'hot6', name: 'Hot hand', desc: 'Win a line on 6 spins in a row', s: 10 },
  { id: 'pal1', name: 'Better together', desc: "Use a partner's power", s: 4 },
  { id: 'talk3', name: 'First name terms', desc: 'Hear all 3 talks of one partner', s: 20 },
  { id: 'talkall', name: 'Everybody on board', desc: 'Hear every talk of every partner', s: 60 },
  { id: 'endclose', name: 'The gate closes', desc: 'Close the last gate for good', s: 25 },
  { id: 'endname', name: 'A name', desc: 'Buy back one name', s: 25 },
  { id: 'wonder', name: 'One in a million', desc: 'Get a Wonder merge', s: 10 },
  { id: 'power3', name: 'Overloaded', desc: 'Give one hero 3 powers', s: 15 },
  { id: 'cast1', name: 'Real magic', desc: 'Win a line during a fight', s: 3 },
  { id: 'cast3', name: 'Everything at once', desc: 'Cast 3 spells with one spin', s: 10 },
  { id: 'chain', name: 'Chain reaction', desc: 'Defeat 10 monsters in one chain', s: 10 },
  { id: 'duo1', name: 'Perfect pair', desc: 'Hold two relics that work together', s: 8 },
  { id: 'depth1', name: 'First step down', desc: 'Clear Depth 1', s: 15 },
  { id: 'depth5', name: 'Pressure', desc: 'Clear Depth 5', s: 40 },
  { id: 'depth10', name: 'The bottom', desc: 'Clear Depth 10', s: 100 },
  { id: 'allloads', name: 'Master of all', desc: 'Win with all 6 starting decks', s: 50 },
];

const DAILY = [
  { id: 'swift', name: 'Stampede', desc: 'Monsters walk 25% faster. +25 coins to start.', m: { monSlow: -.25, startCoin: 25 } },
  { id: 'wild', name: 'Meteor night', desc: 'Start with 3 more wild runes. Monsters have 15% more health.', m: { startWild: 3, monHp: .15 } },
  { id: 'tiny', name: 'Small squad', desc: 'Field 1 fewer hero, but heroes deal +30% damage.', m: { hands: -1, dmg: .3 } },
  { id: 'frugal', name: 'Gate tax', desc: 'Spins cost 3 more. Every line pays 6 coins.', m: { spinDisc: -3, lineCoin: 6 } },
  { id: 'glass', name: 'Glass cannons', desc: 'Heroes deal +40% damage and have 30% less health.', m: { dmg: .4, hp: -.3 } },
  { id: 'solo', name: 'Solo night', desc: 'You deal +120% damage. Heroes deal 15% less.', m: { h_dmg: 1.2, dmg: -.15 } },
  { id: 'nudgy', name: 'Loose machine', desc: '+3 nudges, 1 fewer hold.', m: { nudges: 3, holds: -1 } },
];

// Daily quests, three a day. Each pays crystals.
const DQ = [
  { text: 'Win 25 lines', ev: 'line', n: 25, s: 6 }, { text: 'Defeat 120 monsters', ev: 'kill', n: 120, s: 6 }, { text: 'Clear 10 waves', ev: 'wave', n: 10, s: 6 },
  { text: 'Defeat 40 monsters yourself', ev: 'mykill', n: 40, s: 8 }, { text: 'Use Overdrive 5 times', ev: 'ult', n: 5, s: 8 }, { text: 'Raise 2 shades', ev: 'shade', n: 2, s: 8 },
  { text: 'Merge 15 heroes', ev: 'feed', n: 15, s: 6 }, { text: 'Fuse 2 pairs of heroes', ev: 'fuse', n: 2, s: 10 }, { text: 'Gain 12 hunter levels', ev: 'level', n: 12, s: 8 },
  { text: 'Cast 10 spells in fights', ev: 'cast', n: 10, s: 8 },
];

Object.assign(MM, { LUCK, POWERS, NEWR, DUOS, MARKS, OMENS, TWISTS, SPELLS, DEPTHS, DQ, FAMS, SYMS, RANKS, RANK_AT, RANK_COL, FAM, BOND, BOND_AT, FORMS, FUSE, LEGENDS, TRAITS, SKILLS, RELICS, MONS, STAGES, DIFFS, LOADS, ORDERS, UPS, ACH, DAILY });
})();
