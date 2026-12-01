// Cleaning Simulator VR — sources: intake/cleaning-simulator-vr/BRIEF.md (v0.6) and, for 0.7–0.8,
// the project's Docs (02 Scenes and Levels, 07 UI, 14 Minor Systems, 23 Multiplayer) and git history to 26 Nov 2026.
// Never name the programmer: "my co-founder".
const jobs = [
  [1, 'Living Room Floor', '$500', 'Lv 0', 'Guide a robot vacuum. Mischief leaves pawprints.'],
  [2, 'Kitchen', '$500', 'Lv 0', 'Plates, trash, and the bag out the door.'],
  [3, 'The Giant Plate', '$600', 'Lv 1', 'Power-wash one 3.9 m dinner plate. Co-op.', 'new'],
  [4, 'Sunnyside Lido', '$850', 'Lv 2', 'A drained 1962 lido. Teddy needs rescuing.'],
  [5, 'UFO Crash Site', '$1,050', 'Lv 2', 'A crashed saucer and a cow in the tractor beam.'],
  [6, 'Arcade', '$750', 'Lv 3', '32 surfaces, sticky floors to claw machines.'],
  [7, 'Car Wash', '$950', 'Lv 3', 'A child’s pedal car.'],
  [8, 'Gazebo Garden', '$950', 'Lv 3', 'Blow 2,000 leaves into a circle.'],
  [9, 'Park Yard', '$1,150', 'Lv 3', '3,000 leaves to a central circle.'],
  [10, 'Small House', '$1,250', 'Lv 3', 'Vacuum, sponge, 28 pieces of trash.'],
  [11, 'Overgrown Garden', '$1,500', 'Lv 3', 'Mow a wildflower meadow back to stripes.', 'new'],
  [12, 'Lawn & Order', '$2,200', 'Lv 4', 'Mow, then blow the clippings to compost.', 'new'],
  [13, 'Crop Circle Lawn', '$1,800', 'Lv 4', 'Mow an alien’s lawn into a crop circle.', 'new'],
  [14, 'Moon Base', '$12,000', 'Lv 3', 'Five areas, each paid on its own. Jet flight.'],
  [15, 'Car Wash', '$1,600', 'Lv 4', 'A LADA 2107. Mischief hacks your washer.'],
  [16, 'Airplane Wash', '$1,700', 'Lv 4', 'A biplane on lifts, a rolling ladder.'],
  [17, 'Autumn Backyard', '$1,850', 'Lv 4', '5,500 leaves and 12 garden objects.'],
  [18, 'Outdoor House', '$2,050', 'Lv 5', 'Deck and pool. Mischief steals your tank.'],
  [19, 'Momiji Garden', '$2,300', 'Lv 5', '6,500 maple leaves over a sleeping cat.'],
  [20, 'Garage Car', '$2,400', 'Lv 6', 'Two vintage cars. Mischief swaps your tools.'],
  [21, 'Skate Park', '$3,050', 'Lv 6', 'Ramps, ledges, and trash that keeps coming.'],
  [22, 'Bowling', '$3,950', 'Lv 7', '97 surfaces. The game opens at 100%.'],
  [23, 'VIP: Mansion Pool Terrace', '$4,500', '4.5★ · 8 jobs', 'A two-level terrace before a gala.'],
  [24, 'VIP: Giant’s Breakfast', '$6,000', '4.9★ · 14 jobs', 'Shrunk 15×, clean a giant’s counter.'],
];

const clip = (name, caption, alt, extra = {}) => ({ t: 'video', src: `video/${name}.mp4`, poster: `clip-${name}`, caption, alt, ...extra });
const reel = (name, caption, alt) => clip(name, caption, alt, { frame: 'phone' });

const team = [
  { id: 'OJ', name: 'Me: design', me: true },
  { id: 'CF', name: 'Co-founder: code' },
];

