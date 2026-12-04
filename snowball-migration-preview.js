/* Snowball V5: migration preview only. No network requests, no writes. */
(() => {
  'use strict';
  const mount = document.querySelector('#data .wrap');
  if (!mount || document.getElementById('sb-migration-preview')) return;
  const panel = document.createElement('section');
  panel.id = 'sb-migration-preview';
  panel.style.cssText = 'background:#101010;border:1px solid #4b3920;border-radius:17px;padding:16px;margin:16px 0;color:#f3ebdc';
  panel.innerHTML = `
    <h3 style="margin:0 0 8px">☁️ Préparer la migration V5</h3>
    <p style="font-size:12px;color:#ada18f">Contrôle local avant transfert vers Supabase. Aucune donnée n'est envoyée.</p>
    <button id="sb-preview-button" type="button" style="width:100%;padding:13px;border:0;border-radius:12px;background:#eac27b;color:#17120b;font-weight:800">Analyser les données à migrer</button>
    <div id="sb-preview-results" style="font-size:13px;margin-top:12px;line-height:1.7"></div>`;
  mount.appendChild(panel);
  const $ = id => document.getElementById(id);
  const parse = key => { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; } };
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  $('sb-preview-button').onclick = () => {
    const main = parse('mw_db_v3');
    const latent = parse('snowball_plus_values_latentes_v1') || {};
    const exclusions = parse('snowball_exclusions_v1') || [];
    if (!main || !Array.isArray(main.transactions) || !Array.isArray(main.photos)) {
      $('sb-preview-results').textContent = 'Base locale introuvable ou incomplète. Ne lance pas la migration.';
      return;
    }
    const groups = {
      transactions: main.transactions,
      valuations: main.photos,
      investment_flows: main.investments || [],
      categories: main.categories || [],
      mapping_rules: main.mapping || [],
      unrealized_gains: Object.entries(latent),
      accounts: [...new Set([...(main.photos || []).map(x => x.compte),...(main.investments || []).map(x => x.compte)].filter(Boolean))]
    };
    const dates = groups.transactions.map(x => x.date).filter(Boolean).sort();
    const duplicateKey = x => `${x.date}|${String(x.libelle||'').trim().toUpperCase()}|${Number(x.montant).toFixed(2)}`;
    const duplicates = groups.transactions.length - new Set(groups.transactions.map(duplicateKey)).size;
    const missing = groups.transactions.filter(x => !x.date || !x.libelle || !Number.isFinite(Number(x.montant))).length;
    const excluded = groups.transactions.filter(x => x.excluded).length;
    const rows = Object.entries(groups).map(([name,items]) => `<tr><td style="padding:5px 10px 5px 0">${esc(name)}</td><td style="text-align:right">${items.length}</td></tr>`).join('');
    $('sb-preview-results').innerHTML = `
      <b>Inventaire local à migrer</b>
      <table style="width:100%;margin:8px 0;border-collapse:collapse">${rows}</table>
      <div>Opérations avec date, libellé ou montant invalide : <b>${missing}</b></div>
      <div>Clés de transactions potentiellement en doublon : <b>${duplicates}</b></div>
      <div>Opérations marquées exclues dans les transactions : <b>${excluded}</b></div>
      <div>Références d'exclusion stockées séparément : <b>${Array.isArray(exclusions)?exclusions.length:0}</b></div>
      <div>Période des transactions : <b>${esc(dates[0]||'—')} → ${esc(dates.at(-1)||'—')}</b></div>
      <p style="color:#eac27b;font-size:12px">Lecture locale uniquement : aucune connexion ni écriture Supabase. Les données du téléphone restent inchangées.</p>`;
  };
})();
