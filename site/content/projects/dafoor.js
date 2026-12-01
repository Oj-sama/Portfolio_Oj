// Dafoor — source: intake/dafoor/BRIEF.md (numbers from the Unity project and its git history).
// Teammates credited by role only, internal bugs not published. The studio is named (it is on the CV).

const phone = (src, alt, caption) => ({ src, alt, caption, frame: 'phone', sizes: '(min-width: 900px) 260px, 45vw' });

// Points per answer = base (difficulty) + speed bonus (brief §6.2). Heat: share of the best answer (21).
const pts = (v) => ({ v: String(v), heat: +(v / 21).toFixed(3) });
const neg = (v) => ({ v: `−${Math.abs(v)}`, heat: -(Math.abs(v) / 4) * 0.55 });

const tiers = [
  ['Beginner', '0–99'], ['Bronze', '100–299'], ['Silver', '300–599'], ['Gold', '600–999'],
  ['Platinum', '1,000–1,499'], ['Diamond', '1,500–1,999'], ['Master', '2,000–2,499'], ['Grandmaster', '2,500–2,999'],
  ['Champion', '3,000–3,499'], ['Legend', '3,500–3,999'], ['Dafoor', '4,000+'],
];

const team = [
  { id: 'OJ', name: 'Me: game design', me: true },
  { id: 'SV', name: 'Supervisor: co-author of the GDD' },
  { id: 'D1', name: 'Gameplay & networking developer' },
  { id: 'D2', name: 'Second developer' },
  { id: 'UI', name: 'UI designer' },
];

