// Mirrors live player stats into the HTML side panel.
const $ = (id) => document.getElementById(id);
let last = '';

export function updatePanel({ hp, maxHp, ammo, maxAmmo, zone }) {
  const key = `${hp}|${ammo}|${zone}`;
  if (key === last) return;
  last = key;
  if (!$('stat-hp')) return;
  $('stat-hp').textContent = `${hp} / ${maxHp}`;
  $('bar-hp').style.width = `${(hp / maxHp) * 100}%`;
  $('stat-ammo').textContent = `${ammo} / ${maxAmmo}`;
  $('bar-ammo').style.width = `${(ammo / maxAmmo) * 100}%`;
  $('stat-zone').textContent = zone;
}
