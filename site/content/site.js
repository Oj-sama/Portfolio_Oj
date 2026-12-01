// Who the portfolio belongs to, and the copy that isn't tied to one project.
export const person = {
  name: 'Oussama Jebri',
  title: 'Game Designer',
  email: 'jebri.oussama.formal@gmail.com',
  // Add profiles here when they exist, e.g. { label: 'LinkedIn', href: 'https://…' }
  links: [{ label: 'LinkedIn', href: 'https://www.linkedin.com/in/jebri-oussama-86080621b/' }],
  // Put the PDF in public/cv/ and set the file name, e.g. 'cv/oussama-jebri-cv.pdf'
  cv: 'cv/Oussama-Jebri-CV.pdf',
  updated: 'November 2026',
};

export const home = {
  title: 'Oussama Jebri — Game Designer',
  description: 'Game designer: systems, economy and level design. Lead Game Designer on Cleaning Simulator VR for Meta Quest (now with co-op); AI hazard recognition, progression and the web app for a VR safety trainer; quiz scoring for a mobile game; a solo 4v1 horror game in development.',
  eyebrow: 'Game designer',
  // Short and factual: what I do, then what I've done.
  points: [
    'Designs rules, numbers and levels',
    'Lead Game Designer on a live Meta Quest game',
    'Built AI hazard recognition for VR safety training',
    'Designed the scoring of a mobile quiz game',
  ],
  hint: 'Scroll, or press a game, to roll',
};

export const about = {
  title: 'About',
  description: 'About Oussama Jebri, game designer: what I design, the tools I build with, and how to reach me.',
  lede: 'I’m a game designer. I like the part of design that lives in rules and numbers: what a tool costs, when a job unlocks, how long a stun lasts, what a player earns for coming back. And I like proving those rules in a build, so I prototype in Unity when a team needs it.',
  bio: [
    'I co-founded OneLight Interactive and I’m the Lead Game Designer on <a href="/work/cleaning-simulator-vr/">Cleaning Simulator VR</a>, live on the Meta Horizon Store: the loop, the economy, the cleaning feel, all 24 jobs and the co-op rules. My co-founder writes the code.',
    'For my engineering internship (ESPRIT, GAMIX minor) I built everything around the seven scenes of <a href="/work/work-at-heights/">Work at Heights</a>, a VR safety trainer: AI hazard recognition, progression and the trainer web app.',
    'At Dannana Gaming Studio I designed the loop and scoring of <a href="/work/dafoor/">Dafoor</a> and reworked the flow and pacing of Kashtah, a horror game. With four friends I made the inventory and economy of <a href="/work/eco-rescue/">Eco Rescue</a>. On my own, I’m making <a href="/work/shadow-links/">Shadow Links</a>, a 4v1 horror game.',
  ],
  skills: [
    { title: 'Systems & economy', text: 'Prices, sources and sinks, progression gates, and soft-lock checks after every rebalance.', where: ['cleaning-simulator-vr', 'eco-rescue'] },
    { title: 'Level design', text: '24 VR jobs, each with a client, a twist and a secret, from a living room to a five-area Moon base.', where: ['cleaning-simulator-vr'] },
    { title: 'Combat & multiplayer', text: 'Five 4v1 kits balanced with bot matches, and co-op rules that can’t break an economy.', where: ['shadow-links', 'cleaning-simulator-vr'] },
    { title: 'Scoring & progression', text: 'Points tables, rank ladders, hint economies and unlock chains.', where: ['dafoor', 'work-at-heights'] },
    { title: 'VR interaction & feel', text: 'Tool feel, haptics, feedback timing, and UI that lives in the headset.', where: ['cleaning-simulator-vr', 'work-at-heights'] },
    { title: 'Prototyping', text: 'Unity 6 and C# when a design needs proving in a build.', where: ['work-at-heights', 'eco-rescue', 'shadow-links'] },
  ],
  facts: [
    ['Based in', 'Tunisia'],
    ['Languages', 'English, Arabic and French'],
    ['Education', 'National engineering diploma in computer science, ESPRIT, with a minor in Gaming and Immersive eXperiences (GAMIX)'],
  ],
  tools: ['Unity 6 (URP)', 'C#', 'XR Interaction Toolkit', 'OpenXR', 'Meta Quest', 'Netcode for GameObjects', 'Photon Fusion', 'Unity Gaming Services', 'Firebase', 'Unity Inference Engine', 'PyTorch → ONNX', 'React', 'Git'],
};
