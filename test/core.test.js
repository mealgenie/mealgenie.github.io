import test from 'node:test';
import assert from 'node:assert/strict';
import { starters } from '../dishes.js';
import { countName, parseLine, singular, shoppingList, fillPlan, clashes, parseAvoid, readState, guessAisle, cleanDish, DAYS } from '../core.js';
const dish = (lines, serves = 2, name = 'D') => ({ id: name, name, serves, lines, note: '' });
const buy = (...meals) => Object.fromEntries(shoppingList(meals.map(([lines, servings = 2, serves = 2], i) => ({ dish: dish(lines, serves, 'D' + i), servings }))).flatMap((a) => a.items).map((i) => [i.key, i.amount]));
const pick = (p) => [p.amount, p.unit, p.name];

test('reads amounts, fractions, ranges and units', () => {
  assert.deepEqual(pick(parseLine('250 g red lentils')), [250, 'g', 'red lentils']);
  assert.deepEqual(pick(parseLine('250g red lentils')), [250, 'g', 'red lentils']);
  assert.deepEqual(pick(parseLine('1 1/2 cups milk')), [1.5, 'cup', 'milk']);
  assert.deepEqual(pick(parseLine('1½ cups of milk')), [1.5, 'cup', 'milk']);
  assert.deepEqual(pick(parseLine('½ lemon')), [0.5, '', 'lemon']);
  assert.deepEqual(pick(parseLine('2-3 carrots, sliced')), [3, '', 'carrots']);
  assert.deepEqual(pick(parseLine('2 tablespoons soy sauce')), [2, 'tbsp', 'soy sauce']);
  assert.deepEqual(pick(parseLine('4 fl oz cream')), [4, 'fl oz', 'cream']);
  assert.deepEqual(pick(parseLine('2 tins tomatoes')), [2, 'can', 'tomatoes']);
  assert.deepEqual(pick(parseLine('salt')), [null, '', 'salt']);
  assert.deepEqual(pick(parseLine('3 cloves')), [3, '', 'cloves']);
  assert.equal(parseLine('   '), null);
  assert.equal(parseLine('1/0 cup milk').amount, null);
});
test('aisle can be set by hand and is guessed otherwise', () => {
  assert.equal(parseLine('1 mystery @ frozen').aisle, 'Frozen');
  assert.equal(parseLine('1 mystery').aisle, 'Other');
  for (const [n, a] of [['coconut milk', 'Cans and dry goods'], ['peanut butter', 'Cans and dry goods'], ['black pepper', 'Oils, sauces and spices'], ['bell peppers', 'Produce'], ['eggs', 'Dairy and eggs'], ['eggplant', 'Produce'], ['green beans', 'Produce'], ['black beans', 'Cans and dry goods'], ['frozen peas', 'Frozen'], ['corn tortillas', 'Bakery']]) assert.equal(guessAisle(n), a, n);
});
test('singular forms merge, awkward words survive', () => {
  for (const [a, b] of [['tomatoes', 'tomato'], ['berries', 'berry'], ['radishes', 'radish'], ['onions', 'onion'], ['couscous', 'couscous'], ['asparagus', 'asparagus'], ['olives', 'olive'], ['eggs', 'egg'], ['peas', 'pea']]) assert.equal(singular(a), b);
});
test('same ingredient merges across dishes with unit conversion', () => {
  assert.equal(buy(['600 g rice'], ['0.5 kg rice']).rice, '1.1 kg');
  assert.equal(buy(['8 oz beef'], ['1 lb beef']).beef, '1.5 lb');
  assert.equal(buy(['1 lb beef'], ['100 g beef']).beef, '554 g');
  assert.equal(buy(['1 tbsp oil'], ['3 tsp oil']).oil, '2 tbsp');
  assert.equal(buy(['1 cup milk'], ['100 ml milk']).milk, '340 ml');
  assert.equal(buy(['1 Onion'], ['2 onions']).onion, '3');
});
test('amounts that cannot be converted stay side by side', () => {
  assert.equal(buy(['2 cans tomatoes'], ['300 g tomatoes'], ['4 tomatoes']).tomato, '2 cans + 4 + 300 g');
  assert.equal(buy(['salt'], ['1 tsp salt']).salt, '1 tsp + a little extra');
  assert.equal(buy(['salt']).salt, '');
});
test('servings scale, and whole items round up after adding', () => {
  assert.equal(buy(['100 g rice', 5, 2]).rice, '250 g');
  assert.equal(buy(['1 onion', 1, 2], ['1 onion', 1, 2]).onion, '1');
  const l = shoppingList([{ dish: dish('1 can beans', 2), servings: 3 }])[0].items[0];
  assert.equal(l.amount, '2 cans'); assert.equal(l.note, 'uses 1.5');
  assert.equal(buy(['1 egg', 3, 3], ['1 egg', 1, 1]).egg, '2');
});
test('no repeats while there are enough dishes', () => {
  for (let i = 0; i < 200; i++) {
    const p = fillPlan(DAYS.map((day) => ({ day, dishId: '', keep: false, servings: 2 })), starters);
    assert.equal(new Set(p.map((s) => s.dishId)).size, 7);
  }
});
test('a new plan prefers dishes that were not in the last one', () => {
  const slots = ['Monday', 'Tuesday', 'Wednesday'].map((day, i) => ({ day, dishId: starters[i].id }));
  for (let i = 0; i < 50; i++) for (const s of fillPlan(slots, starters)) assert.ok(!slots.some((o) => o.dishId === s.dishId));
});
test('kept days stay and are not repeated; short lists space repeats', () => {
  const p = fillPlan(DAYS.map((day, i) => ({ day, dishId: i === 2 ? 'chili' : '', keep: i === 2 })), starters);
  assert.equal(p[2].dishId, 'chili'); assert.equal(p.filter((s) => s.dishId === 'chili').length, 1);
  for (let i = 0; i < 200; i++) { const q = fillPlan(DAYS.map((day) => ({ day, dishId: '' })), starters.slice(0, 2 + (i % 4))); q.slice(1).forEach((s, j) => assert.notEqual(s.dishId, q[j].dishId)); }
  assert.ok(fillPlan([{ day: 'Monday' }], []).every((s) => s.dishId === ''));
  assert.deepEqual(fillPlan([{ day: 'Monday' }, { day: 'Friday' }], [starters[0]]).map((s) => s.dishId), ['lentil-soup', 'lentil-soup']);
});
test('avoid words match singular, plural and inside words', () => {
  assert.deepEqual(parseAvoid(' Eggs, nut ,, eggs; a'), ['eggs', 'nut']);
  assert.deepEqual(clashes(dish('1 egg'), ['eggs']), ['eggs']);
  assert.deepEqual(clashes(dish('2 tbsp peanut butter'), ['nut']), ['nut']);
  assert.deepEqual(clashes(dish('1 anchovy'), ['anchovies']), ['anchovies']);
  assert.deepEqual(clashes(dish('100 g butter'), ['milk']), []);
});
test('import round trips and rejects or cleans bad files', () => {
  const s = readState(JSON.stringify({ app: 'mealgenie', dishes: starters, plan: [{ day: 'Friday', dishId: 'chili', keep: true, servings: 3 }], servings: 2 }));
  assert.deepEqual(s.dishes, starters); assert.equal(s.plan[0].servings, 3);
  assert.deepEqual(readState(JSON.stringify(s)), s);
  assert.throws(() => readState('{'), /JSON/); assert.throws(() => readState('{"dishes":[]}'), /mealgenie/); assert.throws(() => readState('null'));
  assert.throws(() => readState({ app: 'mealgenie', dishes: [{ name: 5 }] }), /usable/);
  const m = readState({ app: 'mealgenie', dishes: [{ id: 'a', name: 'A', lines: '1 egg', serves: -4 }, { id: 'a', name: 'B', lines: '1 egg' }, null], plan: [{ day: 'Noday' }, { day: 'Monday', dishId: 'gone', servings: 1e9 }], servings: 'x' });
  assert.equal(new Set(m.dishes.map((d) => d.id)).size, 2); assert.equal(m.dishes[0].serves, 4); assert.deepEqual(m.plan, [{ day: 'Monday', dishId: '', keep: false, servings: 50 }]);
  assert.equal(cleanDish({ name: 'x', lines: '' }), null);
});
test('every starter ingredient has an amount and a known aisle', () => {
  for (const d of starters) for (const l of d.lines.split('\n')) { const p = parseLine(l); assert.ok(p.amount > 0, l); assert.notEqual(p.aisle, 'Other', l); }
});
test('counted names agree with the number', () => {
  for (const [a, n, b] of [['avocados', 1, 'avocado'], ['onion', 2, 'onions'], ['red onion', 3, 'red onions'], ['tomato', 2, 'tomatoes'], ['cherry', 2, 'cherries'], ['asparagus', 2, 'asparagus'], ['chicken thighs', 4, 'chicken thighs']]) assert.equal(countName(a, n), b);
  assert.equal(shoppingList([{ dish: dish('1 onion', 1), servings: 2 }])[0].items[0].name, 'onions');
});
