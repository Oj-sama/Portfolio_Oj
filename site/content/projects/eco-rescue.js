// Eco Rescue — source: intake/eco-rescue/BRIEF.md (numbers from the project snapshot's prefabs and scripts).
// Rules from the brief: teammates stay unnamed, no results or reflection sections, item icons are not my art.

const ICON = {
  wood: ['item-wood-tutorial-icon', 'Wood'], stone: ['item-stone-tutorial-icon', 'Stone'],
  clothe: ['item-clothe-core', 'Clothe Core'], weapon: ['item-weapon-core', 'Weapon Core'],
  shirt: ['item-shirt-core', 'Shirt Core'], pants: ['item-pants-core', 'Pants Core'], shoe: ['item-shoe-core', 'Shoe Core'],
  screw: ['item-screw', 'Screw'], scrap: ['item-iron-scrap', 'Iron Scrap'],
  woodenShirt: ['item-wooden-shirt', 'Wooden Shirt'], ironShirt: ['item-iron-shirt', 'Iron Shirt'],
  axe: ['item-axe', 'Axe'], rotor: ['item-main-rotor', 'Main Rotor'],
};

// A recipe drawn the way the in-game sheet draws it: A + B + C + D = item.
const slot = ([file, name], amount, result) => `<span class="eco-eq-slot${result ? ' eco-eq-result' : ''}"><img src="/media/eco-rescue/${file}-480.webp" alt="" width="480" height="480" loading="lazy" decoding="async"><span class="eco-eq-name">${amount > 1 ? `${amount} × ` : ''}${name}</span></span>`;
const equation = (parts, result, note) => `<li class="eco-eq" aria-label="${parts.map(([k, n]) => `${n > 1 ? `${n} ` : ''}${ICON[k][1]}`).join(' plus ')} makes ${ICON[result][1]}">
  ${parts.map(([k, n]) => slot(ICON[k], n)).join('<span class="eco-eq-op" aria-hidden="true">+</span>')}<span class="eco-eq-op" aria-hidden="true">=</span>${slot(ICON[result], 1, true)}${note ? `<span class="eco-eq-note">${note}</span>` : ''}
</li>`;

