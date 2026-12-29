const d = (id, name, serves, lines, note = '') => ({ id, name, serves, lines: lines.split('; ').join('\n'), note });
export const starters = [
  d('lentil-soup', 'Lentil and tomato soup', 4, '250 g red lentils; 1 onion; 2 carrots; 2 cloves garlic; 1 can chopped tomatoes; 1 l vegetable stock; 1 tbsp olive oil; 1 tsp ground cumin', 'Soften the vegetables in the oil, add the rest, simmer until the lentils are soft.'),
  d('chickpea-curry', 'Chickpea and spinach curry', 4, '2 cans chickpeas; 1 can coconut milk; 1 onion; 3 cloves garlic; 200 g spinach; 2 tbsp curry powder; 300 g rice; 1 tbsp vegetable oil', 'Fry the onion, garlic and spice, simmer with the chickpeas and coconut milk, stir in the spinach.'),
  d('olive-pasta', 'Tomato and olive pasta', 4, '400 g dried pasta; 2 cans chopped tomatoes; 3 cloves garlic; 80 g black olives; 2 tbsp olive oil; 50 g parmesan; 1 bunch basil', 'Cook the sauce down while the pasta boils.'),
  d('chicken-potatoes', 'Lemon chicken and potatoes', 4, '8 chicken thighs; 800 g potatoes; 2 red onions; 1 lemon; 2 tbsp olive oil; 1 tsp dried oregano', 'Roast on one tray until the chicken is cooked all the way through.'),
  d('bean-tacos', 'Black bean tacos', 4, '2 cans black beans; 12 corn tortillas; 1 red onion; 2 limes; 2 avocados; 1 tsp ground cumin; 1 bunch cilantro', 'Warm the beans with the cumin and serve with the raw toppings.'),
  d('fried-rice', 'Egg fried rice', 4, '300 g rice; 4 eggs; 200 g frozen peas; 4 scallions; 3 tbsp soy sauce; 2 tbsp vegetable oil; 1 tsp sesame oil', 'Scramble the eggs first, set aside, then fry the cooked rice and peas.'),
  d('salmon-beans', 'Baked salmon and green beans', 4, '4 salmon fillets; 600 g potatoes; 300 g green beans; 1 lemon; 30 g butter; 1 bunch dill', 'Start the potatoes first. The salmon and beans take much less time.'),
  d('omelette', 'Mushroom omelette and salad', 4, '8 eggs; 250 g mushrooms; 40 g butter; 100 g cheddar; 1 lettuce; 1 cucumber; 2 tbsp olive oil', 'Brown the mushrooms before the eggs go in.'),
  d('chili', 'Vegetable chili', 4, '1 onion; 2 bell peppers; 2 cans kidney beans; 2 cans chopped tomatoes; 1 tbsp chili powder; 2 tsp ground cumin; 300 g rice; 1 tbsp vegetable oil', 'Simmer gently. Good the next day too.'),
  d('tofu-noodles', 'Tofu and broccoli noodles', 4, '400 g firm tofu; 1 head broccoli; 250 g egg noodles; 3 tbsp soy sauce; 1 tbsp honey; 2 cloves garlic; 1 tbsp vegetable oil', 'Crisp the tofu, then toss everything with the cooked noodles.'),
  d('sausage-bake', 'Sausage and bean tray bake', 4, '8 sausages; 2 cans cannellini beans; 400 g cherry tomatoes; 2 red onions; 2 tbsp olive oil; 4 slices bread', 'Add the beans for the last part of the roasting, once the sausages are nearly done.'),
  d('tuna-potatoes', 'Baked potatoes with tuna', 4, '4 baking potatoes; 2 cans tuna; 1 can sweetcorn; 100 g plain yogurt; 4 scallions; 1 lettuce', 'Bake the potatoes until soft, then fill.'),
];
