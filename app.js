/* Page code: storage, rendering, rolling. Calculations live in rules.js. */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, m => `&#${m.charCodeAt(0)};`);
const KEY = 'lazychar:';
const VERSION = document.currentScript.src.split('?v=')[1] || ''; // the number in index.html; raise it with every change
let c = null, D = null, tab = 'skills', adv = 0, extraDice = '', trayOpen = false, pending = 0;

/* ---------- Storage ---------- */
const readAll = () => {
  const out = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k.startsWith(KEY + 'c:')) try { const x = normalise(JSON.parse(localStorage[k])); x.id = k.slice(KEY.length + 2); out.push(x); } catch { /* unreadable entry: leave it alone */ }
  }
  return out.sort((a, b) => b.updated - a.updated);
};
const load = id => { const s = localStorage.getItem(KEY + 'c:' + id); if (!s) return null; try { const x = normalise(JSON.parse(s)); x.id = id; return x; } catch { return null; } };
function store(x) {
  x.updated = Date.now();
  try { localStorage.setItem(KEY + 'c:' + x.id, JSON.stringify(x)); return true; }
  catch { status('Not saved: browser storage is full or blocked. Export this character to keep it.', true); return false; }
}
function status(t, bad) { const s = $('#status'); s.textContent = t; s.classList.toggle('bad', !!bad); }
function save() { clearTimeout(pending); status('Saving…'); pending = setTimeout(flush, 300); }
function flush() { if (!pending) return; clearTimeout(pending); pending = 0; if (c && store(c)) status('Saved in this browser'); }
addEventListener('pagehide', flush);
document.addEventListener('visibilitychange', () => document.hidden && flush());
addEventListener('storage', e => {
  if (!e.key || !e.key.startsWith(KEY + 'c:')) return;
  if (!c) return home();
  if (e.key === KEY + 'c:' + c.id && !pending) { const x = load(c.id); if (x) { c = x; sheet(); status('Updated from another tab'); } }
});

const get = p => p.split('.').reduce((o, k) => o?.[k], c);
function set(p, v) { const k = p.split('.'), last = k.pop(); k.reduce((o, x) => o[x], c)[last] = v; }

/* Run a change that the player can take back */
function undoable(msg, fn) {
  const snap = JSON.stringify(c);
  fn(); save(); sheet();
  toast(msg, () => { const log = c.log; c = JSON.parse(snap); c.log = log; save(); sheet(); });
}
let toastTimer, toastUndo;
function toast(msg, undo) {
  const t = $('#toast'); toastUndo = undo;
  t.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button data-a="undo">Undo</button>' : ''}`;
  t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => t.hidden = true, undo ? 9000 : 4500);
}

