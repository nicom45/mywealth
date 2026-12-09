/* Snowball V5: opt-in valuation-only sync. No other data types are written. */
(() => {
 'use strict';
 const $=id=>document.getElementById(id), CONFIG='snowball_supabase_config_v1';
 const box=document.querySelector('#data .wrap');if(!box||$('sb-valuation-sync'))return;
 const el=document.createElement('section');el.id='sb-valuation-sync';el.style.cssText='background:#101010;border:1px solid #6b5029;border-radius:16px;padding:16px;margin:16px 0;color:#f3ebdc';
 el.innerHTML=`<h3>☁️ Synchronisation pilote · patrimoine</h3><p style="font-size:12px;color:#afa396">Seules les nouvelles valorisations que tu enregistres après activation sont envoyées à Supabase. Aucune transaction, catégorie ou règle n'est modifiée.</p><label style="display:flex;gap:10px;align-items:center;margin:12px 0"><input type="checkbox" id="sb-sync-optin" style="accent-color:#eac27b;width:20px;height:20px"> Activer l'enregistrement cloud des valorisations</label><button id="sb-sync-test" class="btn secondary wide" type="button">Vérifier la connexion et la dernière valorisation</button><p id="sb-sync-status" style="white-space:pre-wrap;font-size:12px;color:#edc789"></p>`;box.appendChild(el);
 const key='snowball_valuation_sync_optin_v1',flag=$('sb-sync-optin'),status=s=>$('sb-sync-status').textContent=s;
 flag.checked=localStorage.getItem(key)==='1';flag.onchange=()=>{localStorage.setItem(key,flag.checked?'1':'0');status(flag.checked?'Pilote activé : les prochaines valorisations seront écrites dans le cloud.':'Pilote désactivé. Les données locales restent accessibles.')};
 const config=()=>{try{return JSON.parse(localStorage.getItem(CONFIG)||'null')}catch{return null}};
 async function connect(){const c=config();if(!c?.url||!c?.key||!window.supabase?.createClient)throw Error('Configure Snowball Cloud et connecte-toi.');const api=window.supabase.createClient(c.url,c.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});const {data,error}=await api.auth.getUser();if(error||!data.user)throw Error('Session Supabase absente. Connecte-toi.');return {api,user:data.user}}
 $('sb-sync-test').onclick=async()=>{try{const {api}=await connect();const {data,error}=await api.from('valuations').select('account_name,valuation_date,balance').order('valuation_date',{ascending:false}).limit(5);if(error)throw error;status('Connexion OK. Dernières valorisations cloud :\n'+data.map(x=>`${x.account_name} : ${x.balance} € (${x.valuation_date})`).join('\n'))}catch(e){status('Test impossible : '+e.message)}};
 // Intercept the existing save button. Do not write to cloud unless the user opted in.
 const modal=$('addModal'),button=modal&&[...modal.querySelectorAll('button')].find(b=>b.textContent.trim()==='Enregistrer');
 if(!button){status('Formulaire de valorisation non trouvé. Aucun changement appliqué.');return}
 let busy=false;
 button.addEventListener('click',async e=>{
  if(!flag.checked)return; // Original local handler remains unchanged.
  e.preventDefault();e.stopImmediatePropagation();
  if(busy)return;busy=true;button.disabled=true;
  const account=$('acct')?.value?.trim(),amountText=$('amount')?.value||'',amount=Number(amountText.replace(',','.')),date=$('vdate')?.value;
  try{
   if(!account||amountText===''||!Number.isFinite(amount)||amount<0||!/^\d{4}-\d{2}-\d{2}$/.test(date||''))throw Error('Compte, montant ou date invalide.');
   const {api,user}=await connect();
   const {data:existing,error:readError}=await api.from('valuations').select('id,balance').eq('account_name',account).eq('valuation_date',date).maybeSingle();
   if(readError)throw readError;
   if(existing && Number(existing.balance)!==amount){
    if(!confirm(`Une valorisation existe déjà dans le cloud pour ${account} au ${date} : ${existing.balance} €. La remplacer par ${amount} € ?`))throw Error('Modification annulée.');
   }
   let result;
   if(existing)result=await api.from('valuations').update({balance:amount}).eq('id',existing.id).eq('user_id',user.id).select('id,balance').single();
   else result=await api.from('valuations').insert({user_id:user.id,account_name:account,valuation_date:date,balance:amount}).select('id,balance').single();
   if(result.error)throw result.error;
   // Only after confirmed cloud write, commit local state.
   db.photos=db.photos||[];const idx=db.photos.findIndex(x=>x.compte===account&&x.date===date);const photo={compte:account,date,solde:amount};
   if(idx>=0)db.photos[idx]=photo;else db.photos.push(photo);
   save();render();$('amount').value='';modal.style.display='none';
   status(`Synchronisé : ${account} · ${date} · ${amount} €`);
   alert('Valorisation enregistrée sur Supabase et sur cet appareil.');
  }catch(err){status('Enregistrement interrompu : '+err.message+'\nAucune nouvelle valorisation locale enregistrée par ce bouton.');alert('Synchronisation impossible : '+err.message)}finally{busy=false;button.disabled=false}
 },true);
})();
