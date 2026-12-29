export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const AISLES = ['Produce', 'Meat and fish', 'Dairy and eggs', 'Bakery', 'Frozen', 'Cans and dry goods', 'Oils, sauces and spices', 'Other'];
export const LIMITS = { dishes: 500, lines: 60, line: 120, name: 80, note: 300, servings: 50 };

// kind, size in the base unit (g or ml), family
const UNITS = {
  g: ['mass', 1, 'metric'], kg: ['mass', 1000, 'metric'], oz: ['mass', 28.349523125, 'us'], lb: ['mass', 453.59237, 'us'],
  ml: ['volume', 1, 'metric'], l: ['volume', 1000, 'metric'], tsp: ['volume', 5, 'spoon'], tbsp: ['volume', 15, 'spoon'], cup: ['volume', 240, 'spoon'], 'fl oz': ['volume', 30, 'spoon'],
};
const ALIASES = { gram: 'g', kilo: 'kg', kilogram: 'kg', ounce: 'oz', lbs: 'lb', pound: 'lb', milliliter: 'ml', millilitre: 'ml', liter: 'l', litre: 'l', teaspoon: 'tsp', tablespoon: 'tbsp', tbs: 'tbsp', tin: 'can', packet: 'pack', package: 'pack', leaves: 'leaf' };
const COUNTED = ['can', 'clove', 'bunch', 'pack', 'slice', 'stick', 'pinch', 'handful', 'jar', 'sprig', 'head', 'bottle', 'bag', 'leaf', 'piece'];
const FRACTIONS = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3, '⅛': 0.125 };

export function singular(word) {
  const w = word.toLowerCase();
  if (w.length < 4 || /(ss|us|is|ous)$/.test(w) || ['molasses', 'swiss'].includes(w)) return w;
  if (w === 'leaves') return 'leaf'; if (w === 'loaves') return 'loaf'; if (w === 'halves') return 'half';
  if (/[^aeiou]ies$/.test(w) && w.length > 5) return w.slice(0, -3) + 'y';
  if (/(ch|sh|x|ss|to)es$/.test(w)) return w.slice(0, -2);
  return w.endsWith('s') ? w.slice(0, -1) : w;
}
const unitOf = (word) => {
  const w = word.toLowerCase().replace(/\.$/, '');
  for (const c of [w, singular(w), w.replace(/s$/, '')]) { const u = ALIASES[c] || c; if (UNITS[u] || COUNTED.includes(u)) return u; }
  return null;
};
const keyOf = (name) => { const w = name.toLowerCase().replace(/\s+/g, ' ').trim().split(' '); w[w.length - 1] = singular(w[w.length - 1]); return w.join(' '); };

function readAmount(text) {
  const num = String.raw`(?:\d+\s+\d+\/\d+|\d+\/\d+|\d+\s*[½¼¾⅓⅔⅛]|[½¼¾⅓⅔⅛]|\d+(?:[.,]\d+)?)`;
  const m = text.match(new RegExp(`^(${num})(?:\\s*(?:-|–|to)\\s*(${num}))?(?![\\d%/])`));
  if (!m) return null;
  const val = (s) => {
    let t = 0;
    for (const p of s.replace(/([½¼¾⅓⅔⅛])/, ' $1').trim().split(/\s+/)) {
      if (FRACTIONS[p]) t += FRACTIONS[p];
      else if (p.includes('/')) { const [a, b] = p.split('/').map(Number); if (!b) return NaN; t += a / b; } else t += Number(p.replace(',', '.'));
    }
    return t;
  };
  const n = val(m[2] ?? m[1]); // a range buys the larger amount
  return Number.isFinite(n) && n <= 1e6 ? { n, rest: text.slice(m[0].length).trim() } : null;
}

