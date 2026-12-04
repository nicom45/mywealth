/* Snowball - export of the current, locally edited transaction ledger. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const norm = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toUpperCase();
  const key = x => `${x.date}|${norm(x.libelle)}|${(Number(x.montant) || 0).toFixed(2)}`;
  const getExcluded = () => {
    try { return new Set(JSON.parse(localStorage.getItem('snowball_exclusions_v1') || '[]')); }
    catch { return new Set(); }
  };
  const quote = value => `"${String(value ?? '').replace(/"/g, '""')}"`;
  const decimal = value => (Number(value) || 0).toFixed(2).replace('.', ',');
  const categoryOf = x => (db.categories || []).find(c => norm(c.sous) === norm(x.sous)) || {};
  const dataPage = document.querySelector('#data .wrap');
  if (!dataPage || $('sb-export-panel')) return;

  const panel = document.createElement('section');
  panel.id = 'sb-export-panel';
  panel.style.cssText = 'background:#101010;border:1px solid #3c3020;border-radius:17px;padding:15px;margin:16px 0;color:#f3ebdf';
  panel.innerHTML = `
    <h3 style="margin:0 0 8px">Exporter les opérations</h3>
    <p style="font-size:12px;color:#ada397">Export des données Snowball après corrections de dates et catégories, avec indication des opérations exclues.</p>
    <label for="sb-export-period" style="font-size:12px">Période</label>
    <select id="sb-export-period" style="width:100%;padding:12px;margin:7px 0 12px;background:#17130e;color:#f3ebdf;border:1px solid #51402a;border-radius:11px"></select>
    <label style="display:flex;gap:9px;align-items:center;font-size:12px;margin-bottom:12px"><input id="sb-export-excluded" type="checkbox" checked style="accent-color:#eac27b"> Inclure les opérations exclues (pour contrôle)</label>
    <button id="sb-export-download" type="button" style="width:100%;padding:13px;border:0;border-radius:12px;background:#eac27b;color:#17130e;font-weight:800">Exporter en CSV</button>
    <p id="sb-export-status" style="font-size:12px;color:#ada397"></p>`;
  dataPage.appendChild(panel);

  function refreshPeriods() {
    const select = $('sb-export-period');
    const current = select.value;
    const months = [...new Set((db.transactions || []).map(x => String(x.date || '').slice(0,7)).filter(x => /^\d{4}-\d{2}$/.test(x)))].sort().reverse();
    select.innerHTML = '<option value="all">Tout l’historique</option>' + months.map(m => {
      const label = new Date(`${m}-15T12:00:00`).toLocaleDateString('fr-FR',{month:'long',year:'numeric'});
      return `<option value="${m}">${label}</option>`;
    }).join('');
    if (months.includes(current)) select.value = current;
    else if (months.includes('2026-11')) select.value = '2026-11';
    else if (months.length) select.value = months[0];
  }
  function exportData() {
    const period = $('sb-export-period').value;
    const includeExcluded = $('sb-export-excluded').checked;
    const exclusions = getExcluded();
    const selected = (db.transactions || []).filter(x =>
      (period === 'all' || String(x.date || '').startsWith(period)) &&
      (includeExcluded || !(x.excluded || exclusions.has(key(x))))
    ).sort((a,b) => String(a.date).localeCompare(String(b.date)));
    const headers = ['Date Snowball','Libellé','Montant signé (€)','Sous-catégorie','Catégorie','Nature du flux','Bucket 50/30/20','Exclue de l’analyse','Source'];
    const rows = selected.map(x => {
      const c = categoryOf(x);
      const excluded = Boolean(x.excluded || exclusions.has(key(x)));
      return [x.date, x.libelle, decimal(x.montant), x.sous || 'Non catégorisé', c.categorie || '', c.nature || '', c.bucket || '', excluded ? 'Oui' : 'Non', x.source || ''];
    });
    const csv = '\uFEFF' + [headers,...rows].map(row => row.map(quote).join(';')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8;'}));
    const a = document.createElement('a');
    a.href = url;
    a.download = `Snowball_transactions_${period === 'all' ? 'historique' : period}.csv`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 15000);
    $('sb-export-status').textContent = `${selected.length} opérations exportées. Le fichier contient les dates et catégories actuellement enregistrées dans Snowball.`;
  }
  $('sb-export-download').addEventListener('click', exportData);
  const refresh = window.render;
  if(typeof refresh === 'function') window.render = function(...args) { refresh.apply(this,args); refreshPeriods(); };
  refreshPeriods();
})();
