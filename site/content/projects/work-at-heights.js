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

export default {
  slug: 'work-at-heights',
  title: 'Work at Heights',
  kicker: 'Internship · VR training',
  status: 'Working build',
  statusTone: 'live',
  pitch: 'VR fall-protection training where an on-device AI checks the hazards you photograph.',
  role: 'The seven training experiences already existed. Working solo, I built everything around them: AI hazard recognition, login and a progression hub, every third-party integration and the web app, and I got the headset, Firebase and the web app working as one system.',
  card: { kicker: 'Game Designer & Developer · solo', tags: ['PC VR', 'AI hazard recognition', 'Progression'] },
  creditsLine: 'AI hazard recognition, accounts, progression hub, all third-party integrations, the web app and the Firebase link that ties them together, designed and built by Oussama Jebri during an internship at OneLight Interactive. Only the seven training experiences existed before him.',
  hero: { src: 'hub-arc-overview', alt: 'The VR hub: seven experience cards on a curved arc inside a construction-site warehouse.', caption: 'The hub I built: seven experience cards on an arc, 2.75 m from the trainee (an early capture; two card labels were swapped later).' },
  facts: [
    ['Role', 'Game Designer & Developer'],
    ['Team', 'Solo, around seven training experiences that already existed'],
    ['Context', 'End-of-studies internship (ESPRIT, GAMIX track)'],
    ['Studio', 'OneLight Interactive'],
    ['Platform', 'PC VR (OpenXR) + web app'],
    ['Engine', 'Unity 6 · XR Interaction Toolkit · Inference Engine'],
    ['Also', 'PyTorch → ONNX · Firebase · React'],
    ['Status', 'Working build, not publicly released'],
  ],
  stats: [
    { value: '90.3%', label: 'held-out accuracy, mobile-platform model' },
    { value: '94.7%', label: 'held-out accuracy, scaffold model' },
    { value: '7', label: 'experiences in one unlock chain' },
    { value: '3', label: 'one-line hooks into the experiences' },
  ],
  sections: [
    {
      id: 'what-i-did', kicker: 'My contribution', title: 'What I did', toc: 'What I did',
      intro: 'When I joined, seven training experiences already played, and that was all. Working solo, I built everything around them and turned them into something a training team could run.',
      blocks: [
        { t: 'contrib', groups: [
          { title: 'AI hazard recognition', items: [
            'Designed the rule that keeps the tablet camera honest: the hazard the tablet touches or points at is the one credited, and the AI may only confirm and label it. It can never credit something the trainee didn’t point at.',
            'Designed two routes to an AI confirmation (the model’s top guess is the aimed hazard, or it gives the aimed hazard at least 0.6) as a safety net: the model needed more data and training than I had time for, so it must never leave a trainee stuck.',
            'Designed three-state feedback on the tablet screen itself: green “Computer Vision identified”, amber “Raycast identified”, red “No hazard here”.',
            'Built the photo-to-verdict pipeline: each Capture makes one 224 × 224 render while the tablet’s live viewfinder keeps running, and a per-site MobileNetV2 model runs in Unity’s Inference Engine on the GPU.',
            'Built a recorder that saves the tablet’s own photo on every Capture while recording is on, labelled by the aim, so a new hazard collects its own training data just by being photographed.',
            'Wrote the PyTorch training and export script and shipped two models: the mobile-platform site at 6 classes and 90.3% held-out accuracy, the scaffold at 3 classes and 94.7%.',
          ] },
          { title: 'Accounts, hub & progression', items: [
            'Built email-and-password accounts on Firebase Authentication, with a profile per trainee. Sign-up and sign-in happen inside the headset, on a keyboard that floats in the world.',
            'Made sign-in failures readable: profile writes give up after 8 s instead of hanging offline, and a server probe tells “can’t reach the sign-in server” apart from “incorrect email or password”.',
            'Designed the main menu as one scene with three states (Connecting, Login, Hub) joined by 0.4 s cross-fades, so the trainee never sits through a scene reload.',
            'Laid out the hub as 7 experience cards on two curved rows, 2.75 m from the player, each Locked, Available or Completed, with hover scale, glow and sound.',
            'Designed the unlock chain: XP1 is always open, each next experience opens after a win on the one before, newly opened cards pop, and 7 of 7 shows a completion card that sends the trainee to the web certificate.',
          ] },
          { title: 'Web app & Firebase link', items: [
            'Created the web app in React: a trainee view with scores, journey, progress and a certificate PDF, and an admin console with KPIs, user management, cohort analytics and PDF/CSV reports.',
            'Connected the experiences to Firestore through three one-line hooks that write one append-only session per attempt, and wrote the security rules: trainees read only their own data, sessions can’t be edited or deleted, nobody can promote themselves to admin.',
            'Designed the web scoring: 100 for a first-try pass, −15 per extra attempt, never below 40. The certificate needs 7 of 7 passed and an overall score of at least 70.',
            'Added “Altitude”, an assistant in the web app, on Gemini 2.5 Flash with an offline keyword fallback.',
          ] },
          { title: 'Integration: everything aligned', items: [
            'Set up and integrated every third-party tool and service myself (full list below), from Firebase and Unity’s Inference Engine in the headset to Gemini in the web app.',
            'Got everything aligned: the hub, the results screen and the web app share the same seven experiences, the same order and the same session records, so the headset and the web always agree on what a trainee has done and what comes next.',
            'Joined the experiences into one path: XP5’s Next button now leads into the hazard hunts, and hazard-hunt results go to the shared results screen, then on from one site to the next and back to the menu.',
            'Translated all player-facing text from French to English.',
            'Fixed inherited problems that blocked my features: restored the hazard-hunt player rig, made the menu respond to XR controller rays, and fixed the win check so a round ends when every active hazard is found.',
          ] },
        ] },
        { t: 'others', title: 'What came from others', html: [
          '<strong>Before I joined:</strong> the seven training experiences, and nothing else. Five equipment scenarios (locker-room PPE, boom lift, caged ladder, roof lifeline, skylight), each with its equipment choice, attachment checks, falls and feedback; and two tablet hazard hunts with raycast detection, a timer, +20 scoring, hazard swaps, a missed-hazard walkthrough and voice lines. Their scenes and the results screen they end on came with them.',
          '<strong>Third-party tools, all set up and integrated by me:</strong> Unity’s VR Template and XR Interaction Toolkit samples (starter assets, spatial keyboard, hover and click sounds), construction-site and changing-room asset packs, skyboxes, rope and glove assets, Odin Inspector, the Firebase SDKs, torchvision’s MobileNetV2 ImageNet weights and Google Gemini.',
        ] },
      ],
    },
    {
      id: 'north-star', kind: 'breather', kicker: 'The rule behind the AI feature',
      html: 'Let the player’s intent decide, and let the AI explain.',
    },
    {
      id: 'in-60-seconds', kicker: 'The game in 60 seconds', title: 'Suit up, clip in, catch what’s wrong.', toc: 'In 60 seconds',
      blocks: [
        { t: 'lead', html: 'You’re a worker getting ready to work at height. You suit up and clip into the right anchor, then walk the site with a tablet and catch what’s wrong before someone gets hurt. Everything you do follows you from the headset to your trainer’s dashboard.' },
        { t: 'h3', text: 'Pillars for what I added' },
        { t: 'pillars', items: [
          { title: 'The trainee’s aim is the answer', html: 'The AI confirms what the trainee points at. It never picks a hazard on its own.' },
          { title: 'Nothing blocks training', html: 'If the model lacks a class, the network drops or a profile write stalls, the trainee still finishes. Only the wording of the feedback changes.' },
          { title: 'One account, one record', html: 'Every attempt in the headset is saved and shows up on the web, all the way to the certificate.' },
        ] },
        { t: 'p', html: 'It’s built for trainees learning to work at height on construction and industrial sites (boom lifts, ladders, roofs, scaffolds, mobile platforms), and for the trainers who follow them in the admin console. Each pillar is a rule the code enforces.' },
        { t: 'diagram', title: 'The core loop', w: 1000, h: 440, nodeW: 170,
          alt: 'Sign in in the headset, open the hub, play the next open experience, read the verdict on the results screen; the attempt is saved to Firestore and the next card unlocks. After seven wins, a completion card points to the web certificate.',
          nodes: [
            { id: 'complete', x: 330, y: 62, label: 'Completion card', sub: 'after 7 of 7 wins', tone: 'soft' },
            { id: 'cert', x: 600, y: 62, label: 'Web certificate', sub: 'PDF on the dashboard', tone: 'good' },
            { id: 'signin', x: 100, y: 215, label: 'Sign in', sub: 'in the headset', shape: 'pill', step: 1 },
            { id: 'hub', x: 330, y: 215, label: 'Hub', sub: 'next open card', tone: 'accent', step: 2 },
            { id: 'play', x: 600, y: 215, label: 'Play it', sub: 'XP1–XP5: fit and clip in\nXP6–XP7: hazard hunt', step: 3 },
            { id: 'results', x: 870, y: 215, label: 'Results screen', sub: 'the verdict', step: 4 },
            { id: 'fire', x: 600, y: 375, label: 'Firestore', sub: 'one session per attempt', shape: 'db', step: 5 },
          ],
          edges: [
            { from: 'signin', to: 'hub', sides: 'rl' },
            { from: 'hub', to: 'play', sides: 'rl' },
            { from: 'play', to: 'results', sides: 'rl' },
            { from: 'results', to: 'fire', sides: 'br' },
            { from: 'fire', to: 'hub', sides: 'lb', label: 'next card unlocks' },
            { from: 'hub', to: 'complete', sides: 'tb', label: '7 / 7 won' },
            { from: 'complete', to: 'cert', sides: 'rl' },
          ],
          caption: 'Inside a hazard hunt: aim the tablet, press Capture, the aim picks the hazard, the AI confirms it or not, and the hazard swaps to its safe version (+20). It repeats until every hazard is found, or time runs out and the missed-hazard walkthrough plays.' },
      ],
    },
    {
      id: 'dive-aim', kind: 'dive', n: 1, toc: 'The aim decides',
      title: 'The aim decides, the AI confirms',
      goal: 'The photo itself should matter: the game checks what’s in the picture and tells the trainee whether the AI recognised the hazard. It must never credit something they weren’t pointing at.',
      constraints: ['Inference inside the VR frame, on the trainee’s machine, no server', 'The hunts’ original timer, +20 scoring and hazard swap had to keep working', 'Small training data: some hazards aren’t in the model at all', 'Feedback must be readable inside the headset'],
      blocks: [
        { t: 'h3', text: 'The model credited a hazard on another floor' },
        { t: 'p', html: 'My first version let the model credit hazards on its own whenever it was at least 60% sure, with the aim only as a fallback. In play, it credited hazards nobody was aiming at, including one on another floor. A whole-image classifier reports whatever dominates the frame.' },
        { t: 'p', html: 'So I flipped the order. The tablet’s aim decides <em>which</em> hazard is being photographed, and the model may only confirm it.' },
        { t: 'list', ordered: true, items: [
          '<strong>Aim first.</strong> A Capture press (right trigger) counts only while the round is playing. Tablet contact wins; otherwise it’s the first hazard on an 8 m ray from the centre of the tablet’s view.',
          '<strong>Photo.</strong> The tablet camera renders one 224 × 224 frame, and the site’s model scores every class it knows.',
          '<strong>Nothing aimed at:</strong> nothing is credited, whatever the model saw. Red “No hazard here” for 2.5 s.',
          '<strong>A hazard aimed at</strong> is credited either way: green if the model’s top class is that hazard or it gives it at least 0.6, amber otherwise. Amber covers hazards the model never learned (8 of the scaffold’s 10) and a model that’s missing or still loading.',
          '<strong>Credit</strong> is the original hunt’s: the hazard swaps to its safe version and scores +20. A hazard already fixed shows red.',
        ] },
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
          ],
          caption: 'Each capture also logs one line naming the system that credited it.' },
        { t: 'table', caption: 'What the trainee sees on the tablet', compact: true, cls: 'wah-verdicts',
          head: ['Aim', 'Model', 'Credit', 'Message on the tablet'],
          rows: [
            ['Nothing', 'Anything', 'None', chip('red', 'No hazard here')],
            ['A hazard', 'Top class = that hazard', '+20', chip('green', 'Computer Vision identified …')],
            ['A hazard', 'P(that hazard) ≥ 0.6', '+20', chip('green', 'Computer Vision identified …')],
            ['A hazard', 'Lower, unknown class, or no model', '+20', chip('amber', 'Raycast identified …')],
            ['A hazard already fixed', '–', 'None', chip('red', 'No hazard here')],
          ],
          source: 'Colours from the game: #8CFF99, #FFD959, #FFB8B8. Messages last 4.5 s; the red one 2.5 s.' },
        { t: 'demo', id: 'wah-aim', kicker: 'Play the system', title: 'Aim, capture, read the verdict',
          intro: 'This is the mobile-platform site from the hazard hunt. Move the reticle over a hazard and capture it. The confidences are real readings from the shipped model: my Unity check, plus one unsure capture from play.',
          fallback: '<p>Interactive demo: aim a tablet at hazards on a work site and see the green, amber or red verdict. It needs JavaScript.</p>' },
        { t: 'decisions', items: [
          { title: 'Aim first, model second', html: 'The model only ever labels what the trainee chose to photograph, so it can’t credit a hazard on another floor.', rejected: 'The first version, where the model credited hazards by itself at 0.6 and the raycast was only a fallback.' },
          { title: 'Built for a model short on data', html: 'The model needed more data and training than I had time for, so I built the rule around never getting stuck. The model confirms when its top guess is the aimed hazard or it gives that hazard at least 0.6, and anything it can’t confirm is still credited by the aim, in amber. A close call (aimed at the gate: gate 45%, stabiliser 50%) still counts.' },
          { title: 'Coverage changes wording, never completability', html: 'A hazard the model hasn’t learned still counts. Every round stays winnable, however little data a site has.' },
          { title: 'Feedback where the trainee is looking', html: 'Messages sit on a panel pinned to the tablet glass, colour-coded by which system credited the find. The viewfinder stays live during a capture, so the trainee always sees what the photo will frame.', rejected: 'A screen overlay (invisible in the headset), then a head-locked HUD floating in front of the eyes.' },
        ] },
        { t: 'callout', kind: 'result', html: 'By construction, the AI can’t credit a hazard the trainee isn’t pointing at, and no hazard is unwinnable for lack of training data. Moving the feedback onto the tablet came out of my supervisors’ headset sessions.' },
        { t: 'gallery', cols: 4, cls: 'wah-tablet-shots', items: [
          { src: 'ai-tablet-photo-risk1-broken-ladder', alt: 'Tablet photo of a deformed step on the mobile platform, with the aim ray visible.', caption: 'Deformed step · <code>broken_ladder</code>' },
          { src: 'ai-tablet-photo-risk1-worker-no-helmet', alt: 'Tablet photo of a worker on the platform without a hard hat.', caption: 'Worker without a hard hat · <code>worker</code>' },
          { src: 'ai-tablet-photo-risk2-inspection-sign', alt: 'Tablet photo of a scaffold inspection tag.', caption: 'Inspection tag · <code>sign</code>' },
          { src: 'ai-tablet-photo-risk2-calage', alt: 'Tablet photo of a brick used as base blocking under a scaffold leg.', caption: 'Bad base blocking · <code>calage</code>' },
        ] },
      ],
    },
    {
      id: 'wording', kind: 'breather', kicker: 'Nothing blocks training',
      html: 'Missing training data changes the wording, never whether a round can be won.',
    },
    {
      id: 'dive-model', kind: 'dive', n: 2, toc: 'Training the model',
      title: 'Training a hazard model on the game’s own camera',
      goal: 'The model has to recognise hazards in the photos trainees actually take: from where they stand, framed the way they frame them, under the game’s lighting.',
      constraints: ['No public dataset has these hazards, in this engine, under this lighting', 'Hundreds of photos, not thousands', 'One small model per site, light enough for the device', 'Training is the only step outside Unity'],
      blocks: [
        { t: 'h3', text: 'Synthetic photos taught the wrong view' },
        { t: 'p', html: 'My first dataset came from an editor tool that rendered each hazard from random positions orbiting around it. In the headset, the model answered “none” to almost everything, at 90–100%. It had learned a view the game never produces: wide shots, with the hazard small and off to one side. Class weighting and more realistic framing scored well on synthetic photos but still didn’t hold up in play, and hand-cropped screenshots were only a short stopgap.' },
        { t: 'p', html: 'So I stopped guessing the framing and recorded it. A recorder on the tablet camera saves the tablet’s own 512 × 512 photo on every Capture press while recording is on, labelled by the hazard the aim resolved (or “none”). It saves before the hazard swaps to its safe state, on a worker thread, so a VR frame never stalls. Training data and play data are now “the same camera, the same framing, the same moment”.' },
        { t: 'diagram', title: 'From a play session to a model on the device', w: 1000, h: 440, nodeW: 200,
          alt: 'A cycle of six steps: play and capture, record the tablet photo labelled by the aim, train MobileNetV2 in PyTorch, export to ONNX with normalisation and softmax inside, run it in Unity’s Inference Engine on the device, and let the aim pick while the model confirms; then play again.',
          nodes: [
            { id: 'play', x: 140, y: 215, label: 'Play', sub: 'aim + Capture', step: 1 },
            { id: 'rec', x: 360, y: 80, label: 'Record', sub: 'tablet photo 512 × 512\nlabel = aimed hazard or none', step: 2 },
            { id: 'train', x: 650, y: 80, label: 'Train in PyTorch', sub: 'MobileNetV2 · class weights\nbest epoch kept', step: 3 },
            { id: 'export', x: 870, y: 215, label: 'Export ONNX', sub: 'normalisation + softmax\ninside the graph', step: 4 },
            { id: 'infer', x: 650, y: 355, label: 'Infer in Unity', sub: 'Inference Engine, on device', tone: 'accent', step: 5 },
            { id: 'decide', x: 360, y: 355, label: 'Decide', sub: 'the aim picks,\nthe model confirms', step: 6 },
          ],
          edges: [
            { from: 'play', to: 'rec', sides: 'tl' },
            { from: 'rec', to: 'train', sides: 'rl' },
            { from: 'train', to: 'export', sides: 'rt' },
            { from: 'export', to: 'infer', sides: 'br' },
            { from: 'infer', to: 'decide', sides: 'lr' },
            { from: 'decide', to: 'play', sides: 'lb' },
          ],
          caption: 'A class appears the first time a hazard marked as a model class is photographed, and is trained once it has enough photos (10 in the scaffold run). No manual sorting, no code change.' },
        { t: 'figure', src: 'ai-dataset-manual-crop-vs-gameplay-photo', alt: 'Two photos of the same deformed step: an interim hand-cropped screenshot on the left, the tablet’s own gameplay photo on the right.', caption: 'The interim hand-cropped screenshot (left) and the tablet’s own photo that replaced it (right).' },
        { t: 'h3', text: 'Accuracy on held-out photos' },
        { t: 'table', compact: true, caption: 'The two shipped models',
          head: ['Site', 'Photos', 'Classes', 'Held-out accuracy', 'Per class at the best epoch'],
          rows: [
            ['Mobile platform', '210 (179 train, 31 held out)', 'broken ladder, broken parts, gate, none, stabiliser, worker', { v: '<strong>90.3%</strong> (28/31)' }, 'ladder 10/10 · parts 1/1 · gate 2/2 · none 3/5 · stabiliser 3/3 · worker 9/10'],
            ['Scaffold', '127 (108 train, 19 held out)', 'base blocking, none, inspection tag', { v: '<strong>94.7%</strong> (18/19)' }, 'blocking 7/8 · none 7/7 · tag 4/4'],
          ],
          source: 'From the training logs.' },
        { t: 'chart', kind: 'line', title: 'Held-out accuracy per epoch', subtitle: '25 epochs per site; the exported checkpoint is marked',
          alt: 'Line chart of held-out accuracy over 25 training epochs. The mobile-platform model climbs from 51.6% to a best of 90.3% at epoch 11, then varies between about 65% and 84%. The scaffold model starts at 94.7% and settles at 89.5%; its exported checkpoint is epoch 6 at 94.7%.',
          x: { label: 'Epoch', values: Array.from({ length: 25 }, (_, i) => i + 1), ticks: [1, 5, 10, 15, 20, 25] },
          y: { min: 0.5, max: 1, ticks: [0.5, 0.6, 0.7, 0.8, 0.9, 1], fmt: 'pct' },
          series: [
            { name: 'Mobile platform (6 classes)', short: 'Mobile platform', values: [0.516, 0.645, 0.774, 0.806, 0.774, 0.774, 0.774, 0.871, 0.645, 0.774, 0.903, 0.645, 0.806, 0.839, 0.774, 0.774, 0.806, 0.806, 0.774, 0.774, 0.839, 0.839, 0.839, 0.839, 0.806] },
            { name: 'Scaffold (3 classes)', short: 'Scaffold', values: [0.947, 0.947, 0.947, 0.947, 0.895, 0.947, 0.895, 0.895, 0.895, 0.842, 0.895, 0.895, 0.895, 0.895, 0.895, 0.895, 0.895, 0.895, 0.895, 0.895, 0.895, 0.895, 0.895, 0.895, 0.895] },
          ],
          marks: [{ series: 0, index: 10, label: '90.3%' }, { series: 1, index: 5, label: '94.7%' }],
          caption: 'With 31 and 19 held-out photos, one photo moves the score by 3–5 points. Training keeps the best epoch, not the last.' },
        { t: 'p', html: 'A check through Unity’s own Inference Engine fed one photo per class in four input layouts. The default layout gave the right top class for all five mobile-platform hazards (57.7–95%) and both scaffold hazards (base blocking 99.4%, inspection tag 94.4%), which confirmed the hand-off from C# to the model.' },
        { t: 'figure', src: 'ai-dataset-risk1-one-photo-per-class', alt: 'Six tablet photos, one per class of the mobile-platform model: deformed step, broken attachment, guardrail gate, stabiliser foot, worker without a hard hat, and none.', caption: 'One tablet photo for each class the mobile-platform model knows.' },
        { t: 'h3', text: 'Where it fails' },
        { t: 'list', items: [
          '<strong>“None” is the weakest class.</strong> It scored 3/5 on the mobile platform’s held-out photos. In the Unity check, the no-hazard photo came out as broken ladder (38%) on the mobile platform and as base blocking (63.3%) on the scaffold.',
          '<strong>Classes overlap.</strong> All of the mobile platform’s hazards sit on one platform, so photos of different classes share most of their pixels.',
          '<strong>Coverage.</strong> The scaffold model knows 2 of its 10 hazards. The other eight had one photo or none at training time, so the aim credits them alone.',
          '<strong>Noisy labels.</strong> Because the label comes from the aim, a shot just off a hazard is filed as “none” with the hazard still in frame. Blocked views and the scaffold’s floor-change buttons get recorded too.',
          '<strong>Small test sets.</strong> Both accuracies come from 31 and 19 held-out photos, not from live play.',
        ] },
        { t: 'figure', src: 'ai-dataset-noisy-samples', alt: 'Three recorded photos that would make bad training data: one labelled none with a hazard still in frame, one with a blocked view, and one with a UI button in the photo.', caption: 'Recorded after the shipped training run: what noisy labels look like.' },
        { t: 'decisions', items: [
          { title: 'Record from gameplay', html: 'The model is asked to classify exactly what the tablet sees, so it trains on exactly that.', rejected: 'An editor tool that rendered each hazard from random orbit positions, then hand-cropped screenshots.' },
          { title: 'Label from the aim, never from the model', html: 'Untrained hazards still collect correct data, so a new hazard bootstraps itself just by being photographed.' },
          { title: 'Class weights and a minimum count', html: 'The plentiful “none” class had pushed the first models to answer “none” on almost every photo. A class with one or two photos gets an enormous weight and makes every prediction erratic, so it waits until it has enough (10 in the scaffold run).' },
          { title: 'Small, pretrained, on the device', html: 'MobileNetV2 was chosen for its size: “it has to run on a mobile chip inside a frame budget”. Nothing leaves the headset, and nothing needs a network. Normalisation lives inside the exported graph, so the C# side can’t get it wrong.' },
        ] },
        { t: 'callout', kind: 'result', html: 'Two shipped models at 90.3% and 94.7% on held-out gameplay photos, and a pipeline that turns any play session into training data. The open gap is scaffold coverage: the training notes call for about 60–100 photos per class.' },
      ],
    },
    {
      id: 'dive-hub', kind: 'dive', n: 3, toc: 'Login & hub',
      title: 'Login, hub and the unlock chain',
      goal: 'A trainee puts on the headset, signs in once and always knows what to do next. Progress belongs to their account, not to the machine.',
      constraints: ['Typing in VR is slow', 'Menu UI has to answer XR controller rays', 'The experiences return to the menu by scene index 0, so the menu had to stay there', 'Firebase can be unreachable (offline, VPN)'],
      blocks: [
        { t: 'h3', text: 'One scene, three states' },
        { t: 'p', html: 'Firebase starts before the first scene. A “Connecting…” panel then gives way to the hub if a session was restored, or to the login panel. Login has Log in and Create account tabs (the second adds a full-name field), and focusing a field summons a keyboard in the world. A successful sign-in cross-fades into the hub in 0.4 s.' },
        { t: 'diagram', title: 'The main menu’s states', w: 1180, h: 460, nodeW: 160,
          alt: 'Connecting leads to Login when signed out or straight to the Hub when a session is restored. Login leads to the Hub with a 0.4 second cross-fade. From the Hub an unlocked card opens an experience, which ends on the Results screen; Next goes on to the next experience, Restart replays it, and Main menu returns to the Hub. At seven of seven wins the Hub shows the completion card.',
          nodes: [
            { id: 'conn', x: 95, y: 245, label: 'Connecting…', shape: 'pill', w: 150 },
            { id: 'login', x: 335, y: 245, label: 'Login', sub: 'log in · create account', w: 180 },
            { id: 'hub', x: 590, y: 245, label: 'Hub', sub: '7 cards · N / 7', tone: 'accent' },
            { id: 'done', x: 590, y: 78, label: 'Completion card', sub: 'certificate is ready', tone: 'good' },
            { id: 'xp', x: 840, y: 245, label: 'Experience', sub: 'XP1–XP7' },
            { id: 'res', x: 1080, y: 245, label: 'Results', sub: 'verdict · session saved', w: 170 },
          ],
          edges: [
            { from: 'conn', to: 'login', sides: 'rl' },
            { from: 'conn', to: 'hub', sides: 'bb', bend: -40, label: 'session restored' },
            { from: 'login', to: 'hub', sides: 'rl', label: '0.4 s' },
            { from: 'hub', to: 'xp', sides: 'rl', label: 'open card' },
            { from: 'xp', to: 'res', sides: 'rl' },
            { from: 'res', to: 'xp', sides: 'tt', bend: -20, label: 'Next / Restart' },
            { from: 'res', to: 'hub', sides: 'bb', bend: -40, label: 'Main menu' },
            { from: 'hub', to: 'done', sides: 'tb', label: '7 / 7 won' },
          ],
          caption: 'Signed out, “Connecting…” leads to the login panel, and a sign-in cross-fades to the hub in 0.4 s. Log out returns from the hub to the login panel. Login and hub share the main menu’s construction-site warehouse, joined by cross-fades instead of a scene reload.' },
        { t: 'h3', text: 'The unlock chain' },
        { t: 'p', html: 'XP1 is always open. XP<em>n</em> opens when the trainee’s highest won experience is at least <em>n</em> − 1, read from their winning sessions in Firestore. A card that opened since the last visit pops (0.55 s, 18% overshoot), and at 7 of 7 a gold-headed card says: “Your certificate is ready. Sign in to the web app with the same account to view and download it.”' },
        { t: 'html', html: chain },
        { t: 'split', ratio: 'wide-a', a: [
          { t: 'figure', src: 'hub-card-states-1-of-7-completed', alt: 'The hub after the first win: XP1 green and completed, XP2 orange and available, the other cards locked, and a counter reading 1 of 7 completed, with a controller ray pointing at XP2.', caption: 'After the first win: XP1 completed, XP2 available, the rest locked. (An early build; the XP6 and XP7 labels were swapped then.)' },
        ], b: [
          { t: 'figure', src: 'hub-completion-card', alt: 'The completion card with the heading Congratulations, over the hub.', caption: 'The completion card at 7 of 7 (an editor capture: the login panel shows through behind it).' },
          { t: 'table', compact: true, caption: 'Hub layout and motion', rowHead: false, head: ['Element', 'Value'], rows: [
            ['Card arc', 'r = 2.75 m, rows of 4 + 3'],
            ['Cross-fade', '0.4 s ease-out, scale 0.96 → 1'],
            ['Hover / press', 'scale 1.06 / 0.97'],
            ['Unlock pop', '0.55 s, +18% overshoot'],
            ['Card frames', 'orange open · green done · grey locked'],
          ] },
        ] },
        { t: 'decisions', items: [
          { title: 'States, not scenes', html: 'Hosting login and hub inside the main menu reuses the construction-site environment, cross-fades between states, and keeps the experiences’ “load scene 0” calls landing on the hub.', rejected: 'My first version: login and hub as two separate scenes with flat panels. Supervisor sessions flagged the jarring reload between them.' },
          { title: 'One order everywhere', html: 'The chain follows the results screen’s Next button: XP1 to XP5, then the two hazard hunts, then the menu. The hub, the results screen and the dashboard all agree on what comes next.' },
          { title: 'XP1 passes on arrival', html: 'The original locker room has no fail state; it only lets the trainee leave once the helmet and harness are on. Reaching its results screen counts as a pass.' },
          { title: 'Errors that tell the truth', html: 'Specific messages replace one generic failure: “Signed in, but the profile database is unreachable” or “Cannot reach the sign-in server (VPN, firewall, DNS)”.' },
        ] },
        { t: 'list', items: [
          '<strong>Registering while the database is offline</strong> still succeeds: the profile write gives up after 8 s and is redone at the next sign-in.',
          '<strong>A wrong password</strong>, under email-enumeration protection, came back from the desktop SDK as “An internal error has occurred”. A 5 s probe of the sign-in endpoint turns that into “Incorrect email or password” or “Cannot reach the sign-in server”.',
        ] },
        { t: 'callout', kind: 'result', html: 'From sign-in to the first experience, everything happens in one environment, with no scene reload.' },
      ],
    },
    {
      id: 'dive-record', kind: 'dive', n: 4, toc: 'Headset to web',
      title: 'One record, from headset to web',
      goal: 'Trainers see every attempt without asking the trainee; trainees see their own progress and earn a certificate.',
      constraints: ['No server of my own: a client-only app', 'The seven experiences couldn’t be rewritten', 'Writes must never stall a VR frame', 'All security lives in the Firestore rules'],
      blocks: [
        { t: 'p', html: 'Two collections hold everything: <code>users/{uid}</code> for name, email and role, and <code>sessions</code> with one document per attempt. Three one-line hooks write the sessions: the shared results screen for XP1–XP5 (a win is the experiences’ own “GoodJob” verdict), and the hazard-hunt manager for XP6–XP7 (a win means every active hazard was found; a fail means the timer ran out). Writes are fire-and-forget and skipped when nobody is signed in.' },
        { t: 'diagram', title: 'How data moves between the headset, Firebase and the web', w: 1000, h: 560, nodeW: 180,
          alt: 'In the Unity app, the login panel signs in through Firebase Authentication and creates the trainee profile; the three hooks write one session document per attempt; the hub reads the trainee’s own wins to unlock cards; the on-device AI feeds its verdict to the hazard hunt. On the web, the trainee view reads its own sessions and the admin console reads all sessions and manages profiles.',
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
            { from: 'ai', to: 'hooks', sides: 'tb', dashed: true, label: 'decides the find\n(not saved)' },
            { from: 'trainee', to: 'sessions', sides: 'lr', label: 'read own', labelAt: 0.3 },
            { from: 'admin', to: 'users', sides: 'lr', label: 'manage' },
            { from: 'admin', to: 'sessions', sides: 'lr', label: 'read all' },
          ],
          caption: 'The in-game +20 hazard score isn’t sent: the web score depends only on attempts.' },
        { t: 'code', lang: 'firestore', caption: 'The append-only rule, from my Firestore rules: you can only create sessions for yourself, read your own (admins read all), and nobody can edit or delete one.',
          code: `match /sessions/{sid} {
  allow create: if signedIn() && request.resource.data.userId == request.auth.uid;
  allow read:   if signedIn() && (resource.data.userId == request.auth.uid || isAdmin());
  allow update, delete: if false;
}` },
        { t: 'split', ratio: 'wide-b', align: 'center', a: [
          { t: 'table', compact: true, caption: 'Web score per experience', head: ['First pass on attempt', 'Score'], rows: [
            ['1', '100'], ['2', '85'], ['3', '70'], ['4', '55'], ['5 or later', '40'], ['Never passed', '0'],
          ] },
        ], b: [
          { t: 'list', items: [
            'The overall score is the mean of the seven experience scores; an experience never attempted counts as 0.',
            'The certificate needs 7 of 7 passed <strong>and</strong> an overall score of at least 70.',
            'In the admin console, an experience is a cohort strength at an average pass rate of 70% or more and a weakness under 40%.',
            'Confetti plays once, the moment a trainee becomes eligible.',
          ] },
        ] },
        { t: 'decisions', items: [
          { title: 'Append-only sessions', html: 'One document per attempt: attempts are counted, never stored as a number, and history can’t be rewritten.' },
          { title: 'Additive hooks', html: 'Three single-line calls at completion points that already existed, so no gameplay changed for the account layer.' },
          { title: 'Reward the first-try pass', html: 'A pass never drops below 40, and only passing counts toward the certificate.' },
          { title: 'Admin accounts without a server', html: 'The console creates new accounts on a short-lived second Firebase app, so the admin stays signed in. The assistant is kept on topic by an instruction built from the experience list, and a keyword knowledge base answers when the API isn’t available.' },
        ] },
        { t: 'callout', kind: 'result', html: 'Verified with an editor smoke test that signs in and writes a session to the live project.' },
        { t: 'gallery', cols: 2, items: [
          { src: 'results-screen-base', alt: 'The shared results screen with feedback text and Next, Restart and Main Menu buttons.', caption: 'The experiences’ own results screen. My hook saves the session here, and I made its Next button lead all the way to the hazard hunts.' },
          { src: 'base-scenario-harness-carabiner', alt: 'Looking down at a harness and carabiner, with the ground far below.', caption: 'One of the seven original experiences: the harness and carabiner, the ground far below. (Not my content; my recording.)' },
        ] },
      ],
    },
    {
      id: 'iteration', kicker: 'How it got here', title: 'Built in sprints, reviewed in the headset', toc: 'Iteration',
      intro: 'The seven experiences were finished before I started, so I treated them as fixed: my systems live in their own code and reach the experiences through three one-line hooks, so no scenario logic changed for the account layer.',
      blocks: [
        { t: 'p', html: 'My designs reached reviewers as builds, not documents. At every sprint review my school and company supervisors put on the headset and worked through the newest build without guidance. Those sessions found two of the problems below: the reload between separate login and hub scenes, and hazard feedback floating in front of the eyes.' },
        { t: 'iteration', head: ['What we noticed', 'What I changed', 'What happened next'], rows: [
          ['A jarring reload between the separate login and hub scenes', 'Hosted both as cross-fading states in the main menu', 'One environment from login to experience'],
          ['Menu buttons ignored controller rays; presses fell through to teleport', 'XR UI input module, and a world-space keyboard on the login fields', 'Cards and fields usable in the headset'],
          ['The hazard feedback was invisible in the headset (a screen overlay)', 'A world-space HUD in front of the eyes', 'It floated away from the tablet'],
          ['Feedback floating in front of the eyes', 'Pinned to the tablet screen, coloured by who credited the find', 'Feedback appears where the trainee is looking'],
          ['Models trained on synthetic renders answered “none” on almost every photo', 'Class weighting, more realistic synthetic framing', 'High synthetic scores that didn’t hold in play'],
          ['Synthetic data still didn’t match play', 'Recorded training data from gameplay, labelled by the aim', '90.3% and 94.7% on held-out gameplay photos'],
          ['The model credited hazards nobody was aiming at (one on another floor)', 'The aim decides, the model confirms', 'Off-target credit is impossible'],
          ['Top-class-only confirmation rejected correct verdicts (gate 45% vs stabiliser 50%)', 'Added the aimed-class ≥ 0.6 route', 'A model short on training data never leaves the trainee stuck'],
          ['Taking a photo blacked out the tablet’s live screen', 'Borrow the camera for one render', 'The viewfinder stays live'],
          ['The mobile-platform round didn’t end when every hazard was found', 'Win when every active hazard is found', 'Rounds end correctly'],
          ['Hazard hunts dropped back to the menu with no record', 'Results-screen hand-off, a saved session, the Next chain', 'One path from XP1 to XP7'],
        ] },
        { t: 'h3', text: 'Order of work' },
        { t: 'list', ordered: true, cls: 'wah-steps', items: [
          'Translated the experiences’ player-facing text from French to English.',
          'Added Firebase accounts and session recording through three hooks; built a first login and hub as separate scenes.',
          'Rebuilt login and hub as states inside the main menu, in the cream-and-orange palette.',
          'Built the web app (trainee view, admin console), then the Altitude assistant.',
          'Made the menu clickable with XR rays and added the world-space keyboard.',
          'First AI Hazard Vision: a MobileNetV2 per site trained on synthetic renders, crediting hazards on its own.',
          'Restored the hazard-hunt player rig, moved feedback to a world-space HUD, retrained with class weighting.',
          'Made the aim decide and the AI confirm; moved feedback onto the tablet, colour-coded.',
          'Final pass: the gameplay recorder and retrained models, the probability route, the completion card, the XP5 → hazard hunts chain, and clean-up for code review.',
        ] },
      ],
    },
  ],
};
