// One wallet for the whole Eco Rescue world, like the game's Bank: the scene's animals,
// the HUD and the "Craft it" demo all read and write the same balance and parts.
const PARTS = ['main-rotor', 'tail-rotor', 'left-door', 'right-door'];
const listeners = new Set();

const emit = (e) => listeners.forEach((fn) => { try { fn(e, bank); } catch (err) { console.error(err); } });

export const bank = {
  START: 1500,
  money: 1500,
  parts: Object.fromEntries(PARTS.map((p) => [p, false])),
  get partsFound() { return PARTS.filter((p) => bank.parts[p]).length; },
  add(n, source = 'loot') {
    if (!n) return;
    bank.money += n;
    emit({ type: 'money', delta: n, source });
  },
  spend(n, source = 'shop') {
    if (bank.money < n) return false;
    bank.money -= n;
    emit({ type: 'money', delta: -n, source });
    return true;
  },
  find(part) {
    if (!(part in bank.parts) || bank.parts[part]) return false;
    bank.parts[part] = true;
    emit({ type: 'part', part });
    if (bank.partsFound === PARTS.length) emit({ type: 'complete' });
    return true;
  },
  resetParts() {
    PARTS.forEach((p) => { bank.parts[p] = false; });
    emit({ type: 'parts-reset' });
  },
  subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
};

export const PART_IDS = PARTS;

// The game's drop table: every looted animal drops 4 items, each a random pick of
// meat, main rotor, tail rotor, left door or right door (20% each).
export const DROP_TABLE = ['meat', 'main-rotor', 'tail-rotor', 'left-door', 'right-door'];
export const rollDrops = () => Array.from({ length: 4 }, () => DROP_TABLE[Math.floor(Math.random() * DROP_TABLE.length)]);

export const ITEM_ART = {
  meat: 'item-meat', 'main-rotor': 'item-main-rotor', 'tail-rotor': 'item-tail-rotor',
  'left-door': 'item-helicopter-door', 'right-door': 'item-helicopter-door',
};
export const ITEM_NAME = { meat: 'Meat', 'main-rotor': 'Main Rotor', 'tail-rotor': 'Tail Rotor', 'left-door': 'Left Door', 'right-door': 'Right Door' };
