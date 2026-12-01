// Work at Heights — source: intake/work-at-heights/BRIEF.md and its docs/ folder.
// Owner's choices: no dates, the people behind the seven original experiences aren't named, no results or reflection sections.
// Only the seven experiences came from them. Everything else is the owner's: all third-party integration, the web app, and aligning it all.

const chip = (tone, text) => `<span class="wah-chip wah-chip--${tone}">${text}</span>`;

const xps = [
  ['XP1', 'Locker room', 'Suit up: helmet, gloves, harness'],
  ['XP2', 'Boom lift', 'Clip to the ventral ring, ride the basket'],
  ['XP3', 'Caged ladder', 'Lanyard with a safety slider'],
  ['XP4', 'Roof lifeline', 'Pass a post without unclipping'],
  ['XP5', 'Skylight', 'Fall arrester to the dorsal ring'],
  ['XP6', 'Mobile platform', 'Hazard hunt with the tablet'],
  ['XP7', 'Scaffold', 'Hazard hunt, floors 0–3'],
];

const chain = `<div class="wah-chain" data-wah-chain>
  <ol class="wah-chain-rail" aria-label="The seven experiences, in unlock order">
    ${xps.map(([id, name, sub], i) => `<li class="wah-xp ${i === 0 ? 'is-done' : i === 1 ? 'is-open' : 'is-locked'}" data-xp="${i + 1}">
      <span class="wah-xp-id">${id}</span>
      <span class="wah-xp-name">${name}</span>
      <span class="wah-xp-sub">${sub}</span>
      <span class="wah-xp-state"><span class="wah-xp-state-done">Completed</span><span class="wah-xp-state-open">Available</span><span class="wah-xp-state-locked">Locked</span></span>
    </li>`).join('')}
  </ol>
  <div class="wah-chain-foot">
    <p class="wah-chain-count"><strong data-wah-count>1</strong> / 7 completed</p>
    <p class="wah-cert" data-wah-cert><span class="wah-cert-badge" aria-hidden="true"></span>Your certificate is ready</p>
  </div>
</div>`;

const clip = (name, caption, alt) => ({ t: 'video', src: `video/${name}.mp4`, poster: `clip-${name}`, caption, alt });

const people = [
  { id: 'OJ', name: 'Me', me: true },
];