export default {
  slug: 'eco-rescue',
  title: 'Eco Rescue',
  kicker: 'Team project · Co-op survival',
  status: 'Prototype',
  statusTone: 'live',
  pitch: 'Crash-land on a volcanic island, survive with friends, and rebuild a helicopter to escape.',
  role: 'On a team of five friends, I designed and programmed the inventory, items, crafting, shop and money.',
  card: { kicker: 'Systems Designer & Gameplay Programmer · team of 5', tags: ['PC co-op', 'Inventory & economy', 'Crafting'] },
  creditsLine: 'inventory, items, crafting, shop and money designed and programmed by Oussama Jebri; the island, animals, building, multiplayer and the rest by the other four members of Green Waves Studio, a team of five friends.',
  hero: { src: 'island-map-topdown', alt: 'Top-down render of the volcanic island: a beach ring, grassland, a ring of blue-grey mountains and a volcano with a red core.', caption: 'The island my teammates built, from above.' },
  facts: [
    ['Role', 'Systems Designer & Gameplay Programmer'],
    ['Team', '5 friends (Green Waves Studio)'],
    ['Platform', 'PC, online co-op for 2–4'],
    ['Engine', 'Unity 6 · Netcode for GameObjects'],
    ['Status', 'Unreleased prototype, 2025'],
  ],
  stats: [
    { value: '72', label: 'slots in three bags' },
    { value: '21', label: 'item types I added' },
    { value: '11', label: 'crafting recipes' },
    { value: '75%', label: 'cheaper to craft an axe than buy it' },
  ],
  sections: [
    {
      id: 'my-part', kicker: 'My role', title: 'What I owned', toc: 'My role',
      blocks: [
        { t: 'role',
          own: [
            { title: 'Inventory', line: 'Three bags, one routing rule, and three calls the whole team uses.' },
            { title: 'Items', line: '21 new item types and every stack limit.' },
            { title: 'Crafting', line: 'Five cores, two tiers, 11 recipes, a recipe sheet.' },
            { title: 'Shop & money', line: 'Prices, stock and income, so crafting always wins on price.' },
          ],
          team: [
            { id: 'OJ', name: 'Me', did: 'The four systems on the left', me: true },
            { id: '4F', name: 'Four friends', did: 'Island, networking, animals, building, helicopter' },
            { id: 'TU', name: 'A tutorial', did: 'The base slots, drag and drop, stacking' },
          ] },
        { t: 'tools', groups: [
          { label: 'Engine', items: ['Unity 6', 'URP', 'C#'] },
          { label: 'Team', items: ['Netcode for GameObjects', 'Unity Lobby', 'Shared item names as the API'] },
        ] },
      ],
    },
    {
      id: 'one-place', kind: 'breather', kicker: 'My job on the team',
      html: 'One place to put items. One place to take them from.',
    },
    {
      id: 'the-game', kicker: 'The game', title: 'Crash on the island. Craft your way off it.', toc: 'The game',
      blocks: [
        { t: 'diagram', title: 'The core loop', w: 1080, h: 480,
          alt: 'Join a lobby, gather and hunt, loot sorts itself into three bags, then buy what is missing, craft, or build shelter; crafted helicopter parts are installed, and when all four are in, the players fly away.',
          nodes: [
            { id: 'lobby', x: 95, y: 275, label: 'Join a lobby', sub: '2–4 players', shape: 'pill', w: 150 },
            { id: 'gather', x: 290, y: 275, label: 'Gather & hunt', sub: 'wood · meat\nparts · money' },
            { id: 'sort', x: 525, y: 275, label: 'Loot sorts itself', sub: 'into 3 bags', tone: 'accent' },
            { id: 'shop', x: 525, y: 125, label: 'Buy what’s missing', sub: 'at the merchant', tone: 'accent' },
            { id: 'craft', x: 760, y: 275, label: 'Craft', sub: 'clothes · tools\nhelicopter parts', tone: 'accent' },
            { id: 'install', x: 965, y: 275, label: 'Install parts', sub: 'on the helicopter' },
            { id: 'build', x: 525, y: 420, label: 'Build shelter', sub: '6 wood a floor\n4 wood a wall' },
            { id: 'fly', x: 965, y: 420, label: 'Fly away', sub: 'all 4 parts in', shape: 'pill', tone: 'good' },
          ],
          edges: [
            { from: 'lobby', to: 'gather', sides: 'rl' },
            { from: 'gather', to: 'sort', sides: 'rl' },
            { from: 'sort', to: 'shop', sides: 'tb' },
            { from: 'shop', to: 'craft', sides: 'rt' },
            { from: 'sort', to: 'craft', sides: 'rl' },
            { from: 'sort', to: 'build', sides: 'bt' },
            { from: 'build', to: 'gather', sides: 'lb', label: 'more wood' },
            { from: 'craft', to: 'install', sides: 'rl' },
            { from: 'install', to: 'fly', sides: 'bt', label: 'all 4' },
            { from: 'install', to: 'gather', sides: 'tt', bend: 60, label: 'parts missing', dashed: true },
          ],
          legend: [{ tone: 'accent', label: 'My systems' }, { label: 'My teammates’ systems' }] },
      ],
    },
    {
      id: 'dive-bags', kind: 'dive', n: 1, toc: 'Inventory',
      title: 'Three bags, one rule',
      goal: 'See what you carry at a glance, and never lose room for resources because you’re carrying gear.',
      blocks: [
        { t: 'whiteboard', title: 'Where items go · sketch', h: 440,
          alt: 'Pickups, purchases and crafted items go through a category check into the Weapons, Clothes or Items bag. Building, the helicopter repair and the crafting row take items from the Items bag.',
          frames: [{ x: 20, y: 40, w: 230, h: 380, label: 'In' }, { x: 760, y: 40, w: 220, h: 380, label: 'Out (teammates)' }],
          notes: [
            { id: 'i1', x: 135, y: 115, w: 180, h: 64, c: 'w', text: 'Pickups & animal drops' },
            { id: 'i2', x: 135, y: 230, w: 180, h: 64, c: 'w', text: 'Merchant purchases' },
            { id: 'i3', x: 135, y: 345, w: 180, h: 64, c: 'w', text: 'Crafting results' },
            { id: 'cat', x: 380, y: 230, w: 140, h: 110, c: 'y', shape: 'diamond', text: 'Category?' },
            { id: 'bw', x: 600, y: 110, w: 160, h: 64, c: 'o', text: 'Weapons bag · 24' },
            { id: 'bc', x: 600, y: 230, w: 160, h: 64, c: 'o', text: 'Clothes bag · 24' },
            { id: 'bi', x: 600, y: 350, w: 160, h: 64, c: 'o', text: 'Items bag · 24' },
            { id: 'o1', x: 870, y: 115, w: 180, h: 64, c: 'b', text: 'Building: 6 wood a floor' },
            { id: 'o2', x: 870, y: 230, w: 180, h: 64, c: 'b', text: 'Helicopter repair' },
            { id: 'o3', x: 870, y: 345, w: 180, h: 64, c: 'b', text: 'Crafting row' },
          ],
          arrows: [
            { from: 'i1', to: 'cat', bend: 0.05 }, { from: 'i2', to: 'cat', bend: 0 }, { from: 'i3', to: 'cat', bend: -0.05 },
            { from: 'cat', to: 'bw', bend: 0.05 }, { from: 'cat', to: 'bc', bend: 0 }, { from: 'cat', to: 'bi', bend: -0.05 },
            { from: 'bi', to: 'o1', bend: 0.1 }, { from: 'bi', to: 'o2', bend: 0.05 }, { from: 'bi', to: 'o3', bend: 0 },
          ] },
        { t: 'code', lang: 'csharp', code: `// My teammates' systems talk to the inventory by item name:
if (inventory.HasItem("Wood", 6))
    inventory.RemoveItem("Wood", 6);   // building a floor
inventory.RemoveItem("MainRotor", 1); // the helicopter repair
inventory.AddItem("Meat", 1);         // an animal drop: the category picks the bag`,
          caption: 'Three calls, by name: nobody needed shared references to my data.' },
        { t: 'decisions', items: [
          { title: 'Three bags, not one grid', html: 'Five axes and a full set of armour still leave all 24 resource slots free.', rejected: 'The tutorial’s single grid.' },
          { title: 'Stack limits signal value', html: 'Scrap stacks to 30, gear to 5, each helicopter part to 1: finding one is its own milestone.' },
        ] },
      ],
    },
    {
      id: 'dive-crafting', kind: 'dive', n: 2, toc: 'Crafting',
      title: 'Crafting from cores',
      goal: 'Recipes a player can read at a glance and copy without guessing.',
      blocks: [
        { t: 'html', html: `<ul class="eco-eq-list" aria-label="Four of the recipes, drawn as equations">
${equation([['clothe', 1], ['shirt', 1], ['wood', 1], ['wood', 1]], 'woodenShirt', 'Wooden tier')}
${equation([['clothe', 1], ['shirt', 1], ['stone', 1], ['stone', 1]], 'ironShirt', 'Swap the wood for stone: iron tier')}
${equation([['weapon', 1], ['stone', 1], ['wood', 1], ['wood', 1]], 'axe', 'A weapon from the same pattern')}
${equation([['screw', 5], ['scrap', 10], ['stone', 5], ['shoe', 1]], 'rotor', 'The way home: bulk amounts')}
</ul>
<p class="eco-eq-credit">The item icons aren’t my art.</p>` },
        { t: 'decisions', items: [
          { title: 'Cores as shared ingredients', html: 'Five cores and two materials make eight recipes. The material decides the tier.' },
          { title: 'Two routes home', html: 'Helicopter parts drop from animals (luck) or can be crafted from screws, scrap and stone (planning).' },
        ] },
      ],
    },
    {
      id: 'dive-shop', kind: 'dive', n: 3, toc: 'Shop & money',
      title: 'A shop that saves time, not money',
      goal: 'Hunting pays twice, in items and money, and the shop never beats crafting.',
      blocks: [
        { t: 'sheet', title: 'shop.sheet', tabs: ['Buy or craft', 'Stock', 'Income'],
          formula: { ref: 'E2', at: '1,4', f: '= 1 − D2 / B2' },
          rows: [
            ['Item', 'Buy', 'Craft from', 'Money if you buy the core', 'Saving'],
            ['Axe', '1,000', 'Weapon Core + Stone + 2 Wood', '250', '75%'],
            ['Bow and arrow', '1,000', 'Weapon Core + Shoe Core + 2 Wood', '250', '75%'],
            ['Iron Shirt / Pants / Shoes', '500', 'Clothe Core + piece core + 2 Stone', '250', '50%'],
            ['Income', '+200', 'per loot point (rabbit: 4 = +800)', '', ''],
            ['Start', '1,500', 'no selling, no upkeep', '', ''],
          ],
          hl: ['1,4', '2,4', '3,4'],
          comments: { '1,4': 'Buying is how you save time, not how you progress.', '5,1': 'One source of money, one place to spend it.' } },
        { t: 'stats', items: [
          { value: '22,000', label: 'to empty the whole shop, about 27.5 rabbits' },
          { value: '5', label: 'stone in the starting kit: the tight resource' },
        ] },
        { t: 'figure', src: 'crafting-recipe-sheet', alt: 'The in-game recipe sheet: eight rows of item icons joined by plus and equals signs, each ending in a crafted item.', caption: 'The in-game recipe sheet. Layout mine, icons not my art.', size: 'half' },
      ],
    },
  ],
};
