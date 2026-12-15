/* Choices for the dropdowns. One line per group: "Group name: a | b | c".
   The built-in choices are the ones in the System Reference Documents 5.1 and 5.2.
   Add your own homebrew here and it shows up in the sheet. */
const groups = text => text.trim().split('\n').map(l => { const i = l.indexOf(': '); return [l.slice(0, i).trim(), l.slice(i + 2).split('|').map(x => x.trim())]; });
const flat = text => [['', text.split('|').map(x => x.trim())]];

const RACES_2014 = flat('Dragonborn | Dwarf | Hill dwarf | Elf | High elf | Gnome | Rock gnome | Half-elf | Half-orc | Halfling | Lightfoot halfling | Human | Tiefling');
const RACES_2024 = flat('Dragonborn | Dwarf | Elf | Drow | High elf | Wood elf | Gnome | Forest gnome | Rock gnome | Goliath | Halfling | Human | Orc | Tiefling');
const BACKGROUNDS_2014 = flat('Acolyte');
const BACKGROUNDS_2024 = flat('Acolyte | Criminal | Sage | Soldier');
const lines = text => Object.fromEntries(groups(text).map(([k, v]) => [k, [['', v]]]));
const SUBCLASSES_2014 = lines(`
Barbarian: Path of the Berserker
Bard: College of Lore
Cleric: Life Domain
Druid: Circle of the Land
Fighter: Champion
Monk: Way of the Open Hand
Paladin: Oath of Devotion
Ranger: Hunter
Rogue: Thief
Sorcerer: Draconic Bloodline
Warlock: The Fiend
Wizard: School of Evocation`);
const SUBCLASSES_2024 = lines(`
Barbarian: Path of the Berserker
Bard: College of Lore
Cleric: Life Domain
Druid: Circle of the Land
Fighter: Champion
Monk: Warrior of the Open Hand
Paladin: Oath of Devotion
Ranger: Hunter
Rogue: Thief
Sorcerer: Draconic Sorcery
Warlock: Fiend Patron
Wizard: Evoker`);

const CHOICES = {
  alignment: flat('Lawful good | Neutral good | Chaotic good | Lawful neutral | True neutral | Chaotic neutral | Lawful evil | Neutral evil | Chaotic evil | Unaligned'),
  damage: [['', DAMAGE]],
  school: flat('Abjuration | Conjuration | Divination | Enchantment | Evocation | Illusion | Necromancy | Transmutation'),
  time: flat('Action | Bonus action | Reaction | 1 minute | 10 minutes | 1 hour | 8 hours | 12 hours | 24 hours'),
  range: flat('Self | Touch | 5 ft | 10 ft | 15 ft | 30 ft | 60 ft | 90 ft | 100 ft | 120 ft | 150 ft | 300 ft | 500 ft | 1 mile | Sight | Unlimited | Special'),
  duration: flat('Instantaneous | 1 round | 1 minute | 10 minutes | 1 hour | 8 hours | 24 hours | 7 days | 10 days | 30 days | Up to 1 round | Up to 1 minute | Up to 10 minutes | Up to 1 hour | Up to 8 hours | Up to 24 hours | Until dispelled | Until dispelled or triggered | Special'),
  comp: flat('V | S | M | V, S | V, M | S, M | V, S, M'),
  source: flat('Class | Subclass | Race | Species | Background | Feat | Magic item | Boon | Other'),
  /* For fields that hold several answers */
  languages: groups(`
Standard: Common | Common Sign Language | Dwarvish | Elvish | Giant | Gnomish | Goblin | Halfling | Orc
Exotic and rare: Abyssal | Celestial | Deep Speech | Draconic | Druidic | Infernal | Primordial | Aquan | Auran | Ignan | Terran | Sylvan | Thieves’ cant | Undercommon`),
  tools: groups(`
Artisan’s tools: Alchemist’s supplies | Brewer’s supplies | Calligrapher’s supplies | Carpenter’s tools | Cartographer’s tools | Cobbler’s tools | Cook’s utensils | Glassblower’s tools | Jeweler’s tools | Leatherworker’s tools | Mason’s tools | Painter’s supplies | Potter’s tools | Smith’s tools | Tinker’s tools | Weaver’s tools | Woodcarver’s tools
Other tools: Disguise kit | Forgery kit | Herbalism kit | Navigator’s tools | Poisoner’s kit | Thieves’ tools
Instruments: Bagpipes | Drum | Dulcimer | Flute | Horn | Lute | Lyre | Pan flute | Shawm | Viol
Games: Dice set | Playing card set
Vehicles: Land vehicles | Water vehicles`),
  weapons: [['Groups', ['Simple weapons', 'Martial weapons', 'Firearms']], ['Single weapons', WEAPONS.slice(1).map(w => w[0] + 's').sort()]],
  resist: [['Resistance', DAMAGE.filter(d => d !== 'healing').map(d => `Resistance to ${d}`)], ['Immunity', DAMAGE.filter(d => d !== 'healing').map(d => `Immunity to ${d}`)],
    ['Vulnerability', DAMAGE.filter(d => d !== 'healing').map(d => `Vulnerability to ${d}`)], ['Can’t be', Object.values(CONDITIONS).map(v => `Can’t be ${v[0].toLowerCase()}`)]],
  senses: flat('Darkvision 60 ft | Darkvision 120 ft | Superior darkvision 120 ft | Blindsight 10 ft | Blindsight 30 ft | Blindsight 60 ft | Tremorsense 30 ft | Tremorsense 60 ft | Truesight 30 ft | Truesight 60 ft | Truesight 120 ft'),
  speeds: [['Climb', ['Climb 20 ft', 'Climb 30 ft', 'Climb 40 ft']], ['Fly', ['Fly 30 ft', 'Fly 50 ft', 'Fly 60 ft', 'Fly 30 ft (hover)']], ['Swim', ['Swim 30 ft', 'Swim 40 ft', 'Swim 60 ft']], ['Burrow', ['Burrow 10 ft', 'Burrow 20 ft', 'Burrow 30 ft']]],
  props: groups(`
Properties: Ammunition | Finesse | Heavy | Light | Loading | Reach | Special | Thrown | Two-handed | Versatile | Silvered | Magical
Mastery (2024): Cleave | Graze | Nick | Push | Sap | Slow | Topple | Vex
Ranges: 20/60 | 25/100 | 30/120 | 80/320 | 100/400 | 150/600`),
};
/* Dropdown content for a field of a given character */
function choicesFor(key, ch, row) {
  const old = ch.rules === '2014';
  if (key === 'race') return old ? RACES_2014 : RACES_2024;
  if (key === 'background') return old ? BACKGROUNDS_2014 : BACKGROUNDS_2024;
  if (key === 'class') return [['', Object.keys(CLASSES)]];
  if (key === 'subclass') return (old ? SUBCLASSES_2014 : SUBCLASSES_2024)[ch.classes[row]?.name] || [];
  return CHOICES[key];
}
