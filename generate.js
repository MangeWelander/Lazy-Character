/* Random level 1 characters, SRD 5.1 (2014) rules. Races, classes, subclasses, spells and the Acolyte come from the SRD.
   The other backgrounds are our own, put together the way the SRD lets you customize one: two skills, two tools or languages, a feature.
   Everything is picked so the numbers add up: standard array, race bonuses, class and background proficiencies, starting gear and spells.
   Names, backstories, personality lines, background features and trait summaries were written for this sheet. */
const G = (() => {
  const split = t => t.split('|').map(x => x.trim());
  const at = xs => xs[die(xs.length) - 1];
  const some = (xs, n) => { const a = [...xs], out = []; while (a.length && out.length < n) out.push(...a.splice(die(a.length) - 1, 1)); return out; };
  const between = (a, b) => a + die(b - a + 1) - 1;

  /* ---- Races ---- */
  const DARK = ['Darkvision', 'You see in dim light within 60 feet as if it were bright, and in darkness as if it were dim.'];
  const FEY = ['Fey Ancestry', 'Advantage on saves against being charmed, and magic can’t put you to sleep.'];
  const TRANCE = ['Trance', 'You meditate for 4 hours instead of sleeping for 8.'];
  const LUCKY = [['Lucky', 'When you roll a 1 on an attack, check or save, reroll the die and use the new roll.'], ['Brave', 'Advantage on saves against being frightened.'], ['Halfling Nimbleness', 'You can move through the space of any creature larger than you.']];
  const DWARF = [DARK, ['Dwarven Resilience', 'Advantage on saves against poison, and resistance to poison damage.'], ['Stonecunning', 'On History checks about stonework you are proficient and add double your proficiency bonus.']];
  const CUNNING = ['Gnome Cunning', 'Advantage on Intelligence, Wisdom and Charisma saves against magic.'];
  const looks = (age, cm, kg, skin) => ({ age, cm, kg, skin: split(skin) });
  const L = {
    dwarf: looks([40, 180], [120, 145], [60, 90], 'Ruddy | Deep brown | Tan | Pale'), elf: looks([90, 350], [155, 185], [45, 70], 'Copper | Pale | Bronze | Olive'),
    halfling: looks([20, 80], [85, 100], [17, 21], 'Tan | Freckled | Brown | Rosy'), human: looks([18, 55], [155, 195], [52, 100], 'Dark brown | Tan | Pale | Olive | Brown'), dragonborn: looks([15, 45], [185, 210], [100, 140], 'Scaled'),
    gnome: looks([40, 200], [95, 115], [17, 21], 'Tan | Brown | Pale | Weathered'), halforc: looks([14, 40], [170, 205], [75, 125], 'Grey-green | Grey | Olive green'), tiefling: looks([18, 60], [155, 195], [52, 95], 'Deep red | Violet | Ashen | Brown'),
  };
  const N = {
    dwarf: ['Brunda | Torvek | Hilgrid | Dorrim | Kettra | Baldrek | Ygna | Orbrek | Marda | Grumli', 'Ironkettle | Stonebrow | Deepanvil | Coalbeard | Hammerhand | Goldvein'],
    elf: ['Saelihn | Ilvaren | Thessaly | Caelith | Nimuel | Faelar | Orisel | Lythien | Aravel | Mirauel', 'Dawnwhisper | Silverbough | Nightbrook | Starfallow | Mistwalker | Leafmantle'],
    halfling: ['Pip | Rosalind | Tobbin | Merrily | Corwick | Daisy | Fennimore | Willa | Bramble | Osgood', 'Hedgerow | Butterbun | Thistledown | Quickstep | Honeypot | Applecheek'],
    human: ['Mirela | Aldous | Sanna | Corvin | Ysolde | Tomas | Adaeze | Hakan | Ravenna | Emeric | Nadia | Bastian', 'Ashgrove | Vance | Marlowe | Thorne | Okoro | Blackwater | Lindqvist | Harrow'],
    dragonborn: ['Arzhan | Karveth | Sorassa | Thavrix | Belixa | Rokhan | Nyssarra | Durrakh', 'Cinderscale | Vorathiel | Stormjaw | Ashenwing | Kharzul'],
    gnome: ['Fizzwick | Nettie | Bodwin | Tinkla | Ellwin | Pocket | Zibby | Orrin | Lorra', 'Cogsworth | Bumblethatch | Glimmergear | Nickelby | Sparkwhistle'],
    halfelf: ['Tilda | Lucan | Elira | Rowan | Maelis | Joren | Sephine | Davrin', 'Ashgrove | Wintermere | Vale | Brightwater | Fenwick'],
    halforc: ['Grasha | Mordug | Ulka | Tharn | Yevra | Korrag | Borga | Dench', 'Bonebreaker | Redtusk | Ironhide | Stoneshoulder | Wolfsbane'],
    tiefling: ['Azarel | Lilivex | Mordecai | Nyx | Cassiel | Verity | Damaris | Solace', 'Emberfall | Nightshade | Vesper | Hollow | Brimwell'],
  };
  const ELFW = ['longswords', 'shortswords', 'shortbows', 'longbows'];
  const DRAGONS = { Black: ['acid', '5 by 30 foot line', 'Dexterity'], Blue: ['lightning', '5 by 30 foot line', 'Dexterity'], Brass: ['fire', '5 by 30 foot line', 'Dexterity'], Bronze: ['lightning', '5 by 30 foot line', 'Dexterity'], Copper: ['acid', '5 by 30 foot line', 'Dexterity'], Gold: ['fire', '15-foot cone', 'Dexterity'], Green: ['poison', '15-foot cone', 'Constitution'], Red: ['fire', '15-foot cone', 'Dexterity'], Silver: ['cold', '15-foot cone', 'Constitution'], White: ['cold', '15-foot cone', 'Constitution'] };
  const RACES = {
    'Hill dwarf': { up: { con: 2, wis: 1 }, names: N.dwarf, look: L.dwarf, lang: ['Dwarvish'], dark: 60, resist: 'poison', weapons: ['battleaxes', 'handaxes', 'light hammers', 'warhammers'], tools: () => [at(['Smith’s tools', 'Brewer’s supplies', 'Mason’s tools'])], traits: [...DWARF, ['Dwarven Toughness', 'Your hit point maximum is 1 higher for each level. The sheet counts this for you.']] },
    'High elf': { up: { dex: 2, int: 1 }, names: N.elf, look: L.elf, lang: ['Elvish'], extraLang: 1, dark: 60, skills: ['perception'], weapons: ELFW, cantrip: [['Fire Bolt', 'Mage Hand', 'Prestidigitation', 'Minor Illusion', 'Light'], 'int'], traits: [DARK, FEY, TRANCE] },
    'Lightfoot halfling': { up: { dex: 2, cha: 1 }, small: 1, lucky: 1, names: N.halfling, look: L.halfling, lang: ['Halfling'], traits: [...LUCKY, ['Naturally Stealthy', 'You can try to hide behind a creature at least one size larger than you.']] },
    Human: { up: { str: 1, dex: 1, con: 1, int: 1, wis: 1, cha: 1 }, names: N.human, look: L.human, lang: [], extraLang: 1, traits: [] },
    Dragonborn: { up: { str: 2, cha: 1 }, names: N.dragonborn, look: L.dragonborn, lang: ['Draconic'], dragon: 1, traits: [] },
    'Rock gnome': { up: { int: 2, con: 1 }, small: 1, names: N.gnome, look: L.gnome, lang: ['Gnomish'], dark: 60, tools: () => ['Tinker’s tools'], traits: [DARK, CUNNING, ['Artificer’s Lore', 'Add double your proficiency bonus to History checks about magic items, alchemical objects and devices.'], ['Tinker', 'With 1 hour and 10 gp you build a Tiny clockwork toy, fire starter or music box. It works for 24 hours, and you can have three at once.']] },
    'Half-elf': { up: { cha: 2 }, free: 2, names: N.halfelf, look: L.human, lang: ['Elvish'], extraLang: 1, dark: 60, anySkills: 2, traits: [DARK, FEY] },
    'Half-orc': { up: { str: 2, con: 1 }, names: N.halforc, look: L.halforc, lang: ['Orc'], dark: 60, skills: ['intimidation'], traits: [DARK, ['Relentless Endurance', 'When you drop to 0 hit points but aren’t killed outright, you drop to 1 instead.', 1, 'long'], ['Savage Attacks', 'On a critical hit with a melee weapon, roll one of the weapon’s damage dice one more time and add it.']] },
    Tiefling: { up: { cha: 2, int: 1 }, names: N.tiefling, look: L.tiefling, lang: ['Infernal'], dark: 60, resist: 'fire', cantrip: [['Thaumaturgy'], 'cha'], traits: [DARK] },
  };

  /* ---- Gear ---- */
  const LB = { Club: 2, Dagger: 1, Handaxe: 2, Javelin: 2, Mace: 4, Quarterstaff: 4, Dart: .25, 'Light crossbow': 5, Shortbow: 2, Greataxe: 7, Greatsword: 6, Longsword: 3, Rapier: 2, Scimitar: 3, Shortsword: 2, Warhammer: 2, Longbow: 2, 'Light hammer': 2, Maul: 10, Halberd: 6, Battleaxe: 4 };
  const SMALLER = { Greataxe: 'Battleaxe', Greatsword: 'Battleaxe', Maul: 'Battleaxe', Halberd: 'Battleaxe', Longbow: 'Shortbow' }; // heavy weapons are clumsy for Small races
  const SUIT = { leather: ['Leather armor', 10], studded: ['Studded leather armor', 13], scale: ['Scale mail', 45], chain: ['Chain mail', 55] };
  const PACK = {
    Explorer: [59, 'Backpack, bedroll, mess kit, tinderbox, 10 torches, 10 days of rations, waterskin, 50 feet of hempen rope'],
    Dungeoneer: [61.5, 'Backpack, crowbar, hammer, 10 pitons, 10 torches, tinderbox, 10 days of rations, waterskin, 50 feet of hempen rope'],
    Burglar: [47.5, 'Backpack, 1,000 ball bearings, 10 feet of string, bell, 5 candles, crowbar, hammer, 10 pitons, hooded lantern, 2 flasks of oil, 5 days of rations, tinderbox, waterskin, 50 feet of hempen rope'],
    Entertainer: [38, 'Backpack, bedroll, 2 costumes, 5 candles, 5 days of rations, waterskin, disguise kit'],
    Priest: [22, 'Backpack, blanket, 10 candles, tinderbox, alms box, 2 blocks of incense, censer, vestments, 2 days of rations, waterskin'],
    Scholar: [10.5, 'Backpack, book of lore, ink and pen, 10 sheets of parchment, small bag of sand, small knife'],
  };
  const AMMO = { 'Light crossbow': ['Crossbow bolts', 1.5], Shortbow: ['Arrows', 1], Longbow: ['Arrows', 1] };
  const INSTR = ['Lute', 'Flute', 'Lyre', 'Drum', 'Viol', 'Pan flute'];
  const ILB = { Lute: 2, Flute: 1, Lyre: 2, Drum: 3, Viol: 1, 'Pan flute': 2 };

  /* ---- Classes. Scores go to abilities in the order given. ---- */
  const SIMPLE = 'Simple weapons', BOTH = 'Simple weapons, martial weapons', CASTER = 'Daggers, darts, slings, quarterstaffs, light crossbows';
  const CLASS = {
    Barbarian: () => ({ order: 'str con dex wis cha int', skills: [2, 'animal athletics intimidation nature perception survival'], train: 'light medium shields', wp: BOTH, armor: 'barbarian', weapons: [[at(['Greataxe', 'Maul']), 1], ['Handaxe', 2], ['Javelin', 4]], pack: 'Explorer' }),
    Bard: () => { const own = some(INSTR, 3); return { order: 'cha dex con wis int str', skills: [3, Object.keys(SKILLS).join(' ')], train: 'light', wp: 'Simple weapons, hand crossbows, longswords, rapiers, shortswords', tools: own, armor: 'leather', weapons: [['Rapier', 1], ['Dagger', 1]], pack: 'Entertainer', gear: [[own[0], ILB[own[0]]]],
      cantrips: [2, ['Vicious Mockery'], 'Mage Hand | Minor Illusion | Prestidigitation | Message | Light | Dancing Lights'], spells: [4, [at(['Healing Word', 'Cure Wounds'])], 'Faerie Fire | Sleep | Thunderwave | Charm Person | Heroism | Hideous Laughter | Disguise Self | Detect Magic | Bane | Feather Fall'] }; },
    Cleric: () => ({ sub: 'Life Domain', order: 'wis str con cha dex int', skills: [2, 'history insight medicine persuasion religion'], train: 'light medium heavy shields', wp: SIMPLE, armor: 'chain', shield: 1, weapons: [['Mace', 1], ['Light crossbow', 1]], pack: 'Priest', gear: [['Holy symbol', 1, 1]],
      cantrips: [3, ['Sacred Flame'], 'Guidance | Light | Spare the Dying | Thaumaturgy | Resistance | Mending'], spells: ['wis', ['Healing Word'], 'Guiding Bolt | Shield of Faith | Inflict Wounds | Command | Sanctuary | Detect Magic | Bane'], always: ['Bless', 'Cure Wounds'] }),
    Druid: () => ({ order: 'wis con dex int cha str', skills: [2, 'arcana animal insight medicine nature perception religion survival'], train: 'light medium shields', wp: 'Clubs, daggers, darts, javelins, maces, quarterstaffs, scimitars, sickles, slings, spears', tools: ['Herbalism kit'], lang: ['Druidic'], armor: 'leather', shield: 1, weapons: [['Scimitar', 1]], pack: 'Explorer', gear: [['Druidic focus (yew wand)', 1, 1], ['Wooden shield', 6, 1]],
      cantrips: [2, [at(['Produce Flame', 'Poison Spray'])], 'Druidcraft | Guidance | Shillelagh | Mending | Resistance'], spells: ['wis', [at(['Cure Wounds', 'Healing Word'])], 'Entangle | Faerie Fire | Goodberry | Thunderwave | Speak with Animals | Fog Cloud | Detect Magic | Longstrider | Charm Person'] }),
    Fighter: () => at([
      () => ({ order: 'str con dex wis cha int', style: 'Dueling', armor: 'chain', shield: 1, weapons: [['Longsword', 1], ['Handaxe', 2]] }),
      () => ({ order: 'str con dex wis cha int', style: at(['Defense', 'Great Weapon Fighting']), armor: 'chain', weapons: [[at(['Greatsword', 'Maul', 'Halberd']), 1], ['Light hammer', 1], ['Handaxe', 2]] }),
      () => ({ order: 'dex con wis str cha int', style: 'Defense', armor: 'leather', weapons: [['Longbow', 1], ['Rapier', 1], ['Shortsword', 1]] }),
    ])(),
    Monk: () => { const tool = at(['Calligrapher’s supplies', 'Cook’s utensils', 'Painter’s supplies', 'Flute']); return { order: 'dex wis con str int cha', skills: [2, 'acrobatics athletics history insight religion stealth'], train: '', wp: 'Simple weapons, shortswords', tools: [tool], armor: 'monk', weapons: [['Unarmed strike', 0], [at(['Quarterstaff', 'Shortsword']), 1], ['Dart', 10]], pack: 'Dungeoneer' }; },
    Paladin: () => ({ order: 'str cha con wis dex int', skills: [2, 'athletics insight intimidation medicine persuasion religion'], train: 'light medium heavy shields', wp: BOTH, armor: 'chain', shield: 1, weapons: [[at(['Longsword', 'Warhammer']), 1], ['Javelin', 5]], pack: 'Priest', gear: [['Holy symbol', 1, 1]] }),
    Ranger: () => { const [foe, tongue] = at(RANGER_FOES), land = at(['Forest', 'Mountain', 'Swamp', 'Coast', 'Grassland', 'Desert', 'Arctic']); return { order: 'dex wis con str int cha', skills: [3, 'animal athletics insight investigation nature perception stealth survival'], train: 'light medium shields', wp: BOTH, lang: [tongue], armor: 'leather', weapons: [['Longbow', 1], ['Shortsword', 2]], pack: 'Explorer',
      notes: [['Favored enemy: ' + foe, `Your chosen enemy. You also learned ${tongue}. See Favored Enemy above for the rules.`], ['Favored terrain: ' + land, 'Your chosen terrain. See Natural Explorer above for the rules.']] }; },
    Rogue: () => ({ order: 'dex con wis cha int str', skills: [4, 'acrobatics athletics deception insight intimidation investigation perception performance persuasion sleight stealth'], must: ['stealth'], expert: 2, train: 'light', wp: 'Simple weapons, hand crossbows, longswords, rapiers, shortswords', tools: ['Thieves’ tools'], lang: ['Thieves’ cant'], armor: 'leather', weapons: [['Rapier', 1], ['Shortbow', 1], ['Dagger', 2]], pack: 'Burglar', gear: [['Thieves’ tools', 1]] }),
    Sorcerer: () => ({ sub: 'Draconic Bloodline', dragonPick: true, lang: ['Draconic'], order: 'cha con dex wis int str', skills: [2, 'arcana deception insight intimidation persuasion religion'], train: '', wp: CASTER, armor: 'draconic', weapons: [['Light crossbow', 1], ['Dagger', 2]], pack: at(['Dungeoneer', 'Explorer']), gear: [['Arcane focus (crystal)', 1, 1]],
      cantrips: [4, [at(['Fire Bolt', 'Ray of Frost', 'Shocking Grasp'])], 'Mage Hand | Prestidigitation | Light | Minor Illusion | Message | Chill Touch | Poison Spray'], spells: [2, [at(['Magic Missile', 'Burning Hands', 'Thunderwave'])], 'Shield | Sleep | Charm Person | Disguise Self | False Life'] }),
    Warlock: () => ({ sub: 'The Fiend', order: 'cha con dex wis int str', skills: [2, 'arcana deception history intimidation investigation nature religion'], train: 'light', wp: SIMPLE, armor: 'leather', weapons: [['Light crossbow', 1], [at(['Mace', 'Quarterstaff']), 1], ['Dagger', 2]], pack: 'Scholar', gear: [['Arcane focus (rod)', 2, 1]],
      cantrips: [2, ['Eldritch Blast'], 'Mage Hand | Minor Illusion | Prestidigitation | Chill Touch'], spells: [2, [at(['Hellish Rebuke', 'Burning Hands'])], 'Charm Person | Command | Comprehend Languages | Expeditious Retreat | Illusory Script | Protection from Evil and Good | Unseen Servant'] }),
    Wizard: () => ({ order: 'int con dex wis cha str', skills: [2, 'arcana history insight investigation medicine religion'], train: '', wp: CASTER, armor: 'none', weapons: [[at(['Quarterstaff', 'Dagger']), 1]], pack: 'Scholar', gear: [['Spellbook', 3, 1], ['Arcane focus (orb)', 3, 1]],
      cantrips: [3, [at(['Fire Bolt', 'Ray of Frost'])], 'Mage Hand | Prestidigitation | Light | Minor Illusion | Message | Mending'], spells: [6, ['Mage Armor', 'Magic Missile', 'Shield'], 'Sleep | Detect Magic | Find Familiar | Identify | Burning Hands | Thunderwave | Feather Fall | Charm Person | Comprehend Languages | Unseen Servant'], prepare: 'int' }),
  };
  const RANGER_FOES = [['Dragons', 'Draconic'], ['Fey', 'Sylvan'], ['Fiends', 'Infernal'], ['Giants', 'Giant'], ['Elementals', 'Primordial'], ['Aberrations', 'Deep Speech']];

  /* ---- Backgrounds: skills, tools, languages, gold, gear, feature, where it began, bonds ---- */
  const GAMES = ['Dice set', 'Playing card set'], CRAFT = ['Carpenter’s tools', 'Cobbler’s tools', 'Potter’s tools', 'Weaver’s tools', 'Jeweler’s tools'];
  const BACK = {
    Acolyte: { s: 'insight religion', lang: 2, gp: 15, gear: [['Prayer book', 5], ['Incense, 5 sticks', 0], ['Vestments', 4], ['Common clothes', 3]], f: ['Shelter of the Faithful', 'Temples of your faith give you and your companions free healing and care, and support you (only you) at a modest standard of living. Priests of your home temple will help if it isn’t dangerous.'], past: ['I was left on the temple steps and raised by people who never stopped singing.', 'I kept the candles lit in a shrine nobody visited, until somebody did.'], bond: ['The relic stolen from my temple is out there, and I will carry it home.', 'The old priest who raised me is ill, and I owe every kindness back.'] },
    'Con artist': { s: 'deception sleight', tools: ['Disguise kit', 'Forgery kit'], gp: 15, gear: [['Fine clothes', 6], ['Disguise kit', 3], ['Three business cards, three names', 0]], f: ['Read the Room', 'After a few minutes of small talk, the GM tells you one thing the person in front of you wants.'], past: ['I sold the same bridge to three merchants in one afternoon. The fourth was a judge.', 'I played a lost heir so well that the family still writes to me.'], bond: ['I took everything from someone who trusted me, and I mean to repay it.', 'My old partner knows my real name. I have to find them first.'] },
    Burglar: { s: 'deception stealth', tools: ['Thieves’ tools', ...GAMES.slice(1)], gp: 15, gear: [['Soot-black gloves', 0], ['Coil of thin wire', 1], ['Common clothes', 3]], f: ['Quiet Buyers', 'In any town of some size you know where to sell a thing without questions, at half its price.'], past: ['I opened locks for a crew that left me behind when the bells rang.', 'I carried parcels through the sewers and never asked what was inside. Then one of them spoke.'], bond: ['Somebody sold us out that night. I want a name.', 'I send half of what I earn to the family of a friend who didn’t make it.'] },
    'Stage performer': { s: 'acrobatics performance', tools: ['Disguise kit'], instr: 1, gp: 15, gear: [['Poster with my name on it', 0], ['Costume', 4]], f: ['They Know the Song', 'Your reputation got here first. Once in each new town, somebody buys you a meal and tells you the local gossip.'], past: ['I grew up in a travelling show, between the knife thrower and the bear.', 'I was famous for one summer in one town, and I have been chasing it since.'], bond: ['My old troupe is scattered, and I will bring them back together.', 'A rival stole my best song. I will write a better one about them.'] },
    'Village champion': { s: 'animal survival', tools: ['Land vehicles'], craft: 1, gp: 10, gear: [['Pitchfork head on a cord', 1], ['Jar of honey from home', 1], ['Common clothes', 3]], f: ['One of Us', 'Farmers, herders and millers talk to you as an equal, and tell you what they would never tell a lord or a guard.'], past: ['I stood in the road when the tax riders came, and to my surprise everyone stood with me.', 'I pulled four children out of a flooded mill. They tell it as if it was nine.'], bond: ['My village gave me its last good boots. I will not fail it.', 'The tyrant I defied is still looking for me, and for those who helped.'] },
    Craftsperson: { s: 'insight persuasion', craft: 1, lang: 1, gp: 15, gear: [['Half-finished masterpiece', 1], ['Traveler’s clothes', 4]], f: ['Maker’s Eye', 'Study a crafted object for a minute and you can tell how old it is, how well it was made and roughly where.'], past: ['I finished my apprenticeship with a masterpiece that my master signed.', 'I fixed the mayor’s clock and found a map folded behind the gears.'], bond: ['I will make one thing so fine that my name outlives me.', 'My workshop burned down. I need coin, and the one who lit the match.'] },
    Recluse: { s: 'medicine religion', tools: ['Herbalism kit'], lang: 1, gp: 5, gear: [['Diary of small observations', 1], ['Wool blanket', 3], ['Common clothes', 3], ['Herbalism kit', 3]], f: ['A Dry Place', 'Given an hour outdoors, you find a dry and hidden spot where you and your companions can rest.'], past: ['I lived six years in a cave with a spring, and the spring answered questions.', 'I went into the hills to be forgotten. Something up there remembered me.'], bond: ['What I learned alone could hurt the world, so I must find out who else knows.', 'A stranger once brought me bread all winter. I left to find out who it was.'] },
    Highborn: { s: 'history persuasion', tools: GAMES.slice(1), lang: 1, gp: 25, gear: [['Fine clothes', 6], ['Family brooch', 0], ['Unopened letter from home', 0]], f: ['Proper Manners', 'You know the titles, feuds and marriages of the great families in your region, and what to say at their tables.'], past: ['I was the third child, spare to the spare, so nobody noticed when I left.', 'My family lost the castle in a card game. I was in the next room, winning at another.'], bond: ['I will win back my family’s name, whatever they think of mine.', 'The servants who raised me are my true family.'] },
    'Wilderness guide': { s: 'athletics survival', instr: 1, lang: 1, gp: 10, gear: [['Hand-drawn trail map', 0], ['Whistle carved from horn', 0], ['Traveler’s clothes', 4]], f: ['Weather Sense', 'You can tell what the weather will be until this time tomorrow, and whether a path was used in the last few days.'], past: ['I walked with the herds until the winter they didn’t come back.', 'I guided strangers over the pass. One of them paid me in a key.'], bond: ['Something is poisoning the land I come from, and I will find it.', 'I am the last who remembers our songs, so I sing them everywhere.'] },
    Scholar: { s: 'arcana history', lang: 2, gp: 10, gear: [['Ink and quill', 0], ['Overdue library book', 3], ['Common clothes', 3]], f: ['Footnotes', 'Give you a few minutes with a text and you can tell whether it is genuine, what it leaves out and who might own another copy.'], past: ['I catalogued a library for ten years and found one book that wasn’t there the day before.', 'I corrected my professor in public. I was right, and that was the problem.'], bond: ['A letter from a dead colleague asks a question. I have to answer it.', 'The library that taught me burned, and I am rebuilding it from memory.'] },
    Deckhand: { s: 'athletics perception', tools: ['Navigator’s tools', 'Water vehicles'], gp: 10, gear: [['Rope I spliced myself, 50 feet', 5], ['Brass button from my first ship', 0], ['Common clothes', 3]], f: ['Harbor Talk', 'In any port you can find out within an hour which ships came in, what they carry and who is hiring.'], past: ['I was the only one awake the night our ship sailed past an island that isn’t on any chart.', 'I jumped overboard to win a bet and surfaced three days later.'], bond: ['My old captain is marooned somewhere, and I have half the map.', 'I lost my ship to pirates. I know the flag.'] },
    Veteran: { s: 'athletics intimidation', tools: ['Land vehicles', GAMES[0]], gp: 10, gear: [['Dented tin cup', 0], ['Discharge papers', 0], ['Common clothes', 3]], f: ['Old Comrades', 'In most garrisons and taverns somebody served where you did, or knew a person who did. They share their table and the news.'], past: ['I held a bridge with eleven others. I was the one who wrote to their families.', 'I was a quartermaster’s runner until the day there was nobody else left to give orders.'], bond: ['I carry twelve names, and I will make the peace worth it.', 'The officer who gave that order is rich now. I would like a word.'] },
    'Street kid': { s: 'sleight stealth', tools: ['Disguise kit', 'Thieves’ tools'], gp: 10, gear: [['Chalk for marking doors', 0], ['Key that fits nothing yet', 0], ['Common clothes', 3]], f: ['Eyes on the Corner', 'Children, beggars and street sellers watch the city for you. For a few coppers they tell you who went where today.'], past: ['I slept above a bakery because the chimney was warm, and learned to read from flour sacks.', 'I ran with eleven other kids. We had one coat and took turns.'], bond: ['Nobody in my city will sleep in the cold again, if I have a say.', 'I owe my life to another street kid who vanished. I am still looking.'] },
  };
  const TRAITS = split('I name every animal I meet, including the ones trying to eat me. | I count the exits before I sit down. | I laugh at the worst possible moments. | I keep a tally of favors owed, in both directions. | I can’t pass a locked door without wondering. | I talk to my gear when I think nobody is listening. | I always cook for the group, and I am not good at it. | I say little, and then too much all at once. | I collect one small stone from every place I have been. | I am very polite to people I don’t trust. | I bet on everything, mostly with myself. | I sleep badly, so I take the first watch and often the second. | I quote proverbs that I have clearly made up. | I get up before dawn and think everyone should.');
  const IDEALS = { good: split('Kindness. Nobody should have to earn being helped. | Mercy. Anyone can turn around, if someone leaves the door open. | Protection. If I can stand in front of it, I will.'), lawful: split('Honor. My word is the one thing nobody can take from me. | Order. Rules are how strangers learn to trust each other.'), chaotic: split('Freedom. No crown is worth a cage. | Change. If it has always been done this way, try another.'), neutral: split('Curiosity. I want to see what is behind the last door. | Balance. Every debt gets paid in the end. | Friendship. Causes come and go, but people stay.') };
  const FLAWS = split('I can’t resist a dare. | I never admit that I am lost. | I trust anyone who shares their food. | I hold a grudge long after I have forgotten the reason. | I would rather improvise than listen to the plan. | I spend money as if it burns. | I assume that every quiet person is plotting something. | I can’t leave a mystery alone, even when running is the better idea. | I promise more than I can keep. | I get jealous when others are praised. | I freeze when somebody calls me by my full name. | I never ask for help until it is almost too late.');
  const CALL = { Barbarian: 'There is a fury in me that has won every fight so far. I travel to find something worth aiming it at.', Bard: 'I learned that the right words at the right moment are a kind of magic. Then I learned it is meant literally.', Cleric: 'One night I prayed and something answered. I have been walking in that direction since.', Druid: 'The wild taught me its language, and now it is asking for help.', Fighter: 'A blade in hand is the one thing that has always made sense to me, and there is always someone who needs one.', Monk: 'I was taught that stillness comes first. I left because the world would not hold still.', Paladin: 'I made a promise out loud, and the air went quiet to listen. I intend to keep it.', Ranger: 'I follow tracks for a living. Lately they all lead to the same place.', Rogue: 'I am good at being where I shouldn’t. An honest use for that would be nice, or at least a well-paid one.', Sorcerer: 'The magic came without asking. I left home before I could break anything else.', Warlock: 'I asked for help when no one else would answer. The one who did will want something back.', Wizard: 'I have read about the world long enough. Now I want to check the sources.' };
  const EYES = split('Brown | Green | Grey | Blue | Amber | Hazel | Black'), HAIR = split('Black | Dark brown | Red | Blond | Silver | Chestnut | White');
  const CONST = { Fighter: { skills: [2, 'acrobatics animal athletics history insight intimidation perception survival'], train: 'light medium heavy shields', wp: BOTH, pack: 'Explorer' } };

  /* ---- Put one together. Race, class and background can be named, otherwise they are random. ---- */
  function generate(want = {}) {
    const x = blank(), row = (k, o) => x[k].push({ ...ROWS[k](), ...o });
    const race = want.race || at(Object.keys(RACES)), cls = want.cls || at(Object.keys(CLASSES)), bg = want.bg || at(Object.keys(BACK)), R = RACES[race], K = { ...CONST[cls], ...CLASS[cls]() }, B = BACK[bg];
    const first = at(split(R.names[0]));
    Object.assign(x, { rules: '2014', name: `${first} ${at(split(R.names[1]))}`, species: race, background: bg, size: R.small ? 'Small' : 'Medium', lucky: !!R.lucky, alignment: at(['Lawful good', 'Neutral good', 'Chaotic good', 'Lawful neutral', 'True neutral', 'Chaotic neutral']) });
    x.classes = [{ ...ROWS.classes(), name: cls, subclass: K.sub || '', level: 1 }];

    const order = K.order.split(' '); order.forEach((a, i) => x.scores[a] = [15, 14, 13, 12, 10, 8][i]);
    for (const a in R.up) x.scores[a] += R.up[a];
    order.filter(a => !R.up[a]).slice(0, R.free || 0).forEach(a => x.scores[a]++);
    const D = compute(x);
    CLASSES[cls][1].forEach(a => x.saveProf[a] = true);

    /* Skills: fixed ones first, then choices that don't repeat them */
    const all = Object.keys(SKILLS), has = new Set(), free = (from, n) => some(from.filter(k => !has.has(k)), n).forEach(k => has.add(k));
    (R.skills || []).forEach(k => has.add(k));
    for (const k of B.s.split(' ')) has.has(k) ? free(all, 1) : has.add(k);
    const list = K.skills[1].split(' '), must = (K.must || []).filter(k => !has.has(k)); must.forEach(k => has.add(k));
    const left = K.skills[0] - must.length, before = has.size; free(list, left); if (has.size < before + left) free(all, before + left - has.size);
    free(all, R.anySkills || 0);
    has.forEach(k => x.skillProf[k] = 1);
    if (K.expert) ['stealth', ...some([...has].filter(k => k !== 'stealth'), K.expert - 1)].forEach(k => x.skillProf[k] = 2);

    /* Languages, tools, training */
    const lang = new Set(['Common', ...R.lang, ...(K.lang || [])]), pool = ['Dwarvish', 'Elvish', 'Giant', 'Gnomish', 'Goblin', 'Halfling', 'Orc', 'Draconic', 'Celestial', 'Sylvan', 'Infernal', 'Undercommon'];
    some(pool.filter(l => !lang.has(l)), (R.extraLang || 0) + (B.lang || 0)).forEach(l => lang.add(l));
    x.languages = [...lang].join(', ');
    const tools = new Set([...(K.tools || []), ...(R.tools ? R.tools() : []), ...(B.tools || [])]), instr = B.instr && at(INSTR.filter(i => !tools.has(i))), craft = B.craft && at(CRAFT.filter(i => !tools.has(i)));
    if (instr) tools.add(instr); if (craft) tools.add(craft);
    x.toolProf = [...tools].join(', ');
    for (const k of K.train.split(' ').filter(Boolean)) x.armorTrain[k] = true;
    const covers = w => K.wp === BOTH || K.wp.toLowerCase().includes(w) || (/^simple/i.test(K.wp) && ['handaxes', 'light hammers'].includes(w));
    x.weaponProf = [K.wp, ...(R.weapons || []).filter(w => !covers(w))].join(', ');
    if (R.dark) x.senses = 'Darkvision 60 ft';

    /* Armor, weapons and gear */
    x.armor = K.armor; x.shield = !!K.shield;
    if (SUIT[K.armor]) row('items', { name: SUIT[K.armor][0], weight: SUIT[K.armor][1], equipped: true });
    if (K.shield && cls !== 'Druid') row('items', { name: 'Shield', weight: 6, equipped: true });
    for (const [base, qty] of K.weapons) {
      const w = (R.small && SMALLER[base]) || base;
      const [name, dice, type, props, vers] = WEAPONS.find(y => y[0] === w), monk = cls === 'Monk' && w !== 'Dart';
      row('attacks', { name, dice: monk && w === 'Unarmed strike' ? '1d4' : dice, type, props, vers: K.shield ? '' : vers || '', ability: monk ? 'dex' : 'auto', extra: K.style === 'Dueling' && w === 'Longsword' ? '2' : '' });
      if (qty) row('items', { name, qty, weight: LB[w], equipped: true });
      if (AMMO[w]) row('items', { name: AMMO[w][0], qty: 20, weight: AMMO[w][1] / 20 });
    }
    for (const [name, weight, equipped] of K.gear || []) row('items', { name, weight, equipped: !!equipped });
    row('items', { name: `${K.pack}’s pack`, weight: PACK[K.pack][0], notes: PACK[K.pack][1] });
    if (instr) row('items', { name: instr, weight: ILB[instr] }); if (craft) row('items', { name: craft, weight: craft.startsWith('Carp') ? 6 : 5 });
    for (const [name, weight] of B.gear) if (!x.items.some(i => i.name === name)) row('items', { name, weight });
    x.coins.gp = B.gp;

    /* Choices inside class features */
    const pickKid = (feature, test) => { const kid = Object.values(FEATURES[2014].classes[cls]).flat().find(e => e.p === feature && test(e.n)); if (kid) x.picks[`${cls}:${feature}`] = [kid.n]; };
    if (K.style) pickKid('Fighting Style', n => n.endsWith(K.style));
    if (K.style === 'Defense') x.acBonus = 1;
    const dragon = at(Object.keys(DRAGONS));
    if (K.dragonPick) pickKid('Dragon Ancestor', n => n.includes(dragon));

    /* Spells */
    const spell = (name, o = {}) => { const s = SPELLS[2014].find(y => y.n === name); if (s && !x.spells.some(y => y.name === name)) x.spells.push({ ...spellRow(s), ...o }); };
    if (R.cantrip) { const open = R.cantrip[0].filter(n => !(K.cantrips && K.cantrips[1].includes(n)) && !x.spells.some(s => s.name === n)); spell(at(open), { ability: R.cantrip[1], notes: `From being a ${race.toLowerCase()}.` }); }
    const take = (n, sure, from, o) => { const own = y => x.spells.some(s => s.name === y), a = sure.filter(y => !own(y)); [...a, ...some(split(from).filter(y => !own(y) && !a.includes(y)), n - a.length)].slice(0, n).forEach(y => spell(y, o)); };
    if (K.cantrips) take(...K.cantrips);
    (K.always || []).forEach(n => spell(n, { prep: true, notes: 'Always prepared, from your domain.' }));
    if (K.spells) {
      const [n, sure, from] = K.spells; // a number is spells known, an ability is spells prepared
      take(typeof n === 'number' ? n : Math.max(1, D.mod[n] + 1), sure, from, { prep: !K.prepare });
      if (K.prepare) x.spells.filter(s => s.level).slice(0, Math.max(1, D.mod[K.prepare] + 1)).forEach(s => s.prep = true);
    }

    /* Traits and background */
    const trait = ([name, text, max = '', reset = 'none'], source) => row('features', { name, text, source, max, reset });
    if (R.dragon) {
      const [type, area, save] = DRAGONS[dragon]; x.resist = `Resistance to ${type}`; x.skin = `${dragon} scales`;
      trait(['Draconic Ancestry: ' + dragon, `You resist ${type} damage.`], 'Race');
      trait(['Breath Weapon', `Action: ${area} of ${type}. ${save} save, DC 8 + your Constitution modifier + proficiency bonus (${8 + D.mod.con + D.pb} now). 2d6 damage, or half on a success. The damage grows at levels 6, 11 and 16.`, 1, 'short'], 'Race');
    } else if (R.resist) x.resist = `Resistance to ${R.resist}`;
    R.traits.forEach(t => trait(t, 'Race'));
    (K.notes || []).forEach(t => trait(t, 'Class'));
    trait(B.f, 'Background');

    /* Who they are */
    const [law, good] = x.alignment.toLowerCase().split(' '), fits = [...(IDEALS[good] || []), ...(IDEALS[law] || []), ...(good === 'neutral' ? [] : IDEALS.neutral.slice(0, 1))], lk = R.look, cm = between(...lk.cm), kg = between(...lk.kg), inches = Math.round(cm / 2.54);
    Object.assign(x, { traits: some(TRAITS, 2).join(' '), ideals: at(fits), bonds: at(B.bond), flaws: at(FLAWS), backstory: `${at(B.past)} ${CALL[cls]}`, age: String(between(...lk.age)), height: `${Math.floor(inches / 12)}′ ${inches % 12}″`, weight: `${Math.round(kg * 2.205)} lb`, eyes: at(EYES), skin: x.skin || at(lk.skin), hair: R.dragon ? 'None' : at(HAIR) });
    x.hp.cur = compute(x).hpMax;
    return x;
  }
  return { generate, RACES, CLASS, BACK };
})();