/* ---------- Template helpers ---------- */
const f = (label, path, o = {}) => `<label class="f ${o.cls || ''}"><span>${label}</span><input data-b="${path}" type="${o.type || 'text'}" ${o.type === 'number' ? 'inputmode="numeric"' : 'autocomplete="off"'} ${o.a || ''}>${o.out ? `<small data-o="${o.out}"></small>` : ''}</label>`;
const n = (label, path, o = {}) => f(label, path, { ...o, type: 'number' });
const area = (label, path, rows = 4, hint = '') => `<label class="f"><span>${label}</span><textarea data-b="${path}" rows="${rows}" placeholder="${hint}"></textarea></label>`;
const pick = (label, path, opts, cls = '') => `<label class="f ${cls}"><span>${label}</span><select data-b="${path}">${opts.map(o => { const [v, t] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}">${esc(t)}</option>`; }).join('')}</select></label>`;
const check = (label, path, title = '') => `<label class="ck" title="${esc(title)}"><input type="checkbox" data-b="${path}"><span>${label}</span></label>`;
/* Dropdown with every standard choice plus "Custom…" for homebrew */
const optionHtml = list => list.map(([g, xs]) => { const o = xs.map(x => `<option value="${esc(x)}">${esc(x[0].toUpperCase() + x.slice(1))}</option>`).join(''); return g ? `<optgroup label="${esc(g)}">${o}</optgroup>` : o; }).join('');
const comboHtml = (key, row) => `<option value="">Choose…</option>${optionHtml(choicesFor(key, c, row))}<option value="${CUSTOM}">Custom…</option>`;
const CUSTOM = '__custom';
const combo = (label, path, key, o = {}) => `<label class="f ${o.cls || ''}"><span>${label}</span><select data-b="${path}" data-combo="${key}">${comboHtml(key, o.row)}</select></label>`;
/* Free text that holds several answers, with a dropdown that adds to it */
const multi = (label, path, key, rows) => `<div class="multi">${rows ? area(label, path, rows) : f(label, path)}<select data-adder="${path}" aria-label="Add to ${label.toLowerCase()}"><option value="">Add…</option>${optionHtml(choicesFor(key, c))}</select></div>`;
const rm = (list, i, what) => `<button class="quiet" data-a="del" data-list="${list}" data-i="${i}">Remove ${what}</button>`;
const abOpts = [...AB.map(a => [a, ABILITIES[a]])];
const D20 = '<svg viewBox="0 0 100 110" aria-hidden="true"><path class="d1" d="M50 3 95 29v52L50 107 5 81V29z"/><path d="M50 24 78 74H22zM50 3v21M5 29l45-5 45 5M5 29l17 45M95 29 78 74M5 81l17-7M95 81l-17-7M50 107 22 74M50 107 78 74"/></svg>';

/* Placeholder portrait: a coat of arms. The class picks the pattern, two classes share the shield, the initials go on top. */
const star = (x, y, r) => `M${Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4, q = i % 2 ? r * .36 : r; return `${(x + q * Math.sin(a)).toFixed(1)} ${(y - q * Math.cos(a)).toFixed(1)}`; }).join('L')}z`;
const CHARGE = {
  Barbarian: 'M52 0h30L22 240H-8zM112 0h30L82 240H52zM172 0h30L142 240H112z',
  Bard: [18, 58, 98, 138, 178].map(x => `M${x} 0q22 30 0 60t0 60t0 60t0 60h14q-22-30 0-60t0-60t0-60t0-60z`).join(''),
  Cleric: 'M78 0h44v84h78v44h-78v112H78V128H0V84h78z',
  Druid: [-60, -14, 32, 78, 124, 170].map(y => `M0 ${y}L92 ${y + 62}V${y + 84}L0 ${y + 22}zM200 ${y}L108 ${y + 62}V${y + 84}L200 ${y + 22}z`).join(''),
  Fighter: 'M100 58L200 146v58L100 116L0 204v-58z',
  Monk: 'M100 34a84 84 0 1 0 .1 0zM100 58a60 60 0 1 1-.1 0z',
  Paladin: Array.from({ length: 12 }, (_, i) => { const p = k => `${(100 + 260 * Math.sin(k)).toFixed(0)} ${(116 - 260 * Math.cos(k)).toFixed(0)}`, a = i * Math.PI / 6 - Math.PI / 24; return `M100 116L${p(a)}L${p(a + Math.PI / 12)}z`; }).join(''),
  Ranger: 'M0 168L46 92l30 46l38-78l40 74l20-30l26 44v92H0z',
  Rogue: 'M200 0v240H0z',
  Sorcerer: 'M0 240V132q22 8 22-34q30 22 24 56q26-30 20-86q42 34 40 88q18-16 16-44q28 22 24 50q22-14 20-48q34 30 34 60v66z',
  Warlock: 'M4 118Q100 18 196 118Q100 218 4 118zM100 72a46 46 0 1 0 .1 0z',
  Wizard: [[44, 48, 22], [152, 40, 15], [100, 66, 10], [26, 108, 11], [172, 96, 24], [52, 160, 17], [142, 170, 20], [98, 204, 14]].map(a => star(...a)).join(''),
};
const SHIELD = 'M12 16Q58 26 100 10Q142 26 188 16V116C188 174 146 212 100 232C54 212 12 174 12 116z';
const initials = name => { const w = name.replace(/^example:\s*/i, '').split(/\s+/).map(x => x.match(/[\p{L}\p{N}]/u)?.[0]).filter(Boolean); return ((w[0] || '?') + (w.length > 1 ? w.at(-1) : '')).toUpperCase(); };
let crestId = 0;
function crest(x, words) {
  const id = 'crest' + ++crestId, cls = x.classes.filter(r => r.name), known = cls.map(r => CHARGE[Object.keys(CHARGE).find(k => k.toLowerCase() === r.name.trim().toLowerCase())] || 'M0 0h100v120h100v120H100V120H0z').slice(0, 2), ini = initials(x.name);
  const part = (p, i) => `<g clip-path="url(#${id}${known.length > 1 ? "-" + i : ''})"><path d="${p}" fill-rule="evenodd"/></g>`;
  return `<span class="crest">${words ? `<span class="title"><b>${esc(cls.map(r => `${r.name} ${r.level}`).join(' / ') || 'No class yet')}</b>${x.species ? `<span>${esc(x.species)}</span>` : ''}</span>` : ''}
    <svg viewBox="0 0 200 240" aria-hidden="true"><clipPath id="${id}"><path d="${SHIELD}"/></clipPath><clipPath id="${id}-0"><path d="M0 0h100v240H0z"/></clipPath><clipPath id="${id}-1"><path d="M100 0h100v240H100z"/></clipPath>
    <path class="field" d="${SHIELD}"/><g class="charge" clip-path="url(#${id})">${known.map(part).join('')}${known.length > 1 ? '<path d="M99 0h2v240h-2z"/>' : ''}</g><path class="rim" d="${SHIELD}"/><text x="100" y="${ini.length > 1 ? 143 : 149}" font-size="${ini.length > 1 ? 78 : 96}">${esc(ini)}</text></svg></span>`;
}

/* ---------- Home ---------- */
function home() {
  flush(); c = null; $('#toast').hidden = true; toastUndo = null; document.body.className = 'home'; location.hash !== '' && history.replaceState(null, '', location.pathname + location.search);
  document.body.append($('#tray'));
  const all = readAll();
  status(''); $('#tray').hidden = true; $('#switchWrap').hidden = true; document.title = 'Lazy Character';
  document.body.style.cssText = '';
  $('#app').innerHTML = `<section class="roster">
    <h1>${all.length ? 'Your characters' : 'Who are you playing?'}</h1>
    ${all.length ? '' : '<p>Make a character and the sheet works out modifiers, saves, skills, spell slots and rolls. Everything is saved in this browser.</p><p>In a hurry? Generate a random level 1 character that is ready to play.</p>'}
    <div class="cards">${all.map(x => `<article style="--c:${colorOf(x)};--on:${onColor(colorOf(x))}">
      <button class="open" data-a="open" data-id="${esc(x.id)}">
        <span class="art">${x.avatar ? `<span class="pic"><img src="${x.avatar}" alt=""></span>` : crest(x)}</span>
        <strong>${esc(x.name || 'Unnamed character')}</strong><span>${esc(summary(x))}</span></button>
      <div><button class="quiet" data-a="dup" data-id="${esc(x.id)}">Duplicate</button><button class="quiet" data-a="export" data-id="${esc(x.id)}">Export</button><button class="quiet" data-a="kill" data-id="${esc(x.id)}">Delete</button></div>
    </article>`).join('')}</div>
    <div class="row"><button class="main" data-a="new">New character</button><button data-a="generate">Generate character</button><button data-a="import">Import from file</button>${all.length > 1 ? '<button data-a="exportAll">Export all</button>' : ''}</div>
    ${all.length ? '<p class="note">Clearing this browser’s site data also clears your characters. Export a copy now and then.</p>' : ''}
  </section>`;
}
const summary = x => [x.species, x.classes.filter(r => r.name).map(r => `${r.name} ${r.level}`).join(' / ')].filter(Boolean).join(' · ') || 'Level 1';

/* ---------- Colour ---------- */
const lum = h => { const v = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(x => x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
const onColor = h => lum(h) > .3 ? '#16120f' : '#ffffff';
function mix(h, to, t) { return '#' + [1, 3, 5].map(i => Math.round(parseInt(h.slice(i, i + 2), 16) * (1 - t) + to * t).toString(16).padStart(2, '0')).join(''); }
function paint() {
  const h = colorOf(c); let dark = h, pale = h;
  while (lum(dark) > .14) dark = mix(dark, 0, .12);
  while (lum(pale) < .36) pale = mix(pale, 255, .12);
  document.body.style.cssText = `--c:${h};--on:${onColor(h)};--deep:${dark};--pale:${pale}`;
}

/* ---------- Sheet ---------- */
const TABS = { skills: 'Skills', combat: 'Combat', spells: 'Spells', items: 'Equipment', features: 'Features', story: 'Story', notes: 'Notes', settings: 'Settings' };
function open(id) {
  flush(); const x = load(id); if (!x) return home();
  c = x; $('#toast').hidden = true; toastUndo = null; tab = 'skills'; adv = 0; extraDice = ''; history.replaceState(null, '', '#' + id);
  sheet(); scrollTo(0, 0); status('Saved in this browser');
}
function sheet() {
  document.body.append($('#tray')); // keep the tray alive while #app is rebuilt
  const y = scrollY, old = c.rules === '2014';
  document.body.className = 'sheet';
  $('#app').innerHTML = `
  <header class="top"><div class="in">
    <div class="avw"><label class="av" title="Choose a portrait"><span id="crest"></span><span class="pic" id="avatar"></span><input type="file" id="avFile" accept="image/*"><em></em></label><button id="avRemove" data-a="noAvatar" aria-label="Remove portrait">Remove</button></div>
    <div class="who">
      <label class="name"><span class="sr">Character name</span><input data-b="name" placeholder="Character name" autocomplete="off"></label>
      <div id="classes"></div>
      <div class="ids">
        ${combo(old ? 'Race' : 'Species', 'species', 'race')}${combo('Background', 'background', 'background')}${combo('Alignment', 'alignment', 'alignment')}
        ${pick('Size', 'size', ['Tiny', 'Small', 'Medium', 'Large', 'Huge', 'Gargantuan'])}${f('Player', 'player')}${n('Experience points', 'xp', { a: 'min="0"', out: 'xpText' })}
      </div>
    </div>
    <section class="hp" aria-label="Hit points">
      <div class="hpn"><label><span>Hit points</span><input type="number" inputmode="numeric" data-b="hp.cur" min="0"></label><i>/</i>
        <label><span>Maximum</span><input type="number" inputmode="numeric" data-b="hp.max" data-ph="hpMax" min="1" title="Leave empty to use the average for your class and level"></label>
        <label><span>Temporary</span><input type="number" inputmode="numeric" data-b="hp.temp" min="0"></label></div>
      <div class="meter"><i id="hpbar"></i></div>
      <div class="hit"><input type="number" inputmode="numeric" id="amount" min="0" placeholder="Amount" aria-label="Amount of damage or healing"><button data-a="hurt">Damage</button><button data-a="heal">Heal</button></div>
      <div class="hit rests"><button data-a="short">Short rest</button><button data-a="long">Long rest</button></div>
      <label class="insp"><input type="checkbox" data-b="inspiration"><span>${old ? 'Inspiration' : 'Heroic Inspiration'}</span></label>
    </section>
  </div></header>
  <div class="strip"><div class="in">
    <div><b data-o="ac"></b><span>Armor class</span></div>
    <button data-a="roll" data-k="init"><b data-o="initT"></b><span>Initiative</span></button>
    <div><b data-o="speed"></b><span>Speed (ft)</span></div>
    <div><b data-o="pbT"></b><span>Proficiency</span></div>
  </div></div>
  <div class="cols in">
    <section class="abil" aria-label="Abilities and saving throws">
      <div class="scores">${AB.map(a => `<article><h2>${ABILITIES[a]}</h2><button class="hex" data-a="roll" data-k="check" data-v="${a}" aria-label="Roll ${ABILITIES[a]} check">${D20}<b data-o="checkT.${a}"></b></button><input type="number" inputmode="numeric" data-b="scores.${a}" min="1" max="30" aria-label="${ABILITIES[a]} score"></article>`).join('')}</div>
      <div class="row"><button data-a="genScores">Generate scores</button></div>
      <section class="card"><h2>Saving throws</h2>
        ${AB.map(a => line('save', a, ABILITIES[a], `saveProf.${a}`, `saveMisc.${a}`)).join('')}
        <p class="note">Click a circle to mark proficiency. Click a name to roll.</p>
        <div class="row"><button data-a="misc">Edit bonuses</button></div>
      </section>
    </section>
    <section class="body">
      <div class="tabs" role="tablist">${Object.entries(TABS).map(([k, t]) => `<button role="tab" data-a="tab" data-k="${k}">${t}</button>`).join('')}</div>
      <div id="concBar" hidden></div>
      ${panel('skills', skills())}${panel('combat', combat())}${panel('spells', spells())}${panel('items', items())}${panel('features', features())}${panel('story', story())}
      ${panel('notes', area('Session notes', 'notes', 24, 'Names, clues, debts, plans'))}${panel('settings', settings(old))}
    </section>
    <div class="side"></div>
  </div>`;
  $('.side').append($('#tray'));
  for (const k of Object.keys(ROWS)) list(k);
  fill(); showTab(); avatar(); switcher(); tray(); recalc();
  if (miscOn) $('.cols').classList.add('misc');
  scrollTo(0, y);
}
let miscOn = false;
const line = (kind, k, label, prof, misc, note = '') => `<div class="ln"><button class="dot" data-a="prof" data-p="${prof}" aria-label="${label}${kind === 'save' ? ' save' : ''} proficiency"></button><button class="go" data-a="roll" data-k="${kind}" data-v="${k}"><b data-o="${kind}T.${k}"></b><span>${label}</span>${note ? `<small>${note}</small>` : ''}</button><input class="mx" type="number" data-b="${misc}" placeholder="+0" aria-label="${label}${kind === 'save' ? ' save' : ''} extra bonus"></div>`;
const panel = (k, html) => `<div class="panel" role="tabpanel" data-tab="${k}"><h2 class="pt">${TABS[k]}</h2>${html}</div>`;

const combat = () => `
  <div id="death"><h3>Death saves</h3><div class="row"><button class="main" data-a="roll" data-k="death">Roll death save</button><span>Successes</span><span data-pips="death.ok"></span><span>Failures</span><span data-pips="death.fail"></span></div></div>
  <h3>Attacks</h3><div id="attacks"></div>
  <div class="row"><label class="f"><span>Add a weapon</span><select id="addWeapon"><option value="">Choose…</option>${WEAPONS.map((w, i) => `<option value="${i}">${w[0]}</option>`).join('')}</select></label><button data-a="add" data-list="attacks">Add custom attack</button></div>
  <div class="two"><div><h3>Armor class</h3><div class="g2">
    ${pick('Armor', 'armor', Object.entries(ARMOR).map(([k, a]) => [k, a[0]]), 'wide')}
    ${n('Other bonus', 'acBonus', { a: 'placeholder="0"' })}${f('Set AC yourself', 'acFixed', { type: 'number', a: 'data-ph="acAuto"' })}</div>${check('Shield (+2)', 'shield')}</div>
  <div><h3>Hit dice</h3><div id="hitdice"></div>
    <h3>Movement and senses</h3><div class="g2">${n('Speed (ft)', 'speed', { a: 'min="0" step="5" data-ph="speedAuto" title="Leave empty to use your race and class"', out: 'speedWhy' })}${n('Initiative bonus', 'initMisc', { a: 'placeholder="0"' })}${multi('Other speeds', 'speeds', 'speeds')}${multi('Senses', 'senses', 'senses')}</div></div></div>
  <h3>Conditions</h3><div class="chips">${Object.entries(CONDITIONS).map(([k, v]) => check(v[0], 'cond.' + k, v[1])).join('')}</div><ul id="condText"></ul>
  <div class="g2">${n('Exhaustion level', 'exhaustion', { a: 'min="0" max="6"' })}${multi('Resistances and immunities', 'resist', 'resist')}</div>`;
const skills = () => `
  <div class="strip2"><div><b data-o="passive.perception"></b><span>Passive Perception</span></div><div><b data-o="passive.investigation"></b><span>Passive Investigation</span></div><div><b data-o="passive.insight"></b><span>Passive Insight</span></div></div>
  <div class="skills">${Object.keys(SKILLS).sort((a, b) => SKILLS[a][0].localeCompare(SKILLS[b][0])).map(k => line('skill', k, SKILLS[k][0], `skillProf.${k}`, `skillMisc.${k}`, ABILITIES[SKILLS[k][1]])).join('')}</div>
  <p class="note">Click a circle once for proficiency, twice for expertise. Click a skill to roll it.</p><div class="row"><button data-a="misc">Edit bonuses</button></div>`;
const spells = () => `
  <div class="strip2"><div><b data-o="spellDC"></b><span>Spell save DC</span></div><button data-a="roll" data-k="spellAtk"><b data-o="spellAtkT"></b><span>Spell attack</span></button><div><b data-o="prepared"></b><span>Prepared</span></div></div>
  <div class="g4">${pick('Spellcasting ability', 'spellAbility', [['', 'From class'], ...abOpts])}${n('DC bonus', 'dcBonus', { a: 'placeholder="0"' })}${n('Attack bonus', 'spellAtkBonus', { a: 'placeholder="0"' })}${f('Concentrating on', 'concentration')}</div>
  <h3>Spell slots</h3><div id="slots"></div>
  <details class="more"><summary>Change number of slots</summary><p class="note">Leave a box empty to use the number from your class and level.</p><div class="slotset">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => n('Level ' + i, `slots.${i}.max`, { a: `min="0" data-ph="slotAuto.${i}"` })).join('')}${n('Pact slots', 'pact.max', { a: 'min="0" data-ph="pactAuto.max"' })}${n('Pact level', 'pact.level', { a: 'min="1" max="9" data-ph="pactAuto.level"' })}</div></details>
  <h3>Spells</h3><div id="spells"></div><div class="row"><button data-a="findSpell">Add spell</button></div>`;
const items = () => `
  <h3>Coins</h3><div class="coins">${Object.entries(COINS).map(([k, v]) => n(v[0], 'coins.' + k, { a: 'min="0"' })).join('')}</div><p class="note" data-o="gold"></p>
  <h3>Equipment</h3><p class="note"><span data-o="weightText"></span> · <span data-o="attuned"></span></p><div id="items"></div><div class="row"><button data-a="add" data-list="items">Add item</button></div>
  ${area('Treasure', 'treasure', 4)}`;
const features = () => `
  <div id="auto"></div>
  <h3>Other features and traits</h3><p class="note">Race traits, feats, boons and anything your class list doesn’t cover.</p><div id="features"></div><div class="row"><button data-a="add" data-list="features">Add feature</button></div>
  <h3>Proficiencies and languages</h3><div class="chips">${Object.entries({ light: 'Light armor', medium: 'Medium armor', heavy: 'Heavy armor', shields: 'Shields' }).map(([k, v]) => check(v, 'armorTrain.' + k)).join('')}</div>
  <div class="g2">${multi('Weapons', 'weaponProf', 'weapons', 2)}${multi('Tools', 'toolProf', 'tools', 2)}${multi('Languages', 'languages', 'languages', 2)}</div>`;
const story = () => `
  <h3>Personality</h3><div class="g2">${area('Personality traits', 'traits')}${area('Ideals', 'ideals')}${area('Bonds', 'bonds')}${area('Flaws', 'flaws')}</div>
  <h3>Appearance</h3><div class="g6">${['age', 'height', 'weight', 'eyes', 'skin', 'hair'].map(k => f(short(k), k)).join('')}</div>${area('Description', 'appearance', 4)}
  <h3>History</h3>${area('Backstory', 'backstory', 10)}<div class="g2">${area('Allies and organizations', 'allies', 5)}${area('Faction name and symbol', 'symbol', 5)}</div>`;
const settings = old => `
  <h3>Rules</h3><div class="g2">${pick('Edition', 'rules', [['2014', '5e (2014)'], ['2024', '5e, 2024 revision']])}${n('Attacks crit on', 'critOn', { a: 'min="2" max="20"' })}
  ${n('Bonus to all saves', 'allSaves', { a: 'placeholder="0"' })}${n('Bonus to all checks', 'allChecks', { a: 'placeholder="0"' })}${n('Passive Perception bonus', 'passiveMisc', { a: 'placeholder="0"' })}</div>
  <div class="chips">${check('Jack of All Trades', 'jack', 'Half proficiency on checks you are not proficient in')}${check('Reliable Talent', 'reliable', 'Treat a d20 roll of 9 or lower as 10 on proficient skills')}${check('Halfling Luck', 'lucky', 'Reroll a 1 on the d20')}</div>
  <h3>Look</h3><div class="row"><label class="f"><span>Sheet color</span><input type="color" id="color"></label><button data-a="autoColor">Use class color</button>${c.avatar ? '<button data-a="noAvatar">Remove portrait</button>' : ''}</div>
  <h3>This character</h3><div class="row"><button data-a="export" data-id="${esc(c.id)}">Export to file</button><button data-a="print">Print</button><button data-a="dup" data-id="${esc(c.id)}">Duplicate</button><button data-a="kill" data-id="${esc(c.id)}">Delete character</button></div>
  <p class="note">Characters live only in this browser. Export a file to back one up or move it to another device.</p><p class="note">Sheet version ${esc(VERSION)}</p>`;

/* ---------- Lists ---------- */
const LIST = {
  classes: (r, i) => `<div class="cls">${combo('Class', `classes.${i}.name`, 'class')}${n('Level', `classes.${i}.level`, { a: 'min="1" max="20"', cls: 'sm' })}${combo('Subclass', `classes.${i}.subclass`, 'subclass', { row: i })}${pick('Hit die', `classes.${i}.die`, [['', 'Auto'], ['6', 'd6'], ['8', 'd8'], ['10', 'd10'], ['12', 'd12']], 'sm')}${c.classes.length > 1 ? `<button class="x" data-a="del" data-list="classes" data-i="${i}" aria-label="Remove class">×</button>` : ''}</div>`,
  attacks: (r, i) => `<details class="item" data-id="${esc(r.id)}"><summary><strong data-t="attacks.${i}.name" data-e="Unnamed attack"></strong><small data-o="atkNote.${i}"></small><span class="acts"><button data-a="roll" data-k="attack" data-v="${esc(r.id)}"><b data-o="atkHit.${i}"></b> to hit</button><button data-a="roll" data-k="damage" data-v="${esc(r.id)}" data-o="atkDmg.${i}"></button><button data-a="roll" data-k="damage" data-h="2" data-v="${esc(r.id)}" data-o="atkVers.${i}" title="Damage when held in two hands"></button></span></summary>
    <div class="g4">${f('Name', `attacks.${i}.name`)}${pick('Ability', `attacks.${i}.ability`, [['auto', 'From weapon'], ...abOpts, ['spell', 'Spellcasting']])}${f('Damage dice', `attacks.${i}.dice`)}${f('Two-handed dice', `attacks.${i}.vers`)}${combo('Damage type', `attacks.${i}.type`, 'damage')}${n('Magic bonus', `attacks.${i}.bonus`)}${f('Extra damage', `attacks.${i}.extra`, { a: 'placeholder="1d6+2"' })}${multi('Range and properties', `attacks.${i}.props`, 'props')}</div>
    ${area('Notes', `attacks.${i}.notes`, 2)}<div class="row">${check('Proficient', `attacks.${i}.prof`)}${check('Add ability modifier to damage', `attacks.${i}.addMod`)}${rm('attacks', i, 'attack')}</div></details>`,
  spells: (r, i) => `<details class="item" data-id="${esc(r.id)}" data-lv="${num(r.level)}"><summary>${num(r.level) ? `<label class="prep" title="Prepared"><input type="checkbox" data-b="spells.${i}.prep" aria-label="Prepared"></label>` : ''}<strong data-t="spells.${i}.name" data-e="Unnamed spell"></strong><small data-o="spNote.${i}"></small><span class="acts">${num(r.level) ? `<select data-cast="${i}" aria-label="Slot to use"></select>` : ''}<button data-a="cast" data-v="${esc(r.id)}">Cast</button></span></summary>
    ${known(r) ? `<div class="prose">${spellText(known(r))}</div><div class="own">${area('Your notes', `spells.${i}.notes`, 2)}</div><details class="more" data-id="${esc(r.id)}-edit"><summary>Edit details</summary>${spellFields(i)}</details><div class="row">` : `${spellFields(i)}${area('Description', `spells.${i}.notes`, 4)}<div class="row">`}${rm('spells', i, 'spell')}</div></details>`,
  items: (r, i) => `<div class="it">${n('Qty', `items.${i}.qty`, { a: 'min="0"' })}${f('Item', `items.${i}.name`)}${n('Weight (lb)', `items.${i}.weight`, { a: 'min="0" step="any"' })}${f('Notes', `items.${i}.notes`)}<div>${check('Equipped', `items.${i}.equipped`)}${check('Attuned', `items.${i}.attuned`)}<button class="x" data-a="del" data-list="items" data-i="${i}" aria-label="Remove item">×</button></div></div>`,
  features: (r, i) => `<details class="item" data-id="${esc(r.id)}"><summary><strong data-t="features.${i}.name" data-e="Unnamed feature"></strong><small data-t="features.${i}.source"></small><span class="acts" data-pips="features.${i}"></span></summary>
    <div class="g4">${f('Name', `features.${i}.name`)}${combo('Source', `features.${i}.source`, 'source')}${n('Uses', `features.${i}.max`, { a: 'min="0" placeholder="No limit"' })}${pick('Uses return after', `features.${i}.reset`, [['short', 'Short rest'], ['long', 'Long rest'], ['none', 'Never']])}</div>${area('Description', `features.${i}.text`, 4)}<div class="row">${rm('features', i, 'feature')}</div></details>`,
};
const spellFields = i => `<div class="g4">${f('Name', `spells.${i}.name`)}${pick('Level', `spells.${i}.level`, [[0, 'Cantrip'], ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map(x => [x, x])])}${combo('School', `spells.${i}.school`, 'school')}${combo('Casting time', `spells.${i}.time`, 'time')}${combo('Range', `spells.${i}.range`, 'range')}${combo('Duration', `spells.${i}.duration`, 'duration')}${combo('Components', `spells.${i}.comp`, 'comp', { cls: 'wide' })}
    ${pick('Resolves with', `spells.${i}.hit`, [['none', 'No roll'], ['attack', 'Spell attack'], ['save', 'Saving throw']])}${pick('Target saves with', `spells.${i}.save`, abOpts)}${pick('Ability', `spells.${i}.ability`, [['', 'Default'], ...abOpts])}${f('Damage or healing', `spells.${i}.dice`, { a: 'placeholder="8d6"' })}${combo('Type', `spells.${i}.dtype`, 'damage')}${f('Extra per higher slot', `spells.${i}.up`, { a: 'placeholder="1d6"' })}</div><div class="row">${check('Concentration', `spells.${i}.conc`)}${check('Ritual', `spells.${i}.ritual`)}${check('Add ability modifier', `spells.${i}.addMod`)}${check('Cantrip grows with level', `spells.${i}.scale`)}</div>`;
const EMPTY = { attacks: 'No attacks yet. Pick a weapon below and its numbers fill in.', spells: 'No spells yet. Add one from the list, or make your own.', items: 'Nothing packed yet.', features: 'No features yet.' };
function list(k) {
  const el = $('#' + k); if (!el) return;
  const openIds = $$('details[open][data-id]', el).map(d => d.dataset.id);
  const idx = c[k].map((r, i) => i);
  if (k === 'spells') idx.sort((a, b) => num(c.spells[a].level) - num(c.spells[b].level));
  let last = null;
  el.innerHTML = idx.map(i => {
    let head = '';
    if (k === 'spells' && num(c.spells[i].level) !== last) { last = num(c.spells[i].level); head = `<h4>${last ? 'Level ' + last : 'Cantrips'}</h4>`; }
    return head + LIST[k](c[k][i], i);
  }).join('') || `<p class="note">${EMPTY[k]}</p>`;
  if (k === 'classes') el.innerHTML += `<button class="quiet" data-a="add" data-list="classes">Add another class</button>`;
  $$('details[data-id]', el).forEach(d => d.open = openIds.includes(d.dataset.id));
}
function fill(root = document) {
  for (const el of $$('[data-b]', root)) { const v = get(el.dataset.b); if (el.dataset.combo && v && ![...el.options].some(o => o.value === String(v))) el.options[0].after(new Option(v, v)); // keep typed or older values
    el.type === 'checkbox' ? el.checked = !!v : el.value = v ?? '';
  }
}
function relist(k) { list(k); fill($('#' + k)); recalc(); }

/* ---------- Class features, straight from class, subclass and level ---------- */
let ahead = false;
const prose = t => t.split('\n').map(l => {
  const h = esc(l).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  return l.includes(' | ') ? `<p class="cells">${h.split(' | ').map(x => `<span>${x}</span>`).join('')}</p>` : /^[-•] /.test(l) ? `<p class="li">${h.slice(2)}</p>` : `<p>${h}</p>`;
}).join('');
const RESET = { short: 'Returns on a short rest', long: 'Returns on a long rest', one: 'One returns on a short rest, all on a long rest' };
function autoHtml(groups) {
  return groups.map(g => {
    if (g.missing === 'none') return '<h3>Class features</h3><p class="note">Choose a class at the top and its features show up here.</p>';
    if (g.missing === 'class') return `<h3>${esc(g.title)} features</h3><p class="note">This class isn’t in the built-in rules. Add its features below.</p>`;
    return `<h3>${esc(g.title)} features, level ${g.level}</h3>
    ${g.table.length ? `<dl class="facts">${g.table.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}
    ${g.missing === 'subclass' ? `<p class="note">${esc(g.sub)} isn’t in the built-in rules. Add its features below.</p>` : ''}
    ${g.list.map(x => {
      const got = x.kids ? (c.picks[x.key] || []) : [], kid = n => x.kids.find(k => k.n === n), tidy = n => n.replace(/^[^:]+: /, '');
      return `<details class="item ${x.ahead ? 'ahead' : ''}" data-id="${esc(x.key)}"><summary><strong>${esc(x.n)}</strong><small>Level ${x.l}${x.sub ? ' · ' + esc(x.sub) : ''}${x.kids ? ' · ' + (got.length ? esc(got.map(tidy).join(', ')) : 'choose ' + x.choose) : ''}</small>${x.max ? `<span class="acts" data-auto="${esc(x.key)}"></span>` : ''}</summary>
      <div class="prose">${prose(x.t)}${x.max ? `<p class="note">${RESET[x.reset]}.</p>` : ''}
      ${got.map(n => kid(n) ? `<div class="pick"><b>${esc(tidy(n))}</b><button class="quiet" data-a="unpick" data-k="${esc(x.key)}" data-v="${esc(n)}">Remove</button>${prose(kid(n).t)}</div>` : '').join('')}
      ${x.kids ? `<label class="f"><span>Choose ${x.choose} · ${got.length} chosen</span><select data-pick="${esc(x.key)}"><option value="">Add…</option>${x.kids.filter(k => !got.includes(k.n)).map(k => `<option value="${esc(k.n)}">${esc(tidy(k.n))}${k.l > g.level ? ` (level ${k.l})` : ''}</option>`).join('')}</select></label>` : ''}</div></details>`;
    }).join('')}
    ${g.later || ahead ? `<div class="row"><button data-a="ahead">${ahead ? 'Hide higher levels' : `Show ${g.later} from higher levels`}</button></div>` : ''}`;
  }).join('');
}
function autoFeatures(swap) {
  const groups = classFeatures(c, D, ahead), el = $('#auto'), html = autoHtml(groups);
  if (el._h !== html) {
    const openIds = $$('details[open]', el).map(d => d.dataset.id);
    el._h = html; el.innerHTML = html; $$('details', el).forEach(d => d.open = openIds.includes(d.dataset.id));
  }
  const limited = Object.fromEntries(groups.flatMap(g => g.list).filter(x => x.max).map(x => [x.key, x]));
  for (const s of $$('[data-auto]', el)) { const x = limited[s.dataset.auto]; swap(s, pips('uses.' + esc(x.key), spend(x.max, c.uses[x.key]), x.max, 'use')); }
  return limited;
}
/* Give back limited class features after a rest */
function restFeatures(long) {
  for (const x of classFeatures(c, compute(c)).flatMap(g => g.list)) if (x.max && c.uses[x.key]) {
    if (long || x.reset === 'short') delete c.uses[x.key]; else if (x.reset === 'one') c.uses[x.key] = Math.max(0, c.uses[x.key] - 1);
  }
}

