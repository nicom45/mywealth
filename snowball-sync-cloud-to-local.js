/* Snowball V5: controlled, valuation-only cloud -> local sync.
   No other datasets are touched. Local-only changes are preserved unless the user approves a conflict. */
(() => {
 'use strict';
 const $=id=>document.getElementById(id),KEY='snowball_supabase_config_v1';
 const root=document.querySelector('#data .wrap');if(!root||$('sb-pull-valuations'))return;
 const panel=document.createElement('section');panel.id='sb-pull-valuations';
 panel.style.cssText='background:#101010;border:1px solid #6b5029;border-radius:16px;padding:16px;margin:16px 0;color:#f3ebdc';
 panel.innerHTML=`<h3>☁️ Récupérer les valorisations Cloud</h3><p style="font-size:12px;color:#afa396">Compare les valorisations Supabase avec celles de cet appareil. Aucun changement avant ta confirmation. Les transactions, investissements et règles ne sont pas touchés.</p><button id="sb-pull-preview" type="button" class="btn secondary wide">Comparer les valorisations</button><div id="sb-pull-summary" style="font-size:12px;line-height:1.6;margin:12px 0"></div><button id="sb-pull-apply" type="button" class="btn primary wide" disabled>Appliquer les changements sélectionnés</button><p id="sb-pull-status" style="font-size:12px;color:#eac27b;white-space:pre-wrap"></p>`;
 root.appendChild(panel);
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const key=x=>`${x.compte}|${x.date}`;
 const round=n=>Math.round((Number(n)||0)*100)/100;
 let pending=[],busy=false;
 async function connect(){
  const cfg=JSON.parse(localStorage.getItem(KEY)||'null');
  if(!cfg?.url||!cfg?.key||!window.supabase?.createClient)throw Error('Configure Snowball Cloud et connecte-toi.');
  const api=window.supabase.createClient(cfg.url,cfg.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
  const {data,error}=await api.auth.getUser();if(error||!data.user)throw Error('Session Supabase absente. Connecte-toi dans Snowball Cloud.');
  return api;
 }
 async function readCloud(api){
  const all=[];
  for(let offset=0;;offset+=500){
   const {data,error}=await api.from('valuations').select('account_name,valuation_date,balance').order('id',{ascending:true}).range(offset,offset+499);
   if(error)throw Error(error.message);
   all.push(...data);if(data.length<500)break;
  }
  return all.map(x=>({compte:x.account_name,date:x.valuation_date,solde:round(x.balance)}));
 }
 $('sb-pull-preview').onclick=async()=>{
  if(busy)return;busy=true;$('sb-pull-apply').disabled=true;pending=[];
  try{
   const api=await connect(),cloud=await readCloud(api),local=new Map((db.photos||[]).map(x=>[key(x),x]));
   pending=cloud.filter(x=>!local.has(key(x))||round(local.get(key(x)).solde)!==x.solde).map(x=>({cloud:x,local:local.get(key(x))||null}));
   const missing=pending.filter(x=>!x.local).length,conflicts=pending.length-missing;
   $('sb-pull-summary').innerHTML=`<b>${cloud.length} valorisations Cloud</b><br>${missing} absentes de cet appareil<br>${conflicts} montants différents pour une même date et un même compte<br>${pending.length?'<label style="display:block;margin-top:10px"><input id="sb-pull-conflicts" type="checkbox"> Autoriser aussi le remplacement des montants locaux différents (après vérification)</label>':''}<div style="margin-top:9px">${pending.slice(0,15).map(x=>`<div style="padding:7px 0;border-bottom:1px solid #3b3020">${esc(x.cloud.compte)} · ${esc(x.cloud.date)}<br>Local : ${x.local?round(x.local.solde)+' €':'absent'} → Cloud : ${x.cloud.solde} €</div>`).join('')}</div>${pending.length>15?'<p>15 premiers écarts affichés.</p>':''}`;
   $('sb-pull-apply').disabled=pending.length===0;
   $('sb-pull-status').textContent='Comparaison terminée. Aucune donnée modifiée.';
  }catch(e){$('sb-pull-status').textContent='Comparaison impossible : '+e.message}
  finally{busy=false}
 };
 $('sb-pull-apply').onclick=()=>{
  if(busy||!pending.length)return;
  const allowConflicts=$('sb-pull-conflicts')?.checked||false;
  const selected=pending.filter(x=>!x.local||allowConflicts);
  if(!selected.length)return alert('Aucune valorisation sélectionnée.');
  if(!confirm(`Importer ${selected.length} valorisation(s) depuis Supabase sur cet appareil ?`))return;
  const backup=JSON.stringify(db.photos||[]);
  try{
   db.photos=db.photos||[];
   for(const {cloud} of selected){const i=db.photos.findIndex(x=>key(x)===key(cloud));if(i>=0)db.photos[i]={...db.photos[i],...cloud};else db.photos.push({...cloud})}
   save();render();
   $('sb-pull-status').textContent=`${selected.length} valorisation(s) récupérée(s). Les autres données locales sont intactes.`;
   pending=[];$('sb-pull-apply').disabled=true;
  }catch(e){db.photos=JSON.parse(backup);$('sb-pull-status').textContent='Import annulé : '+e.message}
 };
})();
