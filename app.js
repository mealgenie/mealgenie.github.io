import { starters } from './dishes.js';
import { DAYS, LIMITS, fillPlan, shoppingList, clashes, parseAvoid, parseLines, readState, cleanDish, clampServings } from './core.js';
const $ = (id) => document.getElementById(id);
const el = (t, text, cls) => { const e = document.createElement(t); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
const KEY = 'mealgenie';
let editing = null, saveFailed = false, st = fresh();
function fresh() {
  const s = { app: 'mealgenie', version: 1, dishes: starters.map((d) => ({ ...d })), servings: 2, avoid: '', ticked: [], plan: DAYS.slice(0, 5).map((day) => ({ day, dishId: '', keep: false, servings: 2 })) };
  s.plan = fillPlan(s.plan, s.dishes); return s;
}
try { const raw = localStorage.getItem(KEY); if (raw) st = readState(raw); } catch {}

const terms = () => parseAvoid(st.avoid);
const allowed = () => st.dishes.filter((d) => !clashes(d, terms()).length);
const say = (t) => { $('msg').textContent = t; };
function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { if (!saveFailed) say("This browser won't save your plan. Export a file to keep it."); saveFailed = true; } }

function drawDays() {
  $('days').replaceChildren(...DAYS.map((day) => {
    const l = el('label'), i = el('input'); i.type = 'checkbox'; i.checked = st.plan.some((p) => p.day === day); i.setAttribute('aria-label', day);
    i.onchange = () => {
      if (i.checked) { st.plan.push({ day, dishId: '', keep: false, servings: st.servings }); st.plan.sort((a, b) => DAYS.indexOf(a.day) - DAYS.indexOf(b.day)); st.plan = fillPlan(st.plan.map((p) => ({ ...p, was: p.keep, keep: p.day !== day && !!p.dishId })), allowed()).map(({ was, ...p }) => ({ ...p, keep: !!was })); }
      else st.plan = st.plan.filter((p) => p.day !== day);
      draw();
    };
    l.append(i, el('span', day.slice(0, 3))); return l;
  }));
}
function drawPlan() {
  $('plan').replaceChildren(...st.plan.map((p) => {
    const li = el('li'), sel = el('select'), num = el('input'), keep = el('label', null, 'keep'), box = el('input');
    sel.setAttribute('aria-label', `${p.day} dish`); const none = el('option', 'Nothing planned'); none.value = ''; sel.append(none);
    for (const d of st.dishes) { const c = clashes(d, terms()), o = el('option', c.length ? `${d.name} (mentions ${c.join(', ')})` : d.name); o.value = d.id; o.disabled = !!c.length; sel.append(o); }
    sel.value = p.dishId; sel.onchange = () => { p.dishId = sel.value; p.keep = !!sel.value; box.checked = p.keep; say(''); drawShop(); save(); };
    num.type = 'number'; num.min = 1; num.max = LIMITS.servings; num.value = p.servings; num.inputMode = 'numeric'; num.setAttribute('aria-label', `${p.day} servings`);
    num.onchange = () => { p.servings = clampServings(num.value, p.servings); num.value = p.servings; drawShop(); save(); };
    box.type = 'checkbox'; box.checked = p.keep; box.setAttribute('aria-label', `Keep ${p.day}'s dish when refilling`); box.onchange = () => { p.keep = box.checked; save(); };
    keep.append(box, 'Keep'); li.append(el('b', p.day), sel, num, keep); return li;
  }));
  $('fill').disabled = !st.plan.length;
}
const shop = () => shoppingList(st.plan.flatMap((p) => { const dish = st.dishes.find((d) => d.id === p.dishId); return dish ? [{ dish, servings: p.servings }] : []; }));
function drawShop() {
  const aisles = shop(), keys = new Set(aisles.flatMap((a) => a.items.map((i) => i.key)));
  st.ticked = st.ticked.filter((k) => keys.has(k));
  $('shopnote').textContent = aisles.length ? `${keys.size} items for ${st.plan.filter((p) => p.dishId).length} meals. Tick what you already have.` : 'Plan a day to start the list.';
  $('shopacts').hidden = !aisles.length;
  $('list').replaceChildren(...aisles.flatMap((a) => {
    const ul = el('ul');
    ul.append(...a.items.map((i) => {
      const li = el('li'), l = el('label'), c = el('input'), n = el('span', i.name); c.type = 'checkbox'; c.checked = st.ticked.includes(i.key);
      c.onchange = () => { st.ticked = c.checked ? [...st.ticked, i.key] : st.ticked.filter((k) => k !== i.key); save(); };
      n.append(el('small', i.dishes.join(', ') + (i.note ? ` (${i.note})` : ''))); l.append(c, n, el('span', i.amount, 'amt')); li.append(l); return li;
    }));
    return [el('h3', a.aisle), ul];
  }));
}
function drawDishes() {
  $('dishes').replaceChildren(...[...st.dishes].sort((a, b) => a.name.localeCompare(b.name)).map((d) => {
    const li = el('li'), b = el('button', d.name), c = clashes(d, terms()); b.type = 'button';
    b.append(el('span', parseLines(d.lines).map((p) => p.name).join(', '))); if (c.length) b.append(el('span', `Left out: mentions ${c.join(', ')}`, 'bad'));
    b.onclick = () => edit(d); li.append(b); return li;
  }));
  if (!st.dishes.length) $('dishes').append(el('li', 'No dishes yet. Add one to start planning.'));
  const t = terms(), unmatched = t.filter((x) => !st.dishes.some((d) => clashes(d, [x]).length)), out = st.dishes.length - allowed().length;
  $('avoidmsg').textContent = t.length ? `${out} ${out === 1 ? 'dish' : 'dishes'} left out.${unmatched.length ? ` Not found in any dish: ${unmatched.join(', ')}. Check the spelling and try specific ingredient names.` : ''}` : '';
}
function draw() { drawDays(); drawPlan(); drawShop(); drawDishes(); $('servings').value = st.servings; $('avoid').value = st.avoid; save(); }
function fill() {
  const ok = allowed(); st.plan = fillPlan(st.plan, ok);
  say(!ok.length ? 'No dishes left to choose from. Add a dish or change the words you leave out.' : ok.length < st.plan.length ? `Only ${ok.length} ${ok.length === 1 ? 'dish fits' : 'dishes fit'}, so some repeat.` : 'Week filled with no repeats.');
}
$('fill').onclick = () => { fill(); draw(); };
$('servings').onchange = () => { st.servings = clampServings($('servings').value, st.servings); for (const p of st.plan) p.servings = st.servings; draw(); };
$('avoid').onchange = () => {
  st.avoid = $('avoid').value; const ok = new Set(allowed().map((d) => d.id)), hit = st.plan.filter((p) => p.dishId && !ok.has(p.dishId));
  if (hit.length) { for (const p of hit) { p.dishId = ''; p.keep = false; } say(`Cleared ${hit.map((p) => p.day).join(', ')}. Choose another dish, or fill the week again.`); }
  draw();
};
$('untick').onclick = () => { st.ticked = []; drawShop(); save(); };
$('print').onclick = () => print();
$('copy').onclick = async () => {
  const text = shop().map((a) => [a.aisle, ...a.items.filter((i) => !st.ticked.includes(i.key)).map((i) => `- ${[i.amount, i.name].filter(Boolean).join(' ')}`)]).filter((a) => a.length > 1).map((a) => a.join('\n')).join('\n\n');
  try { await navigator.clipboard.writeText(text); $('copy').textContent = 'Copied'; } catch { $('copy').textContent = "Couldn't copy"; }
  setTimeout(() => { $('copy').textContent = 'Copy list'; }, 1600);
};