/* ---------- Recalculate everything shown ---------- */
function pips(path, left, total, label) {
  const b = (delta, cls, t) => `<button class="${cls}" data-a="pip" data-p="${path}" data-d="${delta}" aria-label="${t} ${label}">`;
  if (total > 10) return `${b(1, 'step', 'Use')}−</button><b>${left} of ${total}</b>${b(-1, 'step', 'Restore')}+</button>`;
  return Array.from({ length: total }, (_, i) => b(i < left ? 1 : -1, 'pip' + (i < left ? ' on' : ''), i < left ? 'Use' : 'Restore') + '</button>').join('');
}
const spend = (total, used) => clamp(total - num(used), 0, total);
function recalc() {
  D = compute(c);
  Object.assign(D, {
    initT: sign(D.init.mod), pbT: sign(D.pb), spellAtkT: sign(D.spellAtk.mod),
    checkT: each(AB, a => sign(D.check[a].mod)), saveT: each(AB, a => sign(D.save[a].mod)), skillT: each(Object.keys(SKILLS), k => sign(D.skill[k].mod)),
    prepared: c.spells.filter(s => s.prep && num(s.level)).length,
    atkHit: c.attacks.map(a => sign(D.attack(a).hit.mod)), atkDmg: c.attacks.map(a => D.attack(a).dmg(a.dice)), atkVers: c.attacks.map(a => a.vers.trim() ? D.attack(a).dmg(a.vers) : ''),
    atkNote: c.attacks.map(a => [a.type, a.props].filter(Boolean).join(' · ')),
    spNote: c.spells.map(s => [s.time, s.range, s.conc && 'concentration', s.ritual && 'ritual', s.hit === 'attack' ? sign(D.spellFor(s.ability || D.spellAb).atk.mod) + ' to hit' : s.hit === 'save' ? `DC ${D.spellFor(s.ability || D.spellAb).dc} ${short(s.save)}` : '', s.dice && `${D.spellDice(s, num(s.level))} ${s.dtype}`].filter(Boolean).join(' · ')),
  });
  const pathOf = p => p.split('.').reduce((o, k) => o?.[k], D);
  for (const el of $$('[data-o]')) el.textContent = pathOf(el.dataset.o) ?? '';
  for (const el of $$('[data-ph]')) el.placeholder = pathOf(el.dataset.ph);
  for (const el of $$('[data-t]')) el.textContent = get(el.dataset.t) || el.dataset.e || '';
  for (const el of $$('.dot')) { const v = Number(get(el.dataset.p)); el.dataset.v = v; el.setAttribute('aria-pressed', v > 0); el.title = ['Not proficient', 'Proficient', 'Expertise'][v]; }
  for (const el of $$('.go')) el.title = D[el.dataset.k][el.dataset.v].parts.map(p => `${p[0]} ${sign(p[1])}`).join(', ');

  const swap = (el, html) => { // redraw pips without losing keyboard focus
    if (!el || el._h === html) return; el._h = html;
    const at = [...el.querySelectorAll('button')].indexOf(document.activeElement); el.innerHTML = html; if (at >= 0) el.querySelectorAll('button')[at]?.focus();
  };
  swap($('[data-pips="death.ok"]'), pips('death.ok', num(c.death.ok), 3, 'success').replace(/data-d="(-?)1"/g, (_, m) => `data-d="${m ? 1 : -1}"`).replace(/Use|Restore/g, 'Toggle'));
  swap($('[data-pips="death.fail"]'), pips('death.fail', num(c.death.fail), 3, 'failure').replace(/data-d="(-?)1"/g, (_, m) => `data-d="${m ? 1 : -1}"`).replace(/Use|Restore/g, 'Toggle'));
  c.features.forEach((x, i) => swap($(`[data-pips="features.${i}"]`), num(x.max) > 0 ? pips(`features.${i}.used`, spend(num(x.max), x.used), num(x.max), 'use') : ''));
  autoFeatures(swap);
  swap($('#hitdice'), c.classes.map((r, i) => { const t = num(r.level), l = spend(t, r.spent); return `<div class="row"><span>${esc(r.name || 'Class')} <b>${l} of ${t}</b> d${dieOf(r)}</span><button data-a="hitdie" data-i="${i}" ${l ? '' : 'disabled'}>Roll and heal</button><button class="quiet" data-a="pip" data-p="classes.${i}.spent" data-d="-1" ${l < t ? '' : 'disabled'}>Restore one</button></div>`; }).join(''));
  swap($('#slots'), [...Object.keys(D.slots).filter(i => D.slots[i]).map(i => `<div><span>Level ${i}</span><span>${pips(`slots.${i}.used`, spend(D.slots[i], c.slots[i].used), D.slots[i], `level ${i} slot`)}</span></div>`),
    ...(D.pactMax ? [`<div><span>Pact, level ${D.pactLevel}</span><span>${pips('pact.used', spend(D.pactMax, c.pact.used), D.pactMax, 'pact slot')}</span></div>`] : [])].join('') || '<p class="note">No slots at this class and level.</p>');
  for (const el of $$('[data-cast]')) {
    const s = c.spells[el.dataset.cast], was = el.value, opts = [];
    for (let i = num(s.level); i <= 9; i++) { const l = spend(D.slots[i], c.slots[i].used); if (l) opts.push([String(i), `Level ${i} slot`]); }
    if (D.pactMax && D.pactLevel >= num(s.level) && spend(D.pactMax, c.pact.used)) opts.push(['p', `Pact slot (level ${D.pactLevel})`]);
    opts.push(['0', s.ritual ? 'Ritual, no slot' : 'No slot']);
    el.innerHTML = opts.map(o => `<option value="${o[0]}">${o[1]}</option>`).join('');
    if (opts.some(o => o[0] === was) && was !== '0') el.value = was;
  }
  const crestKey = JSON.stringify([c.classes.map(r => [r.name, r.level]), c.species, c.name]), cr = $('#crest');
  if (cr._k !== crestKey) { cr._k = crestKey; cr.innerHTML = crest(c, true); }
  const hp = num(c.hp.cur);
  $('#hpbar').style.width = clamp(hp / D.hpMax * 100, 0, 100) + '%';
  $('#death').hidden = hp > 0;
  $('#condText').innerHTML = Object.keys(CONDITIONS).filter(k => c.cond[k]).map(k => `<li><b>${CONDITIONS[k][0]}.</b> ${CONDITIONS[k][1]}</li>`).join('');
  const conc = $('#concBar'); conc.hidden = !c.concentration;
  conc.innerHTML = c.concentration ? `<span>Concentrating on <b>${esc(c.concentration)}</b></span><button data-a="roll" data-k="conc" data-v="10">Con save</button><button data-a="dropConc">End</button>` : '';
  $('#color').value = colorOf(c);
  document.title = (c.name || 'Unnamed character') + ' · Lazy Character';
  paint();
}
function showTab() {
  for (const b of $$('[role=tab]')) b.setAttribute('aria-selected', b.dataset.k === tab);
  for (const p of $$('.panel')) p.classList.toggle('on', p.dataset.tab === tab);
}
function avatar() {
  $('#avatar').innerHTML = c.avatar ? `<img src="${c.avatar}" alt="Portrait of ${esc(c.name || 'your character')}">` : ''; $('#avatar').hidden = !c.avatar; $('#crest').hidden = !!c.avatar;
  $('.av em').textContent = c.avatar ? 'Change portrait' : 'Add portrait'; $('#avRemove').hidden = !c.avatar;
}
function switcher() {
  const all = readAll(); if (!all.some(x => x.id === c.id)) all.unshift(c);
  $('#switchWrap').hidden = all.length < 2;
  $('#switch').innerHTML = all.map(x => `<option value="${esc(x.id)}">${esc((x.id === c.id ? c.name : x.name) || 'Unnamed character')}</option>`).join('');
  $('#switch').value = c.id;
}
async function setAvatar(file) {
  if (!file) return;
  const url = URL.createObjectURL(file), img = new Image();
  try {
    img.src = url; await img.decode();
    const k = Math.min(1, 900 / Math.max(img.naturalWidth, img.naturalHeight)), cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(img.naturalWidth * k)); cv.height = Math.max(1, Math.round(img.naturalHeight * k));
    cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
    c.avatar = cv.toDataURL('image/webp', .85); save(); sheet();
  } catch { toast('That file couldn’t be read as an image. Try a JPG or PNG.'); }
  finally { URL.revokeObjectURL(url); }
}

