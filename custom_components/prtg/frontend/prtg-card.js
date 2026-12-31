// PRTG cards, bundled with the integration
const WORDS = {
 "de": {
  "Down": "Fehler",
  "Acknowledged": "Quittiert",
  "Warning": "Warnung",
  "Unusual": "Ungewöhnlich",
  "Paused": "Pausiert",
  "OK": "OK",
  "Unknown": "Unbekannt",
  "Available": "Verfügbar",
  "Customers": "Kunden",
  "sensors": "Sensoren",
  "customers": "Kunden",
  "No errors": "Keine Fehler",
  "more in": "weitere in",
  "No PRTG entities found": "Keine PRTG-Entitäten gefunden",
  "Sensors": "Sensoren",
  "Customers with alerts": "Kunden mit Meldungen",
  "Needs attention": "Handlungsbedarf",
  "All good": "Alles in Ordnung",
  "No alerts": "Keine Meldungen",
  "more": "weitere",
  "Show less ▴": "Weniger anzeigen ▴"
 },
 "fr": {
  "Down": "En échec",
  "Acknowledged": "Acquitté",
  "Warning": "Avertissement",
  "Unusual": "Inhabituel",
  "Paused": "En pause",
  "OK": "OK",
  "Unknown": "Inconnu",
  "Available": "Disponible",
  "Customers": "Clients",
  "sensors": "capteurs",
  "customers": "clients",
  "No errors": "Aucune erreur",
  "more in": "de plus dans",
  "No PRTG entities found": "Aucune entité PRTG trouvée",
  "Sensors": "Capteurs",
  "Customers with alerts": "Clients avec alertes",
  "Needs attention": "À surveiller",
  "All good": "Tout va bien",
  "No alerts": "Aucune alerte",
  "more": "de plus",
  "Show less ▴": "Réduire ▴"
 },
 "es": {
  "Down": "Caído",
  "Acknowledged": "Reconocido",
  "Warning": "Advertencia",
  "Unusual": "Inusual",
  "Paused": "En pausa",
  "OK": "OK",
  "Unknown": "Desconocido",
  "Available": "Disponible",
  "Customers": "Clientes",
  "sensors": "sensores",
  "customers": "clientes",
  "No errors": "Sin errores",
  "more in": "más en",
  "No PRTG entities found": "No se encontraron entidades PRTG",
  "Sensors": "Sensores",
  "Customers with alerts": "Clientes con alertas",
  "Needs attention": "Requiere atención",
  "All good": "Todo en orden",
  "No alerts": "Sin alertas",
  "more": "más",
  "Show less ▴": "Mostrar menos ▴"
 }
};

