// The world of Gatespin: who lives in it, what they say, and what can happen between waves.
// Words and plain data only. Every name and line here was written for this game.
(() => {
const MM = globalThis.MM;

// Partners stand behind the barrier. One comes along on each run, with a passive and a power you trigger.
// `from` is the gate that has to be cleared before they can join (-1: from the start).
const PALS = {
  wren: { name: 'Wren Halloway', short: 'Wren', job: 'Archer', fam: 'archer', from: -1, col: '#7fd069',
    bio: 'A rooftop courier who never missed a delivery. Counts every arrow, then counts them again.', pas: '+1 nudge each wave', win: "Forty out, forty back. Same again?", lose: "I still have arrows. Do you still have legs?", m: { nudges: 1 }, pow: 'Arrow Rain', desc: '14 arrows hit monsters all over the field.' },
  bram: { name: 'Bram Oakes', short: 'Bram', job: 'Guardian', fam: 'guard', from: 0, col: '#6fa8ff',
    bio: 'Drove the night bus for twenty years. Will not leave until everybody is on board.', pas: '+5 barrier health', win: "Everybody on board? Lovely.", lose: "We missed one stop. The bus goes round again.", m: { wall: 5 }, pow: 'Last Stop', desc: 'Pushes every monster back and shields all heroes for 40% health.' },
  tessa: { name: 'Tessa Okoro', short: 'Tessa', job: 'Breaker', fam: 'breaker', from: 1, col: '#ff9d4a',
    bio: 'Demolition engineer. Knows where every building in Vesper is weakest, and most people too.', pas: 'Splash areas are 25% wider', win: "Clean collapse. Theirs, I mean.", lose: "I saw where it gave way. We fix that and go back.", m: { splash: .25 }, pow: 'Controlled Demolition', desc: 'Blows up the busiest lane. Huge damage, and survivors are stunned.' },
  iggy: { name: 'Iggy Flint', short: 'Iggy', job: 'Pyromancer', fam: 'pyro', from: 2, col: '#ff5a4a',
    bio: 'Makes fireworks. Banned from three districts, invited back to two of them.', pas: 'Overdrive charges 20% faster', win: "Did you see the colours?", lose: "Bit of a fizzle. The next one goes up.", m: { u_rate: .2 }, pow: 'Grand Finale', desc: 'Sets every monster on fire with a fierce burn.' },
  odile: { name: 'Odile Marsh', short: 'Odile', job: 'Cleric', fam: 'cleric', from: 3, col: '#ffd97a',
    bio: 'Night nurse at Vesper General. Has said "you will be fine" ten thousand times and meant most of them.', pas: 'Heroes heal 0.6% health a second', win: "Any injuries? No? Good. Drink water.", lose: "You will be fine. Sit down for a minute, then stand up.", m: { regen: .006 }, pow: 'Not On My Shift', desc: 'Fallen heroes get back up. Everyone else heals for half their health.' },
  linnea: { name: 'Linnea Voss', short: 'Linnea', job: 'Frost Mage', fam: 'frost', from: 4, col: '#7be0ff',
    bio: 'Weather scientist. Predicted the first gate to the minute. Nobody read the report.', pas: 'Hold 1 more rune', win: "As forecast.", lose: "I had us at sixty percent. We go again.", m: { holds: 1 }, pow: 'Cold Front', desc: 'Freezes every monster for 3 seconds. Bosses for 1.' },
  aurel: { name: 'Aurel', short: 'Aurel', job: 'The first hunter', fam: 'wild', from: 5, col: '#b07bff',
    bio: 'Led the first squad into the first gate. Wore a crown for eleven years. Would rather not talk about the crown.', pas: 'Starts with 1 more wild rune', win: "I had forgotten what winning together was like.", lose: "I lost this one many times. You only need to win it once.", m: { startWild: 1 }, pow: 'Old Debt', desc: 'Calls two heroes with 2 stars to your side. Charges at half speed.' },
};
const PAL_AT = [6, 18, 40]; // friendship needed for each of the three talks

const FOLK = {
  clunk: { name: 'Clunk', job: 'Rune machine', col: '#5fe3ff', bio: 'A rune machine from the lost property room. Three reels, one lever, no manners. Says it has never cheated. Says it a lot.' },
  pike: { name: 'Marlo Pike', job: 'Guild clerk', col: '#b4bde6', bio: 'Has worked the Guild front desk since before the gates. Believes any disaster can be survived if the form is filled in correctly.' },
  sable: { name: 'Sable Crane', job: 'Rank S hunter', col: '#ff8ab8', bio: 'The best hunter in Vesper, on every poster and in every advert. Has not lost a fight in six years, and is very tired.' },
};
const NAMES = { you: 'You', ...Object.fromEntries([...Object.entries(PALS), ...Object.entries(FOLK)].map(([k, v]) => [k, v.short || v.name])) };

const CHAPTERS = ['Lost property', 'The tide clock', 'All change', 'Bad weather', 'The long road up', 'The first hunter'];

// Scenes: at = which gate is behind them, l = [who, line]. An empty who is the narrator.
const SCENES = {
  intro: { at: 0, t: 'Rank E', l: [
    ['', 'Vesper City. Eleven years after the first gate opened.'],
    ['pike', 'Name, age, power rating. Ah. The needle did not move. Let me hit it.'],
    ['pike', 'Still nothing. Congratulations. You are Rank E, the lowest letter we print.'],
    ['you', 'Is there a lower one you do not print?'],
    ['pike', 'There was not, until today. You will be sorting lost property.'],
    ['', 'In the basement, under a sheet, something coughs up a coin.'],
    ['clunk', 'Eleven years. ELEVEN. And they send me the one who tripped on the stairs.'],
    ['you', 'The vending machine is talking.'],
    ['clunk', 'Rune machine. The name is Clunk. I hold the echoes of every hunter the gates ever took. Pull my lever and they come out swinging.'],
    ['clunk', 'Nobody else could make me spin. You just did, with your elbow. Want to find out why?'],
    ['', 'Upstairs, the sirens start. A gate has opened on Neon Street.'],
  ] },
  g0_in: { at: 0, t: 'Lost property', l: [
    ['wren', 'Whoa. Air. Actual air. Who is in charge here?'],
    ['clunk', 'The one holding the sword backwards.'],
    ['wren', 'Great. Wren Halloway, archer. I went into the first gate with six friends. I came out of a slot in a machine. Bad day.'],
    ['wren', 'I am an echo, so I cannot go far from you. But I can shoot. Win lines and I get my strength back.'],
    ['you', 'And the other six?'],
    ['wren', 'Still in there. Something big is holding each of them. Let us start with the big one down this street.'],
  ] },
  g0_boss: { at: 0, t: 'The Slime King', l: [
    ['slimeking', 'MINE. ALL MINE. THE HATS. THE BICYCLES. THE BUS MAN.'],
    ['wren', 'The bus man. It has Bram!'],
    ['clunk', 'It also has eleven years of missing umbrellas. I will be filing a claim.'],
  ] },
  g0_win: { at: 0, t: 'One on board', l: [
    ['', 'The Slime King bursts. Umbrellas rain on Neon Street. So does a very large man.'],
    ['bram', 'Evening. Is this the last stop?'],
    ['wren', 'Bram! You are slimy and I am hugging you anyway.'],
    ['bram', 'That is two of us. Five to go. I do not leave until everybody is on board.'],
    ['pike', 'A Rank E closed a gate. I do not have a form for that. I will have to draw one.'],
  ] },
  g1_in: { at: 1, t: 'The tide clock', l: [
    ['bram', 'The harbour used to be on my route. Number 14. It stops underwater now.'],
    ['sable', 'So this is the Rank E in the news. Cute machine. Does it do coffee?'],
    ['clunk', 'It does hero of your calibre, sweetheart. Three in a row.'],
    ['sable', 'I closed forty gates alone. Stay behind me and try not to drown.'],
    ['', 'Sable Crane walks into the water. The water does not argue.'],
    ['bram', 'Forty gates alone. That is a sad thing to say so proudly.'],
  ] },
  g1_boss: { at: 1, t: 'The Drowned Titan', l: [
    ['titan', 'THE BOATS ARE LATE. I WILL WAIT. I WILL HOLD THE SEA UNTIL THEY COME.'],
    ['bram', 'That is the old harbour statue. The lifeguard. It thinks it is still on duty.'],
    ['you', 'Then we had better tell it the shift is over.'],
  ] },
  g1_win: { at: 1, t: 'Shift over', l: [
    ['', 'The Titan sits down. The tide goes out for the first time in eleven years.'],
    ['tessa', 'Who built this sea wall? It is a disgrace. I was stuck behind it and I had notes.'],
    ['bram', 'Tessa Okoro. Still complaining.'],
    ['tessa', 'Still right. Listen, that statue was not evil. It was forgotten. The gates open where somebody got left behind.'],
    ['clunk', 'Hm. Yes. Well. Interesting theory. Who wants to change the subject?'],
  ] },
  g2_in: { at: 2, t: 'All change', l: [
    ['tessa', 'The Metro closed the night the gate opened. Two hundred people were on the last train.'],
    ['pike', 'One hundred and ninety four. I still have the list. I read it on Sundays.'],
    ['you', 'You never told anyone?'],
    ['pike', 'Nobody has ever asked the front desk a question about the front desk.'],
    ['clunk', 'Mind the gap, everyone. It minds you back.'],
  ] },
  g2_boss: { at: 2, t: 'The Last Conductor', l: [
    ['conductor', 'Tickets, please. No ticket, no ending. That is the rule.'],
    ['tessa', 'He kept the train running all this time so nobody would have to hear it had stopped.'],
    ['conductor', 'This service terminates never.'],
  ] },
  g2_win: { at: 2, t: 'End of the line', l: [
    ['', 'The dead train rolls into the station and opens its doors. One hundred and ninety four people walk up into the rain.'],
    ['pike', 'Name, please. Name, please. Oh, come here.'],
    ['iggy', 'Did I miss it? Did anything explode? Did anything explode WITHOUT me?'],
    ['tessa', 'Iggy. You were on a train for eleven years and you still smell of gunpowder.'],
    ['iggy', 'That is called commitment. Hey, I know that machine! That is the one Aurel built!'],
    ['clunk', 'Would you look at the time.'],
  ] },
  g3_in: { at: 3, t: 'Bad weather', l: [
    ['you', 'Who is Aurel?'],
    ['clunk', 'Nobody. A man. He had good hands. Drop it.'],
    ['wren', 'He led our squad. He was Rank E as well, before there were ranks.'],
    ['iggy', 'He pulled that lever and we could not lose. For a while.'],
    ['clunk', 'I said drop it. Look, a tower full of lightning. Lovely. Go and stand in that.'],
  ] },
  g3_boss: { at: 3, t: 'The Storm Queen', l: [
    ['queen', 'I warned them. I rang every bell in this tower. They closed their windows.'],
    ['iggy', 'She ran the storm warnings. Nobody listened, so she made a storm nobody could ignore.'],
    ['queen', 'Can you hear me NOW?'],
  ] },
  g3_win: { at: 3, t: 'The report', l: [
    ['', 'The clouds break. In the quiet, somebody is taking a pulse. Yours.'],
    ['odile', 'Fast, but steady. You will be fine. Odile Marsh, night nurse. Sit down before you fall down.'],
    ['odile', 'And you, machine. You are shaking.'],
    ['clunk', 'It is a loose bolt.'],
    ['odile', 'It is a guilty conscience. I have seen both. Tell them.'],
    ['clunk', 'Every win costs something. Aurel paid it so his friends would not have to. He paid in names. First strangers, then you lot, then his own.'],
  ] },
  g4_in: { at: 4, t: 'The long road up', l: [
    ['you', 'What are my spins costing?'],
    ['clunk', 'Nothing. I swear. I changed the price after him. Now it only costs coins and my dignity.'],
    ['', 'On the road to the keep, a broken sword. Then a second one. Then Sable Crane, sitting in the snow.'],
    ['sable', 'Do not say anything. The dragon is... large.'],
    ['odile', 'Three ribs, and you walked here alone on two of them?'],
    ['sable', 'I always go alone. If you go alone, nobody is left behind.'],
    ['bram', 'There is a seat free on this bus, miss.'],
  ] },
  g4_boss: { at: 4, t: 'The Eclipse Dragon', l: [
    ['dragon', 'Small thing. You carry his machine. Has it told you what it does to those who love it?'],
    ['clunk', 'It has, actually. Last chapter. Awkward for you.'],
    ['sable', 'I will take the left wing. I am only saying it once: thank you. Now hit it.'],
  ] },
  g4_win: { at: 4, t: 'A clear forecast', l: [
    ['', 'The moon turns white again. Out of the dragon\'s hoard climbs a woman with a very old weather report.'],
    ['linnea', 'Gate at the city square, 21:04, danger level: total. I sent this eleven years ago. Did anyone read it?'],
    ['pike', 'I did. I sent it upstairs. I am so sorry.'],
    ['linnea', 'Then here is the next one. One gate left. It opens tonight, and everything comes through.'],
    ['wren', 'Six of us out. One still in there.'],
    ['clunk', 'He is not in there, love. He is what is in there.'],
  ] },
  g5_in: { at: 5, t: 'The first hunter', l: [
    ['', 'The Hollow. A kingdom with a throne, and nobody left who remembers why.'],
    ['linnea', 'He could not remember us. So he kept everything he found, in case some of it mattered.'],
    ['bram', 'The bosses, the gates. It was never an attack. It was one man looking for his friends.'],
    ['clunk', 'I should have stopped spinning. He asked for one more and I gave it to him. I always gave it to him.'],
    ['you', 'Then help me give him something else.'],
  ] },
  g5_boss: { at: 5, t: 'The Hollow King', l: [
    ['king', 'Six echoes, a stray, and my machine. Which of you is the one I am looking for?'],
    ['wren', 'All of us, you idiot!'],
    ['king', 'I do not know that word. I do not know any of the words. SPIN IT.'],
    ['clunk', 'No. Not for you. Not this time. Rookie, pull the lever.'],
  ] },
  g5_win: { at: 5, t: 'The last spin', ask: 1, l: [
    ['', 'The crown cracks. Under it is a tired man of about forty with ink on his hands.'],
    ['king', 'It is quiet. Is it over? You could close the gate now. With me on this side. That would be fair.'],
    ['odile', 'Fair is not my department.'],
    ['clunk', 'One spin left on the old price, rookie. It can shut this gate for good. Or it can buy back one name.'],
  ] },
  end_close: { at: 5, t: 'The gate closes', l: [
    ['', 'You pull the lever. The gate folds shut, soft as a book.'],
    ['king', 'Thank you. I think I had friends like you.'],
    ['', 'In Vesper, people come out to look at a sky with nothing in it.'],
    ['clunk', 'You did right, rookie. It hurts, that is how you know. But the Hollow has a way of leaving a door ajar.'],
    ['pike', 'Rank S. I had to order the stamp. Also there is something in the basement. It is asking for you.'],
  ] },
  end_name: { at: 5, t: 'A name', l: [
    ['', 'You pull the lever. Three reels, three runes, and one word nobody has said in eleven years.'],
    ['clunk', 'Aurel.'],
    ['aurel', 'Say it again.'],
    ['wren', 'Aurel, you owe me forty arrows and an apology.'],
    ['aurel', 'Wren. Bram. Tess. Iggy, put that down. Odile. Linnea, you were right about the weather.'],
    ['sable', 'So the gate stays open a crack. Somebody will have to stand here and watch it.'],
    ['bram', 'Plenty of seats.'],
    ['clunk', 'Well? What are we standing around for? Pull my lever.'],
  ] },
};

// Three talks with each partner. The first is small, the last one matters.
const TALKS = {
  wren: [
    ['Forty arrows', [['wren', 'Thirty eight, thirty nine. You owe me one.'], ['you', 'It is stuck in a slime.'], ['wren', 'I know where it is. I am telling you where I want it to be.'], ['wren', 'In the courier trade you count what goes out and what comes back. It is a good habit. People, too.']]],
    ['The parcel', [['wren', 'I had one parcel left the night we went in. Small box, blue string.'], ['you', 'What was in it?'], ['wren', 'You never look. That is the whole job.'], ['wren', 'It was still in my bag when I came out. I took it round yesterday. She had moved. Her daughter signed for it.'], ['wren', 'Eleven years late. She gave me five stars.']]],
    ['Coming back', [['wren', 'Can I tell you something? I was fast. In the gate, when it went wrong. I could have got out.'], ['you', 'But you went back.'], ['wren', 'For Linnea. She had stopped to write down the temperature.'], ['wren', 'I would do it again. I just wanted someone to have counted it.'], ['you', 'Forty out. Forty back.'], ['wren', 'Yeah. That is the number.']]],
  ],
  bram: [
    ['Route 14', [['bram', 'I packed sandwiches. Cheese, or cheese with regret. That is pickle.'], ['you', 'You made one for Clunk?'], ['bram', 'He put it in the coin slot. We are both pretending it went well.']]],
    ['The regulars', [['bram', 'You learn people on a night bus. The baker. The student who sleeps past her stop.'], ['bram', 'I used to drive round again so she could wake up in the right place.'], ['you', 'Did she ever know?'], ['bram', 'She drives the 14 now. I saw the badge. I sat at the back and did not say a word.']]],
    ['The shield', [['bram', 'You asked where I got the shield. It is the door of my bus.'], ['bram', 'First gate, I stood in that door and held it while they all got off. Thirty one people.'], ['bram', 'Folk call that brave. I was only doing what the sign says. Stand clear of the doors.'], ['you', 'Thirty one people, Bram.'], ['bram', 'Aye. And seven when I went back in. I am still working on the seven.']]],
  ],
  tessa: [
    ['Weak points', [['tessa', 'Everything has a weak point. That wall: bottom left. That bridge: the third bolt.'], ['you', 'And me?'], ['tessa', 'You say yes before the question is finished.'], ['tessa', 'It is not a complaint. Buildings with a bit of give are the ones that stay up.']]],
    ['The hospital', [['tessa', 'People think I like knocking things down. I like the day after.'], ['tessa', 'My favourite job was a car park. Ugly thing. They put a hospital there. Odile works in it.'], ['you', 'Does she know?'], ['tessa', 'I told her the east wing used to be level three, bay nine. She said that explains the draught.']]],
    ['What holds', [['tessa', 'I ran the numbers on us. The squad. Seven people, one gate. It never should have held.'], ['tessa', 'You know what the sums leave out? Bram standing somewhere he should not be able to stand.'], ['tessa', 'I put in a new number for that. I call it B. You have one as well.'], ['you', 'Is it big?'], ['tessa', 'It is structural.']]],
  ],
  iggy: [
    ['Safety first', [['iggy', 'Rule one: never light a fuse you cannot outrun. Rule two: I have never needed rule two.'], ['you', 'Your sleeve is on fire.'], ['iggy', 'That is rule three.']]],
    ['The banned one', [['iggy', 'You want to know about the ban? Harbour district. New Year. I wrote a proposal in the sky.'], ['you', 'That is romantic.'], ['iggy', 'I spelled the name wrong. Somebody else said yes. They are very happy. I get a card every year.']]],
    ['Quiet ones', [['iggy', 'I hated the train, you know. Not the dark. The quiet.'], ['iggy', 'So I built one in my head every night. A firework. Start to finish, every colour.'], ['iggy', 'Eleven years. Four thousand and fifteen of them. I have the drawings now.'], ['you', 'What are you going to do with them?'], ['iggy', 'One a night. From the roof. Somebody out there is having a quiet one.']]],
  ],
  odile: [
    ['Rounds', [['odile', 'Water. Drink it. No, all of it.'], ['you', 'I am fine.'], ['odile', 'Everybody is fine. The graveyard is full of people who were fine. Drink.']]],
    ['Night shift', [['odile', 'The trick to nights is to have one good thing planned for six in the morning.'], ['odile', 'Mine was a bakery on Neon Street. Cinnamon rolls, still hot, the sun coming up between the signs.'], ['you', 'Is it still there?'], ['odile', 'Under a slime until last week. The baker recognised me. He put two in the bag.']]],
    ['The list', [['odile', 'I do keep a list. The ones who were not fine. I know I should not.'], ['you', 'How long is it?'], ['odile', 'Long enough that I stopped going home. It felt rude, to have a home.'], ['odile', 'Pike reads his on Sundays. So now I go and read mine beside him. We have tea.'], ['odile', 'It does not get shorter. It gets lighter. That is a different thing, and it is enough.']]],
  ],
  linnea: [
    ['Forecast', [['linnea', 'Today: cloud, light rain, a sixty percent chance of goblins.'], ['you', 'What happens in the other forty?'], ['linnea', 'Larger goblins.']]],
    ['Footnotes', [['linnea', 'I found my old report in the Guild archive. Somebody had written on it.'], ['linnea', 'In pencil. "She is right. Please, somebody read this." No signature.'], ['you', 'Pike.'], ['linnea', 'I had it framed. It is the best review I ever got.']]],
    ['Twenty one degrees', [['linnea', 'I stopped in the gate to write down the temperature. Wren told you. It is a foolish story.'], ['you', 'What was it?'], ['linnea', 'Twenty one degrees. In the middle of all that, it was a mild spring evening on the other side.'], ['linnea', 'I thought: nothing that wants to hurt us would keep the room so comfortable. It is expecting guests.'], ['linnea', 'I was frightened, and I was right, and I am glad I wrote it down.']]],
  ],
  aurel: [
    ['Names', [['aurel', 'Would you mind telling me yours again?'], ['you', 'I told you this morning.'], ['aurel', 'I know. I remember. I just like hearing one and still having it afterwards.']]],
    ['How it was built', [['aurel', 'I made Clunk from a cigarette machine, a music box and a till. I was a repairman. Rank nothing.'], ['clunk', 'You told me I was descended from clocks.'], ['aurel', 'You are. The till had a clock in it.'], ['clunk', 'I am going to need a minute.']]],
    ['The crown', [['aurel', 'You have not asked if I am sorry.'], ['you', 'Are you?'], ['aurel', 'Every door I opened, somebody lived behind it. I am learning the addresses. I go and knock.'], ['aurel', 'Some of them shout. One made me soup. I would rather the shouting, if I am honest.'], ['you', 'You still go back.'], ['aurel', 'Bram drives me. He says it is on his route.']]],
  ],
};

const LORE = [
  { n: 0, t: 'Vesper City', p: 'Two million people, one river, and rain most evenings. Famous for its lights, its night buses, and being the first city to wake up with a hole in its main square.' },
  { n: 0, t: 'The gates', p: 'A gate is a door that opens from the other side. It stays until whatever is guarding it falls. Small ones close by themselves. The six in Vesper never have.' },
  { n: 0, t: 'The Guild', p: 'Tests, ranks and insures hunters. The test is a needle in a glass box. It measures how much power you have. It has no way to measure what you do with it.' },
  { n: 1, t: 'Echoes', p: 'When a gate takes a hunter, something of them rings on, the way a glass does. Clunk can hear it. A line of three runes is loud enough to call one out, which is why the same archer can arrive five times.' },
  { n: 1, t: 'Old names', p: 'The loudest echoes are eighteen hundred years old. Three kingdoms fought for one empire, and their generals never learned to stop. Ask for help near a gate and one of them turns up with a very large weapon.' },
  { n: 2, t: 'Forgotten things', p: 'Nothing in the Hollow was made there. A statue nobody visited, a train nobody met, a warning nobody read. Each one went on doing its job, harder and harder, waiting for somebody to notice.' },
  { n: 3, t: 'Shades', p: 'A beaten monster does not have to go back. If someone it respects asks it to stay, it can get up as a shade. Most of them seem relieved. Nobody had asked before.' },
  { n: 4, t: 'The price', p: 'A rune machine has to be paid. The first hunter paid in names, because he thought he had plenty. Clunk changed the price to coins afterwards. It has never told anyone what that cost to do.' },
  { n: 5, t: 'The Hollow', p: 'Not a kingdom of monsters. A lost property room the size of a world, kept by a man who could not remember what he had lost.' },
  { n: 6, t: 'After', p: 'There are still gates. There is also a bus that goes to them, a nurse on call, and a very rude machine in the front window of the Guild with a sign that says: ask for the Rank E.' },
];

const PLACES = [
  'Bars, bakeries and more neon than sky. The gate opened in the crossing, so the lights have been red for eleven years and people have learned to walk around it.',
  'The fishing fleet went out one evening and the tide came in behind it. The harbour statue has held the sea wall up ever since. Nobody asked it to stop.',
  'Line 3 never reached its last station. On quiet nights you can hear it go by under the pavement, exactly on time.',
  'The old storm warning tower. It has forty bells and the finest view in Vesper. Every bell was rung on the night of the first gate.',
  'A castle that is not on any map of the city, at the top of a road that was not there before. The moon above it has the wrong face.',
  'The room behind all the other rooms. There is one chair. Everything else on the floor is something somebody lost.',
];

const MON_LORE = {
  slime: 'Mostly puddle. Collects buttons.', goblin: 'Has a job, a lunch box and a union.', hound: 'Will stop chasing you if you throw something. Something expensive.', bigslime: 'Not one slime. A family, holding hands.',
  spider: 'Knits. The webs are the practice pieces.', beetle: 'Polishes its own shell every morning. Resents weather.', thief: 'Steals coins but always leaves a receipt.', bat: 'Hunts by sound. Hates Iggy.',
  shaman: 'Was a vet, once. Still cannot walk past anything hurt.', ogre: 'Angry because its boots do not fit. Nobody makes the size.', drummer: 'Only knows one song. It is, annoyingly, very good.', knight: 'Swore to guard a door. The door is gone. The oath is not.',
  slimeking: 'Ate the contents of a lost property office and developed opinions about ownership.', titan: 'The harbour lifeguard, twelve metres tall. Nobody ever told it that the boats got home by another river.', conductor: 'Has punched the same 194 tickets every night so that no one would have to arrive.',
  queen: 'Rang the bells for the first gate until her hands bled. The city complained about the noise.', dragon: 'Guards the last road. It is not guarding the King from you. It is guarding you from the King.', king: 'The first hunter. He won every time.',
};

// Doors: what you choose between waves. Each one changes the next wave.
const DOORS = {
  quiet: { name: 'Quiet street', desc: 'A normal wave. Repair 3 barrier health on the way.', icon: 'heart', r: 1 },
  imps: { name: 'Loot den', desc: '3 more Loot Imps. Clear it for 40 coins.', icon: 'coin', r: 1 },
  elite: { name: 'Red door', desc: 'An elite joins the wave. Win a better relic and raise a shade.', icon: 'skull', r: 2 },
  odd: { name: 'Strange door', desc: 'Something happens first. Could be good.', icon: 'help', r: 2 },
  gym: { name: 'Training yard', desc: 'Your weakest hero gains 2 merges, and you gain a level.', icon: 'up', r: 1 },
  hollow: { name: 'Hollow door', desc: 'A quarter more monsters and 2 curses on your reels. Win a legendary relic.', icon: 'bolt', r: 3 },
};

// Events behind the strange door. Effects are read by core.effect().
const EVENTS = {
  cart: { who: 'bram', t: 'The night bus', p: 'A bus with no engine rolls up. Bram is at the wheel, looking pleased. "Hop on. Exact change only."', o: [
    { t: 'Pay 30 coins and ride', d: 'Repair 8 barrier health.', cost: 30, fx: { hp: 8 }, s: 'You get off where you got on, but the barrier looks better.' },
    { t: 'Help him push', d: 'Your hunter gains 2 levels.', fx: { lv: 2 }, s: 'It is a heavy bus. You feel it in your arms tomorrow, and in your sword today.' }] },
  vend: { who: 'clunk', t: 'Family reunion', p: 'Another rune machine stands in an alley, unplugged and still humming. "Do not trust it," says Clunk. "That is my cousin."', o: [
    { t: 'Put in 25 coins', d: 'Half the time: a legendary relic. Half the time: nothing.', cost: 25, p: .5, fx: { relic: 3 }, s: 'It rattles, thinks, and spits out something wonderful. Clunk is furious.', no: 'It keeps the coins and plays a sad little tune. "Told you," says Clunk.' },
    { t: 'Kick it', d: 'Gain 20 coins and 1 curse next wave.', fx: { coins: 20, hex: 1 }, s: 'Coins everywhere. Also a smell.' },
    { t: 'Say hello and leave', d: 'Your partner power is ready.', fx: { pw: 100 }, s: 'The cousin blinks its lights. Clunk pretends not to be moved.' }] },
  goblin: { who: 'goblin', t: 'Lunch break', p: 'A goblin sits on a wall with a lunch box. It holds up one finger: five more minutes.', o: [
    { t: 'Sit down and share lunch', d: 'It joins you as a shade.', fx: { shade: 'goblin' }, s: 'Egg sandwiches. When the break is over it picks up its club and stands on your side.' },
    { t: 'Take the lunch box', d: 'Gain 35 coins.', fx: { coins: 35 }, s: 'It was full of coins. You feel bad about it for a whole street.' }] },
  sable: { who: 'sable', t: 'A friendly match', p: 'Sable Crane leans on a wall. "One round. If you touch me, you win. Nobody has touched me in six years."', o: [
    { t: 'Fight her', d: 'Half the time: a new skill level and 2 hunter levels. Otherwise lose 3 barrier health.', p: .5, fx: { lv: 3 }, s: 'You trip, and your elbow gets her on the nose. She laughs for the first time since the posters.', bad: { hp: -3 }, no: 'You wake up in a flower bed. "Good footwork," she says. It was not.' },
    { t: 'Ask her for advice', d: 'All your shades gain a level, and Overdrive is ready.', fx: { shades: 1, ult: 100 }, s: '"Stop counting how strong you are. Count who is next to you." She looks surprised that she said it.' }] },
  bakery: { who: 'odile', t: 'Six in the morning', p: 'One window is lit on the whole street, and it smells of cinnamon. Odile is already in the queue.', o: [
    { t: 'Buy rolls for everyone', d: 'All heroes gain 1 merge.', cost: 25, fx: { mergeAll: 1 }, s: 'Nobody talks for four minutes. It is the best part of the run.' },
    { t: 'Just the one', d: 'Repair 4 barrier health.', fx: { hp: 4 }, s: 'Still hot. You eat it on the barrier and fix a crack with your free hand.' }] },
  crate: { who: 'tessa', t: 'Bottom left', p: 'A vault door, two metres thick. Tessa knocks on it like a doctor. "Bottom left. Or we could just use the key under the mat."', o: [
    { t: 'Bottom left', d: 'Win a rare relic and lose 2 barrier health.', fx: { relic: 2, hp: -2 }, s: 'The door falls beautifully. So does some of the street.' },
    { t: 'Use the key', d: 'Gain 28 coins.', fx: { coins: 28 }, s: 'Inside: petty cash and a note that says "well done for checking".' }] },
  sky: { who: 'iggy', t: 'Test launch', p: 'Iggy has built something the size of a car. "It is either a firework or a signal to every monster in the district. Shall we?"', o: [
    { t: 'Light it', d: 'Half the time: a UR guest joins you. Otherwise 2 curses next wave.', p: .5, fx: { hero: 'legend' }, s: 'The sky goes gold. Somebody very old and very strong comes to see who made it.', bad: { hex: 2 }, no: 'It goes sideways. "That was the signal one," says Iggy.' },
    { t: 'Take it apart', d: 'Add 1 wild rune to your reels.', fx: { wild: 1 }, s: 'In the middle of the powder there is one bright star rune. "So THAT is where I left it."' }] },
  report: { who: 'linnea', t: 'Tomorrow, today', p: 'Linnea hands you a forecast for the next ten minutes. Parts of it are crossed out. Parts of it are about you.', o: [
    { t: 'Read it', d: '2 free rerolls, and your partner power is ready.', fx: { reroll: 2, pw: 100 }, s: 'You now know when it will rain. It is a small thing, and it helps.' },
    { t: 'Do not read it', d: 'Gain 2 heroes.', fx: { hero: 'any', hero2: 'any' }, s: '"Good," she says. "The forecast said you would say that, and that two people would like you for it."' }] },
  desk: { who: 'pike', t: 'Form 27', p: 'Marlo Pike has set up a desk in the middle of the road. "You have closed gates without a permit. There is a fine. There is also a refund. They are different queues."', o: [
    { t: 'Pay the fine', d: 'Pay 40 coins. Spins this wave cost 3 less, and gain a rare relic.', cost: 40, fx: { relic: 2, cheap: 3 }, s: 'He stamps it three times and slides something across from lost property. "This was unclaimed."' },
    { t: 'Queue for the refund', d: 'Gain 24 coins.', fx: { coins: 24 }, s: 'There is nobody else in the queue. It still takes a while.' }] },
  well: { who: 'king', t: 'A voice in the well', p: 'A dry well, and a voice at the bottom of it. "Give me a name and I will give you strength. Any name. I have run out."', o: [
    { t: 'Give it the name of a hero', d: 'Lose your weakest hero. Every other hero gains 2 merges.', need: 'two', fx: { lose: 1, mergeAll: 2 }, s: 'It says the name over and over, carefully, like someone learning to read.' },
    { t: 'Give it a wrong name', d: 'Gain 1 curse next wave and 45 coins.', fx: { hex: 1, coins: 45 }, s: '"Bartholomew," says the well, delighted. Coins come up on the bucket.' },
    { t: 'Walk away', d: 'Nothing happens.', fx: {}, s: 'It does not call after you. That is somehow worse.' }] },
  arrows: { who: 'wren', t: 'Lost and found', p: 'Wren is halfway up a lamp post, pulling out an arrow. "Eleven years! Same post! Hold this ladder, will you?"', o: [
    { t: 'Hold the ladder', d: 'Gain your archer with 2 stars.', fx: { hero: 'archer2' }, s: 'She drops down with four arrows and an old friend who heard the noise.' },
    { t: 'Look at the view instead', d: '+2 nudges and 1 free reroll.', fx: { nudge: 2, reroll: 1 }, s: 'From up here the reels make more sense. So do most things.' }] },
  mirror: { who: 'clunk', t: 'The machine asks for a favour', p: '"My second reel sticks," says Clunk, not looking at you. "It has stuck since Aurel. You could hit it. Gently. If you want."', o: [
    { t: 'Fix the reel', d: 'Swap your rarest runes for 1 wild rune.', fx: { trim: 1, wild: 1 }, s: 'A click, then a purr. "We will never speak of this," says Clunk.' },
    { t: 'Polish the lever', d: 'Gain 30 coins.', fx: { coins: 30 }, s: 'It coughs up thirty coins it had been saving. "Tip," it says.' }] },
  ticket: { who: 'conductor', t: 'Ticket inspection', p: 'A thin figure in a cap steps out of the wall. "Tickets, please." You do not have a ticket. You have never had a ticket.', o: [
    { t: 'Show it your Guild card', d: 'Half the time: 60 coins. Otherwise lose 15 coins.', p: .5, fx: { coins: 60 }, s: 'It reads "Rank E" and is so moved that it refunds you every journey you never took.', bad: { coins: -15 }, no: '"This is a library card," it says. It is. There is a fine.' },
    { t: 'Ask how long it has been on shift', d: 'All your shades gain a level.', fx: { shades: 1 }, s: 'It thinks for a long time. "Is it still raining?" You tell it yes. It lets some of your friends ride for free.' }] },
  child: { who: 'pike', t: 'Lost child', p: 'A small girl stands under a street lamp, holding a toy dragon. "I am not lost," she says. "I am waiting for the bus."', o: [
    { t: 'Wait with her', d: 'Repair 6 barrier health.', fx: { hp: 6 }, s: 'The 14 comes round the corner a minute later. The driver waves. She waves back at everyone.' },
    { t: 'Ask about the dragon', d: 'Gain a rare relic.', fx: { relic: 2 }, s: 'She tells you all of it, start to finish. Then she gives you the dragon, because you listened.' }] },
};

// What Clunk mutters beside the reels.
const QUIPS = {
  win: ['There we go.', 'I helped.', 'Do that again.', 'Somebody is awake.'],
  big: ['Did you SEE that?', 'I felt that in my springs!', 'Write that one down.', 'Ha! Rank E, they said.'],
  dry: ['That was a practice spin.', 'The runes are shy.', 'Not my fault. Slightly my fault.', 'It builds character.'],
  hot: ['Do not stop now.', 'I am getting warm.', 'Oh, we are COOKING.', 'Keep your hand on that lever.'],
  low: ['The barrier is making a noise.', 'Less spinning, more surviving.', 'I am bolted down, you know. I cannot run.'],
  boss: ['That is a big one.', 'I knew it when it was small.', 'Aim for the middle.'],
  oath: ['They swore it under a peach tree. Now duck.', 'Old friends. The dangerous kind.', 'Look at them. Eighteen hundred years and still showing off.'],
  broke: ['I do not take credit.', 'Coins, rookie. I run on coins.', 'Kill something shiny.'],
  legend: ['I did not know I still had that in me.', 'Everybody stand up straight.'],
  hold: ['Good choice.', 'Bold.', 'I would have held the other one.'],
};

Object.assign(MM, { PALS, PAL_AT, FOLK, NAMES, CHAPTERS, SCENES, TALKS, LORE, PLACES, MON_LORE, DOORS, EVENTS, QUIPS });
})();