/* ---------- Dice tray ---------- */
function tray() {
  const t = $('#tray'); t.hidden = false; t.classList.toggle('open', trayOpen);
  const L = c.log, e = L[0];
  t.innerHTML = `<button class="handle" data-a="tray" aria-expanded="${trayOpen}">${trayOpen ? 'Close dice' : 'Dice and log'}</button>
  <div class="last" aria-live="polite">${e ? entry(e, 0) : '<p>Click any modifier on the sheet to roll it.</p>'}</div>
  <div class="ctl">
    <div class="seg" role="group" aria-label="Next d20 roll">${[[-1, 'Disadvantage'], [0, 'Normal'], [1, 'Advantage']].map(([v, l]) => `<button data-a="adv" data-v="${v}" aria-pressed="${adv === v}">${l}</button>`).join('')}</div>
    <div class="dice">${[4, 6, 8, 10, 12, 20, 100].map(d => `<button data-a="die" data-d="${d}">d${d}</button>`).join('')}</div>
    <form id="custom"><input id="formula" placeholder="2d6+3" aria-label="Dice formula" autocomplete="off" autocapitalize="off"><button>Roll</button></form>
    <label class="f"><span>Extra on every d20 roll</span><input id="extra" placeholder="1d4" autocomplete="off" value="${esc(extraDice)}"></label>
  </div>
  <div class="log"><div class="row"><h2>Log</h2>${L.length ? '<button class="quiet" data-a="clearLog">Clear</button>' : ''}</div>${L.slice(1).map((x, i) => entry(x, i + 1)).join('')}</div>`;
}
const entry = (e, i) => `<div class="en ${esc(e.tag || '')}"><span>${esc(e.label)}</span>${e.total != null ? `<b>${esc(e.total)}</b>` : ''}
  ${Array.isArray(e.dice) && e.dice.length ? `<div class="ds">${e.dice.slice(0, 60).map(d => `<i class="${d.drop ? 'drop' : ''}" title="d${esc(d.d)}">${d.neg ? '−' : ''}${esc(d.v)}</i>`).join('')}</div>` : ''}
  ${e.detail ? `<small>${esc(e.detail)}</small>` : ''}
  ${Array.isArray(e.next) && e.next.length ? `<div class="row">${e.next.map((x, j) => `<button data-a="next" data-i="${i}" data-j="${j}">${esc(x.l)}</button>`).join('')}</div>` : ''}</div>`;