export default {
  slug: 'cleaning-simulator-vr',
  title: 'Cleaning Simulator VR',
  short: 'Cleaning Simulator',
  kicker: 'Commercial · Meta Quest',
  status: 'Live on the Meta Horizon Store',
  statusTone: 'live',
  pitch: 'Run a VR cleaning business across 24 jobs, alone or with a friend, from a living room to the Moon.',
  role: 'Lead Game Designer in a two-person studio. I design the systems, economy, tools and every level; my co-founder writes the code.',
  card: { kicker: 'Lead Game Designer · 2-person team', tags: ['Meta Quest', 'Released', 'Economy, levels, co-op'] },
  creditsLine: 'designed by Oussama Jebri (Lead Game Designer) and programmed by his co-founder (Lead Game Developer) at OneLight Interactive. Environments use third-party asset packs and Creative Commons models credited in the game.',
  hero: { src: 'hero-key-art', alt: 'Cleaning Simulator key art: the logo floating in a garage above a blue car, with two branded power washers held in the foreground.' },
  facts: [
    ['Role', 'Lead Game Designer'],
    ['Team', '2: me on design, my co-founder on code'],
    ['Studio', 'OneLight Interactive (co-founder)'],
    ['Platform', 'Meta Quest · Unity 6'],
    ['Status', 'Live since Oct 2026 · v0.8 (26 Nov)'],
  ],
  stats: [
    { value: '24', label: 'jobs I designed' },
    { value: '2', label: 'players in co-op (new in 0.7)' },
    { value: '5', label: 'tool lines, from sponge to grass trimmer' },
    { value: '6', label: 'versions in 7 weeks, launch to 0.8' },
  ],
  sections: [
    {
      id: 'my-part', kicker: 'My role', title: 'What I own', toc: 'My role',
      blocks: [
        { t: 'role',
          own: [
            { title: 'Core loop & economy', line: 'Jobs, pay, XP, prices. Re-checked for soft-locks after every change.' },
            { title: 'Cleaning feel & tools', line: 'How each tool cleans, sounds and buzzes in your hands.' },
            { title: 'All 24 levels', line: 'Layout, client, twist and a hidden duck in each.' },
            { title: 'Co-op & live updates', line: 'The co-op rules, and what goes into each update.' },
          ],
          team: [
            { id: 'OJ', name: 'Me', did: 'Design: systems, economy, levels, feel', me: true },
            { id: 'CF', name: 'My co-founder', did: 'All programming and every build' },
            { id: 'T', name: 'Testers', did: 'Reports that drove the changes below' },
          ] },
        { t: 'tools', groups: [
          { label: 'Engine', items: ['Unity 6', 'URP', 'XR Interaction Toolkit', 'Meta XR SDK'] },
          { label: 'Online', items: ['Netcode for GameObjects', 'Unity Multiplayer Services', 'Meta invites'] },
          { label: 'Production', items: ['A design doc per system', 'Feature branches', 'Tester builds', 'EN · DE · FR'] },
        ] },
      ],
    },
    {
      id: 'north-star', kind: 'breather', kicker: 'The feeling everything serves',
      html: '“The reveal under the dirt is the best feeling in the game.”',
      cite: 'From the game’s design docs',
    },
    {
      id: 'the-game', kicker: 'The game', title: 'Start with a sponge. Finish on the Moon.', toc: 'The game',
      blocks: [
        { t: 'whiteboard', title: 'Core loop · sketch', h: 470,
          alt: 'Sketch of the core loop: pick a job from the garage board, clean it in VR, hand it in once it is at least 50 percent clean, get paid for the improvement, upgrade tools, level up and pick a bigger job. Replays and co-op with a friend feed back in.',
          notes: [
            { id: 'pick', x: 130, y: 235, w: 180, h: 84, c: 'w', k: '1', text: 'Pick a job on the garage board' },
            { id: 'clean', x: 360, y: 90, w: 190, h: 84, c: 'b', k: '2', text: 'Clean it: vacuum · sponge · washer · blower · trimmer' },
            { id: 'hand', x: 640, y: 90, w: 170, h: 84, c: 'y', k: '3', text: 'Hand in at 50% or more' },
            { id: 'paid', x: 870, y: 235, w: 180, h: 92, c: 'g', k: '4', text: 'Paid for the improvement: $ · XP · stars' },
            { id: 'shop', x: 640, y: 385, w: 170, h: 84, c: 'o', k: '5', text: 'Upgrade tools, nozzles, foam' },
            { id: 'level', x: 360, y: 385, w: 170, h: 84, c: 'o', k: '6', text: 'Level up: bigger jobs open' },
            { id: 'friend', x: 130, y: 400, w: 160, h: 70, c: 'p', text: 'Bring a friend (co-op)' },
          ],
          arrows: [
            { from: 'pick', to: 'clean' }, { from: 'clean', to: 'hand' }, { from: 'hand', to: 'paid' },
            { from: 'paid', to: 'shop' }, { from: 'shop', to: 'level' }, { from: 'level', to: 'pick' },
            { from: 'friend', to: 'clean', dashed: true, bend: -0.2 },
          ],
          scribbles: [
            { x: 470, y: 205, w: 210, r: -2, text: 'Replays pay 30% / 15%. 100% pays +10% once.' },
          ] },
        clip('cs-moon-base', 'Moon Base: arrive at camp, read the area signs, start washing.', 'First-person VR footage on the Moon: a power washer in hand, signposts to five areas, the Earth in the sky.'),
        { t: 'gallery', cols: 2, items: [
          clip('cs-giants-breakfast', 'Giant’s Breakfast: shrunk 15×, washing a giant’s counter.', 'VR footage of power-washing egg yolk and crumbs off a giant kitchen counter at toy scale.'),
          clip('cs-moon-lander', 'Washing the lander, Moon Base.', 'VR footage of foam and water on a lunar lander.'),
        ] },
      ],
    },
    {
      id: 'process', kicker: 'How I work', title: 'From report to release', toc: 'How I work',
      blocks: [
        { t: 'board', title: 'Cleaning Simulator · updates 0.7–0.8', tabs: ['Board', 'Timeline', 'Docs'], people: team,
          columns: [
            { name: 'Backlog', items: [
              { t: 'Fast-travel pads on the Moon Base', note: '“The walk back from the far side takes a while.”', tag: 'Level', who: 'OJ' },
              { t: 'Grass trimmer: feel and hand pose in the headset', tag: 'Feel', who: 'OJ' },
            ] },
            { name: 'In test', tone: 'test', items: [
              { t: 'Tester build 0.7.0', tag: 'Release', v: '0.7', who: 'CF', date: '19 Nov' },
              { t: 'Co-op: two headsets, one job', tag: 'Co-op', who: 'OJ', date: '8 Nov' },
            ] },
            { name: 'Shipped', tone: 'done', items: [
              { t: 'Grass trimmer + 3 lawn jobs', tag: 'Tools', v: '0.8', who: 'OJ', date: '25 Nov' },
              { t: 'The Giant Plate becomes the first washer job', tag: 'Level', v: '0.8', who: 'OJ', date: '24 Nov' },
              { t: '“What’s New” popup after each update', tag: 'UI', v: '0.7', who: 'OJ', date: '20 Nov' },
              { t: 'Co-op from the job board', tag: 'Co-op', v: '0.7', who: 'CF', date: '20 Nov' },
              { t: 'Sponges become dish wands', tag: 'Tools', v: '0.7', who: 'OJ', date: '12 Nov' },
              { t: 'Frame-rate pass for two players', tag: 'Perf', v: '0.7', who: 'CF', date: '23 Nov' },
            ] },
          ] },
        { t: 'loop', title: 'Playtest reports, and what they changed', items: [
          { who: 'Tester', when: 'Oct', heard: '“Fast swings cleaned whole lines.”', did: 'Dwell-time cleaning: dirt comes off by how long the water rests', result: 'Slow, careful passes clean more' },
          { who: 'Tester', when: 'Oct', heard: 'Plain water made the foam tank pointless', did: 'Harder water; foam softens dirt, the rinse cleans 7× faster', result: 'Foam + rinse 100%, water alone 36%' },
          { who: 'Play', when: 'Nov', heard: 'Leaves got stuck in corners', did: 'Leaves slide along walls and escape corners', result: 'Stuck leaves 39% → 1.6%' },
          { who: 'Play', when: '19 Nov', heard: 'Sponges cleaned from every side', did: 'Only the scrub pad cleans', result: 'You hold the tool like the real thing' },
        ] },
        { t: 'gallery', cols: 2, items: [
          clip('cs-leaves-stuck', 'The bug on film: leaves piling up in a corner, before corner escape.', 'VR footage of a leaf blower pushing red maple leaves that get stuck against a wall corner.'),
          clip('cs-graphics-before-after', 'Before and after the graphics pass.', 'Side-by-side style before and after footage of several jobs, ending on Sky Islands and the Mansion Pool Terrace.'),
        ] },
        { t: 'versions', title: 'Release history', items: [
          { v: '0.4.0', date: '12 Oct 2026', title: 'Store launch', points: ['20 jobs, trial, Clean Rush'], tone: 'major' },
          { v: '0.5.x', date: '27–28 Oct', title: 'Foam tanks', points: ['New icon and splash'] },
          { v: '0.6.0', date: '6 Nov', title: 'Moon Base, Momiji Garden', points: ['Refills priced per litre'] },
          { v: '0.7.0', date: '19–20 Nov', title: 'Co-op is here', points: ['Join a friend', 'The Giant Plate', 'New sponges'], tone: 'major' },
          { v: '0.8.0', date: '26 Nov', title: 'Grass trimmer', points: ['3 lawn jobs'], tone: 'major' },
          { v: 'Next', date: '', title: 'Fast travel on the Moon', tone: 'next' },
        ] },
        { t: 'h3', text: 'Short reels for launch' },
        { t: 'gallery', cols: 3, cls: 'gallery--phones', items: [
          reel('cs-reel-every-job', '“Every job gets weirder”.', 'Vertical reel cutting through five jobs: a pool, a backyard, a UFO, a giant’s kitchen and the Moon.'),
          reel('cs-reel-tools', 'Rating every tool.', 'Vertical reel ranking the tools from the sponge to the power washer.'),
          reel('cs-reel-lido', 'The Lido floor, satisfying.', 'Vertical reel of power-washing the Sunnyside Lido pool floor.'),
        ] },
      ],
    },
    {
      id: 'dive-coop', kind: 'dive', n: 1, toc: 'Co-op',
      title: 'Co-op that can’t break the economy',
      goal: 'Two friends clean one job together, and nobody gets rich or stuck because of it.',
      blocks: [
        { t: 'doc', title: 'Design docs', section: '23 · Multiplayer · decisions', people: team,
          html: `<h4>Co-op v1: the rules I set</h4>
<ul>
<li><strong>Power washing first:</strong> 12 jobs need only a washer, so they open to co-op.</li>
<li><strong>2 players.</strong> The code stays ready for 4.</li>
<li><strong>The friend brings their own tools.</strong> Nothing is lent: their tier, nozzles, water and refills.</li>
<li><strong>Friend pay:</strong> <mark>30% of the job on big jobs, 15% on small ones, × the % cleaned this visit.</mark></li>
<li><strong>Only the host can finish the job.</strong> The friend can ask.</li>
<li><strong>The host leaves?</strong> The friend waits 2 minutes, then goes home, paid by the %.</li>
<li>Meta invites and join codes. No voice chat in the game. Hidden for under-13 accounts.</li>
</ul>`,
          comments: [
            { who: 'OJ', text: 'Same split as replays: never the full pay, and nothing goes into the friend’s save.' },
            { who: 'OJ', text: 'Every way out counts as leaving: quitting, headset off, Wi-Fi lost, a crash.' },
            { who: 'OJ', text: 'Built in phases on its own branch. First two-headset test: 8 Nov.' },
          ] },
        { t: 'gallery', cols: 2, items: [
          { t: 'placeholder', label: 'Two friends washing the Lido together' },
          { t: 'placeholder', label: 'Joining a friend from the job board' },
        ] },
      ],
    },
    {
      id: 'dive-feel', kind: 'dive', n: 2, toc: 'Cleaning feel',
      title: 'Rewarding care, not waving',
      goal: 'What the water touches gets clean, a slow pass beats waving, and finishing an object feels like an event.',
      blocks: [
        { t: 'chart', kind: 'bars', title: 'Dirt removed in one pass, by sweep speed', subtitle: 'First washer at 1 m', max: 100,
          items: [
            { label: '4 spot-widths/s', value: 100, display: '100%' },
            { label: '14 spot-widths/s', value: 79, display: '79%' },
            { label: '35 spot-widths/s', value: 47, display: '47%' },
            { label: '60 spot-widths/s', value: 31, display: '31%' },
          ],
          caption: 'A flick still does something, so fast play is slower, not punished.' },
        clip('cs-washer-before-after', 'The washer before and after the feel pass: an even line, water that bends like a hose.', 'Before and after VR footage of power-washing a ramp and a graffiti wall.'),
        { t: 'decisions', items: [
          { title: 'Speed is the skill', html: 'How slowly you sweep decides how much comes off.', rejected: 'A speed cap. It broke the line at normal VR speeds and lasted six days.' },
          { title: 'Upgrades are optional speed', html: 'Every job can be finished with tier-1 tools. Better tools make you faster, never able to do something new.' },
          { title: 'Finishing is an event', html: 'The last dirt fades, a blue flash, a chime, a buzz in both hands.' },
        ] },
      ],
    },
    {
      id: 'dive-economy', kind: 'dive', n: 3, toc: 'Economy',
      title: 'Earned, tight, never stuck',
      goal: 'Money always points at the next goal, the shop never runs dry halfway, and no one can get stuck.',
      blocks: [
        { t: 'sheet', title: 'economy.sheet', tabs: ['Pay rules', 'Shop', 'XP curve', 'Soft-lock check'], active: 3,
          formula: { ref: 'D4', at: '3,3', f: '= IF(C4 >= B2, "opens", "locked")' },
          rows: [
            ['Check', 'Value', 'Money after', 'First power washer'],
            ['Washer price', '$1,500', '', ''],
            ['One starter job (worst case)', '', '$1,147.50', 'locked'],
            ['Both starter jobs', '', '$1,695', 'opens'],
            ['Spent it all? Replays pay', '$75 each', '', 'until it opens'],
            ['Level L needs', '50 × L × (L+1) XP', '', ''],
          ],
          hl: ['3,3'],
          comments: { '3,3': 'The two starter jobs use different tools, so the washer opens only after trying both.', '4,1': 'The way out if a player spends the starter money elsewhere.' } },
        { t: 'chart', kind: 'bars', title: 'Share of a first playthrough’s income the full shop absorbs', max: 100, highlight: 1,
          items: [
            { label: 'Before the 17 Oct rebalance', value: 53, display: '53%', note: 'Everything bought halfway through' },
            { label: 'After (shop prices +50%)', value: 91, display: '91%' },
            { label: 'v0.6.0', value: 78, display: '78%' },
          ] },
        { t: 'callout', kind: 'rule', label: 'Pay rule', html: '“Bank & Improve”: a hand-in pays only the improvement on your best, so every job pays its full value once.' },
      ],
    },
    {
      id: 'levels', kicker: 'Level design', title: '24 jobs, each with a twist', toc: 'Levels',
      blocks: [
        { t: 'split', ratio: 'wide-b', align: 'center', a: [
          { t: 'figure', src: 'map-momiji-garden-top-down', alt: 'Schematic top-down map of Momiji Garden: the cat statue in the middle, leaf piles, the goal circle in the north-east corner, the stepping-stone path and the duck.', caption: 'Momiji Garden: blow 6,500 leaves off a sleeping cat. It wakes when you hand in.' },
        ], b: [
          { t: 'diagram', title: 'Moon Base: one camp, five areas', w: 800, h: 520, nodeW: 150, minWidth: 520,
            alt: 'A base camp in the middle with five areas around it: Landing Pad, Habitat Ring, Solar Farm, Rover Depot and Observatory, each paid on its own.',
            nodes: [
              { id: 'camp', x: 400, y: 262, label: 'Base camp', sub: 'spawn · board · duck', shape: 'circle', w: 136, tone: 'accent' },
              { id: 'a1', x: 400, y: 58, label: '1 Landing Pad', sub: '$2,743' },
              { id: 'a2', x: 652, y: 196, label: '2 Habitat Ring', sub: '$2,787' },
              { id: 'a3', x: 556, y: 452, label: '3 Solar Farm', sub: '$1,421' },
              { id: 'a4', x: 244, y: 452, label: '4 Rover Depot', sub: '$1,729' },
              { id: 'a5', x: 148, y: 196, label: '5 Observatory', sub: '$2,120' },
            ],
            edges: [
              { from: 'camp', to: 'a1', sides: 'tb' }, { from: 'camp', to: 'a2', sides: 'rl' }, { from: 'camp', to: 'a3', sides: 'bt' },
              { from: 'camp', to: 'a4', sides: 'bt' }, { from: 'camp', to: 'a5', sides: 'lr' },
            ],
            caption: 'A two-hour job split into areas paid one by one, so it works in short sessions.' },
        ] },
        { t: 'cards', cols: 4, cls: 'job-board', items: jobs.map(([n, title, pay, gate, text, tag]) => ({
          meta: `Job ${String(n).padStart(2, '0')} · ${gate}`,
          title,
          html: `<p>${text}</p>`,
          foot: pay,
          badge: title.startsWith('VIP') ? 'VIP' : tag === 'new' ? 'New' : null,
          tone: title.startsWith('VIP') ? 'accent' : null,
        })) },
        { t: 'compare', caption: 'June 2026 prototype against the Lido job today.',
          before: { src: 'before-2026-06-basketball-shark', alt: 'June 2026 prototype: a basketball hoop minigame with a shark plush.', label: 'June 2026' },
          after: { src: 'level-sunnyside-lido-teddy', alt: 'The drained Sunnyside Lido with beach huts, a slide and Teddy waiting on the deck.', label: 'Oct 2026' } },
        { t: 'gallery', cols: 2, items: [
          { t: 'placeholder', label: 'Mowing the Overgrown Garden with the grass trimmer' },
          clip('cs-prototype-feb', 'Where it started: the February 2026 prototype kitchen.', 'Early prototype footage: a plain grey kitchen with dirty cabinets and a hand-held sprayer.'),
        ] },
      ],
    },
  ],
};
