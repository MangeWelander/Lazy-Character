/* Game data and calculations. No page code in here. */
const ABILITIES = { str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' };
const AB = Object.keys(ABILITIES);
const short = a => a[0].toUpperCase() + a.slice(1);
const SKILLS = {
  athletics: ['Athletics', 'str'],
  acrobatics: ['Acrobatics', 'dex'], sleight: ['Sleight of Hand', 'dex'], stealth: ['Stealth', 'dex'],
  arcana: ['Arcana', 'int'], history: ['History', 'int'], investigation: ['Investigation', 'int'], nature: ['Nature', 'int'], religion: ['Religion', 'int'],
  animal: ['Animal Handling', 'wis'], insight: ['Insight', 'wis'], medicine: ['Medicine', 'wis'], perception: ['Perception', 'wis'], survival: ['Survival', 'wis'],
  deception: ['Deception', 'cha'], intimidation: ['Intimidation', 'cha'], performance: ['Performance', 'cha'], persuasion: ['Persuasion', 'cha'],
};
/* hit die, saves, spellcasting ability, caster type, colour */
const CLASSES = {
  Barbarian: [12, ['str', 'con'], '', '', '#8f2a1b'],
  Bard: [8, ['dex', 'cha'], 'cha', 'full', '#8a2a6b'],
  Cleric: [8, ['wis', 'cha'], 'wis', 'full', '#3f5f70'],
  Druid: [8, ['int', 'wis'], 'wis', 'full', '#4a5f1e'],
  Fighter: [10, ['str', 'con'], '', '', '#5b4438'],
  Monk: [8, ['str', 'dex'], '', '', '#0f626b'],
  Paladin: [10, ['wis', 'cha'], 'cha', 'half', '#87590e'],
  Ranger: [10, ['str', 'dex'], 'wis', 'half', '#1d5b42'],
  Rogue: [8, ['dex', 'int'], '', '', '#3a3d49'],
  Sorcerer: [6, ['con', 'cha'], 'cha', 'full', '#a01f3d'],
  Warlock: [8, ['wis', 'cha'], 'cha', 'pact', '#50297d'],
  Wizard: [6, ['int', 'wis'], 'int', 'full', '#263f8f'],
};
const DEFAULT_COLOR = '#5a2338';
/* label, base, max Dex bonus (null = no limit), stealth disadvantage, Strength needed */
const ARMOR = {
  none: ['No armor', 10, null],
  barbarian: ['Unarmored Defense (Con)', 10, null, 0, 0, 'con'],
  monk: ['Unarmored Defense (Wis)', 10, null, 0, 0, 'wis'],
  draconic: ['Draconic Resilience', 10, null, 0, 0, 'cha'],
  mage: ['Mage Armor', 13, null],
  padded: ['Padded', 11, null, 1], leather: ['Leather', 11, null], studded: ['Studded leather', 12, null],
  hide: ['Hide', 12, 2], chainshirt: ['Chain shirt', 13, 2], scale: ['Scale mail', 14, 2, 1], breastplate: ['Breastplate', 14, 2], halfplate: ['Half plate', 15, 2, 1],
  ring: ['Ring mail', 14, 0, 1], chain: ['Chain mail', 16, 0, 1, 13], splint: ['Splint', 17, 0, 1, 15], plate: ['Plate', 18, 0, 1, 15],
};
const WEAPONS = `Unarmed strike|1|bludgeoning|
Club|1d4|bludgeoning|Light
Dagger|1d4|piercing|Finesse, light, thrown 20/60
Greatclub|1d8|bludgeoning|Two-handed
Handaxe|1d6|slashing|Light, thrown 20/60
Javelin|1d6|piercing|Thrown 30/120
Light hammer|1d4|bludgeoning|Light, thrown 20/60
Mace|1d6|bludgeoning|
Quarterstaff|1d6|bludgeoning|Versatile|1d8
Sickle|1d4|slashing|Light
Spear|1d6|piercing|Thrown 20/60, versatile|1d8
Dart|1d4|piercing|Finesse, thrown 20/60
Light crossbow|1d8|piercing|Ammunition 80/320, loading, two-handed
Shortbow|1d6|piercing|Ammunition 80/320, two-handed
Sling|1d4|bludgeoning|Ammunition 30/120
Battleaxe|1d8|slashing|Versatile|1d10
Flail|1d8|bludgeoning|
Glaive|1d10|slashing|Heavy, reach, two-handed
Greataxe|1d12|slashing|Heavy, two-handed
Greatsword|2d6|slashing|Heavy, two-handed
Halberd|1d10|slashing|Heavy, reach, two-handed
Lance|1d10|piercing|Heavy, reach, two-handed unless mounted
Longsword|1d8|slashing|Versatile|1d10
Maul|2d6|bludgeoning|Heavy, two-handed
Morningstar|1d8|piercing|
Pike|1d10|piercing|Heavy, reach, two-handed
Rapier|1d8|piercing|Finesse
Scimitar|1d6|slashing|Finesse, light
Shortsword|1d6|piercing|Finesse, light
Trident|1d8|piercing|Thrown 20/60, versatile|1d10
War pick|1d8|piercing|Versatile|1d10
Warhammer|1d8|bludgeoning|Versatile|1d10
Whip|1d4|slashing|Finesse, reach
Blowgun|1|piercing|Ammunition 25/100, loading
Hand crossbow|1d6|piercing|Ammunition 30/120, light, loading
Heavy crossbow|1d10|piercing|Ammunition 100/400, heavy, loading, two-handed
Longbow|1d8|piercing|Ammunition 150/600, heavy, two-handed`.split('\n').map(l => l.split('|'));
const DAMAGE = ['slashing', 'piercing', 'bludgeoning', 'acid', 'cold', 'fire', 'force', 'lightning', 'necrotic', 'poison', 'psychic', 'radiant', 'thunder', 'healing'];
const CONDITIONS = {
  blinded: ['Blinded', 'Disadvantage on your attacks (applied). Attacks against you have advantage.'],
  charmed: ['Charmed', 'You can’t attack the charmer.'],
  deafened: ['Deafened', 'You can’t hear.'],
  frightened: ['Frightened', 'Disadvantage on checks and attacks while the source is in sight. Set this yourself when it applies.'],
  grappled: ['Grappled', 'Speed 0 (applied).'],
  incapacitated: ['Incapacitated', 'No actions, bonus actions or reactions.'],
  invisible: ['Invisible', 'Advantage on your attacks (applied).'],
  paralyzed: ['Paralyzed', 'Speed 0 (applied). You fail Strength and Dexterity saves.'],
  petrified: ['Petrified', 'Speed 0 (applied). You fail Strength and Dexterity saves.'],
  poisoned: ['Poisoned', 'Disadvantage on attacks and ability checks (applied).'],
  prone: ['Prone', 'Disadvantage on your attacks (applied).'],
  restrained: ['Restrained', 'Speed 0, disadvantage on attacks and Dexterity saves (applied).'],
  stunned: ['Stunned', 'You fail Strength and Dexterity saves.'],
  unconscious: ['Unconscious', 'Speed 0 (applied). You fail Strength and Dexterity saves.'],
};
const XP = [0, 300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000, 85000, 100000, 120000, 140000, 165000, 195000, 225000, 265000, 305000, 355000];
const SLOT_TABLE = ['', '2', '3', '42', '43', '432', '433', '4331', '4332', '43331', '43332', '433321', '433321', '4333211', '4333211', '43332111', '43332111', '433321111', '433331111', '433332111', '433332211'];
const COINS = { cp: ['Copper', .01], sp: ['Silver', .1], ep: ['Electrum', .5], gp: ['Gold', 1], pp: ['Platinum', 10] };

/* Walking speed by race; anything not listed walks 30 ft */
const RACE_SPEED = {
  2014: { dwarf: 25, 'hill dwarf': 25, gnome: 25, 'rock gnome': 25, halfling: 25, 'lightfoot halfling': 25 },
  2024: { goliath: 35, 'wood elf': 35 },
};
/* Race speed plus class bonuses, as [reason, feet] steps */
function speedParts(c, armor) {
  const race = String(c.species).trim().toLowerCase(), heavy = armor[2] === 0;
  const bare = ['none', 'barbarian', 'monk', 'draconic', 'mage'].includes(c.armor) && !c.shield;
  const lv = k => c.classes.filter(r => classInfo(r) === CLASSES[k]).reduce((s, r) => s + num(r.level), 0);
  const monk = lv('Monk');
  return [
    [c.species || 'Base', RACE_SPEED[c.rules === '2014' ? 2014 : 2024][race] || 30],
    ['Barbarian', lv('Barbarian') >= 5 && !heavy ? 10 : 0],
    ['Monk', monk >= 2 && bare ? 10 + 5 * ((monk >= 6) + (monk >= 10) + (monk >= 14) + (monk >= 18)) : 0],
    ['Ranger', c.rules !== '2014' && lv('Ranger') >= 6 && !heavy ? 10 : 0],
  ].filter(p => p[1]);
}

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const num = v => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const sign = n => (n < 0 ? '−' : '+') + Math.abs(n);
const each = (keys, v) => Object.fromEntries(keys.map(k => [k, typeof v === 'function' ? v(k) : v]));

/* ---- Shape of a saved character. Lists hold copies of ROWS. ---- */
const ROWS = {
  classes: () => ({ name: '', subclass: '', level: 1, die: '', spent: 0 }),
  attacks: () => ({ id: uid(), name: '', ability: 'auto', prof: true, bonus: 0, dice: '1d8', vers: '', addMod: true, extra: '', type: 'slashing', props: '', notes: '' }),
  spells: () => ({ id: uid(), name: '', level: 0, school: '', time: 'Action', range: '', duration: '', comp: '', conc: false, ritual: false, prep: false, hit: 'none', save: 'dex', ability: '', dice: '', dtype: 'fire', addMod: false, up: '', scale: false, notes: '' }),
  items: () => ({ id: uid(), qty: 1, name: '', weight: 0, equipped: false, attuned: false, notes: '' }),
  features: () => ({ id: uid(), name: '', source: 'Class', max: '', used: 0, reset: 'long', text: '' }),
};
function blank() {
  return {
    v: 2, id: uid(), updated: Date.now(), rules: '2014', name: '', player: '', species: '', background: '', alignment: '', size: 'Medium', xp: 0, avatar: '', color: '',
    classes: [ROWS.classes()], scores: each(AB, 10), saveProf: each(AB, false), saveMisc: each(AB, ''), skillProf: each(Object.keys(SKILLS), 0), skillMisc: each(Object.keys(SKILLS), ''),
    allSaves: '', allChecks: '', initMisc: '', passiveMisc: '', inspiration: false,
    jack: false, reliable: false, lucky: false, critOn: 20,
    hp: { max: '', cur: 8, temp: 0 }, death: { ok: 0, fail: 0 }, speed: '', speeds: '', senses: '', resist: '',
    armor: 'none', shield: false, acBonus: '', acFixed: '', exhaustion: 0, cond: each(Object.keys(CONDITIONS), false), concentration: '',
    armorTrain: { light: false, medium: false, heavy: false, shields: false }, weaponProf: '', toolProf: '', languages: '',
    spellAbility: '', dcBonus: '', spellAtkBonus: '', slots: each([1, 2, 3, 4, 5, 6, 7, 8, 9], () => ({ max: '', used: 0 })), pact: { max: '', level: '', used: 0 },
    attacks: [], spells: [], items: [], features: [],
    coins: each(Object.keys(COINS), 0), treasure: '',
    traits: '', ideals: '', bonds: '', flaws: '', age: '', height: '', weight: '', eyes: '', skin: '', hair: '', appearance: '', backstory: '', allies: '', symbol: '', notes: '',
    uses: {}, picks: {}, log: [],
  };
}
/* Copies only known fields with the right type, so a damaged or foreign file can't break the sheet. */
function fit(shape, v) {
  if (shape && typeof shape === 'object') return Object.fromEntries(Object.keys(shape).map(k => [k, fit(shape[k], v && typeof v === 'object' ? v[k] : undefined)]));
  if (typeof shape === 'boolean') return typeof v === 'boolean' ? v : shape;
  if (typeof shape === 'number') return v === '' ? '' : v != null && Number.isFinite(Number(v)) ? Number(v) : shape;
  return typeof v === 'string' || typeof v === 'number' ? v : shape;
}
function normalise(raw) {
  raw = raw && typeof raw === 'object' ? raw : {};
  const b = blank(), c = {};
  for (const k in b) {
    if (ROWS[k]) c[k] = Array.isArray(raw[k]) ? raw[k].map(r => fit(ROWS[k](), r)) : b[k];
    else if (k === 'uses') c.uses = Object.fromEntries(Object.entries(raw.uses && typeof raw.uses === 'object' ? raw.uses : {}).filter(([x, v]) => Number.isFinite(v) && !x.includes('.')));
    else if (k === 'picks') c.picks = Object.fromEntries(Object.entries(raw.picks && typeof raw.picks === 'object' ? raw.picks : {}).filter(([, v]) => Array.isArray(v)).map(([x, v]) => [x, v.filter(y => typeof y === 'string')]));
    else if (k === 'log') c.log = (Array.isArray(raw.log) ? raw.log : []).filter(e => e && typeof e === 'object').slice(0, 60);
    else c[k] = fit(b[k], raw[k]);
  }
  if (num(raw.v) < 2 && c.speed === 30) c.speed = ''; // 30 was only the old starting value
  c.v = b.v;
  if (!c.classes.length) c.classes = b.classes;
  if (!/^data:image\/(png|jpeg|webp);base64,[\w+/=]+$/.test(c.avatar)) c.avatar = '';
  if (!/^#[0-9a-f]{6}$/i.test(c.color)) c.color = '';
  if (!ARMOR[c.armor]) c.armor = 'none';
  return c;
}

/* ---- Calculations ---- */
const classInfo = r => CLASSES[Object.keys(CLASSES).find(k => k.toLowerCase() === String(r.name).trim().toLowerCase())];
const dieOf = r => num(r.die) || (classInfo(r) || [8])[0];
const colorOf = c => c.color || (classInfo(c.classes[0]) || [])[4] || DEFAULT_COLOR;

function slotTotals(c) {
  const old = c.rules === '2014', casters = [];
  let pact = 0;
  for (const r of c.classes) {
    const L = clamp(num(r.level), 0, 20), info = classInfo(r);
    const t = info ? info[3] : '';
    if (t === 'pact') pact += L;
    else if (t) casters.push([t, L]);
  }
  let lv = 0;
  if (casters.length === 1) {
    const [t, L] = casters[0];
    lv = t === 'full' ? L : old && L < 2 ? 0 : Math.ceil(L / 2);
  } else for (const [t, L] of casters) lv += t === 'full' ? L : old ? Math.floor(L / 2) : Math.ceil(L / 2);
  const row = SLOT_TABLE[clamp(lv, 0, 20)];
  return {
    slots: each([1, 2, 3, 4, 5, 6, 7, 8, 9], n => num(row[n - 1])),
    pact: pact ? { max: pact > 16 ? 4 : pact > 10 ? 3 : pact > 1 ? 2 : 1, level: Math.min(5, Math.ceil(pact / 2)) } : { max: 0, level: 1 },
  };
}

function compute(c) {
  const D = {}, old = c.rules === '2014', ex = clamp(num(c.exhaustion), 0, 6);
  D.level = clamp(c.classes.reduce((s, r) => s + num(r.level), 0), 1, 20);
  D.pb = Math.ceil(D.level / 4) + 1;
  D.mod = each(AB, a => Math.floor((num(c.scores[a]) - 10) / 2));
  const tired = !old && ex ? [['Exhaustion', -2 * ex]] : [];
  const pack = parts => { parts = parts.filter(p => p[1]); return { parts, mod: parts.reduce((s, p) => s + p[1], 0) }; };
  const half = Math.floor(D.pb / 2);
  D.check = each(AB, a => pack([[short(a), D.mod[a]], ['Half proficiency', c.jack && old ? half : 0], ['Bonus', num(c.allChecks)], ...tired]));
  D.save = each(AB, a => pack([[short(a), D.mod[a]], ['Proficiency', c.saveProf[a] ? D.pb : 0], ['Bonus', num(c.saveMisc[a]) + num(c.allSaves)], ...tired]));
  D.skill = each(Object.keys(SKILLS), k => {
    const a = SKILLS[k][1], p = num(c.skillProf[k]);
    return pack([[short(a), D.mod[a]], [p === 2 ? 'Expertise' : p ? 'Proficiency' : 'Half proficiency', p ? p * D.pb : c.jack ? half : 0], ['Bonus', num(c.skillMisc[k]) + num(c.allChecks)], ...tired]);
  });
  D.init = pack([['Dex', D.mod.dex], ['Half proficiency', c.jack && old ? half : 0], ['Bonus', num(c.initMisc) + num(c.allChecks)], ...tired]);
  D.death = pack([['Bonus', num(c.allSaves)], ...tired]);
  D.passive = each(['perception', 'insight', 'investigation'], k => 10 + D.skill[k].mod + (k === 'perception' ? num(c.passiveMisc) : 0));

  let ar = ARMOR[c.armor] || ARMOR.none;
  if (c.armor === 'draconic' && old) ar = [ar[0], 13, null]; // 13 + Dex in 2014, 10 + Dex + Cha in 2024
  D.acAuto = ar[1] + (ar[2] === null ? D.mod.dex : Math.min(ar[2], D.mod.dex)) * (ar[2] === 0 ? 0 : 1) + (ar[5] ? D.mod[ar[5]] : 0) + (c.shield ? 2 : 0) + num(c.acBonus);
  D.ac = c.acFixed === '' ? D.acAuto : num(c.acFixed);
  D.stealthDis = !!ar[3];

  D.hpAuto = Math.max(1, c.classes.reduce((s, r, i) => {
    const d = dieOf(r), L = num(r.level), con = D.mod.con;
    const draconic = classInfo(r) === CLASSES.Sorcerer && /draconic/i.test(r.subclass) && (old || L >= 3) ? L : 0; // Draconic Resilience
    return s + draconic + (i === 0 && L > 0 ? Math.max(1, d + con) + (L - 1) * Math.max(1, d / 2 + 1 + con) : L * Math.max(1, d / 2 + 1 + con));
  }, 0) + (/^(hill )?dwarf$/i.test(String(c.species).trim()) && (!old || /hill/i.test(c.species)) ? D.level : 0)); // Dwarven Toughness
  D.hpMax = c.hp.max === '' ? D.hpAuto : Math.max(1, num(c.hp.max));
  if (old && ex >= 4) D.hpMax = Math.max(1, Math.floor(D.hpMax / 2));

  const steps = speedParts(c, ar), own = c.speed !== '';
  D.speedAuto = steps.reduce((s, p) => s + p[1], 0);
  let sp = own ? num(c.speed) : D.speedAuto;
  const why = [], sturdy = old && /dwarf/i.test(c.species); // 2014 dwarves aren't slowed by heavy armor
  if (ar[4] && num(c.scores.str) < ar[4] && !sturdy) { sp -= 10; why.push('heavy armor'); }
  if (ex) {
    if (!old) { sp -= 5 * ex; why.push('exhaustion'); }
    else if (ex >= 2) { sp = ex >= 5 ? 0 : Math.floor(sp / 2); why.push('exhaustion'); }
  }
  for (const k of ['grappled', 'restrained', 'paralyzed', 'petrified', 'unconscious']) if (c.cond[k]) { sp = 0; why.push(CONDITIONS[k][0].toLowerCase()); }
  if (c.cond.stunned && old) { sp = 0; why.push('stunned'); }
  D.speed = Math.max(0, sp);
  D.speedWhy = [own ? 'Set by you' : steps.map((p, i) => `${p[0]} ${i ? '+' : ''}${p[1]}`).join(', '), why.length && `${D.speed} ft now: ${why.join(', ')}`].filter(Boolean).join('. ');

  const main = c.classes.map(classInfo).find(i => i && i[2]);
  D.spellAbAuto = main ? main[2] : 'int';
  D.spellAb = c.spellAbility || D.spellAbAuto;
  D.spellFor = a => ({
    dc: 8 + D.pb + D.mod[a] + num(c.dcBonus),
    atk: pack([[short(a), D.mod[a]], ['Proficiency', D.pb], ['Bonus', num(c.spellAtkBonus)], ...tired]),
  });
  Object.assign(D, { spellDC: D.spellFor(D.spellAb).dc, spellAtk: D.spellFor(D.spellAb).atk });

  const st = slotTotals(c);
  D.slotAuto = st.slots; D.pactAuto = st.pact;
  D.slots = each([1, 2, 3, 4, 5, 6, 7, 8, 9], n => c.slots[n].max === '' ? st.slots[n] : clamp(num(c.slots[n].max), 0, 20));
  D.pactMax = c.pact.max === '' ? st.pact.max : clamp(num(c.pact.max), 0, 20);
  D.pactLevel = c.pact.level === '' ? st.pact.level : clamp(num(c.pact.level), 1, 9);

  D.attack = a => {
    const p = a.props.toLowerCase();
    const ab = a.ability === 'spell' ? D.spellAb : a.ability !== 'auto' ? a.ability
      : p.includes('finesse') ? (D.mod.dex > D.mod.str ? 'dex' : 'str') : p.includes('ammunition') ? 'dex' : 'str';
    const hit = pack([[short(ab), D.mod[ab]], ['Proficiency', a.prof ? D.pb : 0], ['Magic', num(a.bonus)], ...tired]);
    return { ab, hit, flat: (a.addMod ? D.mod[ab] : 0) + num(a.bonus), dmg: dice => joinDice(dice, a.extra, (a.addMod ? D.mod[ab] : 0) + num(a.bonus)) };
  };
  D.spellDice = (s, lv) => {
    let dice = s.dice.trim();
    if (!dice) return '';
    if (num(s.level) === 0 && s.scale) {
      const tier = 1 + (D.level >= 5) + (D.level >= 11) + (D.level >= 17);
      dice = dice.replace(/(\d*)d(\d+)/i, (_, n, d) => (num(n) || 1) * tier + 'd' + d);
    }
    const m = num(s.level) && s.up.trim() ? Math.max(0, lv - num(s.level)) : 0;
    const up = m ? s.up.trim().replace(/^\+/, '').replace(/(\d*)d(\d+)|\d+/gi, (t, n, d) => d ? (num(n) || 1) * m + 'd' + d : num(t) * m) : '';
    return joinDice(dice, up, s.addMod ? D.mod[s.ability || D.spellAb] : 0);
  };

  D.weight = c.items.reduce((s, i) => s + num(i.qty) * num(i.weight), 0) + Object.values(c.coins).reduce((s, n) => s + num(n), 0) / 50;
  D.weightText = `${Math.round(D.weight * 10) / 10} of ${num(c.scores.str) * 15 * ({ Tiny: .5, Large: 2, Huge: 4, Gargantuan: 8 }[c.size] || 1)} lb carried`;
  D.gold = `${(Object.entries(COINS).reduce((s, [k, v]) => s + num(c.coins[k]) * v[1], 0)).toLocaleString('en', { maximumFractionDigits: 2 })} gp in total`;
  D.attuned = `${c.items.filter(i => i.attuned).length} of 3 items attuned`;
  const next = XP[D.level];
  D.xpText = next == null ? 'Maximum level' : num(c.xp) >= next ? `Enough for level ${D.level + 1}` : `${(next - num(c.xp)).toLocaleString('en')} to level ${D.level + 1}`;

  /* Advantage and disadvantage the sheet knows about. kind: check | init | save | attack | plain */
  D.edges = (kind, o = {}) => {
    const adv = [], dis = [], k = c.cond;
    if (kind === 'attack') {
      for (const x of ['blinded', 'poisoned', 'prone', 'restrained']) if (k[x]) dis.push(x);
      if (k.invisible) adv.push('invisible');
    }
    const check = kind === 'check' || kind === 'init'; // initiative is a Dexterity check
    if (check && k.poisoned) dis.push('poisoned');
    if (kind === 'save' && o.ab === 'dex' && k.restrained) dis.push('restrained');
    if (o.skill === 'stealth' && D.stealthDis) dis.push('armor');
    if (old && (check ? ex >= 1 : kind !== 'plain' && ex >= 3)) dis.push('exhaustion');
    if (kind === 'init' && !old && k.invisible) adv.push('invisible');
    if (kind === 'init' && !old && k.incapacitated) dis.push('incapacitated');
    return { adv, dis };
  };
  return D;
}

/* ---- Class features (text lives in features.js) ---- */
/* Limited uses: [edition, class, feature, amount(level, D, table), when it returns]. "one" = one back on a short rest, all on a long rest. */
const atLeast1 = n => Math.max(1, n), step = (L, ...s) => s.filter(x => L >= x).length;
const USES = [
  [2014, 'Barbarian', 'Rage', (L, D, t) => num(t.Rages), 'long'], [2024, 'Barbarian', 'Rage', (L, D, t) => num(t.Rages), 'one'],
  [0, 'Bard', 'Bardic Inspiration', (L, D) => atLeast1(D.mod.cha), L => L >= 5 ? 'short' : 'long'],
  [2014, 'Cleric', 'Channel Divinity', (L, D, t) => num(t['Channel Divinity uses']), 'short'], [2024, 'Cleric', 'Channel Divinity', (L, D, t) => num(t['Channel Divinity uses']), 'one'],
  [0, 'Cleric', 'Divine Intervention', () => 1, 'long'],
  [2014, 'Druid', 'Wild Shape', L => L >= 20 ? 0 : 2, 'short'], [2024, 'Druid', 'Wild Shape', (L, D, t) => num(t['Wild Shape uses']), 'one'], [0, 'Druid', 'Natural Recovery', () => 1, 'long'],
  [2014, 'Fighter', 'Second Wind', () => 1, 'short'], [2024, 'Fighter', 'Second Wind', (L, D, t) => num(t['Second Wind uses']), 'one'],
  [0, 'Fighter', 'Action Surge', L => 1 + step(L, 17), 'short'], [0, 'Fighter', 'Indomitable', L => 1 + step(L, 13, 17), 'long'],
  [2014, 'Monk', 'Ki', L => L, 'short'], [2024, 'Monk', "Monk's Focus", L => L, 'short'], [2024, 'Monk', 'Uncanny Metabolism', () => 1, 'long'],
  [2014, 'Monk', 'Wholeness of Body', () => 1, 'long'], [2024, 'Monk', 'Wholeness of Body', (L, D) => atLeast1(D.mod.wis), 'long'],
  [2014, 'Paladin', 'Divine Sense', (L, D) => atLeast1(1 + D.mod.cha), 'long'], [0, 'Paladin', 'Lay on Hands', L => 5 * L, 'long'],
  [2014, 'Paladin', 'Channel Divinity', () => 1, 'short'], [2024, 'Paladin', 'Channel Divinity', (L, D, t) => num(t['Channel Divinity uses']), 'one'],
  [2014, 'Paladin', 'Cleansing Touch', (L, D) => atLeast1(D.mod.cha), 'long'], [2024, 'Paladin', "Paladin's Smite", () => 1, 'long'], [2024, 'Paladin', 'Faithful Steed', () => 1, 'long'],
  [0, 'Paladin', 'Holy Nimbus', () => 1, 'long'],
  [2024, 'Ranger', 'Favored Enemy', (L, D, t) => num(t['Favored enemies']), 'long'], [2024, 'Ranger', 'Tireless', (L, D) => atLeast1(D.mod.wis), 'long'], [2024, 'Ranger', "Nature's Veil", (L, D) => atLeast1(D.mod.wis), 'long'],
  [0, 'Rogue', 'Stroke of Luck', () => 1, 'short'],
  [0, 'Sorcerer', 'Font of Magic', L => L, 'long'], [2024, 'Sorcerer', 'Innate Sorcery', () => 2, 'long'], [2024, 'Sorcerer', 'Sorcerous Restoration', () => 1, 'long'],
  [2024, 'Sorcerer', 'Dragon Wings', () => 1, 'long'], [2024, 'Sorcerer', 'Dragon Companion', () => 1, 'long'],
  [0, 'Warlock', 'Mystic Arcanum', L => 1, 'long'], [0, 'Warlock', 'Eldritch Master', () => 1, 'long'], [2024, 'Warlock', 'Magical Cunning', () => 1, 'long'], [2024, 'Warlock', 'Contact Patron', () => 1, 'long'],
  [2014, 'Warlock', "Dark One's Own Luck", () => 1, 'short'], [2024, 'Warlock', "Dark One's Own Luck", (L, D) => atLeast1(D.mod.cha), 'long'], [0, 'Warlock', 'Hurl Through Hell', () => 1, 'long'],
  [0, 'Wizard', 'Arcane Recovery', () => 1, 'long'], [2014, 'Wizard', 'Signature Spell', () => 2, 'short'], [2024, 'Wizard', 'Signature Spells', () => 2, 'short'],
];
/* How many options a choice gives */
const CHOOSE = {
  'Fighting Style': (L, sub) => 1 + (sub === 'Champion' && L >= 10), Metamagic: (L, s, t) => num(t['Metamagic known']), 'Eldritch Invocations': (L, s, t) => num(t['Invocations known']),
};
/* "Brutal Critical (2 dice)" and "(3 dice)" are the same feature growing */
const baseName = n => n.startsWith('Mystic Arcanum') ? n : n.replace(/ \([^)]*\)$/, '');
const PREPARE = { Cleric: ['wis', 1], Druid: ['wis', 1], Wizard: ['int', 1], Paladin: ['cha', 2] };
function classFeatures(c, D, ahead) {
  const old = c.rules === '2014', src = FEATURES[old ? 2014 : 2024];
  return c.classes.map((r, i) => {
    const name = Object.keys(CLASSES).find(k => CLASSES[k] === classInfo(r)), L = clamp(num(r.level), 1, 20);
    if (!name) return { title: r.name, level: L, table: [], list: [], later: 0, missing: r.name ? 'class' : 'none' };
    const all = src.classes[name]; if (!all) return { title: name, level: L, table: [], list: [], later: 0, missing: 'class' };
    const table = [...((src.table[name] || {})[L] || [])], t = Object.fromEntries(table), seen = {}, list = [];
    if (old && PREPARE[name] && (name !== 'Paladin' || L > 1)) table.push(['Prepared spells', atLeast1(D.mod[PREPARE[name][0]] + Math.floor(L / PREPARE[name][1]))]);
    const pool = [...all[''].map(e => [e, '']), ...((r.subclass && all[r.subclass]) || []).map(e => [e, r.subclass])].sort((a, b) => a[0].l - b[0].l);
    let later = 0;
    for (const [e, sub] of pool) {
      if (e.p || (e.n === 'Starting proficiencies' && i)) continue;
      const base = sub + '/' + baseName(e.n), has = seen[base];
      if (e.l > L) { if (!has || e.n !== has.n) { later++; if (ahead) list.push({ ...e, sub, key: `${name}:${sub}:${e.n}:${e.l}`.replace(/\./g, ''), ahead: true }); } continue; }
      if (has) { has.n = e.n; has.t = e.t; continue; }
      const it = seen[base] = { ...e, sub, key: `${name}:${baseName(e.n)}`.replace(/\./g, '') };
      const u = USES.find(u => (!u[0] || String(u[0]) === c.rules) && u[1] === name && baseName(e.n).toLowerCase().startsWith(u[2].toLowerCase()) && (u[2] === 'Mystic Arcanum' || baseName(e.n).length === u[2].length));
      if (u) { it.max = u[3](L, D, t); it.reset = typeof u[4] === 'function' ? u[4](L) : u[4]; }
      const kids = pool.filter(([k]) => k.p === baseName(e.n));
      if (kids.length) { it.kids = kids.map(([k]) => k); it.choose = (CHOOSE[baseName(e.n)] || (() => 1))(L, r.subclass, t); }
      list.push(it);
    }
    return { title: name, sub: r.subclass, level: L, table, list, later, missing: r.subclass && !all[r.subclass] ? 'subclass' : '' };
  });
}

/* ---- Dice ---- */
function die(n) {
  const max = Math.floor(2 ** 32 / n) * n, buf = new Uint32Array(1);
  do crypto.getRandomValues(buf); while (buf[0] >= max);
  return buf[0] % n + 1;
}
function joinDice(...parts) {
  return parts.map(p => String(p ?? '').trim()).filter(p => p && p !== '0').map((p, i) => i && !/^[+-]/.test(p) ? '+' + p : p).join('') || '0';
}
/* "2d6+3", "4d6dl1", "2d20kh1-1" -> terms, or null if it isn't a dice formula */
function parseDice(text) {
  const s = String(text).toLowerCase().replace(/\s/g, '').replace(/−/g, '-');
  const re = /([+-]?)(?:(\d*)d(\d+)(?:(kh|kl|dh|dl)(\d+))?|(\d+))/y, out = [];
  while (re.lastIndex < s.length) {
    const m = re.exec(s);
    if (!m || (out.length && !m[1])) return null;
    const neg = m[1] === '-' ? -1 : 1;
    if (m[6] != null) { out.push({ neg, flat: +m[6] }); continue; }
    const n = m[2] === '' ? 1 : +m[2], d = +m[3];
    if (n < 1 || n > 100 || d < 1 || d > 1000) return null;
    let keep = n, low = false;
    if (m[4]) { const x = +m[5]; keep = clamp(m[4][0] === 'k' ? x : n - x, 0, n); low = m[4] === 'kl' || m[4] === 'dh'; }
    out.push({ neg, n, d, keep, low });
  }
  return out.length ? out : null;
}
function rollTerms(terms, crit) {
  let total = 0, flat = 0;
  const dice = [];
  for (const t of terms) {
    if (t.flat != null) { total += t.neg * t.flat; flat += t.neg * t.flat; continue; }
    const set = Array.from({ length: crit ? t.n * 2 : t.n }, () => ({ d: t.d, v: die(t.d), drop: false, neg: t.neg < 0 }));
    const order = [...set].sort((a, b) => t.low ? a.v - b.v : b.v - a.v);
    order.slice(crit ? t.keep * 2 : t.keep).forEach(x => x.drop = true);
    set.forEach(x => { if (!x.drop) total += t.neg * x.v; });
    dice.push(...set);
  }
  return { total, flat, dice };
}
if (typeof module !== 'undefined') module.exports = { blank, normalise, compute, parseDice, rollTerms, joinDice, ROWS, die, classFeatures };