export default {
  slug: 'work-at-heights',
  title: 'Work at Heights',
  kicker: 'Internship · VR training',
  status: 'Working build',
  statusTone: 'live',
  pitch: 'VR fall-protection training where an on-device AI checks the hazards you photograph.',
  role: 'Seven training scenes already existed. Solo, I built everything around them: AI hazard recognition, login and progression, the trainer web app, and the link between them.',
  card: { kicker: 'Game Designer & Developer · solo', tags: ['PC VR', 'AI hazard recognition', 'Progression'] },
  creditsLine: 'AI hazard recognition, accounts, progression hub, all third-party integrations, the web app and the Firebase link that ties them together, designed and built by Oussama Jebri during an internship at OneLight Interactive. Only the seven training experiences existed before him.',
  hero: { src: 'hub-arc-overview', alt: 'The VR hub: seven experience cards on a curved arc inside a construction-site warehouse.', caption: 'The hub I built: seven experience cards on an arc.' },
  facts: [
    ['Role', 'Game Designer & Developer'],
    ['Team', 'Solo, around seven existing scenes'],
    ['Context', 'End-of-studies internship · OneLight Interactive'],
    ['Platform', 'PC VR + web app'],
    ['Status', 'Working build, not publicly released'],
  ],
  stats: [
    { value: '90.3%', label: 'accuracy, mobile-platform model' },
    { value: '94.7%', label: 'accuracy, scaffold model' },
    { value: '7', label: 'experiences in one unlock chain' },
    { value: '1', label: 'record from headset to web certificate' },
  ],
  sections: [
    {
      id: 'my-part', kicker: 'My role', title: 'What I built', toc: 'My role',
      blocks: [
        { t: 'role',
          own: [
            { title: 'AI hazard recognition', line: 'Photograph a hazard with the tablet; an on-device model confirms it.' },
            { title: 'Login, hub & progression', line: 'Sign in once in the headset, unlock the seven scenes in order.' },
            { title: 'Trainer web app', line: 'Scores, cohort analytics, reports and a certificate.' },
            { title: 'One system', line: 'Headset, Firebase and web share one record of every attempt.' },
          ],
          team: [
            { id: 'OJ', name: 'Me', did: 'Everything on this page', me: true },
            { id: 'B', name: 'Before I joined', did: 'The seven training scenes and their results screen' },
            { id: 'S', name: 'Supervisors', did: 'Played each sprint’s build in the headset' },
          ] },
        { t: 'tools', groups: [
          { label: 'VR', items: ['Unity 6', 'XR Interaction Toolkit', 'Inference Engine'] },
          { label: 'AI', items: ['PyTorch', 'MobileNetV2', 'ONNX'] },
          { label: 'Web & data', items: ['React', 'Firebase Auth', 'Firestore', 'Gemini 2.5 Flash'] },
        ] },
      ],
    },
    {
      id: 'north-star', kind: 'breather', kicker: 'The rule behind the AI feature',
      html: 'Let the player’s intent decide, and let the AI explain.',
    },
    {
      id: 'the-game', kicker: 'The game', title: 'Suit up, clip in, catch what’s wrong.', toc: 'The game',
      blocks: [
        { t: 'lead', html: 'Trainees suit up, clip into the right anchor, then walk a site with a tablet and photograph hazards. Every attempt follows them to the trainer’s dashboard.' },
        { t: 'html', html: chain },
        { t: 'gallery', cols: 2, items: [
          clip('wah-hub', 'My hub: point a controller ray at a card to open a scene.', 'VR footage of the warehouse hub: experience cards on an arc, a controller ray selecting one.'),
          clip('wah-locker-room', 'XP1, the locker room, opened from the hub.', 'VR footage of the locker room: a bench with a hard hat and gloves, a red work suit.'),
        ] },
        { t: 'gallery', cols: 2, items: [
          clip('wah-boom-lift', 'XP2, the boom lift: clip the harness to the anchor.', 'VR footage looking down at a harness and carabiner inside a boom lift basket.'),
          clip('wah-roof-lifeline', 'XP4, the roof lifeline: pass a post without unclipping.', 'VR footage of a carabiner sliding along a yellow lifeline on a roof.'),
        ] },
        { t: 'note', html: 'The lift and lifeline scenes are two of the seven that existed before I joined; the clips show them running through my hub and progression.' },
        { t: 'board', title: 'Internship · sprints', tabs: ['Board'], people,
          columns: [
            { name: 'Sprint 1 · accounts', tone: 'done', items: [
              { t: 'Translate the scenes FR → EN', tag: 'Content', who: 'OJ' },
              { t: 'Firebase accounts + 3 one-line hooks', tag: 'Data', who: 'OJ' },
            ] },
            { name: 'Sprint 2 · hub & web', tone: 'done', items: [
              { t: 'Login + hub as states in one scene', tag: 'UX', who: 'OJ' },
              { t: 'Trainee view + admin console', tag: 'Web', who: 'OJ' },
              { t: 'Altitude assistant (Gemini)', tag: 'Web', who: 'OJ' },
            ] },
            { name: 'Sprint 3 · AI v1', tone: 'done', items: [
              { t: 'A model per site, trained on renders', tag: 'AI', who: 'OJ' },
              { t: 'XR rays + floating keyboard', tag: 'UX', who: 'OJ' },
            ] },
            { name: 'Sprint 4 · AI v2', tone: 'done', items: [
              { t: 'The aim decides, the AI confirms', tag: 'AI', who: 'OJ' },
              { t: 'Record training photos from play', tag: 'AI', who: 'OJ' },
              { t: 'Completion card → web certificate', tag: 'UX', who: 'OJ' },
            ] },
          ] },
        { t: 'loop', title: 'Supervisor sessions and play, and what they changed', items: [
          { who: 'Supervisors', heard: 'A jarring reload between login and hub', did: 'Both became states of one scene, joined by 0.4 s cross-fades', result: 'One space from login to the first scene' },
          { who: 'Supervisors', heard: 'Hazard feedback floating in front of the eyes', did: 'Feedback pinned to the tablet screen, colour-coded', result: 'It appears where the trainee is looking' },
          { who: 'Play', heard: 'The model credited a hazard on another floor', did: 'The aim picks the hazard; the model may only confirm it', result: 'Off-target credit is impossible' },
          { who: 'Play', heard: 'Models trained on renders said “none” to everything', did: 'Recorded training photos from the tablet during play', result: '90.3% and 94.7% on held-out photos' },
        ] },
      ],
    },
    {
      id: 'dive-aim', kind: 'dive', n: 1, toc: 'The aim decides',
      title: 'The aim decides, the AI confirms',
      goal: 'The photo matters, but the AI must never credit something the trainee wasn’t pointing at.',
      blocks: [
        { t: 'diagram', title: 'One Capture press, from aim to verdict', w: 1000, h: 580, nodeW: 180,
          alt: 'Capture pressed: if the round isn’t playing it’s ignored. Otherwise the aim is resolved and the photo scored. With no hazard aimed at, nothing is credited and the tablet shows red. With a hazard aimed at, the model confirms it in green if the top class matches or its probability is at least 0.6, and the aim credits it in amber otherwise. Both swap the hazard to safe for +20.',
          nodes: [
            { id: 'cap', x: 110, y: 90, label: 'Capture pressed', shape: 'pill' },
            { id: 'round', x: 330, y: 90, label: 'Round playing?', shape: 'diamond' },
            { id: 'ignore', x: 330, y: 245, label: 'Ignored', tone: 'soft' },
            { id: 'aim', x: 580, y: 90, label: 'Resolve the aim', sub: 'tablet contact, else\nan 8 m ray from the centre' },
            { id: 'photo', x: 840, y: 90, label: 'Score the photo', sub: '224 × 224 · site model' },
            { id: 'aimed', x: 840, y: 250, label: 'Hazard aimed at?', shape: 'diamond' },
            { id: 'red', x: 580, y: 250, label: 'No credit', sub: 'red: No hazard here', tone: 'bad' },
            { id: 'conf', x: 840, y: 410, label: 'Top class = aimed,\nor P(aimed) ≥ 0.6?', shape: 'diamond', w: 250 },
            { id: 'green', x: 540, y: 410, label: 'Credit', sub: 'green: Computer Vision\nidentified', tone: 'good' },
            { id: 'amber', x: 540, y: 528, label: 'Credit', sub: 'amber: Raycast identified', tone: 'warn' },
            { id: 'safe', x: 220, y: 468, label: 'Hazard swaps to safe', sub: '+20 (original hunt)', tone: 'accent' },
          ],
          edges: [
            { from: 'cap', to: 'round', sides: 'rl' },
            { from: 'round', to: 'ignore', sides: 'bt', label: 'no' },
            { from: 'round', to: 'aim', sides: 'rl', label: 'yes' },
            { from: 'aim', to: 'photo', sides: 'rl' },
            { from: 'photo', to: 'aimed', sides: 'bt' },
            { from: 'aimed', to: 'red', sides: 'lr', label: 'no' },
            { from: 'aimed', to: 'conf', sides: 'bt', label: 'yes' },
            { from: 'conf', to: 'green', sides: 'lr', label: 'yes', tone: 'good' },
            { from: 'conf', to: 'amber', sides: 'br', label: 'no, or class unknown', labelAt: 0.62, tone: 'accent' },
            { from: 'green', to: 'safe', sides: 'lr' },
            { from: 'amber', to: 'safe', sides: 'lr' },
          ] },
        { t: 'table', caption: 'What the trainee sees on the tablet', compact: true, cls: 'wah-verdicts',
          head: ['Aim', 'Model', 'Message'],
          rows: [
            ['Nothing', 'Anything', chip('red', 'No hazard here')],
            ['A hazard', 'Agrees (top class, or ≥ 0.6)', chip('green', 'Computer Vision identified …')],
            ['A hazard', 'Unsure, or never learned it', chip('amber', 'Raycast identified …')],
          ] },
        { t: 'decisions', items: [
          { title: 'Aim first, model second', html: 'The model only labels what the trainee chose to photograph.', rejected: 'The model crediting hazards on its own at 0.6.' },
          { title: 'Never stuck for lack of data', html: 'A hazard the model hasn’t learned still counts, in amber. Missing data changes the wording, never whether a round can be won.' },
        ] },
        { t: 'gallery', cols: 4, cls: 'wah-tablet-shots', items: [
          { src: 'ai-tablet-photo-risk1-broken-ladder', alt: 'Tablet photo of a deformed step on the mobile platform, with the aim ray visible.', caption: 'Deformed step' },
          { src: 'ai-tablet-photo-risk1-worker-no-helmet', alt: 'Tablet photo of a worker on the platform without a hard hat.', caption: 'No hard hat' },
          { src: 'ai-tablet-photo-risk2-inspection-sign', alt: 'Tablet photo of a scaffold inspection tag.', caption: 'Inspection tag' },
          { src: 'ai-tablet-photo-risk2-calage', alt: 'Tablet photo of a brick used as base blocking under a scaffold leg.', caption: 'Bad base blocking' },
        ] },
      ],
    },
    {
      id: 'dive-model', kind: 'dive', n: 2, toc: 'Training the model',
      title: 'Training on the game’s own camera',
      goal: 'Recognise hazards in the photos trainees actually take, framed the way they frame them.',
      blocks: [
        { t: 'whiteboard', title: 'Data pipeline · sketch', h: 420,
          alt: 'A loop: play and press Capture; the tablet photo is saved, labelled by the aim; train MobileNetV2 in PyTorch; export to ONNX; run it on the device in Unity; the aim picks and the model confirms; play again.',
          notes: [
            { id: 'play', x: 120, y: 210, w: 170, h: 78, c: 'w', k: '1', text: 'Play: aim + Capture' },
            { id: 'rec', x: 330, y: 80, w: 200, h: 84, c: 'y', k: '2', text: 'Save the tablet photo, labelled by the aim' },
            { id: 'train', x: 620, y: 80, w: 190, h: 84, c: 'b', k: '3', text: 'Train MobileNetV2 in PyTorch' },
            { id: 'onnx', x: 870, y: 210, w: 170, h: 78, c: 'b', k: '4', text: 'Export to ONNX' },
            { id: 'infer', x: 620, y: 340, w: 190, h: 84, c: 'g', k: '5', text: 'Runs on the device: no server' },
            { id: 'decide', x: 330, y: 340, w: 200, h: 84, c: 'o', k: '6', text: 'The aim picks, the model confirms' },
          ],
          arrows: [
            { from: 'play', to: 'rec' }, { from: 'rec', to: 'train' }, { from: 'train', to: 'onnx' },
            { from: 'onnx', to: 'infer' }, { from: 'infer', to: 'decide' }, { from: 'decide', to: 'play' },
          ],
          scribbles: [{ x: 395, y: 196, w: 260, r: -2, text: 'Renders taught the wrong view. Play photos fixed it.' }] },
        { t: 'chart', kind: 'line', title: 'Held-out accuracy per epoch', subtitle: '25 epochs per site; the exported checkpoint is marked',
          alt: 'Line chart of held-out accuracy over 25 training epochs. The mobile-platform model climbs from 51.6% to a best of 90.3% at epoch 11. The scaffold model starts at 94.7% and settles at 89.5%; its exported checkpoint is epoch 6 at 94.7%.',
          x: { label: 'Epoch', values: Array.from({ length: 25 }, (_, i) => i + 1), ticks: [1, 5, 10, 15, 20, 25] },
          y: { min: 0.5, max: 1, ticks: [0.5, 0.6, 0.7, 0.8, 0.9, 1], fmt: 'pct' },
          series: [
            { name: 'Mobile platform (6 classes)', short: 'Mobile platform', values: [0.516, 0.645, 0.774, 0.806, 0.774, 0.774, 0.774, 0.871, 0.645, 0.774, 0.903, 0.645, 0.806, 0.839, 0.774, 0.774, 0.806, 0.806, 0.774, 0.774, 0.839, 0.839, 0.839, 0.839, 0.806] },
            { name: 'Scaffold (3 classes)', short: 'Scaffold', values: [0.947, 0.947, 0.947, 0.947, 0.895, 0.947, 0.895, 0.895, 0.895, 0.842, 0.895, 0.895, 0.895, 0.895, 0.895, 0.895, 0.895, 0.895, 0.895, 0.895, 0.895, 0.895, 0.895, 0.895, 0.895] },
          ],
          marks: [{ series: 0, index: 10, label: '90.3%' }, { series: 1, index: 5, label: '94.7%' }],
          caption: '31 and 19 held-out photos, so one photo moves the score 3–5 points. The weakest class is “none”; the scaffold model knows 2 of its 10 hazards so far.' },
        { t: 'figure', src: 'ai-dataset-manual-crop-vs-gameplay-photo', alt: 'Two photos of the same deformed step: an interim hand-cropped screenshot on the left, the tablet’s own gameplay photo on the right.', caption: 'A hand-cropped screenshot (left) and the tablet’s own photo that replaced it (right).' },
      ],
    },
    {
      id: 'dive-record', kind: 'dive', n: 3, toc: 'Headset to web',
      title: 'One record, from headset to web',
      goal: 'Trainers see every attempt without asking; trainees see their progress and earn a certificate.',
      blocks: [
        { t: 'diagram', title: 'How data moves between the headset, Firebase and the web', w: 1000, h: 560, nodeW: 180,
          alt: 'In the Unity app, the login panel signs in through Firebase Authentication and creates the trainee profile; three hooks write one session document per attempt; the hub reads the trainee’s own wins to unlock cards. On the web, the trainee view reads its own sessions and the admin console reads all sessions and manages profiles.',
          groups: [
            { label: 'Unity VR app', x: 18, y: 14, w: 300, h: 532 },
            { label: 'Firebase', x: 358, y: 14, w: 284, h: 532 },
            { label: 'React web app', x: 682, y: 14, w: 300, h: 532 },
          ],
          nodes: [
            { id: 'login', x: 160, y: 100, label: 'Login panel' },
            { id: 'hub', x: 160, y: 230, label: 'Hub', sub: 'unlocks from own wins' },
            { id: 'hooks', x: 160, y: 365, label: '3 one-line hooks', sub: 'one session per attempt', tone: 'accent' },
            { id: 'ai', x: 160, y: 482, label: 'AI Hazard Vision', sub: 'on device, no network', tone: 'soft' },
            { id: 'auth', x: 515, y: 100, label: 'Authentication', sub: 'email + password' },
            { id: 'users', x: 515, y: 230, label: 'users/{uid}', sub: 'name · email · role', shape: 'db' },
            { id: 'sessions', x: 515, y: 385, label: 'sessions', sub: 'append-only', shape: 'db', tone: 'accent' },
            { id: 'trainee', x: 840, y: 140, label: 'Trainee view', sub: 'scores · journey\ncertificate' },
            { id: 'admin', x: 840, y: 300, label: 'Admin console', sub: 'KPIs · users · cohort\nPDF / CSV reports' },
            { id: 'bot', x: 840, y: 465, label: 'Altitude assistant', sub: 'Gemini + offline fallback', tone: 'soft' },
          ],
          edges: [
            { from: 'login', to: 'auth', sides: 'rl', label: 'sign in' },
            { from: 'login', to: 'users', sides: 'rl', label: 'create profile', labelAt: 0.55 },
            { from: 'hooks', to: 'sessions', sides: 'rl', tone: 'accent' },
            { from: 'sessions', to: 'hub', sides: 'lr', dashed: true, label: 'own wins', labelAt: 0.55 },
            { from: 'ai', to: 'hooks', sides: 'tb', dashed: true, label: 'decides the find' },
            { from: 'trainee', to: 'sessions', sides: 'lr', label: 'read own', labelAt: 0.3 },
            { from: 'admin', to: 'users', sides: 'lr', label: 'manage' },
            { from: 'admin', to: 'sessions', sides: 'lr', label: 'read all' },
          ] },
        { t: 'sheet', title: 'scoring.sheet', tabs: ['Score per experience', 'Certificate'],
          formula: { ref: 'B2', at: '1,1', f: '= MAX(40, 100 − 15 × (attempt − 1))' },
          rows: [
            ['First pass on attempt', 'Score'],
            ['1', '100'], ['2', '85'], ['3', '70'], ['4', '55'], ['5 or later', '40'], ['Never passed', '0'],
            ['Certificate', '7 / 7 passed and average ≥ 70'],
          ],
          hl: ['7,1'],
          comments: { '1,1': 'Rewards the first-try pass; a pass never drops below 40.' } },
        { t: 'gallery', cols: 2, items: [
          { src: 'hub-card-states-1-of-7-completed', alt: 'The hub after the first win: XP1 green and completed, XP2 orange and available, the other cards locked, and a counter reading 1 of 7 completed.', caption: 'After the first win: XP1 done, XP2 open, the rest locked.' },
          { src: 'hub-completion-card', alt: 'The completion card with the heading Congratulations, over the hub.', caption: 'At 7 of 7: the certificate is ready on the web.' },
        ] },
      ],
    },
  ],
};
