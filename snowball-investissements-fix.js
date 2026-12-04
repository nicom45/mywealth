/* Snowball - investment flows and aggregate KPIs. Load last. No destructive migration. */
(() => {
 'use strict';
 const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toUpperCase();
 const euro=n=>new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(n);
 const number=v=>{if(typeof v==='number')return v;return Number(String(v??'').replace(/[\s\u00a0€]/g,'').replace(',','.'))||0};
 const nameOf=x=>x.compte||x.enveloppe||'';
 const dateOf=x=>String(x.date||'').slice(0,10);
 const withdrawal=x=>/DESINVEST|DEBLOCAGE|RETRAIT|RACHAT|SORTIE/.test(norm(x.type||x.typologie||''));
 const contribution=x=>/VERSEMENT|ABONDEMENT|APPORT|INVESTISSEMENT/.test(norm(x.type||x.typologie||''));
 function flowValue(x){const a=number(x.montant);return withdrawal(x)?-Math.abs(a):contribution(x)?Math.abs(a):a}
 function flowsFor(compte,cut){return (db.investments||[]).filter(x=>nameOf(x)===compte&&(!cut||dateOf(x)<=cut))}
 function capital(compte,cut){return flowsFor(compte,cut).reduce((s,x)=>s+flowValue(x),0)}
 function render(){
  const holder=document.getElementById('iAccounts');if(!holder||typeof latest!=='function')return;
  const investments=Object.values(latest()).filter(x=>invNames.includes(x.compte)&&Math.abs(number(x.solde))>0.005);
  const totalVal=investments.reduce((s,x)=>s+number(x.solde),0);
  const totalCap=investments.reduce((s,x)=>s+capital(x.compte,x.date),0);
  const gain=totalVal-totalCap;
  const set=(id,value)=>{const el=document.getElementById(id);if(el)el.textContent=value};
  set('iVal',euro(totalVal));set('iCap',euro(totalCap));set('iGain',euro(gain));set('iPerf',totalCap>0?`${(100*gain/totalCap).toFixed(1)} %`:'—');
  for(const id of ['iGain','iPerf']){const el=document.getElementById(id);if(el)el.style.color=gain<0?'#ff6969':gain>0?'#43d997':''}
  holder.innerHTML=investments.map(x=>{
    const invested=capital(x.compte,x.date),g=number(x.solde)-invested,p=invested>0?`${(100*g/invested).toFixed(1)} %`:'—',color=g<0?'#ff6969':g>0?'#43d997':'#aaa';
    const safe=String(x.compte).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    return `<div class="envelope-block" style="padding:14px 0;border-bottom:1px solid #30291e"><div class="envelope-title-card" style="padding:13px;border:1px solid #30291e;border-radius:16px;margin-bottom:8px"><div class="lab">${safe}</div><div class="envelope-value" style="font-size:27px;font-weight:800;margin-top:6px">${euro(x.solde)}</div></div><div class="envelope-metrics" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px"><div class="envelope-metric"><span class="lab">Capital net</span><b>${euro(invested)}</b></div><div class="envelope-metric"><span class="lab">Gain global</span><b style="color:${color}">${euro(g)}</b></div><div class="envelope-metric"><span class="lab">Performance</span><b style="color:${color}">${p}</b></div></div></div>`;
  }).join('')||'<div class="empty">Aucune enveloppe valorisée</div>';
 }
 const old=window.renderInvest;
 window.renderInvest=function(...args){if(typeof old==='function')old.apply(this,args);render()};
 // Manual withdrawal, separate from the existing contribution form.
 const modal=document.getElementById('addModal');
 if(modal&&!document.getElementById('sb-withdrawal-form')){
  const section=document.createElement('section');section.id='sb-withdrawal-form';
  section.innerHTML=`<hr style="border:0;border-top:1px solid #4b3920;margin:20px 0"><h3>Enregistrer un désinvestissement</h3><label>Enveloppe</label><select id="sb-withdrawal-account" class="input"></select><br><br><label>Montant retiré (€)</label><input id="sb-withdrawal-amount" class="input" type="number" min="0.01" step="0.01" inputmode="decimal"><br><br><label>Date du retrait</label><input id="sb-withdrawal-date" class="input" type="date"><br><br><button id="sb-withdrawal-save" class="btn primary wide" type="button">Enregistrer le retrait</button><p style="font-size:12px;color:#a99b87">Un retrait réduit le capital net apporté. Ne saisis pas deux fois un retrait déjà importé.</p>`;
  modal.querySelector('.sheet')?.appendChild(section);
  const select=document.getElementById('sb-withdrawal-account');
  select.innerHTML=invNames.map(x=>`<option>${x}</option>`).join('');
  document.getElementById('sb-withdrawal-date').value=new Date().toISOString().slice(0,10);
  document.getElementById('sb-withdrawal-save').onclick=()=>{
    const compte=select.value,amount=number(document.getElementById('sb-withdrawal-amount').value),date=document.getElementById('sb-withdrawal-date').value;
    if(!compte||!date||amount<=0)return alert('Complète le compte, le montant et la date.');
    if((db.investments||[]).some(x=>nameOf(x)===compte&&dateOf(x)===date&&withdrawal(x)&&Math.abs(Math.abs(number(x.montant))-amount)<0.005))return alert('Un retrait identique existe déjà pour cette date.');
    if(!confirm(`Enregistrer un retrait de ${euro(amount)} sur ${compte} ?`))return;
    db.investments=db.investments||[];db.investments.push({compte,montant:-amount,date,type:'Désinvestissement manuel',source:'Snowball'});
    save();modal.style.display='none';window.render?.();window.renderInvest?.();alert('Retrait enregistré.');
  };
 }
 window.renderInvest();
})();
