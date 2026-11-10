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
  description: 'Game designer: systems, economy and level design. Lead Game Designer on Cleaning Simulator VR for Meta Quest; AI hazard recognition, progression and the web app for a VR safety trainer; quiz scoring for a mobile game; a solo 4v1 horror game in development.',
  eyebrow: 'Game designer',
  // Short and factual: what I do, then what I've done.
  points: [
    'Designs rules, numbers and levels',
    'Shipped a Meta Quest game as Lead Game Designer',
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
    'I co-founded OneLight Interactive, an independent studio, and I was the Lead Game Designer on <a href="/work/cleaning-simulator-vr/">Cleaning Simulator VR</a>, our Meta Quest game on the Meta Horizon Store. I designed the loop, the career economy, the cleaning feel and all 20 jobs; my co-founder programmed it.',
    'For my end-of-studies engineering internship (ESPRIT, minor in Gaming and Immersive eXperiences) at OneLight Interactive, I built everything around the seven training experiences of <a href="/work/work-at-heights/">Work at Heights</a>, a VR safety trainer: the AI hazard recognition, accounts, progression hub, all the third-party integrations and the web app, and I made the headset, the database and the web app work as one.',
    'At Dannana Gaming Studio I designed the ten-question loop and the scoring of <a href="/work/dafoor/">Dafoor</a>, a mobile quiz game, and redesigned the gameplay flow, levels, pacing and progression of Kashtah, a horror game. With four friends I built the inventory, crafting, shop and money of <a href="/work/eco-rescue/">Eco Rescue</a>. Right now I’m designing and building <a href="/work/shadow-links/">Shadow Links</a>, a top-down 4v1 horror game, on my own.',
  ],
  skills: [
    { title: 'Systems & economy', text: 'Career economies, prices, sources and sinks, progression gates, and no-soft-lock checks after every rebalance.', where: ['cleaning-simulator-vr', 'eco-rescue'] },
    { title: 'Level design', text: 'Layouts, objectives, secrets and pacing for 20 VR jobs, from a living-room floor to a five-area Moon base.', where: ['cleaning-simulator-vr'] },
    { title: 'Combat & abilities', text: 'Five character kits, 16 abilities, stun diminishing returns and the kill math behind them.', where: ['shadow-links'] },
    { title: 'Scoring & progression', text: 'Points tables, rank ladders, hint economies and unlock chains that tell players what to do next.', where: ['dafoor', 'work-at-heights'] },
    { title: 'VR interaction & feel', text: 'Tool feel, haptics and feedback timing, and UI that lives in the headset instead of in front of the eyes.', where: ['cleaning-simulator-vr', 'work-at-heights'] },
    { title: 'Prototyping', text: 'Unity 6 and C#, from inventory code to an on-device image classifier, when a design needs proving in a build.', where: ['work-at-heights', 'eco-rescue', 'shadow-links'] },
  ],
  facts: [
    ['Based in', 'Tunisia'],
    ['Languages', 'English, Arabic and French'],
    ['Education', 'National engineering diploma in computer science, ESPRIT, with a minor in Gaming and Immersive eXperiences (GAMIX)'],
  ],
  tools: ['Unity 6 (URP)', 'C#', 'XR Interaction Toolkit', 'OpenXR', 'Meta Quest', 'Netcode for GameObjects', 'Photon Fusion', 'Unity Gaming Services', 'Firebase', 'Unity Inference Engine', 'PyTorch → ONNX', 'React', 'Git'],
};
