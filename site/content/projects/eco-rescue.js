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
  role: 'I designed and programmed the inventory, item, crafting, shop and money systems on a team of five friends.',
  card: { kicker: 'Systems Designer & Gameplay Programmer · team of 5', tags: ['PC co-op', 'Inventory & economy', 'Crafting'] },
  creditsLine: 'inventory, items, crafting, shop and money designed and programmed by Oussama Jebri; the island, animals, building, multiplayer and the rest by the other four members of Green Waves Studio, a team of five friends.',
  hero: { src: 'island-map-topdown', alt: 'Top-down render of the volcanic island: a beach ring, grassland, a ring of blue-grey mountains and a volcano with a red core.', caption: 'The island my four teammates built, rendered from above.' },
  facts: [
    ['Role', 'Systems Designer & Gameplay Programmer'],
    ['Team', '5 friends (Green Waves Studio)'],
    ['Context', 'Personal team project'],
    ['Platform', 'PC, online co-op for 2–4'],
    ['Engine', 'Unity 6 · URP · Netcode for GameObjects'],
    ['Timeline', '2025'],
    ['Status', 'Unreleased prototype'],
  ],
  stats: [
    { value: '72', label: 'slots in three category bags' },
    { value: '24', label: 'item types (21 of them mine)' },
    { value: '11', label: 'crafting recipes' },
    { value: '75%', label: 'less money to craft an axe (buying its core) than to buy one' },
  ],
  sections: [
    {
      id: 'what-i-did', kicker: 'My contribution', title: 'What I did', toc: 'What I did',
      blocks: [
        { t: 'contrib', groups: [
          { title: 'Inventory & items', items: [
            'Started from an inventory tutorial (slots, drag and drop, stacking, Shift and mouse-wheel splitting, walk-over pickups, throwing items back into the world, looking items up by name), then designed and built everything below on top of it.',
            'Designed and programmed three category bags (Items, Weapons, Clothes) of 24 slots each, 72 in total, with one routing rule: pickups, purchases and crafted items land in the bag that matches the item’s category.',
            'Designed the item set: 21 new item types on top of the tutorial’s Wood, Stone and Wooden Plank (five crafting cores, iron scrap, screws, door handles, meat, an axe, a bow, six clothing pieces in two tiers and four helicopter parts), and set every stack limit, from 1 for a helicopter part to 30 for iron scrap.',
            'Opened the inventory to my teammates’ systems through three calls, AddItem, HasItem and RemoveItem: building spends wood, the helicopter repair takes the matching part, and pickups and animal drops add items by name.',
            'Built it all in a test scene with my own movement controller, then moved it into the networked player and wrote the code that gives every joining player their own inventory.',
          ] },
          { title: 'Crafting, shop & money', items: [
            'Designed the crafting around five cores and two material tiers, and built the four-slot crafting row: 11 recipes that check slot order and exact amounts, preview the result, return the ingredients on a miss and send the result to the right bag.',
            'Added three helicopter-part recipes for the rescue goal, with much heavier costs (the main rotor takes 5 screws, 10 iron scrap, 5 stone and a Shoe Core), and an in-game recipe sheet behind a “?” button.',
            'Designed and programmed the merchant shop: walk up, press E, browse 12 slots (8 stocked), confirm in a buy panel, and watch the stock count down until a slot empties.',
            'Set the prices, stock and starting money: axe and bow 1,000; iron shirt, pants and shoes 500 each; clothe and weapon cores 250; iron scrap 200; 5 of each in stock (10 scrap); 1,500 to start.',
            'Programmed the money system: one balance per player, spending on purchase, and a fixed +200 per loot point that my teammates’ looting code calls (+800 for a rabbit).',
          ] },
        ] },
        { t: 'others', html: [
          '<strong>Four friends</strong> built the rest of the game: the island and level, the lobby and networking (Netcode, Unity Lobby, voice and text chat), the player controller and cameras, health, hunger, thirst and stamina, weapons and the weapon belt, seven animal species with their AI and loot drops, building, the helicopter repair, day and night, and the minimap.',
          'The base inventory (slots, drag and drop, stacking, splitting, pickup and throw, and looking items up by name) and its first three items came from a tutorial. The merchant model, the cart and the environment packs are third-party. The item icons aren’t my art.',
        ] },
      ],
    },
    {
      id: 'one-place', kind: 'breather', kicker: 'My job on the team',
      html: 'One place to put items. One place to take them from.',
      cite: 'Building, the helicopter repair, pickups and animal drops all go through the inventory I built.',
    },
    {
      id: 'in-60-seconds', kicker: 'The game in 60 seconds', title: 'Crash on the island. Craft your way off it.', toc: 'In 60 seconds',
      blocks: [
        { t: 'lead', html: 'You crash on a volcanic island. With up to three friends, you hunt, scavenge and craft until you can fix a broken military helicopter and fly away. It’s made for groups of 2–4 friends who play survival-crafting games together online.' },
        { t: 'pillars', items: [
          { title: 'Scavenge to survive', html: 'Everything useful comes off the island: trees, animals, wreckage and one merchant.' },
          { title: 'Craft your way up', html: 'Five cores plus wood or stone become clothes, tools and helicopter parts. The material decides the tier.' },
          { title: 'One way off, together', html: 'The four helicopter parts are a shared goal: a part installed by one player counts for everyone.' },
        ] },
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
      id: 'dive-bags', kind: 'dive', n: 1, toc: 'Three bags',
      title: 'Three bags, one rule',
      goal: 'Survivors pick up logs, scrap, meat, tools, clothes and rotor blades. Players should see what they carry at a glance, and never lose room for resources because they’re carrying gear.',
      constraints: ['PC, keyboard and mouse', 'Built on a tutorial’s inventory', 'Four teammates’ systems needed a simple way in', 'Each player’s inventory lives on their own networked player'],
      blocks: [
        { t: 'h3', text: 'How it works' },
        { t: 'list', items: [
          'Three bags of 24 slots, each an 8 × 3 grid, 72 slots in total. Tab opens the inventory, tabs switch bags, and the crafting row sits inside the Items bag.',
          'Every item declares a category, and the category picks the bag: Item goes to Items, Weapon to Weapons, Clothe to Clothes. E pickups, purchases and crafting results all follow that one rule; walk-over pickups always land in Items.',
          'Adding items tops up existing stacks first, then fills empty slots, and hands back whatever didn’t fit; a walk-over pickup leaves that remainder on the ground.',
          'Moving items: click a stack to hold it, Shift-click for half, the mouse wheel for any exact amount. Click an empty slot to place, a different item to swap, the same item to merge. Right-click cancels, and clicking outside the UI throws the held amount 5 m ahead as a pickup.',
        ] },
        { t: 'diagram', title: 'Where items go', w: 1060, h: 520,
          alt: 'E pickups, merchant purchases and crafting results go through a category check into the Weapons, Clothes or Items bag; walk-over pickups always go to the Items bag. Building, the helicopter repair and the crafting row take items out of the Items bag.',
          groups: [
            { label: 'Items come in', x: 16, y: 40, w: 286, h: 462 },
            { label: 'Items go out', x: 800, y: 196, w: 248, h: 306 },
          ],
          nodes: [
            { id: 'in1', x: 159, y: 120, label: 'E pickups', sub: 'trees · tools · drops' },
            { id: 'in2', x: 159, y: 220, label: 'Merchant purchases' },
            { id: 'in3', x: 159, y: 320, label: 'Crafting results' },
            { id: 'in4', x: 159, y: 432, label: 'Walk-over pickups', sub: 'and thrown items' },
            { id: 'route', x: 395, y: 220, label: 'Category?', shape: 'diamond' },
            { id: 'weapons', x: 680, y: 105, label: 'Weapons bag', sub: '24 slots', tone: 'accent' },
            { id: 'clothes', x: 680, y: 220, label: 'Clothes bag', sub: '24 slots', tone: 'accent' },
            { id: 'items', x: 680, y: 350, label: 'Items bag', sub: '24 slots', tone: 'accent' },
            { id: 'out1', x: 924, y: 268, label: 'Building', sub: 'HasItem + RemoveItem' },
            { id: 'out2', x: 924, y: 358, label: 'Helicopter repair', sub: 'takes 1 part' },
            { id: 'out3', x: 924, y: 448, label: 'Crafting row', sub: '4 ingredients' },
          ],
          edges: [
            { from: 'in1', to: 'route', sides: 'rl' },
            { from: 'in2', to: 'route', sides: 'rl' },
            { from: 'in3', to: 'route', sides: 'rl' },
            { from: 'route', to: 'weapons', sides: 'rl', label: 'Weapon', labelAt: 0.62 },
            { from: 'route', to: 'clothes', sides: 'rl', label: 'Clothe', labelAt: 0.45 },
            { from: 'route', to: 'items', sides: 'rl', label: 'Item', labelAt: 0.62 },
            { from: 'in4', to: 'items', sides: 'rl', label: 'always', dashed: true },
            { from: 'items', to: 'out1', sides: 'rl' },
            { from: 'items', to: 'out2', sides: 'rl' },
            { from: 'items', to: 'out3', sides: 'rl' },
          ],
          caption: 'One category per item decides where everything lands. The bags are 24 slots each; the Items bag is the one other systems take from.' },
        { t: 'h3', text: 'One interface for the whole team' },
        { t: 'p', html: 'My teammates’ systems never touch my item assets. They talk to the inventory through three calls I wrote, using item names: the tutorial’s registry looks items up by name, so one string identifies an item everywhere and nobody needs shared references to my data.' },
        { t: 'code', lang: 'csharp', code: `// Building a floor (a teammate's system) asks my inventory:
if (inventory.HasItem("Wood", 6))
    inventory.RemoveItem("Wood", 6);   // a wall costs 4

// The helicopter repair takes the part it needs:
inventory.RemoveItem("MainRotor", 1);

// Pickups and animal drops add by name; the category picks the bag:
inventory.AddItem("Meat", 1);`,
          caption: 'Simplified from the calls my teammates’ code made into the inventory.' },
        { t: 'decisions', items: [
          { title: 'Three bags, not one grid', html: 'Gear can’t crowd out resources: five axes and a full set of iron armour still leave all 24 resource slots free. And the category gives every other system one rule for where items go.', rejected: 'The tutorial’s single grid, where gear, helicopter parts and bulk materials fight for the same slots.' },
          { title: '24 slots a bag', html: 'Each bag holds 24 slots, an 8 × 3 grid: the number came with the tutorial setup, and I kept it. With 72 slots for 24 item types, space is rarely the limit; materials and money are.' },
          { title: 'Stack limits signal value', html: 'Bulk materials stack high (iron scrap 30, meat and screws 20, wood 10), gear stacks to 5, and each helicopter part to 1, so finding one reads as its own milestone.' },
          { title: 'Items by name', html: 'I built the team interface on the tutorial’s name lookup. One string identifies an item everywhere (“Wood”, “MainRotor”), so teammates hooked in without shared references, and the helicopter repair matches a part’s name to the mount it fills.' },
        ] },
        { t: 'h3', text: 'How it changed' },
        { t: 'list', items: [
          'Extended the tutorial’s single bag with the Weapons and Clothes bags and category routing; the new bags reuse the Items bag’s add logic.',
          'Moved slot input from button clicks to pointer events handled by each slot.',
          'Built everything in my own test scene first, then moved it into the networked player so each player carries their own inventory.',
        ] },
        { t: 'figure', src: 'item-icons-by-category', alt: 'Twenty-three Eco Rescue item icons in tan slots, grouped as materials, cores, weapons and clothes, and helicopter parts, with the stack limit under each.', caption: 'The item icons by category, with their stack limits. The icons aren’t my art.' },
      ],
    },
    {
      id: 'dive-crafting', kind: 'dive', n: 2, toc: 'Crafting',
      title: 'Crafting from cores',
      goal: 'Turn what players gather into what they need (clothes, tools, the parts to escape) with recipes a player can read at a glance and copy without guessing.',
      constraints: ['The same inventory UI', 'Results must land in the right one of three bags', 'Recipes authored in the Inspector, by me', 'Ingredients are stacks with limits (stone 5, screws 20)'],
      blocks: [
        { t: 'h3', text: 'Five cores, two tiers' },
        { t: 'p', html: 'Instead of a long list of unique ingredients, the recipes are built from five “cores” plus raw materials. A Clothe Core and a Shirt Core with two Wood make a wooden shirt; swap the Wood for Stone and you get the iron one. Eight recipes come out of seven items, and the material you gathered decides the tier.' },
        { t: 'html', html: `<ul class="eco-eq-list" aria-label="Four of the recipes, drawn as equations">
${equation([['clothe', 1], ['shirt', 1], ['wood', 1], ['wood', 1]], 'woodenShirt', 'Wooden tier')}
${equation([['clothe', 1], ['shirt', 1], ['stone', 1], ['stone', 1]], 'ironShirt', 'Swap the wood for stone: iron tier')}
${equation([['weapon', 1], ['stone', 1], ['wood', 1], ['wood', 1]], 'axe', 'A weapon from the same pattern')}
${equation([['screw', 5], ['scrap', 10], ['stone', 5], ['shoe', 1]], 'rotor', 'The way home: bulk amounts in single slots')}
</ul>
<p class="eco-eq-credit">The item icons aren’t my art.</p>` },
        { t: 'h3', text: 'Exact and ordered, on purpose' },
        { t: 'p', html: 'The crafting row has four slots and a result slot. Press the arrow and the slots are read left to right as name and amount, then compared with the recipe list. A match previews the result; a miss sends the ingredients back to the bag. Craft clears the row and sends the result to its bag by category.' },
        { t: 'diagram', title: 'One craft, step by step', w: 1180, h: 360,
          alt: 'Drag up to four ingredients into the row and press the arrow; the slots are read left to right. If they match one of 11 recipes, the result appears and Craft sends it to its bag; if not, the ingredients go back to the Items bag.',
          nodes: [
            { id: 'a', x: 115, y: 180, label: 'Drag up to 4', sub: 'ingredients into the row', step: 1 },
            { id: 'b', x: 335, y: 180, label: 'Press the arrow', sub: 'slots read left to right', step: 2 },
            { id: 'c', x: 565, y: 180, label: 'Matches one\nof 11 recipes?', shape: 'diamond' },
            { id: 'd', x: 812, y: 80, label: 'Result appears', sub: 'preview ×1', tone: 'accent' },
            { id: 'f', x: 1068, y: 80, label: 'Row clears', sub: 'result goes to its bag', w: 180 },
            { id: 'e', x: 812, y: 285, label: 'Ingredients go back', sub: 'to the Items bag' },
          ],
          edges: [
            { from: 'a', to: 'b', sides: 'rl' },
            { from: 'b', to: 'c', sides: 'rl' },
            { from: 'c', to: 'd', sides: 'rl', label: 'yes' },
            { from: 'c', to: 'e', sides: 'rl', label: 'no' },
            { from: 'd', to: 'f', sides: 'rl', label: 'Craft' },
          ] },
        { t: 'table', caption: 'All 11 recipes, slot by slot', compact: true,
          head: ['#', 'Slot 1', 'Slot 2', 'Slot 3', 'Slot 4', 'Result → bag'],
          rows: [
            ['1', 'Clothe Core', 'Shirt Core', 'Wood', 'Wood', 'Wooden Shirt → Clothes'],
            ['2', 'Clothe Core', 'Shirt Core', 'Stone', 'Stone', 'Iron Shirt → Clothes'],
            ['3', 'Clothe Core', 'Shoe Core', 'Wood', 'Wood', 'Wooden Shoes → Clothes'],
            ['4', 'Clothe Core', 'Shoe Core', 'Stone', 'Stone', 'Iron Shoes → Clothes'],
            ['5', 'Clothe Core', 'Pants Core', 'Wood', 'Wood', 'Wooden Pants → Clothes'],
            ['6', 'Clothe Core', 'Pants Core', 'Stone', 'Stone', 'Iron Pants → Clothes'],
            ['7', 'Weapon Core', 'Stone', 'Wood', 'Wood', 'Axe → Weapons'],
            ['8', 'Weapon Core', 'Shoe Core', 'Wood', 'Wood', 'Bow and arrow → Weapons'],
            { hl: true, cells: ['9', 'Screw ×5', 'Iron Scrap ×10', 'Stone ×5', 'Shoe Core', 'Main Rotor → Items'] },
            { hl: true, cells: ['10', 'Screw ×2', 'Iron Scrap ×5', 'Stone', 'Shoe Core', 'Tail Rotor → Items'] },
            { hl: true, cells: ['11', 'Screw ×20', 'Iron Scrap ×20', 'Door Handles', 'Stone ×5', 'Helicopter door → Items'] },
          ],
          source: 'From the recipe lists on the networked player. One of each unless marked; the highlighted rows are the helicopter recipes.' },
        { t: 'demo', id: 'eco-craft', title: 'Craft it',
          intro: 'My crafting row, shop and money, rebuilt for the browser with the real recipes, prices and stock. Fill the row in order, check it, craft, and buy what’s missing.',
          fallback: '<p>Interactive demo: three bags, the four-slot crafting row and the merchant shop. It needs JavaScript.</p>' },
        { t: 'decisions', items: [
          { title: 'Cores as shared ingredients', html: 'Five cores and two raw materials produce eight recipes. New gear needs one new core or material, not a new tree of ingredients.' },
          { title: 'Exact, ordered recipes', html: 'Each recipe is one line in the Inspector and one string comparison in code: quick to add, easy to test, and the recipe sheet shows the exact layout to copy. The trade-off: no discovery by experimenting.' },
          { title: 'Two routes home', html: 'Helicopter parts drop from animals (luck), and I gave three of the four a recipe from screws, scrap and stone (planning), so finding them isn’t only down to luck.' },
        ] },
        { t: 'callout', kind: 'rule', label: 'The tight resource', html: 'Stone only comes in the starting kit, which carries 5, so a fresh player can craft at most two iron pieces, and the main rotor alone wants all five. More iron gear means buying it at 500, which ties crafting to the shop.' },
        { t: 'split', ratio: 'wide-a', align: 'center', a: [
          { t: 'h3', text: 'Heavier recipes for the way home' },
          { t: 'p', html: 'When the helicopter goal arrived, I added three recipes in bulk amounts: the main rotor takes 5 screws, 10 iron scrap, 5 stone and a Shoe Core; the tail rotor 2 screws, 5 scrap, 1 stone and a Shoe Core; a door 20 screws, 20 scrap, door handles and 5 stone. The mouse-wheel split is how a player puts exactly 10 scrap into one slot.' },
          { t: 'p', html: 'The recipe list grew from 8 in my first UI to 11 on the networked player. The “?” button opens the recipe sheet: the first eight recipes as icon equations.' },
        ], b: [
          { t: 'figure', src: 'crafting-recipe-sheet', alt: 'The in-game recipe sheet: eight rows of item icons joined by plus and equals signs, each ending in a crafted item.', caption: 'The in-game recipe sheet. The layout is mine; the icons aren’t my art.', size: 'half' },
        ] },
      ],
    },
    {
      id: 'one-line', kind: 'breather', kicker: 'The economy in one line',
      html: 'Hunt, earn, buy what’s missing, craft the rest.',
    },
    {
      id: 'dive-shop', kind: 'dive', n: 3, toc: 'Shop & money',
      title: 'A shop that saves time, not money',
      goal: 'Make hunting pay twice, in items and in money, and let players trade money for time without making the shop the best way forward.',
      constraints: ['One merchant in the world', 'Every player has their own wallet and shop stock', 'Money is one number per player', 'Teammates own the animals and the looting, which call my bank'],
      blocks: [
        { t: 'h3', text: 'How it works' },
        { t: 'list', items: [
          'The merchant and a potion-seller cart stand together on the island. Walk into range and “Open Shop” appears; E opens it; walking away closes every panel.',
          '12 slots: 8 stocked, 4 empty and dimmed. Click a slot to open its buy panel. If you have the money, it’s taken, the item goes to its bag, and the stock drops by one until the slot empties.',
          'Money comes from one place. Everyone starts with 1,500, and looting a dead animal pays +200 per loot point; a rabbit has four, so it’s worth +800.',
          'Money goes to one place: the shop. No selling, no upkeep, no fees.',
        ] },
        { t: 'diagram', title: 'Where money comes from, and where it goes', w: 1000, h: 430,
          alt: 'The starting balance of 1,500 and looting animals at +200 per loot point flow into each player’s bank, which only flows out to the shop: axe and bow at 1,000, iron armour at 500, clothe and weapon cores at 250 and iron scrap at 200. There is no selling and no upkeep.',
          nodes: [
            { id: 's1', x: 150, y: 120, label: 'Starting balance', sub: '1,500' },
            { id: 's2', x: 150, y: 300, label: 'Loot a dead animal', sub: '+200 per loot point\nrabbit: 4 points = +800' },
            { id: 'bank', x: 470, y: 210, label: 'Bank', sub: 'one per player', shape: 'circle', w: 150, tone: 'accent' },
            { id: 'k1', x: 830, y: 62, label: 'Axe · Bow', sub: '1,000 each · 5 in stock' },
            { id: 'k2', x: 830, y: 162, label: 'Iron shirt, pants, shoes', sub: '500 each · 5 in stock' },
            { id: 'k3', x: 830, y: 262, label: 'Clothe & Weapon Core', sub: '250 each · 5 in stock' },
            { id: 'k4', x: 830, y: 362, label: 'Iron Scrap', sub: '200 · 10 in stock' },
            { id: 'none', x: 470, y: 380, label: 'No selling · no upkeep', tone: 'soft' },
          ],
          edges: [
            { from: 's1', to: 'bank', sides: 'rl' },
            { from: 's2', to: 'bank', sides: 'rl' },
            { from: 'bank', to: 'k1', sides: 'rl' },
            { from: 'bank', to: 'k2', sides: 'rl' },
            { from: 'bank', to: 'k3', sides: 'rl' },
            { from: 'bank', to: 'k4', sides: 'rl' },
            { from: 'none', to: 'bank', sides: 'tb', dashed: true },
          ] },
        { t: 'table', caption: 'The merchant’s stock', compact: true,
          head: ['Item', 'Price', 'Stock', 'Stock value', 'In rabbits (800 each)'],
          rows: [
            ['Axe', '1,000', '5', '5,000', '1.25'],
            ['Bow and arrow', '1,000', '5', '5,000', '1.25'],
            ['Iron Shirt', '500', '5', '2,500', '0.625'],
            ['Iron Pants', '500', '5', '2,500', '0.625'],
            ['Iron Shoes', '500', '5', '2,500', '0.625'],
            ['Clothe Core', '250', '5', '1,250', '0.31'],
            ['Weapon Core', '250', '5', '1,250', '0.31'],
            ['Iron Scrap', '200', '10', '2,000', '0.25'],
            { hl: true, cells: ['Everything', '', '45', '22,000', '27.5'] },
          ],
          source: 'From the shop slots on the networked player; the last column is computed. Four more slots stay empty.' },
        { t: 'h3', text: 'Crafting always wins on price' },
        { t: 'p', html: 'I priced the shop so crafting is always cheaper. An axe is 1,000 at the merchant, or a 250 Weapon Core plus a stone and two wood. Iron armour is 500, or a 250 Clothe Core plus materials. Buying is how you save time, not how you progress.' },
        { t: 'table', caption: 'Buy or craft?', compact: true,
          head: ['Item', 'Buy', 'Craft from', 'Money, if you buy the core', 'Saving'],
          rows: [
            ['Axe', '1,000', 'Weapon Core + Stone + 2 Wood', '250', { v: '75%', hl: true }],
            ['Bow and arrow', '1,000', 'Weapon Core + Shoe Core + 2 Wood', '250', { v: '75%', hl: true }],
            ['Iron Shirt, Pants or Shoes', '500', 'Clothe Core + piece core + 2 Stone', '250', { v: '50%', hl: true }],
          ],
          source: 'Shirt, pants and shoe cores, stone and wood aren’t sold: they come from the starting kit or from gathering.' },
        { t: 'decisions', items: [
          { title: 'A merchant you walk to, not a menu', html: 'Trading is a place on the map, and it uses the same E-to-interact as looting and pickups.' },
          { title: 'Limited stock', html: 'Five of each, ten of scrap: 45 units worth 22,000, about 27.5 rabbits. The merchant fills gaps; it can’t replace the island.' },
          { title: 'One money source, no selling', html: 'The loop reads in one line: hunt, earn, buy what’s missing, craft the rest.' },
          { title: 'One number to tune', html: 'Every loot point pays a flat +200. An animal pays more by having more loot points.' },
        ] },
        { t: 'stats', items: [
          { value: '1,500', label: 'starting money' },
          { value: '+800', label: 'for a rabbit: 4 loot points × 200' },
          { value: '22,000', label: 'to empty the whole shop, about 27.5 rabbits' },
        ] },
        { t: 'p', html: 'I built and wired the whole chain in my test scene first (merchant, shop, twelve buy panels, bank), then moved it into the networked player with the same items, prices and stock.' },
      ],
    },
    {
      id: 'added-up', kicker: 'The interface', title: 'What it added up to', toc: 'What it added up to',
      intro: 'The finished systems live in the networked player: 72 slots across three bags, 24 item types, 11 recipes and an eight-item shop. They’re also the interface my teammates built on.',
      blocks: [
        { t: 'cards', cols: 3, cls: 'eco-hooks', items: [
          { meta: 'A teammate’s system', title: 'Building', html: '<p>Checks for wood and spends it through my inventory: 6 per floor, 4 per wall.</p>', foot: 'HasItem · RemoveItem' },
          { meta: 'A teammate’s system', title: 'Helicopter repair', html: '<p>Within 20 m of the helicopter, press P: the matching part leaves your bag, and the install counts for every player.</p>', foot: 'RemoveItem' },
          { meta: 'Teammates’ systems', title: 'Animal drops & pickups', html: '<p>Every looted animal drops four items, each a random pick of meat or one of the four helicopter parts, and they land in the right bag by category.</p>', foot: 'AddItem' },
        ] },
        { t: 'stats', items: [
          { value: '4', label: 'drops per looted animal, 20% chance each of meat or a given part' },
          { value: '≈ 10.4', label: 'drops, on average, to see all four helicopter parts (about 3 animals)' },
          { value: '492', label: 'choppable trees on the island, each dropping wood' },
        ] },
        { t: 'note', html: 'Computed from the drop table: each drop is one of five things at 20% each, and an animal gives four drops.' },
      ],
    },
  ],
};