function preview() { $('read').replaceChildren(...parseLines($('dlines').value).slice(0, LIMITS.lines).map((p) => el('li', `${p.amount == null ? 'no amount' : [Math.round(p.amount * 100) / 100, p.unit].filter(Boolean).join(' ')}, ${p.name}, ${p.aisle}`))); }
function edit(d) {
  editing = d; $('eh').textContent = d ? 'Edit dish' : 'Add a dish'; $('dname').value = d?.name || ''; $('dserves').value = d?.serves || 4; $('dlines').value = d?.lines || ''; $('dnote').value = d?.note || ''; $('derr').textContent = ''; $('del').hidden = !d;
  preview(); $('editor').showModal();
}
$('new').onclick = () => edit(null); $('cancel').onclick = () => $('editor').close(); $('dlines').oninput = preview;
$('form').onsubmit = (e) => {
  e.preventDefault(); $('derr').textContent = '';
  const err = (m) => { $('derr').textContent = m; };
  const lines = $('dlines').value.split('\n').map((l) => l.trim()).filter(Boolean);
  if (!$('dname').value.trim()) return err('Give the dish a name.');
  if (!lines.length) return err('Add at least one ingredient.');
  if (lines.length > LIMITS.lines) return err(`Use up to ${LIMITS.lines} ingredients.`);
  if (lines.some((l) => l.length > LIMITS.line)) return err(`Keep each ingredient under ${LIMITS.line} characters.`);
  if (!editing && st.dishes.length >= LIMITS.dishes) return err(`You can keep up to ${LIMITS.dishes} dishes.`);
  const id = editing?.id || `d${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
  const c = cleanDish({ id, name: $('dname').value, serves: $('dserves').value, lines: lines.join('\n'), note: $('dnote').value });
  st.dishes = editing ? st.dishes.map((d) => (d === editing ? c : d)) : [...st.dishes, c];
  if (clashes(c, terms()).length) for (const p of st.plan) if (p.dishId === id) { p.dishId = ''; p.keep = false; }
  $('editor').close(); draw();
};
$('del').onclick = () => { if (!confirm(`Delete ${editing.name}?`)) return; st.dishes = st.dishes.filter((d) => d !== editing); for (const p of st.plan) if (p.dishId === editing.id) { p.dishId = ''; p.keep = false; } $('editor').close(); draw(); };

$('export').onclick = () => { const a = el('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(st, null, 2)], { type: 'application/json' })); a.download = 'mealgenie.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
$('importb').onclick = () => $('file').click();
$('file').onchange = async () => {
  const f = $('file').files[0]; $('file').value = ''; if (!f) return;
  try {
    if (f.size > 2e6) throw new Error('That file is too large. The limit is 2 MB.');
    const next = readState(await f.text());
    if (!confirm(`Replace your ${st.dishes.length} dishes and plan with ${next.dishes.length} dishes from this file?`)) return;
    st = next; draw(); alert(`Imported ${st.dishes.length} dishes.`);
  } catch (e) { alert(e.message); }
};
draw();
