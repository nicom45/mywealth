/* Snowball V5: authentication-only pilot. Does not migrate or modify financial data. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const cfgKey='snowball_supabase_config_v1';
  const escape = s => String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let client=null;
  const style=document.createElement('style');
  style.textContent=`#sb-cloud{background:#101010;border:1px solid #4b3920;border-radius:16px;padding:15px;margin:16px 0;color:#f6eedf}#sb-cloud input{width:100%;padding:12px;margin:7px 0 12px;background:#17130e;color:#fff;border:1px solid #594329;border-radius:11px;font-size:16px}#sb-cloud button{padding:12px;border:0;border-radius:11px;background:#eac27b;color:#15110a;font-weight:800;margin:5px 6px 5px 0}#sb-cloud .hint{font-size:12px;color:#afa396}#sb-cloud-status{font-size:12px;white-space:pre-wrap;color:#f0c986}`;
  document.head.appendChild(style);
  const wrap=document.querySelector('#data .wrap');if(!wrap)return;
  const box=document.createElement('section');box.id='sb-cloud';
  box.innerHTML=`<h3>☁️ Snowball Cloud · test de connexion</h3><p class="hint">Étape V5 : connexion et vérification des droits uniquement. Aucune donnée financière n'est envoyée.</p><label>Supabase Project URL</label><input id="sb-url" placeholder="https://xxxx.supabase.co" autocomplete="off"><label>Publishable key</label><input id="sb-key" placeholder="sb_publishable_..." autocomplete="off"><button id="sb-config">Configurer</button><hr style="border-color:#342819"><label>Email Snowball</label><input id="sb-email" type="email" autocomplete="username"><label>Mot de passe Snowball</label><input id="sb-password" type="password" autocomplete="current-password"><button id="sb-login">Se connecter</button><button id="sb-check">Tester mes droits</button><button id="sb-logout">Déconnexion</button><p id="sb-cloud-status">Non connecté</p>`;
  wrap.appendChild(box);
  const status=s=>$('sb-cloud-status').textContent=s;
  const config=()=>{try{return JSON.parse(localStorage.getItem(cfgKey)||'{}')}catch{return {}}};
  const init=()=>{
    const c=config();
    if(!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(c.url||''))throw Error('URL Supabase invalide');
    if(!/^sb_publishable_[A-Za-z0-9_-]+$/.test(c.key||''))throw Error('Clé publishable invalide');
    if(!window.supabase?.createClient)throw Error('Bibliothèque Supabase non chargée. Vérifie la connexion internet.');
    client=window.supabase.createClient(c.url,c.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
    return client;
  };
  const c=config();$('sb-url').value=c.url||'';$('sb-key').value=c.key||'';
  $('sb-config').onclick=async()=>{
    const url=$('sb-url').value.trim().replace(/\/$/,''),key=$('sb-key').value.trim();
    if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url)||!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key))return status('Vérifie l’URL du projet et la clé publishable. Ne saisis jamais une clé secrète.');
    localStorage.setItem(cfgKey,JSON.stringify({url,key}));client=null;
    try{init();status('Configuration enregistrée sur cet appareil. Tu peux maintenant te connecter.')}catch(e){status(e.message)}
  };
  $('sb-login').onclick=async()=>{
    try{
      const api=client||init();
      const email=$('sb-email').value.trim(),password=$('sb-password').value;
      if(!email||!password)return status('Renseigne ton email et ton mot de passe Snowball.');
      const {data,error}=await api.auth.signInWithPassword({email,password});
      $('sb-password').value='';
      if(error)throw error;
      status(`Connecté : ${escape(data.user.email)}. Aucun transfert de données effectué.`);
    }catch(e){status('Connexion impossible : '+e.message)}
  };
  $('sb-check').onclick=async()=>{
    try{
      const api=client||init();
      const {data:{user},error:authError}=await api.auth.getUser();
      if(authError||!user)throw Error('Connecte-toi avant de tester les droits.');
      const tables=['accounts','transactions','categories','mapping_rules','valuations','investment_flows','unrealized_gains'];
      const checks=[];
      for(const table of tables){
        const {error}=await api.from(table).select('id',{count:'exact',head:true});
        if(error)throw Error(`${table} : ${error.message}`);
        checks.push(table);
      }
      status(`Authentification OK. Lecture RLS autorisée sur ${checks.length}/7 tables pour ton compte. Aucune donnée importée.`);
    }catch(e){status('Test impossible : '+e.message)}
  };
  $('sb-logout').onclick=async()=>{try{const api=client||init();const {error}=await api.auth.signOut();if(error)throw error;status('Déconnecté. Les données locales Snowball sont inchangées.')}catch(e){status(e.message)}};
})();
