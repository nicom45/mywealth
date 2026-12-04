/* Snowball V5: Supabase read-only comparison. No writes and no replacement of local data. */
(() => {
  'use strict';
  const mount = document.querySelector('#data .wrap');
  if (!mount || document.getElementById('sb-cloud-readonly')) return;
  const box = document.createElement('section');
  box.id = 'sb-cloud-readonly';
  box.style.cssText = 'background:#101010;border:1px solid #4b3920;border-radius:17px;padding:16px;margin:16px 0;color:#f3ebdc';
  box.innerHTML = `<h3>☁️ Snowball Cloud · contrôle PC</h3>
  <p style="font-size:12px;color:#ada18f">Lecture seule : comparaison entre Supabase et la base locale de cet appareil. Aucun écrasement ni synchronisation.</p>
  <button id="sb-cloud-compare" type="button" style="width:100%;padding:13px;border:0;border-radius:12px;background:#eac27b;color:#17120b;font-weight:800">Comparer les données cloud</button>
  <div id="sb-cloud-compare-results" style="font-size:12px;line-height:1.7;margin-top:12px;white-space:pre-wrap"></div>`;
  mount.appendChild(box);
  const $ = id => document.getElementById(id);
  const parse = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
  const euro = n => new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR'}).format(n);
  const total = (rows,field) => rows.reduce((s,x)=>s+(Number(x[field])||0),0);
  const tables = ['accounts','categories','mapping_rules','transactions','valuations','investment_flows','unrealized_gains'];
  async function readAll(api,table) {
    const rows=[];
    for(let offset=0;;offset+=500) {
      const {data,error}=await api.from(table).select('*').range(offset,offset+499);
      if(error)throw new Error(`${table}: ${error.message || 'Erreur de lecture'}`);
      rows.push(...data);
      if(data.length<500)break;
    }
    return rows;
  }
  $('sb-cloud-compare').onclick=async()=>{
    const out=$('sb-cloud-compare-results');out.textContent='Lecture du cloud en cours…';
    try {
      const cfg=parse('snowball_supabase_config_v1');
      if(!cfg?.url||!cfg?.key||!window.supabase?.createClient)throw new Error('Configure Snowball Cloud sur cet appareil et connecte-toi.');
      const api=window.supabase.createClient(cfg.url,cfg.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
      const {data:{user},error:authError}=await api.auth.getUser();
      if(authError||!user)throw new Error('Session absente. Connecte-toi dans Snowball Cloud.');
      const cloud={};
      for(const table of tables)cloud[table]=await readAll(api,table);
      const local=parse('mw_db_v3');
      const localCounts=local?{
        accounts:new Set([...(local.photos||[]).map(x=>x.compte),...(local.investments||[]).map(x=>x.compte)].filter(Boolean)).size,
        categories:(local.categories||[]).length,
        mapping_rules:(local.mapping||[]).length,
        transactions:(local.transactions||[]).length,
        valuations:(local.photos||[]).length,
        investment_flows:(local.investments||[]).length,
        unrealized_gains:Object.keys(parse('snowball_plus_values_latentes_v1')||{}).length
      }:null;
      const lines=['Lecture Supabase réussie pour le compte authentifié.',''];
      for(const table of tables)lines.push(`${table}: cloud ${cloud[table].length}`+(localCounts?` | local ${localCounts[table]} ${cloud[table].length===localCounts[table]?'✓':'⚠'}`:''));
      lines.push('');
      lines.push(`Somme des transactions cloud (montants signés): ${euro(total(cloud.transactions,'amount'))}`);
      lines.push(`Somme des valorisations cloud (toutes dates): ${euro(total(cloud.valuations,'balance'))}`);
      lines.push(`Somme des flux d’investissement cloud (signés): ${euro(total(cloud.investment_flows,'amount'))}`);
      if(local){
        lines.push(`Somme des transactions locales: ${euro(total(local.transactions||[],'montant'))}`);
        lines.push(`Somme des valorisations locales: ${euro(total(local.photos||[],'solde'))}`);
        lines.push(`Somme des flux locaux: ${euro(total(local.investments||[],'montant'))}`);
      }else{
        lines.push('Aucune base locale sur cet appareil : normal sur le PC avant synchronisation.');
      }
      lines.push('');lines.push('LECTURE SEULE : aucune donnée locale modifiée.');
      out.textContent=lines.join('\n');
    }catch(e){out.textContent='Contrôle impossible : '+e.message;}
  };
})();
