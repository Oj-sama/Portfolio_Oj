// "Craft it": a playable slice of my Eco Rescue systems with the real numbers.
// Three category bags (24 slots each), a 4-slot crafting row with exact, ordered recipes,
// the merchant's prices and limited stock, and one money source: looting (+200 per loot point).
import { bank, rollDrops } from '../worlds/eco-rescue/bank.js';

const ITEMS = {
  wood: ['Wood', 'item-wood-tutorial-icon', 'Item', 10],
  stone: ['Stone', 'item-stone-tutorial-icon', 'Item', 5],
  scrap: ['Iron Scrap', 'item-iron-scrap', 'Item', 30],
  screw: ['Screw', 'item-screw', 'Item', 20],
  handles: ['Door Handles', 'item-door-handles', 'Item', 5],
  meat: ['Meat', 'item-meat', 'Item', 20],
  clothe: ['Clothe Core', 'item-clothe-core', 'Item', 10],
  weapon: ['Weapon Core', 'item-weapon-core', 'Item', 10],
  shirtc: ['Shirt Core', 'item-shirt-core', 'Item', 5],
  pantsc: ['Pants Core', 'item-pants-core', 'Item', 5],
  shoec: ['Shoe Core', 'item-shoe-core', 'Item', 5],
  'main-rotor': ['Main Rotor', 'item-main-rotor', 'Item', 1],
  'tail-rotor': ['Tail Rotor', 'item-tail-rotor', 'Item', 1],
  'left-door': ['Left Door', 'item-helicopter-door', 'Item', 1],
  'right-door': ['Right Door', 'item-helicopter-door', 'Item', 1],
  axe: ['Axe', 'item-axe', 'Weapon', 5],
  bow: ['Bow and arrow', 'item-bow-arrow', 'Weapon', 5],
  woodenShirt: ['Wooden Shirt', 'item-wooden-shirt', 'Clothe', 5],
  ironShirt: ['Iron Shirt', 'item-iron-shirt', 'Clothe', 5],
  woodenPants: ['Wooden Pants', 'item-wooden-pants', 'Clothe', 5],
  ironPants: ['Iron Pants', 'item-iron-pants', 'Clothe', 5],
  woodenShoes: ['Wooden Shoes', 'item-wooden-shoes', 'Clothe', 5],
  ironShoes: ['Iron Shoes', 'item-iron-shoes', 'Clothe', 5],
};
const name = (id) => ITEMS[id][0];
const cat = (id) => ITEMS[id][2];
const stackOf = (id) => ITEMS[id][3];

// The 11 recipes, slot by slot (brief §6.2): exact item and amount, in order.
const RECIPES = [
  [[['clothe', 1], ['shirtc', 1], ['wood', 1], ['wood', 1]], 'woodenShirt'],
  [[['clothe', 1], ['shirtc', 1], ['stone', 1], ['stone', 1]], 'ironShirt'],
  [[['clothe', 1], ['shoec', 1], ['wood', 1], ['wood', 1]], 'woodenShoes'],
  [[['clothe', 1], ['shoec', 1], ['stone', 1], ['stone', 1]], 'ironShoes'],
  [[['clothe', 1], ['pantsc', 1], ['wood', 1], ['wood', 1]], 'woodenPants'],
  [[['clothe', 1], ['pantsc', 1], ['stone', 1], ['stone', 1]], 'ironPants'],
  [[['weapon', 1], ['stone', 1], ['wood', 1], ['wood', 1]], 'axe'],
  [[['weapon', 1], ['shoec', 1], ['wood', 1], ['wood', 1]], 'bow'],
  [[['screw', 5], ['scrap', 10], ['stone', 5], ['shoec', 1]], 'main-rotor'],
  [[['screw', 2], ['scrap', 5], ['stone', 1], ['shoec', 1]], 'tail-rotor'],
  [[['screw', 20], ['scrap', 20], ['handles', 1], ['stone', 5]], 'right-door'],
];
// The merchant (brief §6.3): 12 slots, 8 stocked.
const SHOP = [['axe', 1000, 5], ['bow', 1000, 5], ['ironShirt', 500, 5], ['ironPants', 500, 5], ['ironShoes', 500, 5], ['clothe', 250, 5], ['weapon', 250, 5], ['scrap', 200, 10]];
const SAVING = {
  axe: ['Weapon Core + Stone + Wood + Wood', 75], bow: ['Weapon Core + Shoe Core + Wood + Wood', 75],
  ironShirt: ['Clothe Core + Shirt Core + Stone + Stone', 50], ironPants: ['Clothe Core + Pants Core + Stone + Stone', 50], ironShoes: ['Clothe Core + Shoe Core + Stone + Stone', 50],
};
const BAGS = [['Item', 'Items'], ['Weapon', 'Weapons'], ['Clothe', 'Clothes']];
const GOAL = [['screw', 5], ['scrap', 10], ['stone', 5], ['shoec', 1]];