function renderPrtg(states, MAX, lang) {

const C = {down:'#e5323e', down_partial:'#e5323e', down_ack:'#e7757d', warning:'#e8b317',
  unusual:'#e67e22', paused:'#3d85e0', up:'#43a047', unknown:'#8a8f98'};
const NL = {down:'Fout', down_partial:'Fout', down_ack:'Bevestigd', warning:'Waarschuwing', unusual:'Ongebruikelijk', paused:'Gepauzeerd', up:'OK', unknown:'Onbekend'};
const EN = {down:'Down', down_partial:'Down', down_ack:'Acknowledged', warning:'Warning', unusual:'Unusual', paused:'Paused', up:'OK', unknown:'Unknown'};
const tr = (d, e) => lang === 'nl' ? d : (WORDS[lang]?.[e] ?? e);
const L = lang === 'nl' ? NL : Object.fromEntries(Object.entries(EN).map(([k, v]) => [k, WORDS[lang]?.[v] ?? v]));
const I = {down:'M6 6l6 6M12 6l-6 6', down_ack:'M6 6l6 6M12 6l-6 6', warning:'M9 4.8v5M9 13v.2',
  unusual:'M4.5 10c1.5-4 3-4 4.5-1s3 3 4.5-1', paused:'M7 5.5v7M11 5.5v7', up:'M5 9.5l3 3 5-6',
  unknown:'M6.8 7a2.2 2.2 0 1 1 3 2c-.6.3-.8.7-.8 1.400M9 13v.2'};
const dot = k => `<svg width="18" height="18" viewBox="0 0 18 18" style="display:block;flex:none;"><circle cx="9" cy="9" r="9" fill="${C[k]}"/><path d="${I[k]}" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const KEYS = ['down','down_ack','warning','unusual','paused','up','unknown'];
const esc = s => String(s ?? '').replace(/<[^>]*>/g,'').replace(/[&<>"']/g,
  c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const map = {};
for (const [id, s] of Object.entries(states)) {
  const a = s.attributes;
  if (!id.startsWith('sensor.') || !a.prtg_type) continue;
  const p = map[a.probe] ??= {name:a.probe, n:{}, id:{}, problems:[], status:'unknown'};
  if (a.prtg_type === 'status') { p.status = s.state; p.problems = a.problemen || []; p.sid = id; }
  else { p.n[a.prtg_type] = Number(s.state) || 0; p.id[a.prtg_type] = id; }
}
const total = map['PRTG Totaal'];
if (!total) return (tr('Geen PRTG-entiteiten gevonden', 'No PRTG entities found'));
delete map['PRTG Totaal'];
const more = id => id ? `onclick="this.dispatchEvent(new CustomEvent('hass-more-info',{bubbles:true,composed:true,detail:{entityId:'${esc(id)}'}}))" style="cursor:pointer;"` : '';
const n = total.n, all = n.total || 0, active = all - (n.paused || 0);
const avail = active > 0 ? Math.floor(1000 * n.up / active) / 10 : 0;
const klanten = Object.values(map);
const bad = klanten.filter(p => ['down','down_partial','unknown','warning','unusual','down_ack'].includes(p.status)).length;
const ring = (label, value, pct, col, id, icoon, text) => {
  const deg = value === 0 ? 0 : Math.max(pct * 3.6, 8);
  return `<div ${more(id)}><div style="width:66px;height:66px;margin:auto;border-radius:50%;background:conic-gradient(${col} ${deg}deg,rgba(130,150,170,.22) 0);display:flex;align-items:center;justify-content:center;">
    <div style="position:relative;width:54px;height:54px;border-radius:50%;background:var(--card-background-color);display:flex;align-items:center;justify-content:center;">
    <svg width="44" height="44" viewBox="3 3 12 12" style="position:absolute;top:5px;left:5px;opacity:${value === 0 ? .16 : .34};"><path d="${I[icoon]}" fill="none" stroke="${col}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>
    <span style="position:relative;font-size:${text ? 15 : 20}px;font-weight:900;">${text || value}</span></div></div>
    <div style="margin-top:4px;font-size:11px;font-weight:600;white-space:nowrap;">${label}</div></div>`;
};
const r = k => ring(L[k], n[k] || 0, all ? 100 * (n[k] || 0) / all : 0, k === 'unknown' ? '#c3c8d0' : C[k], total.id[k], k);
const worst = n.down > 0 ? C.down : n.warning > 0 ? C.warning : C.up;
// all sensors that are down, grouped by customer
const fouten = states['sensor.prtg_totaal_down']?.attributes.problemen || [];
const perKlant = {};
for (const m of fouten) (perKlant[m.klant] ??= []).push(m);
const lijst = Object.keys(perKlant).sort((a,b) => a.localeCompare(b)).map(k =>
  `<div style="break-inside:avoid;margin-bottom:12px;border:1px solid var(--divider-color);border-left:3px solid ${C.down};border-radius:10px;padding:7px 10px;">
    <div style="display:flex;justify-content:space-between;font-weight:700;font-size:17px;padding-bottom:4px;margin-bottom:3px;border-bottom:1px solid var(--divider-color);"><span>${esc(k)}</span><span style="color:${C.down};">${perKlant[k].length}</span></div>
    ${perKlant[k].sort((a,b) => a.device.localeCompare(b.device) || a.sensor.localeCompare(b.sensor)).map(m =>
      `<div style="margin-top:5px;min-width:0;"><div style="font-size:12px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(m.device)} · ${esc(m.sensor)}</div>
       <div style="font-size:11px;opacity:.65;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(m.melding)}</div></div>`).join('')}
  </div>`).join('');
const meer = (n.down || 0) - fouten.length;
return `<div style="pointer-events:auto;text-align:center;white-space:normal;line-height:1.3;background:var(--card-background-color);border:1px solid var(--divider-color);border-top:4px solid ${worst};border-radius:16px;padding:10px;">
  <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px;"><ha-icon icon="mdi:gauge"></ha-icon><b style="font-size:14px;">PRTG</b><span style="margin-left:auto;font-size:11px;opacity:.6;">${all} ${tr('sensoren', 'sensors')} · ${klanten.length} ${tr('klanten', 'customers')}</span></div>
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(84px,1fr));gap:10px 4px;">
    ${ring(tr('Beschikbaar', 'Available'), avail, avail, C.up, total.id.up, 'up', avail + '%')}
    ${['down','warning','down_ack','unknown','paused','up'].map(r).join('')}
    ${ring(tr('Klanten', 'Customers'), bad, klanten.length ? 100 * bad / klanten.length : 0, bad ? C.warning : C.up, total.sid, 'warning')}
  </div>
  <style>@keyframes prtgschuif{0%,12%{transform:translateY(0)}88%,100%{transform:translateY(min(0px, calc(${MAX}px - 100%)))}}
  .prtglijst:hover{animation-play-state:paused!important}</style>
  <div style="margin-top:14px;max-height:${MAX}px;overflow:hidden;">
    <div class="prtglijst" style="text-align:left;columns:260px;column-gap:8px;animation:prtgschuif ${Math.max(20, fouten.length * 3)}s ease-in-out infinite alternate;">${lijst || `<div style="opacity:.7;">${tr('Geen fouten', 'No errors')}</div>`}</div>
  </div>
  ${meer > 0 ? `<div style="font-size:12px;opacity:.7;">+ ${meer} ${tr('meer in', 'more in')} PRTG</div>` : ''}</div>`;
}

class PrtgCard extends HTMLElement {
  static getStubConfig() { return { max_height: 510 }; }
  setConfig(config) {
    this._max = Number(config.max_height) || 510;
    this._html = null;
    if (!this.shadowRoot) this.attachShadow({ mode: "open" });
  }
  set hass(hass) {
    const html = renderPrtg(hass.states, this._max, (hass.locale?.language || "en").slice(0, 2));
    // only redraw on changes, otherwise the auto-scroll restarts
    if (html !== this._html) this.shadowRoot.innerHTML = this._html = html;
  }
  getCardSize() { return 8; }
}
customElements.define("prtg-card", PrtgCard);
window.customCards = window.customCards || [];
window.customCards.push({ type: "prtg-card", name: "PRTG overview", description: "PRTG totals and errors per customer" });

function renderDashboard(states, lang) {

const C = {down:'#e5323e', down_partial:'#e5323e', down_ack:'#e7757d', warning:'#e8b317',
  unusual:'#e67e22', paused:'#3d85e0', up:'#43a047', unknown:'#8a8f98'};
const t = (d, e) => lang === 'nl' ? d : (WORDS[lang]?.[e] ?? e);
const NL = {down:'Fout', down_partial:'Fout', down_ack:'Bevestigd', warning:'Waarschuwing', unusual:'Ongebruikelijk', paused:'Gepauzeerd', up:'OK', unknown:'Onbekend'};
const EN = {down:'Down', down_partial:'Down', down_ack:'Acknowledged', warning:'Warning', unusual:'Unusual', paused:'Paused', up:'OK', unknown:'Unknown'};
const tr = (d, e) => lang === 'nl' ? d : (WORDS[lang]?.[e] ?? e);
const L = lang === 'nl' ? NL : Object.fromEntries(Object.entries(EN).map(([k, v]) => [k, WORDS[lang]?.[v] ?? v]));
const I = {down:'M6 6l6 6M12 6l-6 6', down_ack:'M6 6l6 6M12 6l-6 6', warning:'M9 4.8v5M9 13v.2',
  unusual:'M4.5 10c1.5-4 3-4 4.5-1s3 3 4.5-1', paused:'M7 5.5v7M11 5.5v7', up:'M5 9.5l3 3 5-6',
  unknown:'M6.8 7a2.2 2.2 0 1 1 3 2c-.6.3-.8.7-.8 1.400M9 13v.2'};
const dot = k => `<svg width="18" height="18" viewBox="0 0 18 18" style="display:block;flex:none;"><circle cx="9" cy="9" r="9" fill="${C[k]}"/><path d="${I[k]}" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const KEYS = ['down','down_ack','warning','unusual','paused','up','unknown'];
const esc = s => String(s ?? '').replace(/<[^>]*>/g,'').replace(/[&<>"']/g,
  c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const map = {};
for (const [id, s] of Object.entries(states)) {
  const a = s.attributes;
  if (!id.startsWith('sensor.') || !a.prtg_type) continue;
  const p = map[a.probe] ??= {name:a.probe, n:{}, id:{}, problems:[], status:'unknown'};
  if (a.prtg_type === 'status') { p.status = s.state; p.problems = a.problemen || []; p.sid = id; }
  else { p.n[a.prtg_type] = Number(s.state) || 0; p.id[a.prtg_type] = id; }
}
const total = map['PRTG Totaal'];
if (!total) return t('Geen PRTG-entiteiten gevonden','No PRTG entities found');
delete map['PRTG Totaal'];
const more = id => id ? `onclick="this.dispatchEvent(new CustomEvent('hass-more-info',{bubbles:true,composed:true,detail:{entityId:'${esc(id)}'}}))" style="cursor:pointer;"` : '';
const BOX = 'background:rgba(255,255,255,.02);border:1px solid var(--divider-color);border-radius:10px;';
const CARD = col => `background:var(--card-background-color);border:1px solid var(--divider-color);border-top:4px solid ${col};border-radius:16px;padding:14px;min-width:0;`;
const ring = (label, value, pct, col, id, icoon) => {
  const deg = value === 0 ? 0 : Math.max(pct * 3.6, 6);
  return `<div ${more(id)}><div style="width:118px;height:118px;margin:auto;border-radius:50%;background:conic-gradient(${col} ${deg}deg,rgba(130,150,170,.22) 0);display:flex;align-items:center;justify-content:center;">
    <div style="position:relative;width:92px;height:92px;border-radius:50%;background:var(--card-background-color);display:flex;align-items:center;justify-content:center;">
    <svg width="76" height="76" viewBox="3 3 12 12" style="position:absolute;top:8px;left:8px;opacity:${value === 0 ? .16 : .34};"><path d="${I[icoon]}" fill="none" stroke="${col}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>
    <span style="position:relative;font-size:28px;font-weight:900;">${value}</span></div></div>
    <div style="margin-top:8px;font-weight:600;">${label}</div></div>`;
};
const n = total.n, all = n.total || 0, active = all - (n.paused || 0);
const avail = active > 0 ? Math.floor(1000 * n.up / active) / 10 : 0;
const share = k => all ? 100 * (n[k] || 0) / all : 0;
const klanten = Object.values(map);
const rank = p => ['down','down_partial','unknown','warning','unusual','down_ack'].indexOf(p.status);
const bad = klanten.filter(p => rank(p) >= 0)
  .sort((a,b) => rank(a) - rank(b) || (b.n.down||0) - (a.n.down||0) || a.name.localeCompare(b.name));
const good = klanten.filter(p => rank(p) < 0).sort((a,b) => a.name.localeCompare(b.name));
const info = (label, value, col) => `<div style="${BOX}padding:8px 10px;text-align:left;"><div style="font-size:12px;opacity:.7;">${label}</div><div style="font-weight:700;color:${col || 'inherit'};">${value}</div></div>`;
const pills = p => KEYS.filter(k => p.n[k] > 0).map(k =>
  `<span title="${L[k]}" style="display:inline-flex;align-items:center;gap:5px;border:2px solid ${C[k]};border-radius:20px;padding:2px 9px 2px 2px;line-height:18px;font-weight:700;font-size:13px;">
   ${dot(k)}${p.n[k]}</span>`).join('');
const head = p => `<div style="display:flex;justify-content:space-between;gap:8px;"><b style="font-size:15px;">${esc(p.name)}</b><span style="opacity:.6;font-size:12px;">${p.n.total || 0} ${t('sensoren','sensors')}</span></div>
  <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;">${pills(p)}</div>`;
const row = m => `<div style="${BOX}border-left:3px solid ${C[m.status]};padding:7px 10px;margin-top:8px;">
  <div title="${esc(m.device)} · ${esc(m.sensor)}" style="font-weight:600;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(m.device)} · ${esc(m.sensor)}</div>
  <div title="${esc(m.melding)}" style="font-size:12px;opacity:.7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(m.melding)}</div></div>`;
// remember which cards are expanded across redraws
window.prtgOpen ??= {};
const stop = 'onmousedown="event.stopPropagation()" onmouseup="event.stopPropagation()" ontouchstart="event.stopPropagation()" ontouchend="event.stopPropagation()"';
const extra = p => {
  const rest = p.problems.slice(3);
  if (!rest.length) return '';
  const open = !!window.prtgOpen[p.name], meer = `+ ${rest.length} ${t('meer','more')} ▾`;
  return `<div style="display:${open ? 'block' : 'none'};">${rest.map(row).join('')}</div>
    <div data-k="${esc(p.name)}" data-meer="${meer}" data-minder="${t('Minder tonen ▴','Show less ▴')}" ${stop}
      onclick="event.stopPropagation();const o=!window.prtgOpen[this.dataset.k];window.prtgOpen[this.dataset.k]=o;this.previousElementSibling.style.display=o?'block':'none';this.textContent=o?this.dataset.minder:this.dataset.meer;"
      style="cursor:pointer;font-size:12px;font-weight:600;text-align:center;padding:8px 0 0;opacity:.8;">${open ? t('Minder tonen ▴','Show less ▴') : meer}</div>`;
};
const badCard = p => `<div style="${CARD(C[p.status])}">${head(p)}${p.problems.slice(0,3).map(row).join('')}${extra(p)}</div>`;
const grid = (min, html) => `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(min(${min}px,100%),1fr));gap:10px;align-items:stretch;">${html}</div>`;
const title = t => `<div style="margin:18px 2px 8px;font-size:15px;">${t}</div>`;
const worst = n.down > 0 ? C.down : n.warning > 0 ? C.warning : C.up;

return `<div style="pointer-events:auto;text-align:left;white-space:normal;line-height:1.35;">
<div style="${CARD(worst)}">
  <div style="display:flex;align-items:center;gap:10px;"><ha-icon icon="mdi:gauge"></ha-icon><b style="font-size:17px;">PRTG Network Monitor</b></div>
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:12px;text-align:center;margin:16px 0;">
    ${ring(t('Beschikbaar','Available'), avail + '%', avail, C.up, total.id.up, 'up')}
    ${['down','warning','down_ack','unknown','paused','up'].map(k => ring(L[k], n[k] || 0, share(k), k === 'unknown' ? '#c3c8d0' : C[k], total.id[k], k)).join('')}
  </div>
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;">
    ${info(t('Sensoren','Sensors'), all)}
    ${info(t('Klanten','Customers'), klanten.length)}
    ${info(t('Klanten met meldingen','Customers with alerts'), bad.length, bad.length ? C.warning : C.up)}
  </div>
</div>
${title(t('Aandacht nodig','Needs attention'))}${bad.length ? grid(330, bad.map(badCard).join('')) : `<div style="${CARD(C.up)}">${t('Geen meldingen','No alerts')}</div>`}
${title(t('In orde','All good'))}${grid(230, good.map(p => `<div ${more(p.sid)}><div style="${CARD(C.up)}">${head(p)}</div></div>`).join(''))}
</div>`;
}

class PrtgDashboard extends HTMLElement {
  setConfig() {
    this._html = null;
    if (!this.shadowRoot) this.attachShadow({ mode: "open" });
  }
  set hass(hass) {
    const html = renderDashboard(hass.states, (hass.locale?.language || "en").slice(0, 2));
    if (html !== this._html) this.shadowRoot.innerHTML = this._html = html;
  }
  getCardSize() { return 20; }
  getGridOptions() { return { columns: "full" }; }
}
customElements.define("prtg-dashboard", PrtgDashboard);
window.customCards.push({ type: "prtg-dashboard", name: "PRTG dashboard", description: "Full PRTG dashboard with a card per customer" });