function log(e) { c.log.unshift(e); c.log.length = Math.min(c.log.length, 60); save(); tray(); tumble(e); }

/* Rolling animation: each digit glides up like a counter and settles. The result is already decided. */
function tumble(e) {
  const box = $('.last'), big = $('.last .en > b');
  if (!big || !Array.isArray(e.dice) || !e.dice.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const digits = [...String(e.total)];
  big.innerHTML = digits.map((d, i) => /\d/.test(d)
    ? `<span class="reel"><span style="animation-delay:${i * 90}ms">${Array.from({ length: 9 }, () => Math.floor(Math.random() * 10)).join('<br>')}<br>${d}</span></span>` : esc(d)).join('');
  box.classList.add('rolling'); box.setAttribute('aria-busy', 'true');
  $$('.reel > span', big).pop().addEventListener('animationend', () => { // never fires if the tray was redrawn, which already shows the result
    big.textContent = e.total; box.classList.replace('rolling', 'landed'); box.removeAttribute('aria-busy');
  });
}

/* One d20 roll with modifiers, advantage, and the sheet's own effects */
function d20(label, pack, o = {}) {
  const edge = D.edges(o.kind, o), a = [...edge.adv], b = [...edge.dis], pick = o.force ?? adv;
  if (pick > 0) a.push('chosen'); if (pick < 0) b.push('chosen');
  const mode = a.length && !b.length ? 1 : b.length && !a.length ? -1 : 0;
  const notes = [];
  const one = () => { let v = die(20); if (v === 1 && c.lucky) { notes.push('Lucky: rerolled a 1'); v = die(20); } return { d: 20, v, drop: false }; };
  const ds = [one()]; if (mode) ds.push(one());
  const kept = mode ? ds.reduce((x, y) => (mode > 0 ? y.v > x.v : y.v < x.v) ? y : x) : ds[0];
  ds.forEach(x => x.drop = x !== kept);
  const nat = kept.v; let use = nat;
  if (o.reliable && nat < 10) { use = 10; notes.push('Reliable Talent: counts as 10'); }
  const ex = extraDice.trim() ? parseDice(extraDice) : null;
  const er = ex ? rollTerms(ex) : { total: 0, flat: 0, dice: [] };
  if (extraDice.trim() && !ex) toast('The extra d20 bonus isn’t a dice formula, so it was skipped.');
  if (er.total) notes.push(`Extra ${sign(er.total)}`);
  if (mode) notes.unshift(`${mode > 0 ? 'Advantage' : 'Disadvantage'}${[...(mode > 0 ? a : b)].filter(x => x !== 'chosen').length ? ` (${(mode > 0 ? a : b).filter(x => x !== 'chosen').join(', ')})` : ''}`);
  else if (a.length && b.length) notes.unshift('Advantage and disadvantage cancel out');
  adv = 0;
  return { nat, total: use + pack.mod + er.total, label, dice: [...ds, ...er.dice], detail: [`d20 ${use}`, ...pack.parts.map(p => `${p[0]} ${sign(p[1])}`), ...notes].join(', ') };
}
function damage(label, formula, crit, type) {
  const t = parseDice(formula);
  if (!t) return toast(`“${formula}” isn’t a dice formula. Write it like 2d6+3.`);
  const r = rollTerms(t, crit);
  log({ label: `${label}: ${type || 'damage'}${crit ? ' (critical)' : ''}`, total: Math.max(0, r.total), dice: r.dice, detail: `${formula}${crit ? ', dice doubled' : ''}`, tag: crit ? 'crit' : '', next: /healing/i.test(type || '') ? [{ l: 'Heal me', a: 'healMe', v: Math.max(0, r.total) }] : [] });
}
const byId = (k, id) => c[k].find(x => x.id === id);
const ROLL = {
  check: (a, f) => log(d20(`${ABILITIES[a]} check`, D.check[a], { kind: 'check', force: f })),
  save: (a, f) => {
    const e = d20(`${ABILITIES[a]} save`, D.save[a], { kind: 'save', ab: a, force: f });
    if (/str|dex/.test(a) && ['paralyzed', 'petrified', 'stunned', 'unconscious'].some(k => c.cond[k])) { e.detail += '. You fail this save automatically in your condition'; e.tag = 'fumble'; }
    log(e);
  },
  skill: (k, f) => log(d20(SKILLS[k][0], D.skill[k], { kind: 'check', skill: k, reliable: c.reliable && num(c.skillProf[k]) > 0, force: f })),
  init: (_, f) => { const e = d20('Initiative', D.init, { kind: 'init', force: f }); log(e); },
  spellAtk: (_, f) => attackRoll('Spell attack', D.spellAtk, f, []),
  attack: (id, f) => {
    const a = byId('attacks', id); if (!a) return toast('That attack was removed.');
    attackRoll(a.name || 'Attack', D.attack(a).hit, f, [{ l: 'Damage', a: 'damage', v: id }, ...(a.vers.trim() ? [{ l: 'Two-handed damage', a: 'damage', v: id, h: 2 }] : [])]);
  },
  damage: (id, f, o = {}) => { const a = byId('attacks', id); if (!a) return toast('That attack was removed.'); damage(a.name || 'Attack', D.attack(a).dmg(o.h == 2 ? a.vers : a.dice), o.crit, a.type); },
  spellHit: (id, f, o) => { const s = byId('spells', id); if (!s) return toast('That spell was removed.'); attackRoll(s.name || 'Spell', D.spellFor(s.ability || D.spellAb).atk, f, s.dice.trim() ? [{ l: 'Damage', a: 'spellDmg', v: id, lv: o.lv }] : [], 20); },
  spellDmg: (id, f, o) => { const s = byId('spells', id); if (!s) return toast('That spell was removed.'); damage(s.name || 'Spell', D.spellDice(s, num(o.lv)), o.crit, s.dtype); },
  healMe: v => undoable(`Healed ${v}`, () => heal(num(v))),
  conc: (dc, f) => {
    const e = d20('Concentration save', D.save.con, { kind: 'save', ab: 'con', force: f }), ok = e.total >= num(dc);
    e.detail += `. DC ${dc}: ${ok ? 'kept' : 'lost'}`; e.tag = ok ? '' : 'fumble';
    if (!ok) c.concentration = '';
    fill(); recalc(); log(e);
  },
  death: (_, f) => {
    const e = d20('Death save', D.death, { kind: 'save', force: f });
    if (e.nat === 20) { c.hp.cur = 1; c.death = { ok: 0, fail: 0 }; c.cond.unconscious = false; e.detail += '. Natural 20: back up with 1 hit point'; e.tag = 'crit'; }
    else if (e.nat === 1) { c.death.fail = Math.min(3, num(c.death.fail) + 2); e.detail += '. Natural 1: two failures'; e.tag = 'fumble'; }
    else if (e.total >= 10) { c.death.ok = Math.min(3, num(c.death.ok) + 1); e.detail += '. Success'; }
    else { c.death.fail = Math.min(3, num(c.death.fail) + 1); e.detail += '. Failure'; }
    if (c.death.fail >= 3) e.detail += '. Three failures: your character dies'; else if (c.death.ok >= 3) e.detail += '. Three successes: stable';
    fill(); recalc(); log(e);
  },
};
function attackRoll(label, pack, force, next, critOn = clamp(num(c.critOn) || 20, 2, 20)) {
  const e = d20(label + (/attack$/i.test(label) ? '' : ': attack'), pack, { kind: 'attack', force });
  if (e.nat >= critOn) { e.tag = 'crit'; e.detail += '. Critical hit'; next = next.map(x => ({ ...x, l: 'Critical ' + x.l.toLowerCase(), crit: true })); }
  else if (e.nat === 1) { e.tag = 'fumble'; e.detail += '. Natural 1: miss'; next = []; }
  e.next = next; log(e);
}
function cast(id, sel) {
  const s = byId('spells', id), base = num(s.level); let lv = base, how = '';
  const snap = JSON.stringify(c);
  if (base) {
    if (sel === 'p') { c.pact.used = num(c.pact.used) + 1; lv = D.pactLevel; how = `Pact slot, level ${lv}`; }
    else if (num(sel)) { lv = num(sel); c.slots[lv].used = num(c.slots[lv].used) + 1; how = `Level ${lv} slot used`; }
    else how = 'No slot used';
  }
  const was = c.concentration;
  if (s.conc) c.concentration = s.name || 'a spell';
  const sp = D.spellFor(s.ability || D.spellAb);
  const bits = [how, s.hit === 'save' && `DC ${sp.dc} ${ABILITIES[s.save]} save`, s.conc && was && was !== c.concentration && `Concentration on ${was} ends`].filter(Boolean);
  fill(); recalc();
  const next = [];
  if (s.hit === 'attack') next.push({ l: 'Spell attack', a: 'spellHit', v: id, lv });
  if (s.dice.trim()) next.push({ l: /healing/i.test(s.dtype) ? 'Healing' : 'Damage', a: 'spellDmg', v: id, lv });
  log({ label: `Cast ${s.name || 'spell'}`, detail: bits.join('. '), next });
  if (base) toast(`Cast ${s.name || 'spell'}`, () => { c = JSON.parse(snap); save(); sheet(); });
}

/* ---------- Hit points and rests ---------- */
function heal(v) { if (v <= 0) return; if (num(c.hp.cur) <= 0) { c.death = { ok: 0, fail: 0 }; c.cond.unconscious = false; } c.hp.cur = Math.min(D.hpMax, num(c.hp.cur) + v); }
function hurt(v) {
  const before = num(c.hp.cur), soak = Math.min(num(c.hp.temp), v), left = v - soak;
  c.hp.temp = num(c.hp.temp) - soak;
  c.hp.cur = Math.max(0, before - left);
  const over = left - before;
  let msg = `Took ${v} damage`;
  if (left > 0 && c.hp.cur === 0) {
    if (over >= D.hpMax) { c.death.fail = 3; msg += '. Massive damage: instant death'; }
    else if (before === 0) { c.death.fail = Math.min(3, num(c.death.fail) + 1); msg += ' while down: one failed death save'; }
    else { c.cond.unconscious = true; msg += '. You’re down'; }
    c.concentration = '';
  }
  return msg;
}
function longRest() {
  const old = c.rules === '2014';
  c.hp.temp = 0; c.death = { ok: 0, fail: 0 }; c.cond.unconscious = false; c.concentration = '';
  for (const k in c.slots) c.slots[k].used = 0; c.pact.used = 0;
  c.features.forEach(x => { if (x.reset !== 'none') x.used = 0; }); restFeatures(true);
  c.exhaustion = Math.max(0, num(c.exhaustion) - 1);
  let back = old ? Math.max(1, Math.floor(D.level / 2)) : Infinity;
  for (const r of [...c.classes].sort((a, b) => dieOf(b) - dieOf(a))) { const g = Math.min(back, num(r.spent)); r.spent = num(r.spent) - g; back -= g; }
  D = compute(c); c.hp.cur = D.hpMax;
}

/* ---------- Files ---------- */
function download(chars, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: 'lazy-character', version: 1, characters: chars }, null, 1)], { type: 'application/json' }));
  a.download = name.replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 60) + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