export function mount(el, app) {
  const base = (document.documentElement.dataset.base || '/').replace(/\/$/, '');
  const art = (id) => `${base}/media/eco-rescue/${ITEMS[id][1]}-480.webp`;
  const bags = { Item: Array(24).fill(null), Weapon: Array(24).fill(null), Clothe: Array(24).fill(null) };
  const row = [null, null, null, null];
  const shop = SHOP.map(([id, price, stock]) => ({ id, price, stock }));
  let tab = 'Item', selected = null, preview = null, shopSel = null, fresh = null, craftedRotor = false;

  const add = (id, n) => {
    const bag = bags[cat(id)], max = stackOf(id);
    let left = n;
    for (const s of bag) if (left && s && s.id === id && s.n < max) { const k = Math.min(max - s.n, left); s.n += k; left -= k; }
    for (let i = 0; i < bag.length && left; i++) if (!bag[i]) { const k = Math.min(max, left); bag[i] = { id, n: k }; left -= k; fresh = { bag: cat(id), i }; }
    return left;
  };
  const count = (id) => bags[cat(id)].reduce((a, s) => a + (s && s.id === id ? s.n : 0), 0);
  const roomFor = (id) => bags[cat(id)].some((s) => !s || (s.id === id && s.n < stackOf(id)));
  // the game's starting kit, plus 5 screws so a helicopter recipe can be tried
  [['wood', 10], ['stone', 5], ['clothe', 10], ['weapon', 10], ['shirtc', 10], ['pantsc', 10], ['shoec', 10], ['screw', 5], ['axe', 5], ['ironShoes', 10]].forEach(([id, n]) => add(id, n));
  fresh = null;

  el.innerHTML = `<div class="ecc">
    <div class="ecc-panel ecc-goal-panel" style="margin-bottom:14px">
      <h4>Try this: craft the Main Rotor</h4>
      <p class="ecc-hint" data-goal></p>
    </div>
    <div class="ecc-grid">
      <div class="ecc-panel">
        <h4>Your bags</h4>
        <div class="ecc-tabs" role="tablist" aria-label="Bags">${BAGS.map(([k, label]) => `<button class="ecc-tab" type="button" role="tab" data-tab="${k}" aria-selected="${k === tab}">${label} <span class="ecc-count" data-count="${k}"></span></button>`).join('')}</div>
        <div class="ecc-bag" data-bag role="group" aria-label="Bag slots"></div>
        <div class="ecc-craft">
          <h4>Crafting row</h4>
          <div class="ecc-row">
            ${[0, 1, 2, 3].map((i) => `<button class="ecc-slot is-empty" type="button" data-row="${i}" data-n="${i + 1}" aria-label="Crafting slot ${i + 1}, empty"></button>`).join('')}
            <button class="ecc-arrow" type="button" data-check aria-label="Check the recipe">→</button>
            <button class="ecc-slot ecc-result is-empty" type="button" data-result disabled aria-label="Result slot"></button>
            <button class="ecc-btn" type="button" data-craft disabled>Craft</button>
          </div>
          <p class="ecc-hint">Pick an item in a bag, then click a crafting slot: <kbd>click</kbd> adds 1, <kbd>Shift</kbd>+click adds 5, right-click takes 1 back. Order and amounts must match a recipe exactly.</p>
          <div class="ecc-row"><button class="ecc-btn ecc-btn--ghost" type="button" data-clear>Clear the row</button></div>
          <details class="ecc-sheet"><summary>Recipe sheet (the “?” button)</summary><ol>${RECIPES.map(([ing, out]) => `<li>${ing.map(([id, n]) => `${n > 1 ? `${n} ` : ''}${name(id)}`).join(' + ')} = <b>${name(out)}</b></li>`).join('')}</ol></details>
        </div>
      </div>
      <div class="ecc-panel">
        <h4>The merchant</h4>
        <div class="ecc-wallet"><span class="ecc-money" data-money></span><button class="ecc-btn" type="button" data-loot>Loot a rabbit · +800</button></div>
        <div class="ecc-shop" data-shop role="group" aria-label="Shop slots"></div>
        <div class="ecc-buy" data-buy><p class="ecc-hint">Pick a slot to see its price. Stock is limited: 5 of each, 10 of scrap.</p></div>
      </div>
    </div>
    <p class="ecc-status" data-status role="status" aria-live="polite">Your starting kit, as in the game, plus 5 screws for the rotor.</p>
    <p class="ecc-credit">The item art isn’t mine. Money is shared with the bank in the corner.</p>
  </div>`;

  const $ = (s) => el.querySelector(s);
  const bagEl = $('[data-bag]'), shopEl = $('[data-shop]'), buyEl = $('[data-buy]'), statusEl = $('[data-status]');
  const say = (html, bad = false) => { statusEl.innerHTML = html; statusEl.classList.toggle('is-bad', bad); };
  const slotHTML = (s, extra = '') => s ? `<img src="${art(s.id)}" alt="" loading="lazy" width="48" height="48"><span class="ecc-n">${s.n > 1 ? s.n : ''}</span>${extra}` : '';

  function renderBag() {
    bagEl.innerHTML = bags[tab].map((s, i) => {
      const sel = selected && selected.bag === tab && selected.i === i;
      const isNew = fresh && fresh.bag === tab && fresh.i === i;
      return `<button class="ecc-slot${sel ? ' is-selected' : ''}${isNew ? ' is-new' : ''}" type="button" data-slot="${i}" ${s ? `aria-label="${name(s.id)}, ${s.n}" aria-pressed="${sel}"` : 'aria-label="Empty slot" disabled'}>${slotHTML(s)}</button>`;
    }).join('');
    el.querySelectorAll('.ecc-tab').forEach((t) => t.setAttribute('aria-selected', String(t.dataset.tab === tab)));
    BAGS.forEach(([k]) => { el.querySelector(`[data-count="${k}"]`).textContent = `${bags[k].filter(Boolean).length}/24`; });
    fresh = null;
  }
  function renderRow() {
    row.forEach((s, i) => {
      const b = el.querySelector(`[data-row="${i}"]`);
      b.innerHTML = slotHTML(s);
      b.classList.toggle('is-empty', !s);
      b.setAttribute('aria-label', `Crafting slot ${i + 1}, ${s ? `${name(s.id)} ${s.n}` : 'empty'}`);
    });
    const r = $('[data-result]');
    r.innerHTML = preview ? slotHTML({ id: preview, n: 1 }) : '';
    r.classList.toggle('is-empty', !preview);
    r.setAttribute('aria-label', preview ? `Result: ${name(preview)}` : 'Result slot, empty');
    $('[data-craft]').disabled = !preview;
  }
  function renderShop() {
    shopEl.innerHTML = Array.from({ length: 12 }, (_, i) => {
      const s = shop[i];
      if (!s || s.stock <= 0) return `<button class="ecc-slot is-dim" type="button" disabled aria-label="${s ? `${name(s.id)}, sold out` : 'Empty shop slot'}"></button>`;
      return `<button class="ecc-slot${shopSel === i ? ' is-selected' : ''}" type="button" data-shop-slot="${i}" aria-label="${name(s.id)}, ${s.price} coins, ${s.stock} in stock">${slotHTML({ id: s.id, n: 1 })}<span class="ecc-stock">×${s.stock}</span><span class="ecc-price">${s.price.toLocaleString('en-US')}</span></button>`;
    }).join('');
    renderBuy();
  }
  function renderBuy() {
    const s = shopSel != null ? shop[shopSel] : null;
    if (!s || s.stock <= 0) { buyEl.innerHTML = '<p class="ecc-hint">Pick a slot to see its price. Stock is limited: 5 of each, 10 of scrap.</p>'; return; }
    const save = SAVING[s.id];
    buyEl.innerHTML = `<p class="ecc-buy-title">${name(s.id)}</p>
      <p class="ecc-buy-meta">${s.price.toLocaleString('en-US')} coins · ${s.stock} in stock · goes to your ${BAGS.find(([k]) => k === cat(s.id))[1]} bag</p>
      <button class="ecc-btn" type="button" data-buy-btn ${bank.money < s.price ? 'disabled' : ''}>Buy for ${s.price.toLocaleString('en-US')}</button>
      ${save ? `<p class="ecc-buy-save">Or craft it: ${save[0]}. That’s 250 coins if you buy the core: <b>${save[1]}% cheaper</b>.</p>` : ''}`;
  }
  function renderMoney() { $('[data-money]').textContent = bank.money.toLocaleString('en-US'); renderBuy(); }
  function renderGoal() {
    const done = craftedRotor;
    $('[data-goal]').innerHTML = done
      ? '<b>Main Rotor crafted.</b> It counts as a helicopter part in the bank. Try the iron shirt next: Clothe Core, Shirt Core, Stone, Stone.'
      : `Needs ${GOAL.map(([id, n]) => { const have = count(id) + row.reduce((a, s) => a + (s && s.id === id ? s.n : 0), 0); return `${have >= n ? '✔' : '○'} ${n} ${name(id)}`; }).join(' · ')}. Short of scrap? It’s 200 at the merchant; loot a rabbit if you can’t afford 10.`;
  }
  const renderAll = () => { renderBag(); renderRow(); renderShop(); renderMoney(); renderGoal(); };

  const clearPreview = () => { preview = null; };
  const returnRow = () => {
    row.forEach((s, i) => { if (s) { add(s.id, s.n); row[i] = null; } });
    clearPreview();
  };
  const takeFromSelected = (k) => {
    const s = selected && bags[selected.bag][selected.i];
    if (!s) return null;
    const n = Math.min(k, s.n);
    s.n -= n;
    const id = s.id;
    if (s.n <= 0) { bags[selected.bag][selected.i] = null; selected = null; }
    return { id, n };
  };

  const onClick = (e) => {
    const t = e.target.closest('button');
    if (!t || !el.contains(t)) return;
    if (t.dataset.tab) { tab = t.dataset.tab; selected = null; renderBag(); return; }
    if (t.dataset.slot != null) {
      const i = +t.dataset.slot;
      selected = selected && selected.bag === tab && selected.i === i ? null : { bag: tab, i };
      app.sound.play('tick', { pitch: 1600 });
      renderBag();
      return;
    }
    if (t.dataset.row != null) {
      const i = +t.dataset.row;
      const cur = row[i];
      if (!selected) { if (cur) say('Pick an item in a bag first. Right-click a crafting slot to take one back.'); else say('Pick an item in a bag first, then click this slot.'); return; }
      const selId = bags[selected.bag][selected.i]?.id;
      if (!selId) return;
      if (cur && cur.id !== selId) { add(cur.id, cur.n); row[i] = null; }
      const got = takeFromSelected(e.shiftKey ? 5 : 1);
      if (!got) return;
      row[i] = row[i] ? { id: got.id, n: row[i].n + got.n } : got;
      clearPreview();
      app.sound.play('tick', { pitch: 2100 });
      renderBag(); renderRow(); renderGoal();
      return;
    }
    if ('check' in t.dataset) {
      if (!row.some(Boolean)) { say('The crafting row is empty.'); return; }
      const match = RECIPES.find(([ing]) => ing.every(([id, n], i) => row[i] && row[i].id === id && row[i].n === n));
      if (match) {
        preview = match[1];
        app.sound.play('pop', { pitch: 760 });
        say(`That matches a recipe: <b>${name(preview)}</b>. Press Craft.`);
      } else {
        returnRow();
        app.sound.play('buzz');
        say('No recipe matches that order and those amounts. <b>Ingredients returned</b> to your bags.', true);
        renderBag(); renderGoal();
      }
      renderRow();
      return;
    }
    if ('craft' in t.dataset) {
      if (!preview) return;
      if (!roomFor(preview)) { say(`No room for ${name(preview)} in your ${BAGS.find(([k]) => k === cat(preview))[1]} bag.`, true); return; }
      const out = preview;
      row.fill(null);
      clearPreview();
      add(out, 1);
      tab = cat(out);
      app.sound.play('ding');
      const part = ['main-rotor', 'tail-rotor', 'right-door'].includes(out);
      if (part) { bank.find(out); app.stage?.signal('burst'); }
      if (out === 'main-rotor') craftedRotor = true;
      say(`<b>${name(out)}</b> crafted. It went to your ${BAGS.find(([k]) => k === tab)[1]} bag${part ? ', and it counts as a helicopter part' : ''}.`);
      renderAll();
      return;
    }
    if ('clear' in t.dataset) { returnRow(); renderBag(); renderRow(); renderGoal(); say('Row cleared. Everything went back to your bags.'); return; }
    if (t.dataset.shopSlot != null) { shopSel = +t.dataset.shopSlot; app.sound.play('tick', { pitch: 1400 }); renderShop(); return; }
    if ('buyBtn' in t.dataset) {
      const s = shop[shopSel];
      if (!s || s.stock <= 0) return;
      if (!roomFor(s.id)) { say('No room in that bag.', true); return; }
      if (!bank.spend(s.price, 'shop')) { app.sound.play('buzz'); say(`Not enough money: ${name(s.id)} costs ${s.price.toLocaleString('en-US')}.`, true); return; }
      add(s.id, 1);
      s.stock -= 1;
      tab = cat(s.id);
      app.sound.play('coin');
      say(`Bought <b>${name(s.id)}</b> for ${s.price.toLocaleString('en-US')}. ${s.stock > 0 ? `${s.stock} left in stock.` : 'That slot is sold out.'}`);
      if (s.stock <= 0) shopSel = null;
      renderAll();
      return;
    }
    if ('loot' in t.dataset) {
      const drops = rollDrops();
      bank.add(800, 'demo');
      drops.forEach((d) => { if (count(d) < stackOf(d) || d === 'meat') add(d, 1); if (d !== 'meat') bank.find(d); });
      app.sound.play('coin');
      say(`Rabbit looted: <b>+800</b> (4 loot points × 200). Drops: ${drops.map(name).join(', ')}.`);
      renderAll();
    }
  };
  const onContext = (e) => {
    const t = e.target.closest('[data-row]');
    if (!t) return;
    e.preventDefault();
    const i = +t.dataset.row;
    const s = row[i];
    if (!s) return;
    add(s.id, 1);
    s.n -= 1;
    if (s.n <= 0) row[i] = null;
    clearPreview();
    renderBag(); renderRow(); renderGoal();
  };
  const onKey = (e) => {
    const t = e.target.closest('[data-row]');
    if (t && (e.key === 'Backspace' || e.key === 'Delete')) { e.preventDefault(); onContext({ target: t, preventDefault() {} }); }
  };
  el.addEventListener('click', onClick);
  el.addEventListener('contextmenu', onContext);
  el.addEventListener('keydown', onKey);
  const offBank = bank.subscribe(() => renderMoney());
  renderAll();

  return () => {
    el.removeEventListener('click', onClick);
    el.removeEventListener('contextmenu', onContext);
    el.removeEventListener('keydown', onKey);
    offBank();
    el.innerHTML = '';
  };
}