// "2 cans chopped tomatoes, drained @ Produce" -> { amount, unit, name, aisle }
export function parseLine(line) {
  let text = String(line).trim().replace(/^[-*•]\s*/, '').slice(0, LIMITS.line), aisle = null;
  if (!text) return null;
  const at = text.match(/\s@\s*([^@]+)$/);
  if (at) { const want = at[1].trim().toLowerCase(); aisle = AISLES.find((a) => a.toLowerCase().startsWith(want)) || null; if (aisle) text = text.slice(0, at.index).trim(); }
  const a = readAmount(text); let amount = null, unit = '', name = text;
  if (a && a.rest) {
    amount = a.n; name = a.rest;
    const words = name.split(/\s+/);
    if (/^fl\.?$/i.test(words[0]) && /^oz\.?$/i.test(words[1] || '') && words[2]) { unit = 'fl oz'; name = words.slice(2).join(' '); }
    else if (words.length > 1 && unitOf(words[0])) { unit = unitOf(words[0]); name = words.slice(1).join(' '); }
    if (unit) name = name.replace(/^of\s+/i, '');
  }
  name = name.split(',')[0].trim() || name;
  return { amount, unit, name, key: keyOf(name), aisle: aisle || guessAisle(name) };
}
export const parseLines = (lines) => String(lines).split('\n').map(parseLine).filter(Boolean);

const RULES = [
  ['Frozen', /\bfrozen\b|ice cream/],
  ['Oils, sauces and spices', /\b(oil|sauce|vinegar|ketchup|mustard|mayonnaise|honey|syrup|salt|black pepper|white pepper|peppercorns?|powder|ground|dried (oregano|thyme|basil|herbs|rosemary|mint|dill)|cumin|paprika|turmeric|cinnamon|spices?|seasoning|curry paste|pesto|salsa)\b/],
  ['Cans and dry goods', /\b(canned|stock|broth|bouillon|coconut milk|(peanut|almond|nut) butter|chopped tomatoes|tomato (paste|puree)|dried|pasta|spaghetti|noodles?|rice|couscous|quinoa|oats|flour|sugar|lentils?|chickpeas|(black|kidney|cannellini|baked|white|pinto|butter) beans|sweetcorn|olives|tuna|sardines|anchovies|nuts|almonds|walnuts|cashews|peanuts|seeds|raisins|capers)\b/],
  ['Dairy and eggs', /\b(milk|butter|cheese|cheddar|parmesan|mozzarella|feta|halloumi|cream|yogurt|yoghurt|eggs?)\b/],
  ['Meat and fish', /\b(chicken|beef|pork|lamb|turkey|bacon|ham|sausages?|mince|steak|salmon|cod|haddock|fish|prawns?|shrimps?|chorizo)\b/],
  ['Bakery', /\b(bread|tortillas?|rolls?|buns?|bagels?|pitas?|naan|baguettes?|wraps?)\b/],
  ['Produce', /\b(tofu|onions?|garlic|carrots?|potatoes|potato|tomatoes|tomato|spinach|lettuce|cucumbers?|peppers?|chil(l)?i(es)?|broccoli|cauliflower|cabbage|kale|mushrooms?|lemons?|limes?|avocados?|apples?|bananas?|oranges?|berries|basil|cilantro|coriander|parsley|dill|mint|thyme|rosemary|ginger|scallions?|spring onions?|leeks?|celery|zucchini|courgettes?|eggplants?|aubergines?|squash|pumpkin|green beans|peas|corn|salad|radish(es)?|beets?|asparagus)\b/],
];
export function guessAisle(name) {
  const n = name.toLowerCase();
  if (/\beggplants?\b/.test(n)) return 'Produce';
  return RULES.find(([, re]) => re.test(n))?.[0] || 'Other';
}

export const parseAvoid = (text) => [...new Set(String(text).toLowerCase().split(/[,;\n]/).map((s) => s.trim().replace(/\s+/g, ' ').slice(0, 40)).filter((s) => s.length > 1))].slice(0, 30);
// Which avoided words appear in a dish. Matches inside words on purpose: "nut" also finds "peanut".
export function clashes(dish, terms) {
  const text = `${dish.name}\n${dish.lines}\n${dish.note || ''}`.toLowerCase();
  return terms.filter((t) => { const w = t.split(' '); w[w.length - 1] = singular(w[w.length - 1]); return text.includes(t) || text.includes(w.join(' ')); });
}