export default {
  slug: 'dafoor',
  title: 'Dafoor',
  kicker: 'Professional · Mobile quiz',
  status: 'MVP',
  statusTone: 'live',
  pitch: 'Mobile quiz battles: ten 15-second questions where speed and difficulty set the score.',
  role: 'Game designer on a four-person team. I designed the quiz loop and scoring and co-wrote the GDD with my supervisor.',
  card: { kicker: 'Game Designer · 4-person team', tags: ['Android & iOS', 'Quiz loop & scoring', 'Commercial'] },
  creditsLine: 'quiz loop and scoring designed by Oussama Jebri, who co-wrote the GDD with his supervisor and implemented the hint economy, the online profile update and the leaderboard; the Figma UI by the team’s UI designer; networking and most of the code by the team’s two developers, at Dannana Gaming Studio.',
  hero: { src: 'quiz-question-timer-12s', alt: 'A Dafoor question on a phone: four answer pills, a 12-second timer and two player scores.', frame: 'phone' },
  facts: [
    ['Role', 'Game Designer'],
    ['Team', '4: UI designer, two developers, me'],
    ['Studio', 'Dannana Gaming Studio'],
    ['Platform', 'Android & iOS · Unity 6'],
    ['Status', 'MVP, Oct 2025 (about five months)'],
  ],
  stats: [
    { value: '10', label: 'questions per match' },
    { value: '15 s', label: 'per question' },
    { value: '21', label: 'points for the best hard answer' },
    { value: '11', label: 'rank tiers, up to “Dafoor”' },
  ],
  sections: [
    {
      id: 'my-part', kicker: 'My role', title: 'What I owned', toc: 'My role',
      blocks: [
        { t: 'role',
          own: [
            { title: 'The quiz loop', line: 'Ten questions, one theme, 15 seconds each, a ranked result.' },
            { title: 'The scoring model', line: 'Difficulty sets the base, speed adds a bonus, mistakes cost.' },
            { title: 'The GDD', line: 'Co-written with my supervisor. The code cites it by name.' },
            { title: 'Hints & leaderboard', line: 'I also implemented the hint inventory, profile sync and top-20 board.' },
          ],
          team: [
            { id: 'OJ', name: 'Me', did: 'Game design', me: true },
            { id: 'SV', name: 'My supervisor', did: 'Co-wrote the GDD' },
            { id: 'UI', name: 'UI designer', did: 'Interface and art in Figma' },
            { id: 'D1', name: 'Two developers', did: 'Online play, data, shop, ranks' },
          ] },
        { t: 'tools', groups: [
          { label: 'Engine', items: ['Unity 6', 'Photon Fusion', 'Unity Gaming Services', 'Unity IAP'] },
          { label: 'Design', items: ['GDD (co-written)', 'Scoring spec', 'Figma hand-off'] },
          { label: 'Team', items: ['Git branches + merges', 'Android & iOS builds'] },
        ] },
      ],
    },
    {
      id: 'one-line', kind: 'breather', kicker: 'The whole game in one line',
      html: 'Ten questions. Fifteen seconds each. Know more, answer faster, climb to Dafoor.',
    },
    {
      id: 'the-game', kicker: 'The game', title: 'Pick a theme. Beat the clock. Climb the ladder.', toc: 'The game',
      blocks: [
        { t: 'whiteboard', title: 'Match flow · sketch', h: 440,
          alt: 'Sketch of a match: pick theme, type and difficulty; play solo against an AI or online with 2 to 10 players; ten 15-second questions; results pay coins, trophies and XP by placement; trophies climb the rank ladder; buy hints between matches.',
          notes: [
            { id: 'setup', x: 120, y: 120, w: 190, h: 84, c: 'w', k: '1', text: 'Theme · type · difficulty' },
            { id: 'mode', x: 120, y: 300, w: 170, h: 84, c: 'b', k: '2', text: 'Solo vs AI, or online 2–10' },
            { id: 'play', x: 400, y: 210, w: 200, h: 92, c: 'y', k: '3', text: '10 questions × 15 s, one shared seed' },
            { id: 'res', x: 660, y: 110, w: 190, h: 92, c: 'g', k: '4', text: 'Results: coins, trophies, XP = score' },
            { id: 'rank', x: 880, y: 250, w: 170, h: 84, c: 'v', text: 'Trophies climb 11 tiers' },
            { id: 'hints', x: 660, y: 360, w: 190, h: 84, c: 'o', text: 'Between matches: buy hints' },
          ],
          arrows: [
            { from: 'setup', to: 'mode' }, { from: 'mode', to: 'play' }, { from: 'play', to: 'res' },
            { from: 'res', to: 'rank' }, { from: 'res', to: 'hints', bend: 0.2 }, { from: 'hints', to: 'play', label: '1 per question', dashed: true },
          ] },
        { t: 'gallery', cols: 4, cls: 'gallery--phones', items: [
          phone('create-session-setup', 'Match setup screen with a theme, a difficulty, the AI’s level and the question type.', 'Setup.'),
          phone('quiz-answer-selected', 'A question with one answer pill selected; the answered bar reads 1 of 2.', 'First tap locks the answer.'),
          phone('main-menu-dashboard', 'The main menu: player bar with coins and hints, the mascot and logo, and play buttons.', 'Main menu.'),
          phone('profile-trophies-and-rank', 'Profile screen showing level 2, 27 trophies and the rank Beginner.', 'Profile and rank.'),
        ] },
      ],
    },
    {
      id: 'process', kicker: 'How I worked', title: 'A spec the code cites by name', toc: 'How I worked',
      blocks: [
        { t: 'doc', title: 'Dafoor · Game Design Document', section: 'Scoring · trophies · ranks', people: team,
          html: `<h4>Points per answer</h4>
<p>Base by difficulty: <mark>easy 5 · medium 10 · hard 15</mark>. Speed bonus across six time bands, peaking between 0.75 and 1.5 s (+6). Wrong answer: −4 · −3 · −2. No answer: 0.</p>
<table><tr><th>Placement</th><th>1st</th><th>2nd</th><th>3rd</th><th>4th</th><th>5th</th><th>6th</th><th>7th</th><th>8th</th></tr>
<tr><td>Trophies</td><td>+10</td><td>+7</td><td>+5</td><td>+2</td><td>−1</td><td>−3</td><td>−5</td><td>−8</td></tr></table>
<p>11 rank tiers from Beginner to Dafoor (4,000+ trophies). Seasonal reset to each player’s division floor.</p>`,
          comments: [
            { who: 'D1', text: 'Commit: “implemented exactly from your spec”.' },
            { who: 'D2', text: 'In code: “trophy delta per GDD”.' },
            { who: 'D2', text: 'In code: “Trophy ranges from GDD”.' },
          ] },
        { t: 'loop', title: 'Keeping the rules through a fast October', labels: ['What happened', 'What I did', 'Result'], items: [
          { when: '8 Oct', heard: 'The avatar branch brought a 5 s timer and a flat 100 points', did: 'Merged it, kept the avatars, held on to 15 s and my scoring', result: 'One set of rules on every branch' },
          { when: '6–9 Oct', heard: 'Hints were free, then 10 coins per use', did: 'A hint inventory: buy packs, keep them, one per question', result: 'The quiz screen counts hints, not coins' },
          { when: 'Oct', heard: 'Typed answers needed a Submit press', did: 'Cut typed answers from setup', result: 'Every answer is a single tap' },
        ] },
        { t: 'versions', title: 'Milestones (2025)', items: [
          { v: 'Jun', date: '10 Jun – 4 Jul', title: 'Repo, sign-in, question tool' },
          { v: 'Sep', date: '29 Sep', title: 'First playable quiz', points: ['Solo vs the AI'] },
          { v: 'Oct', date: '8–9 Oct', title: 'My scoring + hints', points: ['Merge keeps 15 s'], tone: 'major' },
          { v: 'MVP', date: '21 Oct', title: '“Production ready”', points: ['iOS sign-in, iPad layout'], tone: 'major' },
          { v: 'End', date: '28–30 Oct', title: 'Leaderboard, friends' },
        ] },
      ],
    },
    {
      id: 'dive-scoring', kind: 'dive', n: 1, toc: 'Scoring',
      title: 'Difficulty, speed and a cost for mistakes',
      goal: 'Knowing should beat tapping fast, harder questions should pay, and a blind tap shouldn’t be free.',
      blocks: [
        { t: 'cards', cols: 2, cls: 'score-before-after', items: [
          { meta: 'Before · first playable', title: '+100 for any correct answer', html: '<p>Wrong answers cost nothing; easy and hard paid the same.</p>', tone: 'muted' },
          { meta: 'After · my spec', title: '5 to 21 points, or a penalty', html: '<p>Difficulty sets the base, speed adds up to 6, a wrong answer costs 2 to 4.</p>', tone: 'accent' },
        ] },
        { t: 'table', heat: true, caption: 'Points per answer',
          head: ['Answer time', 'Easy', 'Medium', 'Hard'],
          rows: [
            ['Under 0.75 s', pts(7), pts(13), pts(19)],
            ['0.75–1.5 s', pts(9), pts(15), { ...pts(21), cls: 'is-peak' }],
            ['1.5–2.5 s', pts(8), pts(14), pts(20)],
            ['2.5–4 s', pts(7), pts(13), pts(19)],
            ['4–5 s', pts(6), pts(12), pts(18)],
            ['5–15 s', pts(5), pts(11), pts(15)],
            ['Wrong answer', neg(4), neg(3), neg(2)],
          ] },
        { t: 'decisions', items: [
          { title: 'Speed is a bonus, not the score', html: 'The bonus tops out at +6 against bases of 5 to 15. It peaks at 0.75–1.5 s, not the instant tap.' },
          { title: 'Harder pays, and forgives', html: 'A hard answer earns up to 21 and a wrong one costs only 2.' },
        ] },
      ],
    },
    {
      id: 'dive-ranks', kind: 'dive', n: 2, toc: 'Hints & ranks',
      title: 'A hint you hold, a rank you climb',
      goal: 'Give coins a use, and every match a reason to count.',
      blocks: [
        { t: 'chart', kind: 'bars', title: 'What a hint costs, by pack', subtitle: 'Coins per hint', max: 200, highlight: 3,
          items: [
            { label: '1 hint · 200 coins', value: 200, display: '200' },
            { label: '5 hints · 500 coins', value: 100, display: '100' },
            { label: '10 hints · 1,000 coins', value: 100, display: '100' },
            { label: '15 hints · 1,200 coins', value: 80, display: '80' },
          ],
          caption: 'A first place pays 100 coins; a new player starts with 100.' },
        { t: 'cards', cols: 4, cls: 'rank-ladder', items: tiers.map(([name, range], i) => ({
          meta: `${range} trophies`,
          title: name,
          badge: i === tiers.length - 1 ? 'Top' : null,
          data: { tier: String(i) },
        })) },
        { t: 'gallery', cols: 3, cls: 'gallery--phones', items: [
          phone('hint-shop-packs', 'The hint shop with four packs: 1, 5, 10 and 15 hints for 200, 500, 1,000 and 1,200 coins.', 'The hint shop.'),
          phone('hint-purchase-success', 'A success popup after buying one hint: coins go down by 200 and hints go from 3 to 4.', 'Buying a hint.'),
          phone('daily-rewards-popup', 'A seven-day reward strip paying 10 to 100 coins.', 'Daily streak.'),
        ] },
      ],
    },
  ],
};
