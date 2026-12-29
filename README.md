# mealgenie

A dinner planner that turns the dishes you already make into a week and one shopping list.

**Use it: https://mealgenie.github.io**

- Keep your own dishes and ingredients. 12 simple examples are included.
- Pick your cooking days and servings, then fill the week
- Uses every dish once before repeating any, and puts last plan's dishes at the back of the queue
- Merges ingredients across dishes: 600 g and 0.5 kg of rice become 1.1 kg
- Adds amounts before rounding up, so two half onions are one onion
- Groups the list by aisle
- Leaves out dishes that mention words you list
- Saves in your browser, with JSON export and import

## Allergies

The filter only searches the words in your dishes. It doesn't know what is inside a prepared ingredient. Always read the packet.

## Writing ingredients

One per line, amount first: `250 g red lentils`, `1 1/2 cups milk`, `2 cans chickpeas`, `salt`.
Text after a comma is ignored when merging. End a line with `@ frozen` (or another aisle) to choose the aisle.

Units: g, kg, oz, lb, ml, l, tsp (5 ml), tbsp (15 ml), cup (240 ml), fl oz (30 ml), and counted words such as can, clove and bunch.

## Limits

- Weight and volume are never converted into each other. If one dish uses cups of rice and another uses grams, the list shows both.
- Aisles are guessed from keywords, so check unusual items.
- One dish per day.

## Develop

```sh
npm test        # needs Node 20 or later
npm start       # http://localhost:8000
```

Not affiliated with any other product called Meal Genie.

## License

MIT
