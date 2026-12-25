// The world of Gatespin: who lives in it, what they say, and what can happen on the road.
// Words and plain data only. The generals are from history and old legend; every line here was written for this game.
(() => {
const MM = globalThis.MM;

// Companions stand behind the wall. One comes along on each journey, with a passive and a power you trigger.
// `from` is the campaign that has to be won before they can join (-1: from the start).
const PALS = {
  wren: { name: 'Yan', short: 'Yan', job: 'Post rider', fam: 'archer', from: -1, col: '#7fd069',
    bio: 'A post rider who never lost a letter. Counts every arrow, then counts them again.', pas: '+1 nudge each fight', win: "Forty out, forty back. Same again?", lose: "I still have arrows. Do you still have legs?", m: { nudges: 1 }, pow: 'Arrow Rain', desc: '14 arrows hit enemies all over the field.' },
  bram: { name: 'Old Niu', short: 'Old Niu', job: 'Cart driver', fam: 'guard', from: 0, col: '#6fa8ff',
    bio: 'Drove the same ox cart for twenty years. Will not leave until everybody is on board.', pas: '+5 wall health', win: "Everybody on board? Lovely.", lose: "We missed one. The cart goes round again.", m: { wall: 5 }, pow: 'Hold On', desc: 'Pushes every enemy back and shields all heroes for 40% health.' },
  tessa: { name: 'Mo', short: 'Mo', job: 'Siege engineer', fam: 'breaker', from: 1, col: '#ff9d4a',
    bio: 'Builds walls and breaks them. Knows where every gate in the empire is weakest, and most people too.', pas: 'Splash areas are 25% wider', win: "Clean collapse. Theirs, I mean.", lose: "I saw where it gave way. We fix that and go back.", m: { splash: .25 }, pow: 'Bottom Left', desc: 'Blows up the busiest lane. Huge damage, and survivors are stunned.' },
  iggy: { name: 'Yao', short: 'Yao', job: 'Firecracker maker', fam: 'pyro', from: 2, col: '#ff5a4a',
    bio: 'Makes firecrackers. Banned from three cities, invited back to two of them.', pas: 'War Cry charges 20% faster', win: "Did you see the colours?", lose: "Bit of a fizzle. The next one goes up.", m: { u_rate: .2 }, pow: 'Grand Finale', desc: 'Sets every enemy on fire with a fierce burn.' },
  odile: { name: 'Su', short: 'Su', job: 'Night physician', fam: 'cleric', from: 3, col: '#ffd97a',
    bio: 'Works the night tent of every army that will let her in. Has said "you will be fine" ten thousand times and meant most of them.', pas: 'Heroes heal 0.6% health a second', win: "Any injuries? No? Good. Drink water.", lose: "You will be fine. Sit down for a minute, then stand up.", m: { regen: .006 }, pow: 'Not On My Shift', desc: 'Fallen heroes get back up. Everyone else heals for half their health.' },
  linnea: { name: 'Lin', short: 'Lin', job: 'Star watcher', fam: 'frost', from: 4, col: '#7be0ff',
    bio: 'Reads weather and stars for the court. Predicted the mist to the hour. Nobody read the report.', pas: 'Hold 1 more tile', win: "As forecast.", lose: "I had us at sixty in a hundred. We go again.", m: { holds: 1 }, pow: 'First Snow', desc: 'Freezes every enemy for 3 seconds. Generals for 1.' },
  aurel: { name: 'Wen', short: 'Wen', job: 'The first commander', fam: 'wild', from: 5, col: '#b07bff',
    bio: 'Led the first company into the mist. Wore a crown for ten years. Would rather not talk about the crown.', pas: 'Starts with 1 more wild tile', win: "I had forgotten what winning together was like.", lose: "I lost this one many times. You only need to win it once.", m: { startWild: 1 }, pow: 'Old Debt', desc: 'Calls two strong heroes to your side. Charges at half speed.' },
};
const PAL_AT = [6, 18, 40]; // friendship needed for each of the three talks

const FOLK = {
  clunk: { name: 'Gulp', job: 'Bronze toad', col: '#e8b84a', bio: 'A bronze toad with three reels in its belly and no manners. Eats coins. Says it has never cheated. Says it a lot.' },
  pike: { name: 'Clerk Shen', job: 'Army clerk', col: '#d9c9a4', bio: 'Has kept the army lists since before the mist. Believes any disaster can be survived if it is written down correctly.' },
  sable: { name: 'Feng', job: 'Undefeated duellist', col: '#ff8ab8', bio: 'The best sword in the nine provinces, in every song and on every tavern wall. Has not lost a duel in six years, and is very tired.' },
};
const NAMES = { you: 'You', ...Object.fromEntries([...Object.entries(PALS), ...Object.entries(FOLK)].map(([k, v]) => [k, v.short || v.name])) };

const CHAPTERS = ['The toad in the stable', 'The closed gate', 'The missing company', 'Fire on the river', 'The long road south', 'The first commander'];

// Scenes: at = which campaign is behind them, l = [who, line]. An empty who is the narrator.
const SCENES = {
  intro: { at: 0, t: 'The stable hand', l: [
    ['', 'China, the year 184. The empire is falling apart, and everyone with a sword wants a piece of it.'],
    ['pike', 'Name? Weapon? Any victories? No? Right. Stables. Mind the grey one, it bites.'],
    ['', 'Under the hay, behind the grey horse, something made of bronze coughs up a coin.'],
    ['clunk', 'Ten years. TEN. And they send me the one who shovels.'],
    ['you', 'The toad is talking.'],
    ['clunk', 'The toad is called Gulp. Feed me a coin and pull my tongue. Three tiles in a row, and a hero answers.'],
    ['you', 'What kind of hero?'],
    ['clunk', 'The kind with songs. Guan Yu. Zhao Yun. Lu Bu, if you are lucky, or very unlucky.'],
    ['clunk', 'Nobody else could make me spin. You just did, with your elbow. Want to find out why?'],
    ['', 'Outside, drums. Ten thousand rebels in yellow scarves are coming down the hill.'],
  ] },
  g0_in: { at: 0, t: 'The toad in the stable', l: [
    ['wren', 'Whoa. Air. Actual air. Who is in command here?'],
    ['clunk', 'The one holding the sword backwards.'],
    ['wren', 'Great. Yan, post rider. I rode into the white mist with six friends. I came out of the mouth of a toad. Bad day.'],
    ['you', 'What mist?'],
    ['wren', 'Look at the hills. Every war there ever was is still going on in there. The ones who fall get up and start again.'],
    ['wren', 'My six friends are somewhere in it. Let us start with the man on top of that hill.'],
  ] },
  g0_boss: { at: 0, t: 'The Lord of Earth', l: [
    ['slimeking', 'The blue sky is dead! The yellow sky will rise! And I am keeping the ox cart!'],
    ['wren', 'The ox cart. He has Old Niu!'],
    ['clunk', 'He also has my good spoon. I will be making a complaint.'],
  ] },
  g0_win: { at: 0, t: 'One on board', l: [
    ['', 'Zhang Bao falls. The rebels look at their spears as if someone else had put them there. Then they go home to plant rice.'],
    ['bram', 'Evening. Is this the last stop?'],
    ['wren', 'Niu! You smell of ox and I am hugging you anyway.'],
    ['bram', 'That is two of us. Five to go. I do not leave until everybody is on board.'],
    ['pike', 'A stable hand won a battle. I do not have a page for that. I will have to rule one.'],
  ] },
  g1_in: { at: 1, t: 'The closed gate', l: [
    ['bram', 'Hulao Gate used to be on my road. Eighteen lords camped outside it and not one of them would go first.'],
    ['sable', 'So this is the famous stable hand. Cute toad. Does it do tea?'],
    ['clunk', 'It does Lu Bu, sweetheart. Three in a row.'],
    ['sable', 'I have won forty duels alone. Stay behind me and try not to die.'],
    ['', 'Feng walks up to the gate. The gate does not argue.'],
    ['bram', 'Forty duels alone. That is a sad thing to say so proudly.'],
  ] },
  g1_boss: { at: 1, t: 'The tyrant', l: [
    ['titan', 'The emperor is a child. The child is in my house. So the empire is in my house. Simple!'],
    ['bram', 'Dong Zhuo burned the capital and drove a million people down this road on foot. I carried forty of them.'],
    ['you', 'Then he can walk home.'],
  ] },
  g1_win: { at: 1, t: 'The gate opens', l: [
    ['', 'The gate opens for the first time in years. Under it, somebody is measuring the hinges.'],
    ['tessa', 'Who hung these? It is a disgrace. I have been stuck behind this gate for ten years and I had notes.'],
    ['bram', 'Mo. Still complaining.'],
    ['tessa', 'Still right. Listen. The mist is not a curse on the land. It gathers where somebody was forgotten.'],
    ['clunk', 'Hm. Yes. Well. Interesting theory. Who wants to change the subject?'],
  ] },
  g2_in: { at: 2, t: 'The missing company', l: [
    ['tessa', 'Two hundred men rode out at Guandu to fetch grain. They were never seen again.'],
    ['pike', 'One hundred and ninety four. I still have the list. I read it on the first of the month.'],
    ['you', 'You never told anyone?'],
    ['pike', 'Nobody has ever asked a clerk a question about the clerk.'],
    ['clunk', 'Mind the horses, everyone. They have stopped minding you.'],
  ] },
  g2_boss: { at: 2, t: 'The rider who would not stop', l: [
    ['conductor', 'I charge. That is the order. Nobody has given me another one.'],
    ['tessa', 'Yan Liang has led the same charge every day for years, so that nobody had to hear the battle was lost.'],
    ['conductor', 'We ride again. We always ride again.'],
  ] },
  g2_win: { at: 2, t: 'Dismissed', l: [
    ['you', 'Yan Liang. New orders. Dismissed.'],
    ['', 'He gets down from his horse. Behind him, out of the mist, one hundred and ninety four men lead theirs home.'],
    ['pike', 'Name, please. Name, please. Oh, come here.'],
    ['iggy', 'Did I miss it? Did anything explode? Did anything explode WITHOUT me?'],
    ['tessa', 'Yao. Ten years in the mist and you still smell of gunpowder.'],
    ['iggy', 'That is called commitment. Hey, I know that toad! That is the one Wen dug up!'],
    ['clunk', 'Would you look at the time.'],
  ] },
  g3_in: { at: 3, t: 'Fire on the river', l: [
    ['you', 'Who is Wen?'],
    ['clunk', 'Nobody. A man. He had good hands. Drop it.'],
    ['wren', 'He led our company. He was nobody too, before the songs.'],
    ['iggy', 'He pulled that tongue and we could not lose. For a while.'],
    ['clunk', 'I said drop it. Look, a river full of burning ships. Lovely. Go and stand in that.'],
  ] },
  g3_boss: { at: 3, t: 'The iron wall', l: [
    ['queen', 'My lord ordered a retreat and forgot to say who should stay behind. So I stayed.'],
    ['iggy', 'Cao Ren held the bank until the last boat was gone. Nobody came back to tell him he could leave.'],
    ['queen', 'This is my river bank. You will have to take it.'],
  ] },
  g3_win: { at: 3, t: 'A loose bolt', l: [
    ['', 'The fires go out. In the quiet, somebody is taking a pulse. Yours.'],
    ['odile', 'Fast, but steady. You will be fine. Su, night physician. Sit down before you fall down.'],
    ['odile', 'And you, toad. You are shaking.'],
    ['clunk', 'It is a loose bolt.'],
    ['odile', 'It is a guilty conscience. I have treated both. Tell them.'],
    ['clunk', 'Every win costs something. Wen paid it so his friends would not have to. He paid in names. First strangers, then you lot, then his own.'],
  ] },
  g4_in: { at: 4, t: 'The long road south', l: [
    ['you', 'What are my spins costing?'],
    ['clunk', 'Coins. I swear. I changed the price after him. Now it only costs coins and my dignity.'],
    ['', 'On the jungle road, a broken sword. Then a second one. Then Feng, sitting under a banana leaf.'],
    ['sable', 'Do not say anything. There are... elephants.'],
    ['odile', 'Three ribs, and you walked here alone on two of them?'],
    ['sable', 'I always go alone. If you go alone, nobody is left behind.'],
    ['bram', 'There is a seat free on this cart, miss.'],
  ] },
  g4_boss: { at: 4, t: 'The eighth time', l: [
    ['dragon', 'Seven times they caught me and seven times they let me go! You carry HIS toad. He never let anybody go!'],
    ['clunk', 'We covered this. Last chapter. Awkward for you.'],
    ['sable', 'I will take the left elephant. I am only saying it once: thank you. Now go.'],
  ] },
  g4_win: { at: 4, t: 'A clear forecast', l: [
    ['dragon', 'Eight times, then. Fine. You fight like people who like each other. Take your star watcher, she criticises my roof.'],
    ['linnea', 'White mist over the capital, hour of the dog, danger: total. I sent that ten years ago. Did anyone read it?'],
    ['pike', 'I did. I sent it upstairs. I am so sorry.'],
    ['linnea', 'Then here is the next one. The mist comes from one place. Wuzhang Plains, where the last star falls.'],
    ['wren', 'Six of us out. One still in there.'],
    ['clunk', 'He is not in there, love. He is what is in there.'],
  ] },
  g5_in: { at: 5, t: 'The first commander', l: [
    ['', 'Wuzhang. An army of empty armour, a throne, and nobody left who remembers whose it is.'],
    ['linnea', 'He could not remember us. So he kept everything he found, in case some of it mattered.'],
    ['bram', 'The wars that start again, the generals who cannot go home. It was one man looking for his friends.'],
    ['clunk', 'I should have stopped spinning. He asked for one more and I gave it to him. I always gave it to him.'],
    ['you', 'Then help me give him something else.'],
  ] },
  g5_boss: { at: 5, t: 'The Nameless Emperor', l: [
    ['king', 'Six ghosts, a stray, and my toad. Which of you is the one I am looking for?'],
    ['wren', 'All of us, you idiot!'],
    ['king', 'I do not know that word. I do not know any of the words. SPIN IT.'],
    ['clunk', 'No. Not for you. Not this time. Stable hand, pull my tongue.'],
  ] },
  g5_win: { at: 5, t: 'The last spin', ask: 1, l: [
    ['', 'The crown cracks. Under it is a tired man of about forty with ink on his hands.'],
    ['king', 'It is quiet. Is it over? You could let the mist close now. With me inside. That would be fair.'],
    ['odile', 'Fair is not my department.'],
    ['clunk', 'One spin left at the old price. It can end the mist for good and let him rest. Or it can buy back one name.'],
  ] },
  end_close: { at: 5, t: 'Let him rest', l: [
    ['', 'You pull. The mist folds up, soft as a book.'],
    ['king', 'Thank you. I think I had friends like you.'],
    ['', 'All over the nine provinces, people come out to look at a sky with nothing in it.'],
    ['clunk', 'You did right. It hurts, that is how you know. But old wars have a way of leaving a door open.'],
    ['pike', 'Emperor, it says here. Of the stables. I had to carve the seal myself. Also the grey horse is asking for you.'],
  ] },
  end_name: { at: 5, t: 'A name', l: [
    ['', 'You pull. Three reels, three tiles, and one word nobody has said in ten years.'],
    ['clunk', 'Wen.'],
    ['aurel', 'Say it again.'],
    ['wren', 'Wen, you owe me forty arrows and an apology.'],
    ['aurel', 'Yan. Niu. Mo. Yao, put that down. Su. Lin, you were right about the weather.'],
    ['sable', 'So a little mist stays. Somebody will have to stand here and watch it.'],
    ['bram', 'Plenty of seats.'],
    ['clunk', 'Well? What are we standing around for? Feed me.'],
  ] },
};

// Three talks with each companion. The first is small, the last one matters.
const TALKS = {
  wren: [
    ['Forty arrows', [['wren', 'Thirty eight, thirty nine. You owe me one.'], ['you', 'It is stuck in a war wagon.'], ['wren', 'I know where it is. I am telling you where I want it to be.'], ['wren', 'On the post road you count what goes out and what comes back. It is a good habit. People, too.']]],
    ['The letter', [['wren', 'I had one letter left the night we rode in. Thin paper, blue string.'], ['you', 'What did it say?'], ['wren', 'You never look. That is the whole job.'], ['wren', 'It was still in my bag when I came out. I took it round yesterday. She had moved. Her daughter took it.'], ['wren', 'Ten years late. She gave me a whole duck.']]],
    ['Coming back', [['wren', 'Can I tell you something? I was fast. In the mist, when it went wrong. I could have got out.'], ['you', 'But you went back.'], ['wren', 'For Lin. She had stopped to write down the wind.'], ['wren', 'I would do it again. I just wanted someone to have counted it.'], ['you', 'Forty out. Forty back.'], ['wren', 'Yeah. That is the number.']]],
  ],
  bram: [
    ['Lunch', [['bram', 'I packed buns. Pork, or cabbage with regret. That is pickle.'], ['you', 'You made one for Gulp?'], ['bram', 'He ate the basket. We are both pretending it went well.']]],
    ['The regulars', [['bram', 'You learn people on a night cart. The baker. The student who sleeps past her village.'], ['bram', 'I used to drive round again so she could wake up in the right place.'], ['you', 'Did she ever know?'], ['bram', 'She drives that road now. I saw the ox. I sat at the back and did not say a word.']]],
    ['The shield', [['bram', 'You asked where I got the shield. It is the side of my cart.'], ['bram', 'When the capital burned I stood behind it on the bridge while people crossed. Thirty one people.'], ['bram', 'Folk call that brave. I was only waiting until everyone was on.'], ['you', 'Thirty one people, Niu.'], ['bram', 'Aye. And seven when I went into the mist. I am still working on the seven.']]],
  ],
  tessa: [
    ['Weak points', [['tessa', 'Everything has a weak point. That wall: bottom left. That bridge: the third rope.'], ['you', 'And me?'], ['tessa', 'You say yes before the question is finished.'], ['tessa', 'It is not a complaint. Walls with a bit of give are the ones that stay up.']]],
    ['The infirmary', [['tessa', 'People think I like knocking things down. I like the day after.'], ['tessa', 'My favourite job was a prison. Ugly thing. They built an infirmary with the bricks. Su works in it.'], ['you', 'Does she know?'], ['tessa', 'I told her the east room used to be cell nine. She said that explains the draught.']]],
    ['What holds', [['tessa', 'I ran the numbers on us. The company. Seven people against all that mist. It never should have held.'], ['tessa', 'You know what the sums leave out? Niu standing somewhere he should not be able to stand.'], ['tessa', 'I put in a new number for that. I call it N. You have one as well.'], ['you', 'Is it big?'], ['tessa', 'It is what the roof sits on.']]],
  ],
  iggy: [
    ['Safety first', [['iggy', 'Rule one: never light a fuse you cannot outrun. Rule two: I have never needed rule two.'], ['you', 'Your sleeve is on fire.'], ['iggy', 'That is rule three.']]],
    ['The banned one', [['iggy', 'You want to know about the ban? River district. New Year. I wrote a proposal in the sky.'], ['you', 'That is romantic.'], ['iggy', 'I spelled the name wrong. Somebody else said yes. They are very happy. I get oranges every year.']]],
    ['Quiet ones', [['iggy', 'I hated the mist, you know. Not the white. The quiet.'], ['iggy', 'So I built one in my head every night. A firework. Start to finish, every colour.'], ['iggy', 'Ten years. Three thousand six hundred and fifty of them. I have the drawings now.'], ['you', 'What are you going to do with them?'], ['iggy', 'One a night. From the wall. Somebody out there is having a quiet one.']]],
  ],
  odile: [
    ['Rounds', [['odile', 'Water. Drink it. No, all of it.'], ['you', 'I am fine.'], ['odile', 'Everybody is fine. The graveyard is full of people who were fine. Drink.']]],
    ['Night tent', [['odile', 'The trick to nights is to have one good thing planned for sunrise.'], ['odile', 'Mine was a bun stall by the south gate. Still steaming, the sun coming up between the banners.'], ['you', 'Is it still there?'], ['odile', 'It had an army on it until last week. The baker recognised me. He put two in the bag.']]],
    ['The list', [['odile', 'I do keep a list. The ones who were not fine. I know I should not.'], ['you', 'How long is it?'], ['odile', 'Long enough that I stopped going home. It felt rude, to have a home.'], ['odile', 'Shen reads his on the first of the month. So now I go and read mine beside him. We have tea.'], ['odile', 'It does not get shorter. It gets lighter. That is a different thing, and it is enough.']]],
  ],
  linnea: [
    ['Forecast', [['linnea', 'Today: cloud, light rain, and rebels in six places out of ten.'], ['you', 'What is in the other four?'], ['linnea', 'Larger rebels.']]],
    ['In the margin', [['linnea', 'I found my old report in the army archive. Somebody had written on it.'], ['linnea', 'In small neat letters. "She is right. Please, somebody read this." No name.'], ['you', 'Shen.'], ['linnea', 'I hung it on the wall. It is the best review I ever got.']]],
    ['A mild evening', [['linnea', 'I stopped in the mist to write down the wind. Yan told you. It is a foolish story.'], ['you', 'What was it?'], ['linnea', 'South, and warm. In the middle of all that, it was a mild spring evening on the other side.'], ['linnea', 'I thought: nothing that wants to hurt us would keep the place so comfortable. It is expecting guests.'], ['linnea', 'I was frightened, and I was right, and I am glad I wrote it down.']]],
  ],
  aurel: [
    ['Names', [['aurel', 'Would you mind telling me yours again?'], ['you', 'I told you this morning.'], ['aurel', 'I know. I remember. I just like hearing one and still having it afterwards.']]],
    ['How it was found', [['aurel', 'I found Gulp at the bottom of a well. I was mending the bucket. I was nobody.'], ['clunk', 'You told me I came down from the moon.'], ['aurel', 'There was a moon in the well. You were under it.'], ['clunk', 'I am going to need a minute.']]],
    ['The crown', [['aurel', 'You have not asked if I am sorry.'], ['you', 'Are you?'], ['aurel', 'Every war I kept going, somebody lived beside it. I am learning the villages. I go and knock.'], ['aurel', 'Some of them shout. One made me soup. I would rather the shouting, if I am honest.'], ['you', 'You still go back.'], ['aurel', 'Niu drives me. He says it is on his way.']]],
  ],
};

const LORE = [
  { n: 0, t: 'Three kingdoms', p: 'One empire became three: Wei in the north under Cao Cao, Wu on the river under the Sun family, Shu in the west under Liu Bei. Each one was sure it was the real one.' },
  { n: 0, t: 'The white mist', p: 'It came down ten years ago and never lifted. Inside it, every battle of the age is still being fought. Those who fall stand up in the morning and begin again.' },
  { n: 0, t: 'The jade tiles', p: 'Each tile carries a promise somebody once made with a sword in their hand. Put three of the same kind in a row and the promise comes to keep itself.' },
  { n: 1, t: 'Why they come back', p: 'A tile does not hold the hero. It holds what people remember. That is why the same archer can arrive five times, and why they join together so easily: it is all one story.' },
  { n: 1, t: 'The oath in the peach garden', p: 'Liu Bei sold straw sandals. Zhang Fei sold pork. Guan Yu was on the run. They swore to be brothers under a peach tree, and a kingdom came of it.' },
  { n: 2, t: 'Forgotten orders', p: 'The mist did not make monsters. It kept soldiers nobody had dismissed, and set them to the same task, harder and harder, until somebody noticed.' },
  { n: 3, t: 'Ghost soldiers', p: 'A beaten enemy does not have to go back into the mist. Ask them to stay, and some of them do. Most seem relieved. Nobody had asked before.' },
  { n: 4, t: 'The price', p: 'A wishing toad has to be fed. The first commander fed it names, because he thought he had plenty. Gulp changed the price to coins afterwards. It has never told anyone what that cost to do.' },
  { n: 5, t: 'The empty throne', p: 'Not an evil empire. A room full of everything ever lost in a war, kept by a man who could not remember what he had lost.' },
  { n: 6, t: 'After', p: 'There is still a little mist. There is also a cart that goes to it, a physician on call, and a very rude toad outside the army office with a sign that says: ask for the stable hand.' },
];

const PLACES = [
  'Terraced rice fields and one bad harvest too many. The farmers tied on yellow scarves and followed three brothers who promised a new sky.',
  'A gate between two cliffs, and the only road to the capital. Eighteen armies camped in front of it. Behind it: Dong Zhuo, a stolen emperor, and Lu Bu.',
  'Flat, dry and very wide. Cao Cao won the north here with a tenth of the men, because he burned the right barn.',
  'Red rock and the great river. Eight hundred thousand soldiers came to cross it. They chained their ships together to stop them rocking. Then the wind changed.',
  'Beyond the last map. Mist, poison springs, rattan armour and war elephants. Zhuge Liang caught its king seven times and let him go seven times.',
  'Where Zhuge Liang lit his last lamp. Two armies faced each other for a hundred days. In the middle there is now a throne that is on no list.',
];

const MON_LORE = {
  slime: 'Was planting rice last week. Would like to be planting rice next week.', goblin: 'Has a long spear, a lunch box and strong opinions about both.', hound: 'Paid by the message. Has never once waited for a reply.', bigslime: 'Two cousins, one ox, and a great deal of confidence in wood.',
  spider: 'It takes a minute to load. He uses the time to write poetry.', beetle: 'Polishes the shield every morning. Resents weather.', thief: 'Steals coins but always leaves a receipt.', bat: 'Invented this himself. Is as surprised as you are that it works.',
  shaman: 'Heals with ash, water and talking. Mostly talking.', ogre: 'Angry because his boots do not fit. Nobody makes the size.', drummer: 'Only knows one song. It is, annoyingly, very good.', knight: 'Swore to guard a door. The door is gone. The oath is not.',
  slimeking: 'The middle of three brothers. Can call up a storm. Cannot find his other shoe.', titan: 'Threw his spear at his adopted son over a joke. The son was Lu Bu. Not his best day.', conductor: 'The pride of the north. Beaten by one man, once, very quickly.',
  queen: 'Went back into a lost battle to fetch his men. Then did it again, for the ones he had missed.', dragon: 'Lost seven times to the same man and learned something new each time. This is called stubbornness or wisdom.', king: 'The first commander. He won every time.',
};

// Encounters on the road. Effects are read by core.effect().
const EVENTS = {
  cart: { who: 'bram', t: 'The ox cart', p: 'A cart with no ox rolls up. Old Niu is at the front, looking pleased. "Hop on. Exact change only."', o: [
    { t: 'Pay 30 coins and ride', d: 'Repair 8 wall health.', cost: 30, fx: { hp: 8 }, s: 'You get off where you got on, but the wall looks better.' },
    { t: 'Help him push', d: 'You gain 2 levels.', fx: { lv: 2 }, s: 'It is a heavy cart. You feel it in your arms tomorrow, and in your sword today.' }] },
  vend: { who: 'clunk', t: 'Family reunion', p: 'Another bronze toad sits in a dry pond, green with age and still humming. "Do not trust it," says Gulp. "That is my cousin."', o: [
    { t: 'Feed it 25 coins', d: 'Half the time: a legendary relic. Half the time: nothing.', cost: 25, p: .5, fx: { relic: 3 }, s: 'It rattles, thinks, and spits out something wonderful. Gulp is furious.', no: 'It keeps the coins and plays a sad little tune. "Told you," says Gulp.' },
    { t: 'Kick it', d: 'Gain 20 coins, and 1 curse in the next fight.', fx: { coins: 20, hex: 1 }, s: 'Coins everywhere. Also a smell.' },
    { t: 'Say hello and leave', d: 'Your companion power is ready.', fx: { pw: 100 }, s: 'The cousin blinks. Gulp pretends not to be moved.' }] },
  goblin: { who: 'goblin', t: 'Lunch break', p: 'An enemy spearman sits on a wall with a lunch box. He holds up one finger: five more minutes.', o: [
    { t: 'Sit down and share lunch', d: 'He joins you as a ghost soldier.', fx: { shade: 'goblin' }, s: 'Egg and rice. When the break is over he picks up his spear and stands on your side.' },
    { t: 'Take the lunch box', d: 'Gain 35 coins.', fx: { coins: 35 }, s: 'It was full of coins. You feel bad about it for a whole mile.' }] },
  sable: { who: 'sable', t: 'A friendly match', p: 'Feng leans on a tree. "One round. If you touch me, you win. Nobody has touched me in six years."', o: [
    { t: 'Fight her', d: 'Half the time: you gain 3 levels. Otherwise lose 3 wall health.', p: .5, fx: { lv: 3 }, s: 'You trip, and your elbow gets her on the nose. She laughs for the first time since the songs.', bad: { hp: -3 }, no: 'You wake up in a flower bed. "Good footwork," she says. It was not.' },
    { t: 'Ask her for advice', d: 'All your ghost soldiers gain a level, and War Cry is ready.', fx: { shades: 1, ult: 100 }, s: '"Stop counting how strong you are. Count who is next to you." She looks surprised that she said it.' }] },
  bakery: { who: 'odile', t: 'Sunrise', p: 'One stall is lit on the whole road, and it smells of steamed buns. Su is already in the queue.', o: [
    { t: 'Buy buns for everyone', d: 'All heroes gain 1 merge.', cost: 25, fx: { mergeAll: 1 }, s: 'Nobody talks for four minutes. It is the best part of the journey.' },
    { t: 'Just the one', d: 'Repair 4 wall health.', fx: { hp: 4 }, s: 'Still hot. You eat it on the wall and fix a crack with your free hand.' }] },
  crate: { who: 'tessa', t: 'Bottom left', p: 'A sealed tomb door, two arm-lengths thick. Mo knocks on it like a doctor. "Bottom left. Or we could use the key under the lion."', o: [
    { t: 'Bottom left', d: 'Win a rare relic and lose 2 wall health.', fx: { relic: 2, hp: -2 }, s: 'The door falls beautifully. So does some of the hill.' },
    { t: 'Use the key', d: 'Gain 28 coins.', fx: { coins: 28 }, s: 'Inside: a few coins and a note that says "well done for checking".' }] },
  sky: { who: 'iggy', t: 'Test launch', p: 'Yao has built something the size of an ox. "It is either a firework or a signal to every general in the province. Shall we?"', o: [
    { t: 'Light it', d: 'Half the time: a UR guest joins you. Otherwise 2 curses in the next fight.', p: .5, fx: { hero: 'legend' }, s: 'The sky goes gold. Somebody very famous and very strong comes to see who made it.', bad: { hex: 2 }, no: 'It goes sideways. "That was the signal one," says Yao.' },
    { t: 'Take it apart', d: 'Add 1 wild tile to your reels.', fx: { wild: 1 }, s: 'In the middle of the powder there is one bright star tile. "So THAT is where I left it."' }] },
  report: { who: 'linnea', t: 'Tomorrow, today', p: 'Lin hands you a forecast for the next hour. Parts of it are crossed out. Parts of it are about you.', o: [
    { t: 'Read it', d: '2 free rerolls, and your companion power is ready.', fx: { reroll: 2, pw: 100 }, s: 'You now know when it will rain. It is a small thing, and it helps.' },
    { t: 'Do not read it', d: 'Gain 2 heroes.', fx: { hero: 'any', hero2: 'any' }, s: '"Good," she says. "The forecast said you would say that, and that two people would like you for it."' }] },
  desk: { who: 'pike', t: 'Page twenty seven', p: 'Clerk Shen has set up a desk in the middle of the road. "You have won battles without a permit. There is a fine. There is also a refund. They are different queues."', o: [
    { t: 'Pay the fine', d: 'Pay 40 coins for a rare relic. Spins in the next fight cost 3 less.', cost: 40, fx: { relic: 2, cheap: 3 }, s: 'He stamps it three times and slides something across from the lost chest. "This was unclaimed."' },
    { t: 'Queue for the refund', d: 'Gain 24 coins.', fx: { coins: 24 }, s: 'There is nobody else in the queue. It still takes a while.' }] },
  well: { who: 'king', t: 'A voice in the well', p: 'A dry well, and a voice at the bottom of it. "Give me a name and I will give you strength. Any name. I have run out."', o: [
    { t: 'Give it the name of a hero', d: 'Lose your weakest hero. Every other hero gains 2 merges.', need: 'two', fx: { lose: 1, mergeAll: 2 }, s: 'It says the name over and over, carefully, like someone learning to read.' },
    { t: 'Give it a wrong name', d: 'Gain 45 coins, and 1 curse in the next fight.', fx: { hex: 1, coins: 45 }, s: '"Little Cabbage," says the well, delighted. Coins come up on the bucket.' },
    { t: 'Walk away', d: 'Nothing happens.', fx: {}, s: 'It does not call after you. That is somehow worse.' }] },
  arrows: { who: 'wren', t: 'Lost and found', p: 'Yan is halfway up a flagpole, pulling out an arrow. "Ten years! Same pole! Hold this ladder, will you?"', o: [
    { t: 'Hold the ladder', d: 'Gain a strong archer.', fx: { hero: 'archer2' }, s: 'She drops down with four arrows and an old friend who heard the noise.' },
    { t: 'Look at the view instead', d: '+2 nudges and 1 free reroll.', fx: { nudge: 2, reroll: 1 }, s: 'From up here the reels make more sense. So do most things.' }] },
  mirror: { who: 'clunk', t: 'The toad asks for a favour', p: '"My second reel sticks," says Gulp, not looking at you. "It has stuck since Wen. You could hit it. Gently. If you want."', o: [
    { t: 'Fix the reel', d: 'Swap your rarest tiles for 1 wild tile.', fx: { trim: 1, wild: 1 }, s: 'A click, then a purr. "We will never speak of this," says Gulp.' },
    { t: 'Polish the tongue', d: 'Gain 30 coins.', fx: { coins: 30 }, s: 'It coughs up thirty coins it had been saving. "Tip," it says.' }] },
  ticket: { who: 'knight', t: 'Password', p: 'A guard in black armour steps out of the mist. "Password." You do not have a password. You have never had a password.', o: [
    { t: 'Guess: "chicken rib"', d: 'Half the time: 60 coins. Otherwise lose 15 coins.', p: .5, fx: { coins: 60 }, s: 'A long silence. "Nobody ever remembers it." He is so moved that he pays your travel costs.', bad: { coins: -15 }, no: '"That was Tuesday," he says. There is a fine.' },
    { t: 'Ask how long he has been on duty', d: 'All your ghost soldiers gain a level.', fx: { shades: 1 }, s: 'He thinks for a long time. "Is it still raining?" You tell him yes. He shows your soldiers how to stand properly.' }] },
  child: { who: 'pike', t: 'Lost child', p: 'A small girl stands at the crossroads, holding a straw dragon. "I am not lost," she says. "I am waiting for the cart."', o: [
    { t: 'Wait with her', d: 'Repair 6 wall health.', fx: { hp: 6 }, s: 'An ox comes round the bend a minute later. The driver waves. She waves back at everyone.' },
    { t: 'Ask about the dragon', d: 'Gain a rare relic.', fx: { relic: 2 }, s: 'She tells you all of it, start to finish. Then she gives you the dragon, because you listened.' }] },
};

// What Gulp mutters beside the reels.
const QUIPS = {
  win: ['There we go.', 'I helped.', 'Do that again.', 'Somebody is awake.'],
  big: ['Did you SEE that?', 'I felt that in my springs!', 'Write that one down.', 'Ha! A stable hand, they said.'],
  dry: ['That was a practice spin.', 'The tiles are shy.', 'Not my fault. Slightly my fault.', 'It builds character.'],
  hot: ['Do not stop now.', 'I am getting warm.', 'Oh, we are COOKING.', 'Keep pulling.'],
  low: ['The wall is making a noise.', 'Less spinning, more surviving.', 'I am solid bronze, you know. I cannot run.'],
  boss: ['That is a big one.', 'I knew him when he was small.', 'Aim for the middle.'],
  oath: ['They swore it under a peach tree. Now duck.', 'Old friends. The dangerous kind.', 'Look at them. Still showing off.'],
  broke: ['I do not take credit.', 'Coins. I run on coins.', 'Beat somebody rich.'],
  legend: ['I did not know I still had that in me.', 'Everybody stand up straight.'],
  fuse: ['Two in, one out. Do not ask how.', 'Mm. Spicy.', 'I have never made one of THOSE before.'],
  hold: ['Good choice.', 'Bold.', 'I would have held the other one.'],
};

Object.assign(MM, { PALS, PAL_AT, FOLK, NAMES, CHAPTERS, SCENES, TALKS, LORE, PLACES, MON_LORE, EVENTS, QUIPS });
})();
