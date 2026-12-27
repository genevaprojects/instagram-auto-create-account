// All game content lives here: classes, enemies, relics, skills, campaigns, upgrades.
// Plain data only, so numbers can be tuned without touching the engine.
// Ids are older than the Three Kingdoms world and stay as they are so that saves keep working:
// a slime is a rebel now, the city is the Yellow Turban Hills, and wave is a step on the road.
(() => {
const MM = globalThis.MM = globalThis.MM || {};

const FAMS = ['archer', 'guard', 'breaker', 'pyro', 'cleric', 'frost'];
const SYMS = [...FAMS, 'wild', 'coin', 'curse'];
const RANKS = ['Recruit', 'Soldier', 'Captain', 'General', 'Warlord', 'Emperor'];
const RANK_AT = [0, 8, 24, 48, 78, 115];
const RANK_COL = ['#8d97b5', '#6fcf8a', '#4fb3ff', '#b98cff', '#ff7a6b', '#ffc83d'];

// Classes. The heroes themselves are in generals.js.
const FAM = {
  archer:  { name: 'Archer',     role: 'Shoots from far away',  hp: 62,  atk: 13, spd: 1.05, rng: 280, col: '#7fd069' },
  guard:   { name: 'Guardian',   role: 'Stands in front',       hp: 230, atk: 9,  spd: 0.8,  rng: 70,  col: '#6fa8ff', taunt: 1 },
  breaker: { name: 'Breaker',    role: 'Smashes groups',        hp: 150, atk: 21, spd: 0.72, rng: 98,  col: '#ff9d4a', splash: 46 },
  pyro:    { name: 'Fire Mage',  role: 'Burns groups',          hp: 64,  atk: 13, spd: 0.62, rng: 240, col: '#ff5a4a', splash: 40, burn: 0.35 },
  cleric:  { name: 'Healer',     role: 'Heals the team',        hp: 78,  atk: 8,  spd: 0.7,  rng: 225, col: '#ffd97a', heal: 1.5 },
  frost:   { name: 'Frost Mage', role: 'Slows enemies',        hp: 66,  atk: 9,  spd: 0.85, rng: 240, col: '#7be0ff', slow: 0.35 },
};

// You fight beside the heroes and pick a skill every second level.
// Mods starting with h_ change you, s_ the ghost soldiers, the rest help everyone.
const SKILLS = {
  edge:   { name: 'Keen Edge',   max: 3, desc: 'You deal +45% damage.', m: { h_dmg: .45 } },
  step:   { name: 'Quick Step',  max: 3, desc: 'You strike 30% faster.', m: { h_spd: .3 } },
  vital:  { name: 'Weak Spot',   max: 3, desc: '+18% critical chance for you.', m: { h_crit: .18 } },
  cleave: { name: 'Wide Cut',    max: 3, desc: 'Your strikes hit a wider area.', m: { h_splash: 34 } },
  ember:  { name: 'Ember Blade', max: 2, desc: 'Your strikes set enemies on fire.', m: { h_burn: .55 } },
  cold:   { name: 'Cold Steel',  max: 2, desc: 'Your strikes slow enemies by 28%.', m: { h_slow: .28 } },
  final:  { name: 'Final Cut',   max: 2, desc: 'You finish enemies under 12% health. Bosses are immune.', m: { h_exec: .12 } },
  giant:  { name: 'Giant Slayer',max: 2, desc: 'You deal +50% damage to elites and bosses.', m: { h_boss: .5 } },
  over:   { name: 'Louder',    max: 3, desc: 'War Cry hits 50% harder.', m: { u_dmg: .5 } },
  focus:  { name: 'Focus',       max: 2, desc: 'War Cry charges 35% faster.', m: { u_rate: .35 } },
  wind:   { name: 'Second Wind', max: 2, desc: 'War Cry heals every hero for 25% health.', m: { u_heal: .25 } },
  lead:   { name: 'Born Leader', max: 3, desc: 'All heroes deal +12% damage.', m: { dmg: .12 } },
  rally:  { name: 'Rally',       max: 3, desc: 'All heroes have +15% health.', m: { hp: .15 } },
  pact:   { name: 'Ghost Pact',  max: 3, desc: 'Ghost soldiers have +40% damage and health.', m: { s_pow: .4 } },
  long:   { name: 'Long Shadow', max: 1, desc: 'Command 1 more ghost soldier.', m: { shades: 1 } },
  loot:   { name: 'Scavenger',   max: 2, desc: '+9 coins after each fight.', m: { waveCoin: 9 } },
};

// Relic mods are summed into one table that the engine reads.
const RELICS = {
  banner:  { r: 1, name: 'War Banner', desc: 'Heroes deal +12% damage.', m: { dmg: .12 } },
  bread:   { r: 1, name: 'Travel Rations', desc: 'Heroes have +15% health.', m: { hp: .15 } },
  boots:   { r: 1, name: 'Light Boots', desc: 'Heroes act 10% faster.', m: { aspd: .1 } },
  pin:     { r: 1, name: 'Tile Pin', desc: 'Hold 1 more tile.', m: { holds: 1 } },
  crank:   { r: 1, name: 'Oiled Crank', desc: '+1 nudge each fight.', m: { nudges: 1 } },
  token:   { r: 1, name: 'Free Token', desc: 'Your first spin each fight is free.', m: { free: 1 } },
  purse:   { r: 1, name: 'Army Purse', desc: 'Every winning line pays 5 coins.', m: { lineCoin: 5 } },
  wage:    { r: 1, name: 'Back Pay', desc: '+14 coins after each fight.', m: { waveCoin: 14 } },
  quiver:  { r: 1, name: 'Deep Quiver', desc: 'Archers deal +45% damage.', m: { fam_archer: .45 } },
  crest:   { r: 1, name: 'Tiger Crest', desc: 'Guardians deal +60% damage and have +25% health.', m: { fam_guard: .6, famhp_guard: .25 } },
  gauntlet:{ r: 1, name: 'Iron Gauntlet', desc: 'Breakers deal +45% damage.', m: { fam_breaker: .45 } },
  coal:    { r: 1, name: 'Living Coal', desc: 'Fire Mages deal +45% damage.', m: { fam_pyro: .45 } },
  chalice: { r: 1, name: 'Silver Chalice', desc: 'Healing is 45% stronger.', m: { heal: .45 } },
  icicle:  { r: 1, name: 'Black Icicle', desc: 'Frost Mages deal +45% damage and slow more.', m: { fam_frost: .45, slowMul: .25 } },
  sandbag: { r: 1, name: 'Sandbags', desc: 'The wall gains 6 health, now and at most.', m: { wall: 6 }, now: { wall: 6 } },
  horn:    { r: 1, name: 'Call Horn', desc: 'The first line of each fight summons one extra hero.', m: { firstExtra: 1 } },
  whet:    { r: 1, name: 'Whetstone', desc: 'You deal +40% damage.', m: { h_dmg: .4 } },
  beacon:  { r: 2, name: 'Soul Beacon', desc: 'The free summon fills one spin sooner.', m: { gift: 1 } },
  star:    { r: 2, name: 'Falling Star', desc: 'Add 2 wild tiles to your reels.', m: {}, add: { wild: 2 } },
  permit:  { r: 2, name: 'Friend of the Merchants', desc: 'Spins cost 3 less.', m: { spinDisc: 3 } },
  bond:    { r: 2, name: 'War Bonds', desc: 'Interest can pay up to 15 more coins.', m: { interest: 15 } },
  mirror:  { r: 2, name: 'Twin Mirror', desc: '18% chance that a line summons a second hero.', m: { double: .18 } },
  tent:    { r: 2, name: 'Bigger Tent', desc: 'Field 1 more hero.', m: { hands: 1 } },
  medal:   { r: 2, name: 'Veteran Medal', desc: '16% chance that a hero arrives at 2 stars.', m: { star2: .16 } },
  fang:    { r: 2, name: 'Cracked Fang', desc: '+18% critical chance. Criticals hit harder.', m: { crit: .18, critDmg: .4 } },
  drum:    { r: 2, name: 'Quake Drum', desc: 'Splash areas are 30% wider.', m: { splash: .3, dmg: .06 } },
  oil:     { r: 2, name: 'Dragon Oil', desc: 'Burns are 80% stronger.', m: { burn: .8 } },
  sigil:   { r: 2, name: 'Golden Seal', desc: 'Heroes with 3 stars deal +25% damage.', m: { star3: .25 } },
  frontline:{r: 2, name: 'Front Line', desc: 'The front row has +40% health.', m: { frontHp: .4 } },
  tower:   { r: 2, name: 'High Ground', desc: 'The back row deals +25% damage.', m: { backDmg: .25 } },
  tar:     { r: 2, name: 'Tar Pit', desc: 'Enemies walk 14% slower.', m: { monSlow: .14 } },
  greed:   { r: 2, name: 'Greedy Idol', desc: '+4% damage for every 25 coins you hold, up to 40%.', m: { hoard: .04 } },
  comet:   { r: 2, name: 'Comet Dust', desc: '+5% damage for each wild tile on your reels.', m: { wildDmg: .05 } },
  feather: { r: 2, name: 'Phoenix Feather', desc: 'Each hero survives one knockout per fight.', m: { revive: 1 } },
  tome:    { r: 2, name: 'The Art of War', desc: 'Ultimates charge 35% faster.', m: { en: .35 } },
  solo:    { r: 2, name: 'Lone Path', desc: 'With 4 heroes or fewer on the field, they deal +55% damage and you deal +80%.', m: { solo: .55, h_solo: .8 } },
  lantern: { r: 2, name: 'Grave Lantern', desc: 'Command 1 more ghost soldier. Ghost soldiers are 15% stronger.', m: { shades: 1, s_pow: .15 } },
  core:    { r: 2, name: 'Thunder Drum', desc: 'War Cry charges 40% faster and hits 25% harder.', m: { u_rate: .4, u_dmg: .25 } },
  seal:    { r: 3, name: 'Fifth Seal', desc: 'Every fifth spin each fight, all lines summon 2 star heroes.', m: { fifth: 1 } },
  charter: { r: 3, name: 'Imperial Charter', desc: 'Field 1 more hero. All heroes act 12% faster.', m: { hands: 1, aspd: .12 } },
  crown:   { r: 3, name: 'Broken Crown', desc: 'Three lines in one spin also summon a guest UR hero.', m: { crown: 1 } },
  oath:    { r: 3, name: 'Shared Oath', desc: 'Kingdom and oath bonuses are 60% stronger.', m: { bond: .6 } },
  heart:   { r: 3, name: 'Dragon Heart', desc: 'Heroes deal +30% damage and heal 1.5% a second.', m: { dmg: .3, regen: .015 } },
  throne:  { r: 3, name: 'Empty Throne', desc: 'Command 2 more ghost soldiers. They return twice as fast.', m: { shades: 2, s_back: 1 } },
  cursed:  { r: 3, name: 'Cursed Blade', desc: 'Heroes deal +60% damage. The wall loses 5 health.', m: { dmg: .6, wall: -5 }, now: { wall: -5 } },
  debt:    { r: 3, name: 'Blood Oath Loan', desc: 'Gain 160 coins now. No more interest.', m: { interest: -999 }, now: { coins: 160 } },
  // Treasures: only enemy generals carry them. One is chosen after each act.
  redhare: { r: 4, name: 'Red Hare', desc: 'Heroes act 35% faster.', m: { aspd: .35 } },
  crossbow:{ r: 4, name: 'Repeating Crossbow', desc: 'Every line summons 2 heroes. Spins cost 3 more.', m: { double: 1, spinDisc: -3 } },
  halfseal:{ r: 4, name: 'Half of the Jade Seal', desc: 'Heroes with 3 stars or more deal +60% damage.', m: { star3: .6 } },
  furnace: { r: 4, name: 'Fusion Furnace', desc: 'Fused heroes have +80% damage and health.', m: { fusePow: .8 } },
  mandate: { r: 4, name: 'Mandate of Heaven', desc: 'Field 2 more heroes.', m: { hands: 2 } },
  eight:   { r: 4, name: 'Eight Gates Array', desc: 'The front row has +70% health. The back row deals +50% damage.', m: { frontHp: .7, backDmg: .5 } },
  peach:   { r: 4, name: 'Peach Garden Wine', desc: 'Every hero starts each fight with a full ultimate.', m: { enStart: 100 } },
  tally:   { r: 4, name: 'Tiger Tally', desc: '+45 coins after each fight.', m: { waveCoin: 45 } },
  heaven:  { r: 4, name: 'Sword of Heaven', desc: 'You deal +200% damage. War Cry charges 50% faster.', m: { h_dmg: 2, u_rate: .5 } },
  fan:     { r: 4, name: 'Crane Feather Fan', desc: 'Ultimates are twice as strong.', m: { spell: 1 } },
  veteran: { r: 4, name: 'Veteran Banner', desc: 'Every hero arrives with 1 more star.', m: { starUp: 1 } },
  drill:   { r: 4, name: 'Drill Manual', desc: 'Every merge is worth 1 more.', m: { mergeUp: 1 } },
  // These change how the game works instead of adding to a number. They join the pool one run at a time, in this order.
  domino:  { r: 2, name: 'Powder Kegs', desc: 'Enemies explode when they fall and hurt the ones around them.', m: { domino: .22 } },
  rails:   { r: 2, name: 'Crooked Reels', desc: 'Two more lines can win: the V and the upside down V.', m: { rails: 1 } },
  thunder: { r: 1, name: 'Thunder Lever', desc: 'Every spin in a fight strikes an enemy with lightning.', m: { thunder: 1 } },
  spot:    { r: 1, name: 'Lucky Lantern', desc: 'Each fight one place on the field is lit. The hero on it deals double damage.', m: { spot: 1 } },
  snow:    { r: 2, name: 'Rising Drums', desc: 'Every winning spin gives heroes +6% damage until the fight ends.', m: { snow: .06 } },
  tilt:    { r: 2, name: 'Bribed Gears', desc: 'Out of nudges? Buy more for 4 coins each.', m: { tilt: 4 } },
  fuse:    { r: 2, name: 'Short Fuse', desc: 'Ultimates are 60% stronger.', m: { spell: .6 } },
  bell:    { r: 1, name: 'Merge Bell', desc: 'Every merge counts as 2 kills for your next Rush spin.', m: { bell: 2 } },
  hexed:   { r: 3, name: 'Cursed Crown', desc: 'Curses count as wild tiles. Every fight starts with 1 curse.', m: { hexwild: 1, hexEach: 1 } },
  breath:  { r: 2, name: 'Last Breath', desc: 'When a hero falls, every enemy is struck.', m: { breath: 4 } },
  quick:   { r: 2, name: 'Quick Lever', desc: 'Rush spins charge 35% faster.', m: { rush: .35 } },
  tooth:   { r: 1, name: 'Gold Tooth', desc: 'Enemies you finish with War Cry drop 4 coins each.', m: { tooth: 4 } },
  corners: { r: 3, name: 'Four Corners', desc: 'Two more lines can win: the L on the left and the L on the right.', m: { corners: 1 } },
  blood:   { r: 2, name: 'Blood Lever', desc: 'Out of coins? A spin costs 2 wall health instead.', m: { blood: 1 } },
  choir:   { r: 3, name: 'Echo Valley', desc: 'Every ultimate from a winning line strikes twice.', m: { choir: 1 } },
};
// Relics found by playing. A new commander starts with the first three.
const NEWR = ['domino', 'rails', 'thunder', 'spot', 'snow', 'tilt', 'fuse', 'bell', 'hexed', 'breath', 'quick', 'tooth', 'corners', 'blood', 'choir'];

// Two relics that do something extra when you hold both.
const DUOS = [
  { id: 'wildfire', a: 'domino', b: 'oil', name: 'Wildfire', desc: 'Explosions also set enemies on fire.', m: { dominoBurn: 1 } },
  { id: 'engine', a: 'thunder', b: 'core', name: 'Storm Engine', desc: 'Lightning strikes 3 enemies, not 1.', m: { thunder: 2 } },
  { id: 'parade', a: 'lantern', b: 'throne', name: 'Night Parade', desc: 'Ghost soldiers are 60% stronger.', m: { s_pow: .6 } },
  { id: 'golden', a: 'greed', b: 'purse', name: 'Golden Age', desc: 'Interest can pay up to 20 more coins.', m: { interest: 20 } },
  { id: 'steam', a: 'coal', b: 'icicle', name: 'Steam Bath', desc: 'Heroes deal +25% damage.', m: { dmg: .25 } },
  { id: 'encore', a: 'mirror', b: 'horn', name: 'Twin Horns', desc: '20% more chance that a line summons a second hero.', m: { double: .2 } },
  { id: 'phoenix', a: 'feather', b: 'breath', name: 'Ashes', desc: 'Last Breath strikes twice as hard.', m: { breath: 4 } },
  { id: 'duelist', a: 'fang', b: 'whet', name: 'Headhunter', desc: 'You finish enemies under 15% health.', m: { h_exec: .15 } },
  { id: 'avalanche', a: 'snow', b: 'token', name: 'Unbroken Beat', desc: 'Every winning spin counts double for Rising Drums.', m: { snow: .06 } },
  { id: 'wizard', a: 'fuse', b: 'quick', name: 'Full Moon', desc: 'Rush spins charge 25% faster and ultimates are 40% stronger.', m: { rush: .25, spell: .4 } },
  { id: 'pilgrim', a: 'star', b: 'comet', name: 'Shooting Stars', desc: 'Heroes deal 4% more damage for each wild tile on your reels.', m: { wildDmg: .04 } },
  { id: 'fortress', a: 'crest', b: 'frontline', name: 'Living Wall', desc: 'The front row has +40% health.', m: { frontHp: .4 } },
];

// Marks sit on single runes. They pay when the rune is part of a winning line.
const MARKS = {
  gild:   { name: 'Gilded', desc: 'pays 10 coins', icon: 'coin', col: '#ffc83d', n: 3 },
  echo:   { name: 'Echo', desc: 'summons one more hero', icon: 'merge', col: '#7be8ff', n: 2 },
  star:   { name: 'Starlit', desc: 'makes the hero arrive with 2 stars', icon: 'star', col: '#fff1a8', n: 2 },
  spark:  { name: 'Charged', desc: 'fills a quarter of War Cry, and strikes 2 enemies in a fight', icon: 'bolt', col: '#c79bff', n: 3 },
  mend:   { name: 'Mending', desc: 'repairs 1 wall health', icon: 'heart', col: '#ff8a9a', n: 3 },
  clover: { name: 'Lucky', desc: 'makes your next spin free', icon: 'redo', col: '#8fe08a', n: 2 },
  anchor: { name: 'Anchored', desc: 'stays on the reels until it wins', icon: 'lock', col: '#b4c2ff', n: 3, stay: 1 },
};

// Every merge rolls for luck. The chance grows a little each time nothing special happens.
const LUCK = { great: .2, perfect: .09, wonder: .03, pity: .04 };
// Powers are rolled at random: at 3 stars, at every second level and on a Wonder merge.
const POWERS = {
  storm:  { name: 'Stormtouched', desc: 'Hits can call lightning on another enemy.', col: '#c79bff', m: { zap: .25 } },
  blast:  { name: 'Explosive', desc: 'Hits also hurt everything close by.', col: '#ff9d4a', m: { splash: 48 } },
  frozen: { name: 'Frostbound', desc: 'Hits slow enemies and sometimes freeze them.', col: '#7be0ff', m: { slow: .3, freeze: .1 } },
  blaze:  { name: 'Blazing', desc: 'Hits set enemies on fire.', col: '#ff6a4a', m: { burn: .5 } },
  titan:  { name: 'Colossal', desc: 'Grows in size. +70% health and +30% damage.', col: '#ffc83d', m: { hp: .7, dmg: .3 } },
  vampire:{ name: 'Hungry', desc: 'Heals for 18% of the damage it deals.', col: '#ff5a7d', m: { leech: .18 } },
  gale:   { name: 'Windborne', desc: 'Acts 40% faster.', col: '#8fe08a', m: { aspd: .4 } },
  midas:  { name: 'Golden Touch', desc: 'Every second kill drops 2 more coins.', col: '#ffe27a', m: { midas: .5 } },
  bastion:{ name: 'Bastion', desc: 'Starts each fight with a 50% shield and hits back.', col: '#6fa8ff', m: { shield: .5, thorns: .35 } },
  reaper: { name: 'Reaper', desc: 'Finishes enemies under 14% health.', col: '#b4bde6', m: { execute: .14 } },
  double: { name: 'Twinned', desc: 'Often strikes twice.', col: '#ff8ab8', m: { again: .4 } },
  leader: { name: 'Inspiring', desc: 'Every hero acts 12% faster.', col: '#fff1a8', m: { aura: .12 } },
};

// Omens: one is picked before the first step and bends the rules for the whole journey.
const OMENS = {
  twins:  { name: 'Twins', desc: 'Every line summons 2 heroes. Field 1 fewer.', m: { double: 1, hands: -1 } },
  lone:   { name: 'Lone Wolf', desc: 'You deal +150% damage. Field 1 fewer hero.', m: { h_dmg: 1.5, hands: -1 } },
  school: { name: 'Chosen Three', desc: 'Only your 3 rarest heroes are on the reels. Heroes deal 30% less damage.', m: { dmg: -.3 }, now: { school: 3 } },
  glass:  { name: 'Glass Hearts', desc: 'Heroes deal +55% damage and have 35% less health.', m: { dmg: .55, hp: -.35 } },
  storm:  { name: 'Storm Season', desc: 'Ultimates are twice as strong. Heroes deal 15% less damage.', m: { spell: 1, dmg: -.15 } },
  vault:  { name: 'Open Vault', desc: 'Start with 130 more coins. No interest.', m: { interest: -999 }, now: { coins: 130 } },
  loan:   { name: 'The Old Emperor\'s Loan', desc: 'Start with a guest UR hero. The wall loses 7 health.', m: { wall: -7 }, now: { legend: 1 } },
  cursed: { name: 'Cursed Luck', desc: 'Start with 3 more wild tiles. Every fight starts with 1 curse.', m: { hexEach: 1 }, now: { wild: 3 } },
  parade: { name: 'Night Watch', desc: 'Start with a Black Guard as a ghost soldier, and command 1 more. Heroes have 15% less health.', m: { shades: 1, hp: -.15 }, now: { shade: 'knight' } },
  gilded: { name: 'Gold Fever', desc: 'Start with 6 gilded tiles. Enemies have 12% more health.', m: { monHp: .12 }, now: { marks: { gild: 6 } } },
  echoes: { name: 'Echo Shrine', desc: 'Start with 3 echo tiles and 2 starlit tiles. The wall loses 4 health.', m: { wall: -4 }, now: { marks: { echo: 3, star: 2 } } },
  loose:  { name: 'Loose Lever', desc: '4 more nudges each fight. You cannot hold tiles.', m: { nudges: 4, holds: -9 } },
  hunter: { name: 'Early Find', desc: 'Start with a rare relic. Enemies have 25% more health.', m: { monHp: .25 }, now: { relic: 2 } },
  rush:   { name: 'Forced March', desc: 'Rush spins charge 60% faster. Enemies are 20% faster too.', m: { rush: .6, monSlow: -.2 } },
};

// Twists: something different about a wave, shown before it starts.
const TWISTS = {
  swarm:    { name: 'Swarm', desc: 'Twice as many enemies, each about half as tough.', icon: 'skull', w: 3 },
  giants:   { name: 'Giants', desc: 'Half as many enemies, each twice as tough.', icon: 'up', w: 2 },
  stampede: { name: 'Stampede', desc: 'Enemies are 35% faster, with less health.', icon: 'bolt', w: 2 },
  shields:  { name: 'Shielded', desc: 'Every enemy has a shield. Any ultimate breaks all of them.', icon: 'lock', w: 2 },
  unstable: { name: 'Unstable', desc: 'Enemies explode when they fall and hurt the ones around them.', icon: 'flame', w: 2.5 },
  gold:     { name: 'Golden Thief', desc: 'Catch it before it slips away. It drops 45 coins and a Rush spin.', icon: 'coin', w: 2.5 },
  lucky:    { name: 'Lucky Day', desc: 'Every line pays 12 coins this fight.', icon: 'coin', w: 2 },
  fog:      { name: 'Fog', desc: 'Heroes see less far. Every kill counts double for Rush.', icon: 'help', w: 1.5 },
};

// Trials: for players who find Hard easy. Each one keeps the rules of all the ones above it, and adds 18% enemy health of its own.
const DEPTHS = [
  { desc: 'Enemies have 25% more health.', m: { monHp: .25 } },
  { desc: 'Spins cost 1 more.', m: { spinDisc: -1 } },
  { desc: 'The wall loses 4 health.', m: { wall: -4 } },
  { desc: 'Every fight starts with 1 curse.', m: { hexEach: 1 } },
  { desc: 'Enemies are 10% faster.', m: { monSlow: -.1 } },
  { desc: 'Elites and bosses have 60% more health.', m: { bigHp: .6 } },
  { desc: 'Enemies hit 45% harder.', m: { monDmg: .45 } },
  { desc: 'Every normal fight has a twist.', m: { allTwist: 1 } },
  { desc: 'One fewer reward to choose from.', m: { choices: -1 } },
  { desc: 'Enemies have another 150% more health.', m: { monHp: 1.5 } },
];

const MONS = {
  slime:   { name: 'Rebel', hp: 34, atk: 6, spd: 26, c: 1, w: 10, from: 1, desc: 'Weak, but always in a crowd.' },
  goblin:  { name: 'Spearman', hp: 62, atk: 9, spd: 21, c: 1.7, w: 8, from: 1, desc: 'Slow and steady.' },
  hound:   { name: 'Scout Rider', hp: 36, atk: 8, spd: 46, c: 1.5, w: 6, from: 2, run: 1, desc: 'Rides straight past your heroes. Only a tank can stop it.' },
  bigslime:{ name: 'War Wagon', hp: 84, atk: 8, spd: 19, c: 2.6, w: 5, from: 4, split: 2, desc: 'Two rebels jump out when it breaks.' },
  spider:  { name: 'Crossbowman', hp: 48, atk: 11, spd: 22, c: 2.1, w: 5, from: 3, rng: 130, desc: 'Shoots from a distance.' },
  beetle:  { name: 'Shield Bearer', hp: 92, atk: 9, spd: 20, c: 2.7, w: 5, from: 5, armor: .4, desc: 'Takes 40% less damage until slowed, burned or stunned.' },
  thief:   { name: 'Bandit', hp: 56, atk: 0, spd: 38, c: 1.9, w: 3, from: 4, thief: 14, desc: 'Ignores heroes and steals 14 coins.' },
  bat:     { name: 'Kite Assassin', hp: 50, atk: 10, spd: 33, c: 2.1, w: 5, from: 6, fly: 1, desc: 'Glides over the front row and strikes the back.' },
  shaman:  { name: 'Rebel Priest', hp: 62, atk: 6, spd: 19, c: 2.5, w: 3, from: 6, healer: .06, desc: 'Heals enemies nearby.' },
  ogre:    { name: 'Strongman', hp: 260, atk: 21, spd: 13, c: 6, w: 3, from: 6, big: 1, dmg: 3, desc: 'Huge and angry. Costs 3 wall health.' },
  drummer: { name: 'War Drummer', hp: 74, atk: 7, spd: 19, c: 2.9, w: 3, from: 8, haste: .3, desc: 'Enemies nearby move and hit faster.' },
  knight:  { name: 'Black Guard', hp: 118, atk: 19, spd: 27, c: 3.6, w: 4, from: 9, desc: 'Hits hard.' },
  slimeking:{ name: 'Zhang Bao', zh: '张宝', hp: 900, atk: 24, spd: 9, boss: 1, desc: 'The Lord of Earth. Keeps calling more rebels.' },
  titan:   { name: 'Dong Zhuo', zh: '董卓', hp: 1000, atk: 28, spd: 9, boss: 1, desc: 'The tyrant. His stomp stuns your front row.' },
  conductor:{name: 'Yan Liang', zh: '颜良', hp: 1050, atk: 30, spd: 10, boss: 1, desc: 'Sends his cavalry down a lane.' },
  queen:   { name: 'Cao Ren', zh: '曹仁', hp: 1000, atk: 30, spd: 9, boss: 1, armor: .2, desc: 'The iron wall. Raises a fresh shield again and again.' },
  dragon:  { name: 'Meng Huo', zh: '孟获', hp: 1250, atk: 34, spd: 9, boss: 1, desc: 'The southern king. Puts curses on your reels and slows your heroes.' },
  king:    { name: 'The Nameless Emperor', zh: '无名帝', hp: 1300, atk: 36, spd: 9, boss: 1, desc: 'Raises the soldiers you already beat.' },
};

// Six campaigns, in the order of history. `mid` are the enemy generals who hold the acts before the last one.
const STAGES = [
  { id: 'city',   rank: 'I',   year: 184, name: 'Yellow Turban Hills', short: 'Hills', boss: 'slimeking', mid: ['zhangjiao', 'huaxiong'], pow: 1,    rule: 'Farmers with spears. No surprises.', like: ['slime','goblin','hound'], pal: ['#2a2413','#5a4a22','#ffd97a','#e8a33c','#ffe9a8'] },
  { id: 'harbour',rank: 'II',  year: 190, name: 'Hulao Gate',          short: 'Hulao', boss: 'titan',     mid: ['dianwei', 'lubu'],       pow: 1.35, rule: 'Rain turns a lane to mud for a few seconds. Everyone in it moves slower.', like: ['bigslime','spider','goblin'], pal: ['#1d2126','#3d4852','#c9d8df','#c94f3a','#9fd8e8'] },
  { id: 'metro',  rank: 'III', year: 200, name: 'Guandu Plains',       short: 'Guandu', boss: 'conductor',mid: ['xiahouyuan', 'guanyu'],  pow: 1.75, rule: 'Heavy cavalry charges down a marked lane and hits everyone in it.', like: ['hound','knight','ogre'], pal: ['#2b1c14','#5c3a24','#ffc46b','#e8503f','#ffb27d'] },
  { id: 'spire',  rank: 'IV',  year: 208, name: 'Red Cliffs',          short: 'Cliffs', boss: 'queen',    mid: ['zhouyu', 'caocao'],      pow: 2.25, rule: 'Fire burns hotter here. Now and then a burning arrow hits the toughest enemy and one hero speeds up.', like: ['beetle','bat','drummer'], pal: ['#2a120e','#64261a','#ffb066','#ff5a3a','#ffd9a6'] },
  { id: 'keep',   rank: 'V',   year: 225, name: 'Southern Jungle',     short: 'Jungle', boss: 'dragon',   mid: ['zhurong', 'zhugeliang'], pow: 3.0,  rule: 'Enemies that fall in the misty lane get back up once.', like: ['knight','shaman','bat'], pal: ['#0f2418','#21503a','#a8f0b8','#e8a33c','#7dffc0'] },
  { id: 'throne', rank: 'VI',  year: 234, name: 'Wuzhang Plains',      short: 'Wuzhang', boss: 'king',    mid: ['simayi', 'zhaoyun'],     pow: 3.3,  rule: 'Reinforcements step out of a marked lane.', like: ['knight','ogre','beetle'], pal: ['#12101f','#33294f','#c9b6ff','#7a5ae0','#d0c0ff'] },
];
// A campaign is a journey of acts. Each act is `rows` steps on a branching map and then an enemy general.
// `grow`: how much faster than on Easy enemies get tougher with every step.
const DIFFS = [
  { id: 'easy',   name: 'Easy',      acts: 3, rows: 7, hp: 1,   grow: 1,    dmg: 1,    pay: 1 },
  { id: 'normal', name: 'Hard',      acts: 3, rows: 9, hp: 1.6, grow: 1.02, dmg: 1.28, pay: 1.6 },
  { id: 'hard',   name: 'Nightmare', acts: 3, rows: 10, hp: 2.6, grow: 1.075, dmg: 1.62, pay: 2.4 },
];
// What can wait at a step on the road. w: how often it turns up.
const NODES = {
  fight: { name: 'Battle',   desc: 'Win it for coins and a reward.', icon: 'fight', w: 62 },
  elite: { name: 'Elite',    desc: 'A tougher battle. Win a better relic and raise a ghost soldier.', icon: 'skull', w: 15 },
  event: { name: 'Encounter',desc: 'Something happens. Could be good.', icon: 'help', w: 22 },
  camp:  { name: 'Camp',     desc: 'Repair the wall, train a hero, or teach a hero a power.', icon: 'camp', w: 9 },
  shop:  { name: 'Merchant', desc: 'Spend coins on relics, heroes and repairs.', icon: 'coin', w: 9 },
  chest: { name: 'Treasure', desc: 'A free relic.', icon: 'chest', w: 0 },
  boss:  { name: 'General',  desc: 'Beat them to win a treasure and open the next act.', icon: 'crown', w: 0 },
};
// The tiles on the reels: your six heroes, wild tiles and a coin.
const DECK = { archer: 4, guard: 4, breaker: 3, pyro: 3, cleric: 3, frost: 3, wild: 2, coin: 1 };

// Quests: small goals during a run. ev = engine event to count.
const ORDERS = [
  { id: 'lines2', text: 'Win 2 lines in one spin', ev: 'multi2', n: 1 },
  { id: 'lines3', text: 'Win 3 lines in one spin', ev: 'multi3', n: 1, hard: 1 },
  { id: 'star3', text: 'Raise a hero to 3 stars', ev: 'star3', n: 1, hard: 1 },
  { id: 'feed', text: 'Merge 5 heroes', ev: 'feed', n: 5 },
  { id: 'clean', text: 'Clear a fight with no wall damage', ev: 'clean', n: 1 },
  { id: 'allup', text: 'Clear a fight with every hero standing', ev: 'allup', n: 1 },
  { id: 'save', text: 'End a fight with 120 coins', ev: 'save120', n: 1 },
  { id: 'kills', text: 'Defeat 40 enemies', ev: 'kill', n: 40 },
  { id: 'star2', text: 'Raise 2 heroes to 2 stars', ev: 'star2', n: 2 },
  { id: 'hold', text: 'Win 3 lines using held tiles', ev: 'heldline', n: 3 },
  { id: 'nudge', text: 'Win a line with a nudge', ev: 'nudgeline', n: 1 },
  { id: 'wild', text: 'Win 3 lines that use a wild tile', ev: 'wildline', n: 3 },
  { id: 'midspin', text: 'Spin 4 times during a fight', ev: 'battlespin', n: 4 },
  { id: 'unleash', text: 'Tap 3 glowing heroes', ev: 'unleash', n: 3 },
  { id: 'hunt', text: 'Defeat 12 enemies yourself', ev: 'mykill', n: 12 },
  { id: 'ult', text: 'Use War Cry 2 times', ev: 'ult', n: 2 },
  { id: 'cast', text: 'Win 4 lines during fights', ev: 'cast', n: 4 },
];

// Permanent stats, bought with crystals.
const UPS = [
  { id: 'hdmg',  g: 'Strength', name: 'Blade training', desc: 'You deal +12% damage', max: 5, cost: [50, 100, 200, 340, 520], m: { h_dmg: .12 } },
  { id: 'dmg',   g: 'Strength', name: 'Team drills', desc: 'Heroes deal +5% damage', max: 6, cost: [60, 120, 200, 320, 480, 700], m: { dmg: .05 } },
  { id: 'ult',   g: 'Strength', name: 'Inner fire', desc: 'War Cry charges 10% faster', max: 3, cost: [140, 280, 500], m: { u_rate: .1 } },
  { id: 'hp',    g: 'Vitality', name: 'Tough love', desc: 'Heroes have +6% health', max: 6, cost: [60, 120, 200, 320, 480, 700], m: { hp: .06 } },
  { id: 'wall',  g: 'Vitality', name: 'Stronger wall', desc: '+4 wall health', max: 4, cost: [80, 160, 300, 500], m: { wall: 4 } },
  { id: 'heal',  g: 'Vitality', name: 'Masons', desc: 'Repair 1 wall health after each fight', max: 2, cost: [200, 480], m: { mend: 1 } },
  { id: 'spd',   g: 'Agility', name: 'Footwork', desc: 'Heroes act 3% faster', max: 5, cost: [100, 180, 300, 460, 660], m: { aspd: .03 } },
  { id: 'hands', g: 'Agility', name: 'Bigger tent', desc: 'Field 1 more hero', max: 2, cost: [300, 900], m: { hands: 1 } },
  { id: 'hold',  g: 'Agility', name: 'Steady hand', desc: 'Hold 1 more tile', max: 1, cost: [360], m: { holds: 1 } },
  { id: 'nudge', g: 'Agility', name: 'Quick fingers', desc: '+1 nudge each fight', max: 2, cost: [240, 640], m: { nudges: 1 } },
  { id: 'trait', g: 'Sense', name: 'War drums', desc: 'Ultimates charge 8% faster', max: 3, cost: [160, 320, 560], m: { en: .08 } },
  { id: 'star',  g: 'Sense', name: 'Eye for power', desc: '4% chance that a hero arrives at 2 stars', max: 3, cost: [200, 400, 700], m: { star2: .04 } },
  { id: 'shade', g: 'Sense', name: 'Night command', desc: 'Command 1 more ghost soldier', max: 1, cost: [700], m: { shades: 1 } },
  { id: 'pick',  g: 'Sense', name: 'Wider choice', desc: 'Choose from 4 rewards, not 3', max: 1, cost: [750], m: { choices: 1 } },
  { id: 'coins', g: 'Luck', name: 'War chest', desc: '+12 starting coins', max: 4, cost: [80, 160, 300, 500], m: { startCoin: 12 } },
  { id: 'wave',  g: 'Luck', name: 'Army pay', desc: '+4 coins after each fight', max: 3, cost: [120, 240, 440], m: { waveCoin: 4 } },
  { id: 'inter', g: 'Luck', name: 'Savings', desc: 'Interest can pay up to 5 more coins', max: 3, cost: [140, 280, 500], m: { interest: 5 } },
  { id: 'rer',   g: 'Luck', name: 'Second look', desc: '1 free reroll of rewards each journey', max: 3, cost: [100, 220, 400], m: { rerolls: 1 } },
  { id: 'gift',  g: 'Luck', name: 'Good fortune', desc: 'The free summon fills one spin sooner', max: 1, cost: [600], m: { gift: 1 } },
  { id: 'wild',  g: 'Luck', name: 'Born lucky', desc: 'Start with 1 more wild tile', max: 2, cost: [280, 800], m: { startWild: 1 } },
  { id: 'relic', g: 'Luck', name: 'Family sword', desc: 'Pick a relic at the start of a journey', max: 1, cost: [600], m: { heirloom: 1 } },
];

const ACH = [
  { id: 'line1', name: 'Awakened', desc: 'Win your first line', s: 20 },
  { id: 'double', name: 'Two at once', desc: 'Win 2 lines in one spin', s: 30 },
  { id: 'feast', name: 'Triple summon', desc: 'Win 3 lines in one spin', s: 50 },
  { id: 'five', name: 'The toad chokes', desc: 'Win 5 lines in one spin', s: 150 },
  { id: 'star2', name: 'Promotion', desc: 'Raise a hero to 2 stars', s: 30 },
  { id: 'star3', name: 'Elite squad', desc: 'Raise a hero to 3 stars', s: 60 },
  { id: 'oath1', name: 'Sworn together', desc: 'Field an oath', s: 50 },
  { id: 'col12', name: 'Half the story', desc: 'Own 12 heroes', s: 120 },
  { id: 'col24', name: 'All under heaven', desc: 'Own all 24 heroes', s: 600 },
  { id: 'legend', name: 'Out of legend', desc: 'Call a guest with 3 wild tiles', s: 100 },
  { id: 'ur1', name: 'One in fifty', desc: 'Own a UR hero', s: 200 },
  { id: 'lv5', name: 'Over the limit', desc: 'Bring a hero to level 5', s: 120 },
  { id: 'shade1', name: 'On your feet', desc: 'Raise your first ghost soldier', s: 50 },
  { id: 'shadeboss', name: 'New orders', desc: 'Raise a boss as a ghost soldier', s: 150 },
  { id: 'shades4', name: 'Army of one', desc: 'Command 4 ghost soldiers at once', s: 200 },
  { id: 'hunter10', name: 'Not so weak', desc: 'Reach level 10 on a journey', s: 80 },
  { id: 'hunter20', name: 'Army of one name', desc: 'Reach level 20 on a journey', s: 250 },
  { id: 'clear0', name: 'The hills are quiet', desc: 'Clear the Yellow Turban Hills', s: 80 },
  { id: 'clear1', name: 'The gate is open', desc: 'Clear Hulao Gate', s: 100 },
  { id: 'clear2', name: 'Dust settles', desc: 'Clear Guandu Plains', s: 120 },
  { id: 'clear3', name: 'East wind', desc: 'Clear Red Cliffs', s: 150 },
  { id: 'clear4', name: 'Seven times caught', desc: 'Clear the Southern Jungle', s: 200 },
  { id: 'clear5', name: 'Autumn stars', desc: 'Clear Wuzhang Plains', s: 300 },
  { id: 'normal', name: 'Hard road', desc: 'Clear any campaign on Hard', s: 120 },
  { id: 'hard', name: 'Wide awake', desc: 'Clear any campaign on Nightmare', s: 250 },
  { id: 'hardall', name: 'The strongest', desc: 'Clear every campaign on Nightmare', s: 800 },
  { id: 'endless20', name: 'No way out', desc: 'Reach step 20 on the Endless road', s: 150 },
  { id: 'endless40', name: 'No need for one', desc: 'Reach step 40 on the Endless road', s: 400 },
  { id: 'clean5', name: 'Untouched', desc: 'Clear 5 fights in a row with no wall damage', s: 80 },
  { id: 'close', name: 'One hit left', desc: 'Finish a campaign with 3 wall health or less', s: 100 },
  { id: 'rich', name: 'Army treasurer', desc: 'Hold 300 coins', s: 80 },
  { id: 'bond4', name: 'One banner', desc: 'Field 4 heroes of one kingdom', s: 100 },
  { id: 'small', name: 'Small tent', desc: 'Finish a campaign with 4 heroes or fewer on the field', s: 200 },
  { id: 'kill500', name: 'Crowd control', desc: 'Defeat 500 enemies', s: 100 },
  { id: 'kill5000', name: 'Ten thousand foes', desc: 'Defeat 5,000 enemies', s: 400 },
  { id: 'daily', name: 'Daily habit', desc: 'Clear a daily battle', s: 100 },
  { id: 'orders20', name: 'Quest board', desc: 'Complete 20 quests', s: 120 },
  { id: 'hot6', name: 'Hot hand', desc: 'Win a line on 6 spins in a row', s: 100 },
  { id: 'pal1', name: 'Better together', desc: "Use a companion's power", s: 40 },
  { id: 'talk3', name: 'First name terms', desc: 'Hear all 3 talks of one companion', s: 200 },
  { id: 'talkall', name: 'Nobody left behind', desc: 'Hear every talk of every companion', s: 600 },
  { id: 'endclose', name: 'The seal is broken', desc: 'Let the last emperor rest', s: 250 },
  { id: 'endname', name: 'A name', desc: 'Buy back one name', s: 250 },
  { id: 'wonder', name: 'One in a million', desc: 'Get a Wonder merge', s: 100 },
  { id: 'power3', name: 'Overloaded', desc: 'Give one hero 3 powers', s: 150 },
  { id: 'cast1', name: 'Real magic', desc: 'Win a line during a fight', s: 30 },
  { id: 'cast3', name: 'Everything at once', desc: 'Win 3 lines with one spin during a fight', s: 100 },
  { id: 'chain', name: 'Chain reaction', desc: 'Defeat 10 enemies in one chain', s: 100 },
  { id: 'duo1', name: 'Perfect pair', desc: 'Hold two relics that work together', s: 80 },
  { id: 'depth1', name: 'First trial', desc: 'Clear Trial 1', s: 150 },
  { id: 'depth5', name: 'Pressure', desc: 'Clear Trial 5', s: 400 },
  { id: 'depth10', name: 'Nothing left to prove', desc: 'Clear Trial 10', s: 1000 },
  { id: 'fuse1', name: 'Two become one', desc: 'Fuse two heroes into a mythic hero', s: 100 },
  { id: 'fuse5', name: 'Alchemist', desc: 'Discover 5 mythic heroes', s: 250 },
  { id: 'fuse15', name: 'All fifteen', desc: 'Discover all 15 mythic heroes', s: 800 },
  { id: 'lububeat', name: 'I beat him?', desc: 'Defeat Lu Bu', s: 200 },
  { id: 'march10', name: 'On the road', desc: 'Win 10 marches', s: 80 },
  { id: 'march30', name: 'A thousand miles', desc: 'Win 30 marches', s: 200 },
  { id: 'march60', name: 'Across all the land', desc: 'Win 60 marches', s: 500 },
  { id: 'plus5', name: 'Heart and soul', desc: 'Raise a hero to rank +5', s: 400 },
];

const DAILY = [
  { id: 'swift', name: 'Stampede', desc: 'Enemies walk 25% faster. +25 coins to start.', m: { monSlow: -.25, startCoin: 25 } },
  { id: 'wild', name: 'Falling stars', desc: 'Start with 3 more wild tiles. Enemies have 15% more health.', m: { startWild: 3, monHp: .15 } },
  { id: 'tiny', name: 'Small tent', desc: 'Field 1 fewer hero, but heroes deal +30% damage.', m: { hands: -1, dmg: .3 } },
  { id: 'frugal', name: 'War tax', desc: 'Spins cost 3 more. Every line pays 6 coins.', m: { spinDisc: -3, lineCoin: 6 } },
  { id: 'glass', name: 'Paper armour', desc: 'Heroes deal +40% damage and have 30% less health.', m: { dmg: .4, hp: -.3 } },
  { id: 'solo', name: 'Lone commander', desc: 'You deal +120% damage. Heroes deal 15% less.', m: { h_dmg: 1.2, dmg: -.15 } },
  { id: 'nudgy', name: 'Loose lever', desc: '+3 nudges, 1 fewer hold.', m: { nudges: 3, holds: -1 } },
];

// Daily quests, three a day. Each pays crystals.
const DQ = [
  { text: 'Win 25 lines', ev: 'line', n: 25, s: 60 }, { text: 'Defeat 120 enemies', ev: 'kill', n: 120, s: 60 }, { text: 'Clear 10 fights', ev: 'wave', n: 10, s: 60 },
  { text: 'Defeat 40 enemies yourself', ev: 'mykill', n: 40, s: 80 }, { text: 'Use War Cry 5 times', ev: 'ult', n: 5, s: 80 }, { text: 'Raise 2 ghost soldiers', ev: 'shade', n: 2, s: 80 },
  { text: 'Merge 15 heroes', ev: 'feed', n: 15, s: 60 }, { text: 'Tap 12 glowing heroes', ev: 'unleash', n: 12, s: 80 }, { text: 'Gain 12 levels', ev: 'level', n: 12, s: 80 },
  { text: 'Win 10 lines during fights', ev: 'cast', n: 10, s: 80 },
];

Object.assign(MM, { LUCK, POWERS, NEWR, DUOS, MARKS, OMENS, TWISTS, DEPTHS, DQ, FAMS, SYMS, RANKS, RANK_AT, RANK_COL, FAM, DECK, NODES, SKILLS, RELICS, MONS, STAGES, DIFFS, ORDERS, UPS, ACH, DAILY });
})();
