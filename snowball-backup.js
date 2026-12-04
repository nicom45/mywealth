/* Snowball V5: complete local backup, no network transfer. */
(() => {
  'use strict';
  const mount = document.querySelector('#data .wrap');
  if (!mount || document.getElementById('sb-backup-panel')) return;
  const panel = document.createElement('section');
  panel.id = 'sb-backup-panel';
  panel.style.cssText = 'background:#101010;color:#f3ebdc;border:1px solid #4b3920;border-radius:17px;padding:16px;margin:16px 0';
  panel.innerHTML = '<h3 style="margin:0 0 8px">Sauvegarde complète Snowball</h3><p style="font-size:12px;color:#ada18f">Télécharge une copie privée de toutes les données Snowball stockées sur cet appareil, avant la migration cloud.</p><button id="sb-backup-download" type="button" style="width:100%;padding:13px;border:0;border-radius:12px;background:#eac27b;color:#17120b;font-weight:800">Exporter une sauvegarde privée</button><p id="sb-backup-status" style="font-size:12px;color:#d9b977"></p>';
  mount.appendChild(panel);
  document.getElementById('sb-backup-download').onclick = () => {
    try {
      const keys = [
        'mw_db_v3',
        'snowball_plus_values_latentes_v1',
        'snowball_exclusions_v1'
      ];
      const payload = {
        format: 'snowball-local-backup', version: 1,
        exportedAt: new Date().toISOString(),
        origin: location.origin,
        storage: {}
      };
      for (const key of keys) {
        const raw = localStorage.getItem(key);
        if (raw !== null) payload.storage[key] = JSON.parse(raw);
      }
      if (!payload.storage.mw_db_v3) throw new Error('Base financière locale introuvable sur cet appareil.');
      const data = payload.storage.mw_db_v3;
      if (!Array.isArray(data.transactions) || !Array.isArray(data.photos)) throw new Error('Structure des données locales non reconnue.');
      const json = JSON.stringify(payload, null, 2);
      const blob = new Blob([json], {type:'application/json'});
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'Snowball_sauvegarde_complete_' + new Date().toISOString().slice(0,10) + '.json';
      document.body.appendChild(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 15000);
      document.getElementById('sb-backup-status').textContent =
        `Sauvegarde préparée : ${data.transactions.length} transactions, ${data.photos.length} valorisations, ${(data.investments||[]).length} mouvements, ${(data.categories||[]).length} catégories et ${(data.mapping||[]).length} règles.`;
    } catch (err) {
      document.getElementById('sb-backup-status').textContent = 'Sauvegarde impossible : ' + err.message;
    }
  };
})();