async function importFiles(files) {
  let got = 0, bad = 0;
  for (const file of files) try {
    const j = JSON.parse(await file.text());
    if (j?.app !== 'lazy-character' || !Array.isArray(j.characters)) throw 0;
    for (const raw of j.characters) { const x = normalise(raw); x.id = uid(); if (store(x)) got++; }
  } catch { bad++; }
  home(); toast(got ? `Imported ${got} character${got > 1 ? 's' : ''}${bad ? `. ${bad} file${bad > 1 ? 's' : ''} couldn’t be read` : ''}` : 'No characters found. Choose a file exported from Lazy Character.');
}

/* ---------- Spell list ---------- */
const LETTER = { Bard: 'b', Cleric: 'c', Druid: 'd', Paladin: 'p', Ranger: 'r', Sorcerer: 's', Warlock: 'k', Wizard: 'w' };
const plain = t => String(t).toLowerCase().replace(/[’‘]/g, "'").trim();
const findKnown = (x, name) => SPELLS[x].find(s => plain(s.n) === name);
function known(r) { // rules text for a spell on the sheet, by name: this edition first, then the other
  const name = plain(r.name); if (!name) return null;
  return findKnown(c.rules, name) || findKnown(c.rules === '2024' ? '2014' : '2024', name) || null;
}
const spellText = s => prose(s.e);
const spellRow = s => ({ ...ROWS.spells(), name: s.n, level: s.l, school: s.s, time: s.t, range: s.r, duration: s.d, comp: s.p, conc: !!s.c, ritual: !!s.q, hit: s.h || 'none', save: s.v || 'dex', dice: s.x || '', dtype: s.y || '', addMod: !!s.m, up: s.u || '', scale: !!s.g });
/* Classes whose spells this character can learn. */
function myLetters() {
  const got = c.classes.map(r => LETTER[Object.keys(LETTER).find(k => plain(k) === plain(r.name))] || '');
  return [...new Set(got)].filter(l => l && SPELLS[c.rules].some(s => s.k.includes(l))).join('');
}
let book = null; // the open spell list: filters and what was added from it
function findSpell() {
  const mine = myLetters(), top = Math.max(0, ...Object.keys(D.slots).filter(n => num(D.slots[n]) > 0).map(Number), D.pactMax ? D.pactLevel : 0);
  book = { q: '', cls: mine ? 'mine' : '', lv: top ? 'can' : '', mine, top, added: {} };
  const d = $('#dlg'); d.className = 'book';
  d.innerHTML = `<div class="bookTop"><h2>Add spells</h2><button data-a="shutBook">Done</button></div>
    <label class="f"><span>Search</span><input id="spellQ" type="search" autocomplete="off" placeholder="Name, school or effect"></label>
    <div class="g2"><label class="f"><span>Class</span><select id="spellCls">${mine ? '<option value="mine">My class list</option>' : ''}<option value="">All classes</option>${Object.entries(LETTER).filter(([, l]) => SPELLS[c.rules].some(s => s.k.includes(l))).map(([n, l]) => `<option value="${l}">${n}</option>`).join('')}</select></label>
    <label class="f"><span>Level</span><select id="spellLv">${top ? `<option value="can">Up to level ${top}, what I can cast</option>` : ''}<option value="">All levels</option><option value="0">Cantrips</option>${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(x => `<option value="${x}">Level ${x}</option>`).join('')}</select></label></div>
    <div class="bookBar"><span id="spellN" role="status"></span><button data-a="customSpell">Add custom spell</button></div>
    <div id="spellList"></div>`;
  $('#spellQ').addEventListener('input', e => { book.q = e.target.value; bookList(); });
  $('#spellCls').addEventListener('change', e => { book.cls = e.target.value; bookList(); });
  $('#spellLv').addEventListener('change', e => { book.lv = e.target.value; bookList(); });
  $('#spellList').addEventListener('toggle', e => { const t = e.target, p = $('.prose', t); if (t.open && p && !p.innerHTML) p.innerHTML = spellText(findKnown(c.rules, plain(t.dataset.n))); }, true);
  bookList(); d.showModal(); $('#spellQ').focus();
}
function bookMatches(all) {
  const q = plain(book.q), ls = book.cls === 'mine' ? book.mine : book.cls;
  const hit = s => !q || plain(s.n).includes(q) || plain(s.s).startsWith(q) || (q.length > 2 && plain(s.e).includes(q));
  const rank = s => !q ? 0 : plain(s.n).startsWith(q) ? 0 : plain(s.n).includes(q) ? 1 : 2;
  return SPELLS[c.rules].filter(s => hit(s) && (all || ((!ls || [...ls].some(l => s.k.includes(l))) && (book.lv === '' || (book.lv === 'can' ? s.l <= book.top : s.l === num(book.lv))))))
    .map(s => [rank(s), s]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
}
const bookBtn = s => {
  const here = c.spells.some(r => plain(r.name) === plain(s.n)), undo = book.added[s.n];
  return `<button data-a="pickSpell" data-v="${esc(s.n)}" ${here ? (undo ? 'aria-pressed="true"' : 'disabled') : ''} aria-label="${here ? (undo ? 'Remove' : 'Already added:') : 'Add'} ${esc(s.n)}">${here ? 'Added' : 'Add'}</button>`;
};
function bookList() {
  const xs = bookMatches(), more = book.q.trim() ? bookMatches(true).length - xs.length : 0, by = !book.q.trim(); let last = null;
  $('#spellN').textContent = `${xs.length} spell${xs.length === 1 ? '' : 's'}`;
  $('#spellList').innerHTML = xs.map(s => {
    const head = by && s.l !== last ? `<h4>${s.l ? 'Level ' + s.l : 'Cantrips'}</h4>` : ''; last = s.l;
    return `${head}<details class="item" data-n="${esc(s.n)}"><summary><strong>${esc(s.n)}</strong><small>${[by ? '' : s.l ? 'Level ' + s.l : 'Cantrip', s.s, s.t, s.r, s.c && 'concentration', s.q && 'ritual'].filter(Boolean).join(' · ')}</small><span class="acts">${bookBtn(s)}</span></summary><div class="prose"></div></details>`;
  }).join('') + (xs.length ? '' : '<p class="note">No spell matches.</p>') + (more ? `<div class="row"><button data-a="bookAll">Show ${more} more from other classes and levels</button></div>` : '');
  $('#spellList').scrollTop = 0;
}
$('#dlg').addEventListener('close', () => { book = null; });

/* ---------- Ability score generator ---------- */
function genScores(vals) {
  const d = $('#dlg'), free = AB.slice(); d.className = '';
  d.innerHTML = `<form method="dialog"><h2>Generate scores</h2><p>Choose which ability gets each number. Race and other bonuses are yours to add afterwards.</p>
    <div class="gen">${vals.map((v, i) => `<label><b>${v}</b><select data-g="${v}" aria-label="Ability for ${v}">${free.map((a, j) => `<option value="${a}" ${i === j ? 'selected' : ''}>${ABILITIES[a]}</option>`).join('')}</select></label>`).join('')}</div>
    <p class="err" hidden>Give each ability exactly one number.</p>
    <div class="row"><button type="button" data-a="gen4d6">Roll 4d6, drop lowest</button><button type="button" data-a="genArray">Standard array</button></div>
    <div class="row"><button type="button" class="main" data-a="useScores">Use these scores</button><button>Cancel</button></div></form>`;
  if (!d.open) d.showModal();
}
const ARRAY = [15, 14, 13, 12, 10, 8];

/* ---------- Events ---------- */
const ACT = {
  home, undo() { $('#toast').hidden = true; toastUndo?.(); },
  open: b => open(b.dataset.id),
  new() { flush(); const x = blank(); if (store(x)) { open(x.id); $('[data-b=name]').focus(); navigator.storage?.persist?.(); } },
  generate() { const x = G.generate(); if (store(x)) { open(x.id); scrollTo(0, 0); toast(`${x.name} is ready to play`); } },
  dup(b) { flush(); const x = load(b.dataset.id); x.id = uid(); x.name = (x.name || 'Unnamed character') + ' (copy)'; if (store(x)) { c ? open(x.id) : home(); toast('Duplicated'); } },
  export(b) { flush(); const x = load(b.dataset.id); download([x], x.name || 'character'); },
  exportAll() { download(readAll(), 'lazy-characters'); },
  import() { $('#importFile').click(); },
  kill(b) {
    flush(); const k = KEY + 'c:' + b.dataset.id, raw = localStorage.getItem(k), nm = load(b.dataset.id)?.name || 'this character';
    if (!confirm(`Delete ${nm}?`)) return;
    localStorage.removeItem(k); c = null; home(); toast(`Deleted ${nm}`, () => { localStorage.setItem(k, raw); home(); });
  },
  tab(b) { tab = b.dataset.k; showTab(); },
  tray() { trayOpen = !trayOpen; tray(); $('.handle').focus(); },
  add(b) {
    const k = b.dataset.list; c[k].push(ROWS[k]()); save(); relist(k); const i = c[k].length - 1;
    const el = $(`#${k} [data-b="${k}.${i}.name"]`), d = el.closest('details'); if (d) d.open = true; el.focus();
  },
  findSpell,
  shutBook() { $('#dlg').close(); },
  bookAll() { $('#spellCls').value = $('#spellLv').value = book.cls = book.lv = ''; bookList(); $('#spellQ').focus(); },
  pickSpell(b) { // add, or take back one added just now
    const s = findKnown(c.rules, plain(b.dataset.v)), id = book.added[s.n];
    if (id) { c.spells = c.spells.filter(r => r.id !== id); delete book.added[s.n]; } else { const r = spellRow(s); c.spells.push(r); book.added[s.n] = r.id; }
    save(); relist('spells'); const at = b.parentNode; at.innerHTML = bookBtn(s); at.firstChild.focus();
  },
  customSpell() { // a search that found nothing becomes the name
    const name = bookMatches(true).length ? '' : book.q.trim(); $('#dlg').close();
    c.spells.push({ ...ROWS.spells(), name }); save(); relist('spells');
    const el = $(`#spells [data-b="spells.${c.spells.length - 1}.name"]`); el.closest('.item').open = true; el.focus(); el.scrollIntoView({ block: 'center' });
  },
  del(b) { const k = b.dataset.list; undoable('Removed', () => c[k].splice(b.dataset.i, 1)); },
  prof(b) { const p = b.dataset.p, v = get(p); set(p, typeof v === 'boolean' ? !v : (num(v) + 1) % 3); save(); recalc(); },
  pip(b) { set(b.dataset.p, Math.max(0, num(get(b.dataset.p)) + num(b.dataset.d))); save(); recalc(); },
  ahead() { ahead = !ahead; recalc(); },
  unpick(b) { c.picks[b.dataset.k] = (c.picks[b.dataset.k] || []).filter(n => n !== b.dataset.v); save(); recalc(); },
  misc() { miscOn = $('.cols').classList.toggle('misc'); },
  adv(b) { adv = num(b.dataset.v); tray(); $(`[data-a=adv][data-v="${adv}"]`).focus(); },
  die(b) {
    const d = num(b.dataset.d);
    if (d === 20) return log(d20('d20', { mod: 0, parts: [] }, { kind: 'plain' }));
    const r = rollTerms([{ neg: 1, n: 1, d, keep: 1 }]); log({ label: 'd' + d, total: r.total, dice: r.dice });
  },
  clearLog() { undoLog(); },
  next(b) { const x = c.log[b.dataset.i].next[b.dataset.j]; if (Object.hasOwn(ROLL, x.a)) ROLL[x.a](x.v, undefined, x); },
  roll(b, e) { ROLL[b.dataset.k](b.dataset.v, e.shiftKey ? 1 : e.altKey ? -1 : undefined, { h: b.dataset.h }); },
  cast(b) { cast(b.dataset.v, b.parentNode.querySelector('select')?.value); },
  dropConc() { c.concentration = ''; save(); fill(); recalc(); },
  hurt() {
    const v = Math.floor(num($('#amount').value)); if (v <= 0) return $('#amount').focus();
    let msg; const had = c.concentration;
    undoable('', () => { msg = hurt(v); }); $('#toast span').textContent = msg;
    if (had && c.concentration) { const dc = c.rules === '2014' ? Math.max(10, Math.floor(v / 2)) : clamp(Math.floor(v / 2), 10, 30); log({ label: `Keep concentration on ${had}?`, detail: `Constitution save, DC ${dc}`, next: [{ l: 'Roll Con save', a: 'conc', v: dc }] }); }
  },
  heal() { const v = Math.floor(num($('#amount').value)); if (v <= 0) return $('#amount').focus(); undoable(`Healed ${v}`, () => heal(v)); },
  hitdie(b) {
    const r = c.classes[b.dataset.i], x = die(dieOf(r)), g = Math.max(c.rules === '2014' ? 0 : 1, x + D.mod.con);
    undoable(`Hit die healed ${g}`, () => { r.spent = num(r.spent) + 1; heal(g); });
    log({ label: 'Hit die', total: g, dice: [{ d: dieOf(r), v: x }], detail: `Con ${sign(D.mod.con)}` });
  },
  short() { undoable('Short rest taken. Roll hit dice in Combat to heal', () => { c.pact.used = 0; restFeatures(false); c.features.forEach(x => { if (x.reset === 'short') x.used = 0; }); }); },
  long() { undoable('Long rest taken', longRest); },
  autoColor() { c.color = ''; save(); recalc(); },
  noAvatar() { undoable('Portrait removed', () => c.avatar = ''); },
  print() { window.print(); },
  genScores() { genScores(ARRAY); },
  genArray() { genScores(ARRAY); },
  gen4d6() { genScores(Array.from({ length: 6 }, () => rollTerms(parseDice('4d6kh3')).total).sort((a, b) => b - a)); },
  useScores() {
    const s = $$('#dlg select'); if (new Set(s.map(x => x.value)).size < 6) return $('#dlg .err').hidden = false;
    $('#dlg').close(); undoable('Scores set', () => s.forEach(x => c.scores[x.value] = num(x.dataset.g)));
  },
};
function undoLog() { const l = c.log; c.log = []; save(); tray(); toast('Log cleared', () => { c.log = [...c.log, ...l]; save(); tray(); }); }

document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]');
  if (b) { if (b.closest('summary')) e.preventDefault(); ACT[b.dataset.a]?.(b, e); }
  else if (e.target.closest('summary .acts')) e.preventDefault();
});
document.addEventListener('input', e => {
  const el = e.target;
  if (el.id === 'extra') return extraDice = el.value;
  if (el.id === 'color') { c.color = el.value; save(); return recalc(); }
  if (c && el.dataset.custom) { set(el.dataset.custom, el.value); save(); return recalc(); }
  if (!c || !el.dataset.b) return;
  if (el.value === CUSTOM) return; // handled on change
  set(el.dataset.b, el.type === 'checkbox' ? el.checked : el.type === 'number' ? (el.value === '' ? '' : num(el.value)) : el.value);
  save(); recalc();
});
document.addEventListener('change', e => {
  const el = e.target, p = el.dataset.b;
  if (el.id === 'switch') return open(el.value);
  if (el.id === 'importFile') { importFiles([...el.files]); el.value = ''; return; }
  if (el.id === 'avFile') return setAvatar(el.files[0]);
  if (el.id === 'addWeapon' && el.value) {
    const [name, dice, type, props, vers] = WEAPONS[el.value]; el.value = '';
    c.attacks.push({ ...ROWS.attacks(), name, dice, type, props, vers: vers || '' }); save(); return relist('attacks');
  }
  if (c && el.dataset.pick) { if (el.value) { const k = el.dataset.pick; c.picks[k] = [...(c.picks[k] || []), el.value]; save(); recalc(); } return; }
  if (c && el.dataset.adder) { // add the picked answer to the text, once
    const path = el.dataset.adder, has = String(get(path)).split(/,\s*/).filter(Boolean), v = el.value; el.value = '';
    if (v && !has.some(x => x.toLowerCase() === v.toLowerCase())) { set(path, [...has, v].join(', ')); save(); fill(el.parentNode); recalc(); }
    return;
  }
  if (!c || !p) return;
  if (el.value === CUSTOM) { // swap the dropdown for a text box until the player leaves it
    const i = document.createElement('input'), now = String(get(p) ?? ''), known = [...el.querySelectorAll('optgroup option, option')].some(o => o.value === now);
    i.dataset.custom = p; i.autocomplete = 'off'; i.placeholder = 'Type your own'; i.value = known ? '' : now; el.hidden = true; el.after(i); i.focus(); return;
  }
  if (el.type === 'number' && el.value !== '') { // keep within the field's limits
    const v = clamp(num(el.value), el.min === '' ? -Infinity : num(el.min), el.max === '' ? Infinity : num(el.max));
    if (v !== num(el.value)) { el.value = v; set(p, v); save(); recalc(); }
  }
  if (p === 'name') { switcher(); avatar(); }
  if (p === 'rules') sheet();
  if (/^spells\.\d+\.level$/.test(p)) { set(p, num(el.value)); relist('spells'); }
  if (/^classes\.\d+\.name$/.test(p)) { // subclasses follow the class
    const i = num(p.split('.')[1]), s = $(`[data-b="classes.${i}.subclass"]`), r = c.classes[i];
    const listed = [SUBCLASSES_2014, SUBCLASSES_2024].some(t => Object.values(t).some(g => g[0][1].includes(r.subclass)));
    s.innerHTML = comboHtml('subclass', i);
    if (listed && ![...s.options].some(o => o.value === r.subclass)) r.subclass = '';
    save(); fill($('#classes')); recalc();
  }
  if (p === 'classes.0.name') {
    const info = classInfo(c.classes[0]);
    // Replace the marks when they are empty or just another class's defaults. Keep anything the player chose.
    const marked = AB.filter(a => c.saveProf[a]).join(), untouched = !marked || Object.values(CLASSES).some(k => AB.filter(a => k[1].includes(a)).join() === marked);
    if (info && untouched && AB.filter(a => info[1].includes(a)).join() !== marked) { AB.forEach(a => c.saveProf[a] = info[1].includes(a)); toast(`${el.value} saves marked: ${info[1].map(a => ABILITIES[a]).join(' and ')}`); save(); recalc(); }
  }
});
/* A new character starts at full health until its hit points have been touched */
let wasMax = null;
document.addEventListener('focusin', () => { if (c && D) wasMax = num(c.hp.cur) === D.hpMax ? D.hpMax : null; });
document.addEventListener('change', e => {
  if (c && D && wasMax !== null && /^(classes|scores|hp\.max)/.test(e.target.dataset?.b || '') && D.hpMax !== wasMax) { c.hp.cur = wasMax = D.hpMax; save(); fill($('.hp')); recalc(); }
});
document.addEventListener('focusout', e => {
  const i = e.target; if (!i.dataset?.custom) return;
  const s = i.previousElementSibling; setTimeout(() => { if (!s.isConnected) return; i.remove(); s.hidden = false; fill(s.parentNode); s.dispatchEvent(new Event('change', { bubbles: true })); });
});
document.addEventListener('submit', e => {
  if (e.target.id !== 'custom') return;
  e.preventDefault(); const t = $('#formula').value.trim(), p = parseDice(t);
  if (!p) return toast('Write dice like 2d6+3 or 4d6kh3.');
  const r = rollTerms(p); log({ label: t, total: r.total, dice: r.dice, detail: r.flat ? `Modifier ${sign(r.flat)}` : '' });
  $('#formula').value = t; $('#formula').focus();
});
document.addEventListener('keydown', e => {
  if (e.target.id === 'amount' && e.key === 'Enter') ACT.hurt();
  if (e.target.dataset?.custom && e.key === 'Enter') e.target.blur();
  if (e.target.role === 'tab' || e.target.getAttribute?.('role') === 'tab') {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return;
    const t = $$('[role=tab]'), x = t[(t.indexOf(e.target) + d + t.length) % t.length]; x.focus(); x.click();
  }
});
document.addEventListener('dragover', e => { if (e.dataTransfer?.types.includes('Files')) e.preventDefault(); });
document.addEventListener('drop', e => {
  const file = e.dataTransfer?.files[0]; if (!file) return;
  e.preventDefault(); if (c && file.type.startsWith('image/')) setAvatar(file);
});
/* Print descriptions too, not just the collapsed rows */
let shut = [];
addEventListener('beforeprint', () => { shut = $$('.item:not([open])'); shut.forEach(d => d.open = true); });
addEventListener('afterprint', () => shut.forEach(d => d.open = false));
addEventListener('hashchange', () => { const id = location.hash.slice(1); if (id && id !== c?.id) open(id); else if (!id && c) home(); });

/* In a local preview, reload when index.html points at a newer version (previews tend to keep old pages) */
async function checkVersion() {
  if (document.hidden) return;
  try {
    const t = await (await fetch('index.html?t=' + Date.now(), { cache: 'no-store' })).text(), v = t.match(/app\.js\?v=(\d+)/)?.[1];
    if (!v || v === VERSION || sessionStorage.getItem(KEY + 'tried') === v) return;
    sessionStorage.setItem(KEY + 'tried', v); // one try per version, so it can't loop
    flush(); location.replace(location.pathname + '?fresh=' + v + location.hash);
  } catch { /* preview server stopped */ }
}
if (['127.0.0.1', 'localhost'].includes(location.hostname)) { setInterval(checkVersion, 3000); addEventListener('focus', checkVersion); }

const first = location.hash.slice(1);
first && load(first) ? open(first) : home();