function shuffle(list, random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.min(i, Math.floor(random() * (i + 1))); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
// slots: [{ day, dishId, keep, servings }]. Fills every slot that is not kept. Uses each dish once before any repeat,
// leaves last plan's dishes until the end, and avoids the same dish two slots in a row when it can.
export function fillPlan(slots, dishes, random = Math.random) {
  const ids = new Set(dishes.map((d) => d.id)), last = new Set(slots.map((s) => s.dishId));
  const out = slots.map((s) => ({ ...s, dishId: s.keep && ids.has(s.dishId) ? s.dishId : '' }));
  if (!dishes.length) return out;
  const mixed = shuffle(dishes.map((d) => d.id), random);
  const order = [...mixed.filter((id) => !last.has(id)), ...mixed.filter((id) => last.has(id))];
  const used = Object.fromEntries(order.map((id) => [id, 0]));
  for (const s of out) if (s.dishId) used[s.dishId]++;
  out.forEach((s, i) => {
    if (s.dishId) return;
    const beside = [out[i - 1]?.dishId, out[i + 1]?.dishId];
    const best = [...order].sort((a, b) => used[a] - used[b] || beside.includes(a) - beside.includes(b))[0];
    const least = used[best];
    s.dishId = beside.includes(best) ? order.find((id) => used[id] <= least + 1 && !beside.includes(id)) || best : best;
    used[s.dishId]++;
  });
  return out;
}

const tidy = (n) => (n >= 100 ? Math.round(n) : n >= 10 ? Math.round(n * 10) / 10 : Math.round(n * 100) / 100).toLocaleString('en-US', { useGrouping: false });
const plural = (u, n) => n <= 1 || UNITS[u] && u !== 'cup' ? u : u === 'leaf' ? 'leaves' : /(ch)$/.test(u) ? u + 'es' : u + 's';
export function formatMeasure(kind, base, families) {
  const only = families.size === 1 ? [...families][0] : 'metric';
  if (kind === 'mass') {
    if (only === 'us') return base >= UNITS.lb[1] ? `${tidy(base / UNITS.lb[1])} lb` : `${tidy(base / UNITS.oz[1])} oz`;
    return base >= 1000 ? `${tidy(base / 1000)} kg` : `${tidy(base)} g`;
  }
  if (only === 'spoon') { if (base < 15) return `${tidy(base / 5)} tsp`; if (base < 120) return `${tidy(base / 15)} tbsp`; const c = base / 240; return `${tidy(c)} ${plural('cup', c)}`; }
  return base >= 1000 ? `${tidy(base / 1000)} l` : `${tidy(base)} ml`;
}

// "1 avocados" -> "avocado", "2 onion" -> "onions". Only used for things counted without a unit.
export function countName(name, n) {
  const w = name.split(' '), last = w.length - 1, one = singular(w[last]);
  if (n <= 1) { if (one !== w[last].toLowerCase()) w[last] = one; }
  else if (one === w[last].toLowerCase() && !one.endsWith('s') && /^[a-z]+$/.test(one)) w[last] = /[^aeiou]y$/.test(one) ? one.slice(0, -1) + 'ies' : /(ch|sh|x|tato|mato)$/.test(one) ? one + 'es' : one + 's';
  return w.join(' ');
}

// meals: [{ dish, servings }] -> [{ aisle, items: [{ key, name, amount, note, dishes }] }]
export function shoppingList(meals) {
  const map = new Map();
  for (const { dish, servings } of meals) for (const p of parseLines(dish.lines)) {
    const it = map.get(p.key) || { key: p.key, name: p.name, aisle: p.aisle, mass: 0, volume: 0, fam: { mass: new Set(), volume: new Set() }, counts: {}, some: false, dishes: new Set() };
    map.set(p.key, it); if (p.name.length > it.name.length) it.name = p.name; it.dishes.add(dish.name);
    if (it.aisle === 'Other') it.aisle = p.aisle;
    if (p.amount == null) { it.some = true; continue; }
    const n = p.amount * servings / dish.serves, u = UNITS[p.unit];
    if (u) { it[u[0]] += n * u[1]; it.fam[u[0]].add(u[2]); } else it.counts[p.unit] = (it.counts[p.unit] || 0) + n;
  }
  const items = [...map.values()].map((it) => {
    const parts = [], exact = [];
    for (const [u, n] of Object.entries(it.counts)) { // whole things are rounded up only after adding
      const whole = Math.ceil(n - 1e-9); parts.push(u ? `${whole} ${plural(u, whole)}` : String(whole));
      if (whole - n > 1e-9) exact.push(`uses ${tidy(n)}`);
    }
    for (const k of ['mass', 'volume']) if (it.fam[k].size) parts.push(formatMeasure(k, it[k], it.fam[k]));
    if (it.some) parts.push(parts.length ? 'a little extra' : '');
    const onlyCount = Object.keys(it.counts).join() === '' && '' in it.counts && parts.length === 1;
    return { key: it.key, name: onlyCount ? countName(it.name, Number(parts[0])) : it.name, aisle: it.aisle, amount: parts.filter(Boolean).join(' + '), note: exact.join(', '), dishes: [...it.dishes] };
  });
  return AISLES.map((aisle) => ({ aisle, items: items.filter((i) => i.aisle === aisle).sort((a, b) => a.name.localeCompare(b.name)) })).filter((a) => a.items.length);
}

const text = (v, max) => (typeof v === 'string' ? v : '').slice(0, max);
export const clampServings = (v, fallback = 2) => { const n = Math.round(Number(v)); return Number.isFinite(n) && n >= 1 ? Math.min(n, LIMITS.servings) : fallback; };
export function cleanDish(d, i = 0) {
  const name = text(d?.name, LIMITS.name).trim(), lines = text(d?.lines, LIMITS.lines * (LIMITS.line + 1)).split('\n').map((l) => l.trim().slice(0, LIMITS.line)).filter(Boolean).slice(0, LIMITS.lines).join('\n');
  if (!name || !lines) return null;
  return { id: text(d.id, 60).trim() || `dish-${i}`, name, serves: clampServings(d.serves, 4), lines, note: text(d.note, LIMITS.note).trim() };
}
// Turns saved or imported JSON into a safe state, or throws a readable message.
export function readState(json) {
  let s; try { s = typeof json === 'string' ? JSON.parse(json) : json; } catch { throw new Error("That file isn't valid JSON."); }
  if (!s || s.app !== 'mealgenie' || !Array.isArray(s.dishes)) throw new Error("That file wasn't exported from mealgenie.");
  const seen = new Set(), dishes = [];
  s.dishes.slice(0, LIMITS.dishes).forEach((d, i) => { const c = cleanDish(d, i); if (!c) return; while (seen.has(c.id)) c.id += '-2'; seen.add(c.id); dishes.push(c); });
  if (s.dishes.length && !dishes.length) throw new Error('No usable dishes in that file. Each needs a name and ingredients.');
  const plan = (Array.isArray(s.plan) ? s.plan : []).filter((p) => DAYS.includes(p?.day)).filter((p, i, a) => a.findIndex((x) => x.day === p.day) === i)
    .map((p) => ({ day: p.day, dishId: seen.has(p.dishId) ? p.dishId : '', keep: p.keep === true, servings: clampServings(p.servings) })).sort((a, b) => DAYS.indexOf(a.day) - DAYS.indexOf(b.day));
  return { app: 'mealgenie', version: 1, dishes, plan, servings: clampServings(s.servings), avoid: text(s.avoid, 400), ticked: (Array.isArray(s.ticked) ? s.ticked : []).filter((t) => typeof t === 'string').slice(0, 1000) };
}
