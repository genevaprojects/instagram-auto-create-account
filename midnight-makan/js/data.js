// All game content lives here: dishes, ghosts, charms, stages, upgrades.
// Plain data only, so numbers can be tuned without touching the engine.
(() => {
const MM = globalThis.MM = globalThis.MM || {};

const FAMS = ['satay', 'roti', 'durian', 'laksa', 'teh', 'ais'];
const SYMS = [...FAMS, 'chilli', 'coin', 'smoke'];

// Each family carries two flavours. Fusions carry the flavours of both parents.
const FAM = {
  satay:  { name: 'Satay',     role: 'Long range archer', fl: ['spicy', 'smoky'],   hp: 62,  atk: 13, spd: 1.05, rng: 235, col: '#d9822b' },
  roti:   { name: 'Roti',      role: 'Front row tank',    fl: ['smoky', 'crunchy'], hp: 230, atk: 9,  spd: 0.8,  rng: 62,  col: '#e8bd6a', taunt: 1 },
  durian: { name: 'Durian',    role: 'Close range smash', fl: ['creamy', 'crunchy'],hp: 150, atk: 21, spd: 0.72, rng: 84,  col: '#93a83a', splash: 46 },
  laksa:  { name: 'Laksa',     role: 'Burning splash',    fl: ['spicy', 'creamy'],  hp: 64,  atk: 13, spd: 0.62, rng: 200, col: '#e4572e', splash: 40, burn: 0.35 },
  teh:    { name: 'Teh Tarik', role: 'Healer',            fl: ['sweet', 'creamy'],  hp: 78,  atk: 8,  spd: 0.7,  rng: 190, col: '#c98b5a', heal: 1.5 },
  ais:    { name: 'Ais Kacang',role: 'Slows ghosts',      fl: ['sweet', 'crunchy'], hp: 66,  atk: 9,  spd: 0.85, rng: 200, col: '#e35d8f', slow: 0.35 },
};

const FLAV = {
  spicy:   { name: 'Spicy',   col: '#e23d28', key: 'dmg',   v: [0.14, 0.34], text: v => `All dishes deal +${v}% damage` },
  smoky:   { name: 'Smoky',   col: '#8a6a55', key: 'hp',    v: [0.16, 0.4],  text: v => `All dishes have +${v}% health` },
  crunchy: { name: 'Crunchy', col: '#b98a1f', key: 'armor', v: [0.1, 0.22],  text: v => `All dishes take ${v}% less damage` },
  creamy:  { name: 'Creamy',  col: '#6f9a3c', key: 'regen', v: [0.012, 0.03],text: v => `All dishes heal ${v}% health a second` },
  sweet:   { name: 'Sweet',   col: '#d8447f', key: 'aspd',  v: [0.12, 0.28], text: v => `All dishes act ${v}% faster` },
};
const FLAV_AT = [2, 4];

// form: star 1 (base), star 2 (pick one of two), star 3 (continues the branch),
// fusion (two star 2 dishes from different families), chef (three chillies).
const FORMS = {};
const form = (id, o) => { FORMS[id] = { id, ...o }; };
const M2 = 2.35, M3 = 6.2, MF = 5.5, MC = 7.5;
for (const f of FAMS) form(f, { fam: f, star: 1, mul: 1, name: FAM[f].name, desc: FAM[f].role + '.' });

const branch = (f, a, b) => [a, b].forEach((x, i) => {
  const k = f + (i ? 'B' : 'A');
  form(k + '2', { fam: f, star: 2, mul: M2, next: k + '3', ...x[0] });
  form(k + '3', { fam: f, star: 3, mul: M3, ...x[1] });
});
branch('satay',
  [{ name: 'Satay Volley', desc: 'Throws 3 skewers at once.', shots: 3, atkMul: 0.5 },
   { name: 'Satay Storm', desc: 'Throws 5 skewers at once.', shots: 5, atkMul: 0.42 }],
  [{ name: 'Long Skewer', desc: 'One heavy skewer that pierces 2 ghosts behind.', pierce: 2, atkMul: 1.25, spdMul: 0.85, rngMul: 1.15, crit: 0.15 },
   { name: 'Grill Master', desc: 'Pierces 4 ghosts and finishes any ghost under 15% health.', pierce: 4, atkMul: 1.3, spdMul: 0.85, rngMul: 1.2, crit: 0.25, execute: 0.15 }]);
branch('roti',
  [{ name: 'Murtabak Wall', desc: 'Pulls in nearby ghosts and takes 20% less damage.', taunt: 2, armor: 0.2, hpMul: 1.2 },
   { name: 'Murtabak Fortress', desc: 'Pulls in ghosts, takes 30% less damage and shields every dish at the start of a wave.', taunt: 3, armor: 0.3, hpMul: 1.3, shieldAll: 0.2 }],
  [{ name: 'Canai Spinner', desc: 'Spins and hits every ghost around it.', splash: 70, atkMul: 1.7, rngMul: 1.15 },
   { name: 'Flying Canai', desc: 'A wide spin that can stun.', splash: 95, atkMul: 1.9, rngMul: 1.35, stun: 0.22 }]);
branch('durian',
  [{ name: 'Musang Smasher', desc: 'Bigger smash, bigger splash.', splash: 64, atkMul: 1.25 },
   { name: 'Musang King', desc: 'Huge smash that knocks ghosts back.', splash: 88, atkMul: 1.35, knock: 26 }],
  [{ name: 'Thorn Husk', desc: 'Hurts whatever bites it.', thorns: 0.6, hpMul: 1.45, taunt: 1 },
   { name: 'Thorn Emperor', desc: 'Returns most damage and drains health when it hits.', thorns: 1.1, hpMul: 1.55, taunt: 2, leech: 0.2 }]);
branch('laksa',
  [{ name: 'Asam Laksa', desc: 'Sour broth. Splashed ghosts take 20% more damage.', vuln: 0.2, splash: 50 },
   { name: 'Asam Tempest', desc: 'Broth jumps to 3 more ghosts, who all take 30% more damage.', vuln: 0.3, splash: 50, chain: 3 }],
  [{ name: 'Curry Laksa', desc: 'Much stronger burn.', burn: 0.8, splash: 48 },
   { name: 'Curry Inferno', desc: 'Fierce burn over a wide area.', burn: 1.2, splash: 72, atkMul: 1.1 }]);
branch('teh',
  [{ name: 'Teh Halia', desc: 'Ginger tea. Strong heals, extra healing becomes a shield.', heal: 2.1, over: 0.3 },
   { name: 'Halia Healer', desc: 'Heals 3 dishes at once. Extra healing becomes a shield.', heal: 1.8, over: 0.45, healN: 3 }],
  [{ name: 'Kopi O', desc: 'Every dish acts 18% faster.', auraSpd: 0.18, heal: 0.9 },
   { name: 'Kopi Turbo', desc: 'Every dish acts 38% faster.', auraSpd: 0.38, heal: 0.9 }]);
branch('ais',
  [{ name: 'Snowfall Ais', desc: 'Slows a whole group.', slow: 0.42, splash: 62 },
   { name: 'Blizzard Ais', desc: 'Slows a wide area and hits hard.', slow: 0.55, splash: 95, atkMul: 1.35 }],
  [{ name: 'Ice Ball', desc: 'Has a 25% chance to freeze solid.', freeze: 0.25, atkMul: 1.35 },
   { name: 'Deep Freeze', desc: 'Often freezes. Hits on frozen ghosts deal double damage.', freeze: 0.42, atkMul: 1.5, shatter: 1 }]);

// Fusion recipes: what you get from combining two star 2 dishes.
const FUSE = {};
const fuse = (a, b, name, base, desc, x) => {
  const id = `${a}_${b}`;
  form(id, { fam: a, fam2: b, star: 4, mul: MF, name, desc, base, ...x });
  FUSE[a + '+' + b] = FUSE[b + '+' + a] = id;
};
fuse('satay','roti','Satay Burger',{hp:220,atk:11,spd:1,rng:215},'A tank that throws 3 skewers.',{taunt:2,shots:3,atkMul:.55,armor:.1});
fuse('satay','durian','Spike Launcher',{hp:95,atk:17,spd:.85,rng:235},'Launches exploding spikes.',{shots:2,splash:52,atkMul:.75});
fuse('satay','laksa','Flame Skewers',{hp:70,atk:13,spd:1.05,rng:235},'3 skewers that set ghosts on fire.',{shots:3,atkMul:.55,burn:.5});
fuse('satay','teh','Kopitiam Archer',{hp:78,atk:14,spd:1.1,rng:235},'3 skewers, and every dish acts 20% faster.',{shots:3,atkMul:.5,auraSpd:.2});
fuse('satay','ais','Frost Skewers',{hp:70,atk:14,spd:1,rng:240},'Piercing skewers that slow and may freeze.',{pierce:3,slow:.4,freeze:.12});
fuse('roti','durian','Durian Pancake',{hp:270,atk:17,spd:.75,rng:80},'Spiky tank that smashes and bites back.',{taunt:2,splash:62,thorns:.5});
fuse('roti','laksa','Curry Dip',{hp:235,atk:13,spd:.8,rng:95},'Tank that burns everything around it.',{taunt:2,splash:80,burn:.6,armor:.1});
fuse('roti','teh','Breakfast Set',{hp:250,atk:9,spd:.8,rng:180},'The classic. A tank that heals 2 dishes at a time.',{taunt:2,heal:1.7,healN:2});
fuse('roti','ais','Potong Sandwich',{hp:245,atk:11,spd:.8,rng:85},'Tank that chills whole groups.',{taunt:2,splash:80,slow:.45,freeze:.1});
fuse('durian','laksa','Stink Bomb',{hp:120,atk:23,spd:.55,rng:195},'Lobs a stink so strong that ghosts take 30% more damage.',{splash:78,vuln:.3});
fuse('durian','teh','Durian Latte',{hp:175,atk:22,spd:.8,rng:88},'Smashes, then drinks back the health.',{splash:62,leech:.3,auraSpd:.1});
fuse('durian','ais','Durian Cendol',{hp:160,atk:21,spd:.75,rng:88},'Ice smash that often freezes.',{splash:66,freeze:.3,shatter:1});
fuse('laksa','teh','Boiling Kettle',{hp:82,atk:14,spd:.72,rng:210},'Steam jumps between ghosts while tea heals the team.',{chain:4,burn:.3,heal:1,both:1});
fuse('laksa','ais','Hot and Cold',{hp:78,atk:16,spd:.7,rng:210},'Burns, slows and shatters frozen ghosts.',{splash:62,burn:.5,slow:.35,freeze:.12,shatter:1});
fuse('teh','ais','Teh Ais',{hp:88,atk:12,spd:.8,rng:210},'Iced milk tea. Speeds up the team and chills a crowd.',{auraSpd:.25,splash:70,slow:.4,heal:1,both:1});

form('chefWok',  { star: 5, mul: MC, name: 'Wok Uncle', fl: ['smoky','spicy'], base:{hp:180,atk:22,spd:.9,rng:210}, desc:'Tosses flaming wok after wok. Burns everything.', splash:80, burn:.5, chef:1 });
form('chefNyonya',{ star: 5, mul: MC, name: 'Auntie Nyonya', fl: ['sweet','creamy'], base:{hp:190,atk:13,spd:.9,rng:240}, desc:'Heals 3 dishes at a time. The whole team deals 25% more damage.', heal:1.6, healN:3, both:1, auraDmg:.25, chef:1 });
form('chefBoss', { star: 5, mul: MC, name: 'Boss Cleaver', fl: ['crunchy','smoky'], base:{hp:300,atk:26,spd:1,rng:92}, desc:'Runs the front. Heavy chops that finish weak ghosts.', taunt:2, splash:70, execute:.18, leech:.12, chef:1 });
const CHEFS = ['chefWok', 'chefNyonya', 'chefBoss'];

// One random trait per dish. Feeding a dish passes its traits on (up to 3).
const TRAITS = {
  bold:   { name: 'Bold',     desc: '+20% damage', m: { dmg: .2 } },
  hearty: { name: 'Hearty',   desc: '+25% health', m: { hp: .25 } },
  brisk:  { name: 'Brisk',    desc: '+16% speed', m: { aspd: .16 } },
  sharp:  { name: 'Sharp',    desc: '+15% critical chance', m: { crit: .15 } },
  thick:  { name: 'Thick',    desc: 'Takes 12% less damage', m: { armor: .12 } },
  juicy:  { name: 'Juicy',    desc: 'Heals for 10% of damage dealt', m: { leech: .1 } },
  zesty:  { name: 'Zesty',    desc: '+30% damage to bosses and elites', m: { boss: .3 } },
  prickly:{ name: 'Prickly',  desc: 'Returns 25% of damage taken', m: { thorns: .25 } },
  lucky:  { name: 'Lucky',    desc: '15% chance of an extra coin on a kill', m: { coin: .15 } },
  early:  { name: 'Early bird',desc: 'Starts each wave with a 25% shield', m: { shield: .25 } },
  far:    { name: 'Long arm', desc: '+18% range', m: { rng: .18 } },
  numbing:{ name: 'Numbing',  desc: '8% chance to stun', m: { stun: .08 } },
  filling:{ name: 'Filling',  desc: 'Counts double when fed to another dish', m: { feed: 1 } },
  fresh:  { name: 'Fresh',    desc: 'Heals 1.5% health a second', m: { regen: .015 } },
  stubborn:{name: 'Stubborn', desc: 'Survives one knockout each wave', m: { revive: 1 } },
};

// Charm mods are summed into one table that the engine reads.
const CHARMS = {
  apron:   { r: 1, name: 'Oily Apron', desc: 'Dishes deal +12% damage.', m: { dmg: .12 } },
  stool:   { r: 1, name: 'Red Stool', desc: 'Dishes have +15% health.', m: { hp: .15 } },
  fan:     { r: 1, name: 'Table Fan', desc: 'Dishes act 10% faster.', m: { aspd: .1 } },
  clip:    { r: 1, name: 'Bulldog Clip', desc: 'Hold 1 more tile.', m: { holds: 1 } },
  elbow:   { r: 1, name: 'Elbow Grease', desc: '+1 nudge each wave.', m: { nudges: 1 } },
  token:   { r: 1, name: 'Free Token', desc: 'Your first spin each wave is free.', m: { free: 1 } },
  tipjar:  { r: 1, name: 'Tip Jar', desc: 'Every winning line pays 5 coins.', m: { lineCoin: 5 } },
  float:   { r: 1, name: 'Cash Float', desc: '+14 coins after each wave.', m: { waveCoin: 14 } },
  tongs:   { r: 1, name: 'Hot Tongs', desc: 'Satay deals +45% damage.', m: { fam_satay: .45 } },
  griddle: { r: 1, name: 'Seasoned Griddle', desc: 'Roti deals +60% damage and has +25% health.', m: { fam_roti: .6, famhp_roti: .25 } },
  cleaver: { r: 1, name: 'Fruit Cleaver', desc: 'Durian deals +45% damage.', m: { fam_durian: .45 } },
  ladle:   { r: 1, name: 'Deep Ladle', desc: 'Laksa deals +45% damage.', m: { fam_laksa: .45 } },
  mug:     { r: 1, name: 'Dented Mug', desc: 'Healing is 45% stronger.', m: { heal: .45 } },
  shaver:  { r: 1, name: 'Ice Shaver', desc: 'Ais Kacang deals +45% damage and slows more.', m: { fam_ais: .45, slowMul: .25 } },
  tarp:    { r: 1, name: 'Blue Tarp', desc: 'The stall gains 6 health, now and at most.', m: { stall: 6 }, now: { stall: 6 } },
  bell:    { r: 1, name: 'Service Bell', desc: 'The first line of each wave cooks one extra dish.', m: { firstExtra: 1 } },
  pot:     { r: 2, name: 'Pressure Pot', desc: 'The simmer pot fills one spin sooner.', m: { pot: 1 } },
  jar:     { r: 2, name: 'Chilli Jar', desc: 'Add 2 chillies to your pantry.', m: {}, add: { chilli: 2 } },
  calc:    { r: 2, name: 'Old Calculator', desc: 'Spins cost 3 less.', m: { spinDisc: 3 } },
  ledger:  { r: 2, name: 'Credit Book', desc: 'Interest can pay up to 15 more coins.', m: { interest: 15 } },
  mirror:  { r: 2, name: 'Shop Mirror', desc: '18% chance that a line cooks a second dish.', m: { double: .18 } },
  table:   { r: 2, name: 'Folding Table', desc: 'Field 1 more dish.', m: { hands: 1 } },
  lamp:    { r: 2, name: 'Heat Lamp', desc: '16% chance that a dish arrives at 2 stars.', m: { star2: .16 } },
  fork:    { r: 2, name: 'Bent Fork', desc: '+18% critical chance. Criticals hit harder.', m: { crit: .18, critDmg: .4 } },
  mortar:  { r: 2, name: 'Stone Mortar', desc: 'Splash areas are 30% wider.', m: { splash: .3, dmg: .06 } },
  gas:     { r: 2, name: 'Spare Gas Tank', desc: 'Burns are 80% stronger.', m: { burn: .8 } },
  recipe:  { r: 2, name: 'Family Recipe', desc: 'Fusions deal +35% damage.', m: { fusion: .35 } },
  frontline:{r: 2, name: 'Corner Plot', desc: 'The front row has +40% health.', m: { frontHp: .4 } },
  backdoor:{ r: 2, name: 'Back Kitchen', desc: 'The back row deals +25% damage.', m: { backDmg: .25 } },
  incense: { r: 2, name: 'Mosquito Coil', desc: 'Ghosts walk 14% slower.', m: { ghostSlow: .14 } },
  piggy:   { r: 2, name: 'Biscuit Tin', desc: '+4% damage for every 25 coins you hold, up to 40%.', m: { hoard: .04 } },
  scent:   { r: 2, name: 'Wild Scent', desc: '+5% damage for each chilli in your pantry.', m: { chilliDmg: .05 } },
  plaster: { r: 2, name: 'First Aid Tin', desc: 'Each dish survives one knockout per wave.', m: { revive: 1 } },
  spice:   { r: 2, name: 'Spice Rack', desc: 'Dishes arrive with 2 traits.', m: { traits: 1 } },
  solo:    { r: 2, name: 'Small Kitchen', desc: 'With 4 dishes or fewer on the field, they deal +55% damage.', m: { solo: .55 } },
  sign:    { r: 3, name: 'Neon Sign', desc: 'Every fifth spin each wave, all lines cook 2 star dishes.', m: { fifth: 1 } },
  permit:  { r: 3, name: 'Night Permit', desc: 'Field 1 more dish. All dishes act 12% faster.', m: { hands: 1, aspd: .12 } },
  goldwok: { r: 3, name: 'Golden Wok', desc: 'Three lines in one spin also cook a chef.', m: { goldwok: 1 } },
  taste:   { r: 3, name: 'Perfect Palate', desc: 'Flavour bonuses are 60% stronger.', m: { flav: .6 } },
  moonpie: { r: 3, name: 'Moon Pie', desc: 'Dishes deal +30% damage and heal 1.5% a second.', m: { dmg: .3, regen: .015 } },
  cursed:  { r: 3, name: 'Cracked Bowl', desc: 'Dishes deal +60% damage. The stall loses 5 health.', m: { dmg: .6, stall: -5 }, now: { stall: -5 } },
  debt:    { r: 3, name: 'Loan Slip', desc: 'Gain 160 coins now. No more interest.', m: { interest: -999 }, now: { coins: 160 } },
};

const GHOSTS = {
  wisp:    { name: 'Wisp', hp: 34, atk: 6, spd: 26, c: 1, w: 10, from: 1, desc: 'Weak, but always in a crowd.' },
  sheet:   { name: 'Laundry Ghost', hp: 62, atk: 9, spd: 21, c: 1.7, w: 8, from: 1, desc: 'Slow and steady.' },
  runner:  { name: 'Slipper Ghost', hp: 36, atk: 8, spd: 46, c: 1.5, w: 6, from: 2, desc: 'Fast. Kill it before it reaches the stall.' },
  jar:     { name: 'Jar Ghost', hp: 84, atk: 8, spd: 19, c: 2.6, w: 5, from: 4, split: 2, desc: 'Breaks into two wisps.' },
  spitter: { name: 'Durian Seed Ghost', hp: 48, atk: 11, spd: 22, c: 2.1, w: 5, from: 3, rng: 130, desc: 'Spits from a distance.' },
  brolly:  { name: 'Umbrella Ghost', hp: 92, atk: 9, spd: 20, c: 2.7, w: 5, from: 5, armor: .4, desc: 'Takes 40% less damage until it is slowed, burned or stunned.' },
  thief:   { name: 'Pickpocket', hp: 56, atk: 0, spd: 38, c: 1.9, w: 3, from: 4, thief: 14, desc: 'Ignores dishes and steals 14 coins from the till.' },
  moth:    { name: 'Lamp Moth', hp: 50, atk: 10, spd: 33, c: 2.1, w: 5, from: 6, fly: 1, desc: 'Flies over the front row and bites the back.' },
  candle:  { name: 'Candle Ghost', hp: 62, atk: 6, spd: 19, c: 2.5, w: 3, from: 6, healer: .06, desc: 'Heals ghosts nearby.' },
  belly:   { name: 'Big Belly', hp: 260, atk: 21, spd: 13, c: 6, w: 3, from: 6, big: 1, dmg: 3, desc: 'Huge and hungry. Costs 3 stall health.' },
  drummer: { name: 'Drummer', hp: 74, atk: 7, spd: 19, c: 2.9, w: 3, from: 8, haste: .3, desc: 'Ghosts nearby move and bite faster.' },
  mask:    { name: 'Mask Ghost', hp: 118, atk: 19, spd: 27, c: 3.6, w: 4, from: 9, desc: 'Bites hard.' },
  lantern: { name: 'Grandfather Lantern', hp: 900, atk: 24, spd: 9, boss: 1, desc: 'Lights new wisps all night long.' },
  drum:    { name: 'The Drowned Drum', hp: 1000, atk: 28, spd: 9, boss: 1, desc: 'Its beat stuns your front row.' },
  conductor:{name: 'The Night Conductor', hp: 1050, atk: 30, spd: 10, boss: 1, desc: 'Calls a ghost train through a lane.' },
  queen:   { name: 'Umbrella Queen', hp: 1000, atk: 30, spd: 9, boss: 1, armor: .2, desc: 'Opens a fresh shield again and again.' },
  moon:    { name: 'The Moon Eater', hp: 1250, atk: 34, spd: 9, boss: 1, desc: 'Fills your reels with smoke and slows your kitchen.' },
};

const STAGES = [
  { id: 'lane',  name: 'Lantern Lane',  boss: 'lantern',  pow: 1,    rule: 'A quiet street. No surprises.', like: ['wisp','sheet','runner'], pal: ['#0f4a52','#17646a','#f2b33d','#c8452f'] },
  { id: 'jetty', name: 'River Jetty',   boss: 'drum',     pow: 1.22, rule: 'High tide floods a lane for a few seconds. Everything in it moves slower.', like: ['jar','spitter','sheet'], pal: ['#124559','#1f6f86','#8fd3c8','#d96c3f'] },
  { id: 'rail',  name: 'Old Railway',   boss: 'conductor',pow: 1.48, rule: 'A ghost train runs down a marked lane and hits everyone in it.', like: ['runner','mask','belly'], pal: ['#4a2230','#6d3040','#f0a15a','#3f7f7a'] },
  { id: 'roof',  name: 'Thunder Rooftop',boss: 'queen',   pow: 1.8,  rule: 'Lightning strikes the toughest ghost and energises one dish.', like: ['brolly','moth','drummer'], pal: ['#22384a','#37586b','#e9d36a','#cf5148'] },
  { id: 'gate',  name: 'Moon Gate',     boss: 'moon',     pow: 2.15, rule: 'Ghosts knocked out in the moonlit lane get back up once.', like: ['mask','candle','moth'], pal: ['#2f2140','#4a3260','#f3e6b3','#e0567a'] },
];
const DIFFS = [
  { id: 'easy',   name: 'Supper',   waves: 10, hp: 1,    dmg: 1,    stamps: 1 },
  { id: 'normal', name: 'Late',     waves: 15, hp: 1.25, dmg: 1.12, stamps: 1.6 },
  { id: 'hard',   name: 'Midnight', waves: 20, hp: 1.42, dmg: 1.25, stamps: 2.4 },
];

// Starting stalls. Each one changes how a run is played.
const STALLS = [
  { id: 'corner', name: 'Corner Stall', desc: 'A bit of everything. Good for learning.', perk: 'Starts with 1 extra chilli.', pantry: { satay:4, roti:4, durian:3, laksa:3, teh:3, ais:3, chilli:2, coin:1 }, m: {} },
  { id: 'grill',  name: 'Charcoal Grill', desc: 'Satay and roti, done fast.', perk: 'Dishes with 1 star deal +30% damage.', pantry: { satay:7, roti:5, durian:2, laksa:3, teh:2, ais:2, chilli:1, coin:1 }, m: { star1: .3 }, need: { a: 'clear0', text: 'Clear Lantern Lane' } },
  { id: 'fruit',  name: 'Fruit Truck', desc: 'Durian first, questions later.', perk: 'Hold 1 more tile. Durian deals +40% damage.', pantry: { satay:2, roti:4, durian:7, laksa:2, teh:3, ais:3, chilli:1, coin:1 }, m: { holds: 1, fam_durian: .4 }, need: { a: 'fuse5', text: 'Cook 5 different fusions' } },
  { id: 'soup',   name: 'Soup Counter', desc: 'Everything is on fire.', perk: 'Burns are 50% stronger.', pantry: { satay:3, roti:4, durian:2, laksa:7, teh:3, ais:2, chilli:1, coin:1 }, m: { burn: .5 }, need: { a: 'clear1', text: 'Clear River Jetty' } },
  { id: 'drinks', name: 'Drinks Cart', desc: 'Iced, sweet and very profitable.', perk: 'Coin tiles pay double. Starts with 3 coin tiles.', pantry: { satay:3, roti:4, durian:2, laksa:2, teh:5, ais:5, chilli:1, coin:3 }, m: { coinMul: 1 }, need: { a: 'clear2', text: 'Clear Old Railway' } },
  { id: 'gamble', name: 'Lucky Draw', desc: 'For people who trust the reels.', perk: 'Starts with 4 chillies. No holds, but 2 extra nudges.', pantry: { satay:3, roti:3, durian:3, laksa:3, teh:3, ais:3, chilli:4, coin:1 }, m: { holds: -9, nudges: 2 }, need: { a: 'jackpot', text: 'Win 5 lines in one spin' } },
];

// Customer orders: small goals during a run. ev = engine event to count.
const ORDERS = [
  { id: 'lines2', text: 'Win 2 lines in one spin', ev: 'multi2', n: 1 },
  { id: 'lines3', text: 'Win 3 lines in one spin', ev: 'multi3', n: 1, hard: 1 },
  { id: 'fuse', text: 'Cook a fusion', ev: 'fuse', n: 1, hard: 1 },
  { id: 'feed', text: 'Feed 5 dishes', ev: 'feed', n: 5 },
  { id: 'clean', text: 'Clear a wave without losing stall health', ev: 'clean', n: 1 },
  { id: 'allup', text: 'Clear a wave with every dish still standing', ev: 'allup', n: 1 },
  { id: 'save', text: 'End a wave with 120 coins', ev: 'save120', n: 1 },
  { id: 'kills', text: 'Send off 40 ghosts', ev: 'kill', n: 40 },
  { id: 'star2', text: 'Raise 2 dishes to 2 stars', ev: 'star2', n: 2 },
  { id: 'hold', text: 'Win 3 lines using held tiles', ev: 'heldline', n: 3 },
  { id: 'nudge', text: 'Win a line with a nudge', ev: 'nudgeline', n: 1 },
  { id: 'wild', text: 'Win 3 lines that use a chilli', ev: 'wildline', n: 3 },
  { id: 'midspin', text: 'Spin 4 times while ghosts attack', ev: 'battlespin', n: 4 },
  { id: 'flav', text: 'Reach 4 dishes of one flavour', ev: 'flav4', n: 1, hard: 1 },
];

// Permanent upgrades, bought with loyalty stamps.
const UPS = [
  { id: 'coins', g: 'Till', name: 'Bigger float', desc: '+12 starting coins', max: 4, cost: [8, 16, 30, 50], m: { startCoin: 12 } },
  { id: 'inter', g: 'Till', name: 'Bank account', desc: 'Interest can pay up to 5 more coins', max: 3, cost: [14, 28, 50], m: { interest: 5 } },
  { id: 'wave',  g: 'Till', name: 'Regulars', desc: '+4 coins after each wave', max: 3, cost: [12, 24, 44], m: { waveCoin: 4 } },
  { id: 'rer',   g: 'Till', name: 'Second opinion', desc: '1 free reroll of rewards each run', max: 3, cost: [10, 22, 40], m: { rerolls: 1 } },
  { id: 'dmg',   g: 'Kitchen', name: 'Sharper knives', desc: '+5% damage', max: 6, cost: [6, 12, 20, 32, 48, 70], m: { dmg: .05 } },
  { id: 'hp',    g: 'Kitchen', name: 'Bigger portions', desc: '+6% health', max: 6, cost: [6, 12, 20, 32, 48, 70], m: { hp: .06 } },
  { id: 'spd',   g: 'Kitchen', name: 'Morning prep', desc: '+3% speed', max: 5, cost: [10, 18, 30, 46, 66], m: { aspd: .03 } },
  { id: 'hands', g: 'Kitchen', name: 'Extra pair of hands', desc: 'Field 1 more dish', max: 2, cost: [30, 90], m: { hands: 1 } },
  { id: 'trait', g: 'Kitchen', name: 'Better suppliers', desc: '15% chance of a second trait', max: 3, cost: [16, 32, 56], m: { trait2: .15 } },
  { id: 'hold',  g: 'Reels', name: 'Clothes peg', desc: 'Hold 1 more tile', max: 1, cost: [36], m: { holds: 1 } },
  { id: 'nudge', g: 'Reels', name: 'Loose lever', desc: '+1 nudge each wave', max: 2, cost: [24, 64], m: { nudges: 1 } },
  { id: 'pot',   g: 'Reels', name: 'Bigger flame', desc: 'The simmer pot fills one spin sooner', max: 1, cost: [60], m: { pot: 1 } },
  { id: 'chil',  g: 'Reels', name: 'Chilli plant', desc: 'Start with 1 more chilli', max: 2, cost: [28, 80], m: { startChilli: 1 } },
  { id: 'star',  g: 'Reels', name: 'Slow cooking', desc: '4% chance that a dish arrives at 2 stars', max: 3, cost: [20, 40, 70], m: { star2: .04 } },
  { id: 'stall', g: 'Stall', name: 'Sturdier frame', desc: '+4 stall health', max: 4, cost: [8, 16, 30, 50], m: { stall: 4 } },
  { id: 'heal',  g: 'Stall', name: 'Repair kit', desc: 'Repair 1 stall health after each wave', max: 2, cost: [20, 48], m: { mend: 1 } },
  { id: 'pick',  g: 'Stall', name: 'Longer menu', desc: 'Choose from 4 rewards, not 3', max: 1, cost: [75], m: { choices: 1 } },
  { id: 'charm', g: 'Stall', name: 'Family heirloom', desc: 'Pick a charm at the start of a run', max: 1, cost: [60], m: { heirloom: 1 } },
];

const ACH = [
  { id: 'line1', name: 'Order up', desc: 'Win your first line', s: 2 },
  { id: 'double', name: 'Two plates', desc: 'Win 2 lines in one spin', s: 3 },
  { id: 'feast', name: 'Feast', desc: 'Win 3 lines in one spin', s: 5 },
  { id: 'jackpot', name: 'Full house', desc: 'Win 5 lines in one spin', s: 15 },
  { id: 'star2', name: 'Promotion', desc: 'Raise a dish to 2 stars', s: 3 },
  { id: 'star3', name: 'Head of the table', desc: 'Raise a dish to 3 stars', s: 6 },
  { id: 'fuse1', name: 'New recipe', desc: 'Cook your first fusion', s: 5 },
  { id: 'fuse5', name: 'Cookbook author', desc: 'Cook 5 different fusions', s: 12 },
  { id: 'fuse15', name: 'Complete cookbook', desc: 'Cook all 15 fusions', s: 40 },
  { id: 'chef', name: 'Yes, chef', desc: 'Cook a chef', s: 10 },
  { id: 'chef3', name: 'Dream kitchen', desc: 'Meet all 3 chefs', s: 25 },
  { id: 'lv5', name: 'Extra large', desc: 'Bring a dish to level 5', s: 12 },
  { id: 'clear0', name: 'Lights on', desc: 'Clear Lantern Lane', s: 8 },
  { id: 'clear1', name: 'Low tide', desc: 'Clear River Jetty', s: 10 },
  { id: 'clear2', name: 'Last train', desc: 'Clear Old Railway', s: 12 },
  { id: 'clear3', name: 'Dry socks', desc: 'Clear Thunder Rooftop', s: 15 },
  { id: 'clear4', name: 'Moonlit supper', desc: 'Clear Moon Gate', s: 20 },
  { id: 'normal', name: 'Staying up late', desc: 'Clear any stage on Late', s: 12 },
  { id: 'hard', name: 'Past midnight', desc: 'Clear any stage on Midnight', s: 25 },
  { id: 'hardall', name: 'Dawn', desc: 'Clear every stage on Midnight', s: 80 },
  { id: 'endless20', name: 'No closing time', desc: 'Reach wave 20 in Endless', s: 15 },
  { id: 'endless40', name: 'What is sleep', desc: 'Reach wave 40 in Endless', s: 40 },
  { id: 'clean5', name: 'Spotless', desc: 'Clear 5 waves in a row without losing stall health', s: 8 },
  { id: 'close', name: 'That was close', desc: 'Win a run with 3 stall health or less', s: 10 },
  { id: 'rich', name: 'Fat till', desc: 'Hold 300 coins', s: 8 },
  { id: 'flav4', name: 'Theme night', desc: 'Reach 4 dishes of one flavour', s: 6 },
  { id: 'small', name: 'Skeleton crew', desc: 'Win a run with 4 dishes or fewer on the field', s: 20 },
  { id: 'kill500', name: 'Crowd control', desc: 'Send off 500 ghosts', s: 10 },
  { id: 'kill5000', name: 'Night watch', desc: 'Send off 5,000 ghosts', s: 40 },
  { id: 'daily', name: 'Special of the day', desc: 'Clear a daily challenge', s: 10 },
  { id: 'orders20', name: 'Regular customers', desc: 'Complete 20 orders', s: 12 },
  { id: 'allstalls', name: 'Franchise', desc: 'Win with all 6 stalls', s: 50 },
];

const DAILY = [
  { id: 'swift', name: 'Rush hour', desc: 'Ghosts walk 25% faster. +25 coins to start.', m: { ghostSlow: -.25, startCoin: 25 } },
  { id: 'chilli', name: 'Chilli festival', desc: 'Start with 3 more chillies. Ghosts have 15% more health.', m: { startChilli: 3, ghostHp: .15 } },
  { id: 'tiny', name: 'Tiny kitchen', desc: 'Field 1 fewer dish, but dishes deal +30% damage.', m: { hands: -1, dmg: .3 } },
  { id: 'frugal', name: 'Rent is due', desc: 'Spins cost 3 more. Every line pays 6 coins.', m: { spinDisc: -3, lineCoin: 6 } },
  { id: 'glass', name: 'Paper plates', desc: 'Dishes deal +40% damage and have 30% less health.', m: { dmg: .4, hp: -.3 } },
  { id: 'steady', name: 'Slow night', desc: 'Dishes have +40% health and act 15% slower.', m: { hp: .4, aspd: -.15 } },
  { id: 'nudgy', name: 'Wobbly machine', desc: '+3 nudges, 1 fewer hold.', m: { nudges: 3, holds: -1 } },
];

Object.assign(MM, { FAMS, SYMS, FAM, FLAV, FLAV_AT, FORMS, FUSE, CHEFS, TRAITS, CHARMS, GHOSTS, STAGES, DIFFS, STALLS, ORDERS, UPS, ACH, DAILY });
})();
