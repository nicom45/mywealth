/* Snowball: optional, manually entered unrealized gain per envelope. */
(() => {
 'use strict';
 const KEY='snowball_plus_values_latentes_v1';
 const read=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'{}')}catch{return {}}};
 const euro=n=>new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(n);
 const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const style=document.createElement('style');style.textContent=`.sb-latent{margin:9px 0 0;padding:10px 12px;border:1px solid #4c3920;border-radius:12px;background:#1b1711;color:#f2dfbd;font-size:12px}.sb-latent strong{font-size:15px}.sb-latent input,.sb-latent select{width:100%;padding:12px;margin:6px 0 12px;border-radius:11px;background:#111;color:#f4e7d2;border:1px solid #5a4428;font-size:16px}`;document.head.appendChild(style);
 const addModal=document.getElementById('addModal');
 if(addModal&&!document.getElementById('sb-latent-form')){
  const section=document.createElement('section');section.id='sb-latent-form';
  section.innerHTML=`<hr style="border:0;border-top:1px solid #4c3920;margin:20px 0"><h3>Plus-value latente (établissement)</h3><p style="font-size:12px;color:#afa08b">Saisis le montant affiché par MH Épargne, SG ou ton courtier. Cette donnée informative ne modifie pas le gain économique calculé par Snowball.</p><label>Enveloppe</label><select id="sb-latent-account"></select><label>Plus-value latente (€)</label><input id="sb-latent-value" type="number" step="0.01" inputmode="decimal" placeholder="Ex. 1795"><label>Date de constat</label><input id="sb-latent-date" type="date"><button id="sb-latent-save" class="btn primary wide" type="button">Enregistrer la plus-value latente</button>`;
  addModal.querySelector('.sheet')?.appendChild(section);
  const sel=document.getElementById('sb-latent-account'),amount=document.getElementById('sb-latent-value'),date=document.getElementById('sb-latent-date');
  const fill=()=>{const names=[...new Set([...(typeof invNames!=='undefined'?invNames:[]),...(db.investments||[]).map(x=>x.compte)])].filter(Boolean);const selected=sel.value;sel.innerHTML=names.map(x=>`<option>${escape(x)}</option>`).join('');if(names.includes(selected))sel.value=selected;date.value=date.value||new Date().toISOString().slice(0,10);const old=read()[sel.value];amount.value=old?.value??''};
  sel.addEventListener('change',()=>{const old=read()[sel.value];amount.value=old?.value??'';date.value=old?.date||new Date().toISOString().slice(0,10)});
  const oldOpen=window.openAdd;window.openAdd=function(...args){oldOpen?.apply(this,args);fill()};fill();
  document.getElementById('sb-latent-save').onclick=()=>{const value=Number(String(amount.value).replace(',','.'));if(!sel.value||amount.value===''||!Number.isFinite(value)||!date.value)return alert('Complète le compte, la plus-value et la date.');const data=read();data[sel.value]={value,date:date.value};localStorage.setItem(KEY,JSON.stringify(data));addModal.style.display='none';window.renderInvest?.();alert(`Plus-value latente enregistrée pour ${sel.value} : ${euro(value)}.`)};
 }
 const oldRender=window.renderInvest;
 window.renderInvest=function(...args){oldRender?.apply(this,args);const holder=document.getElementById('iAccounts');if(!holder)return;const data=read();const blocks=holder.querySelectorAll('.envelope-block');const vals=typeof latest==='function'?Object.values(latest()).filter(x=>invNames.includes(x.compte)&&Math.abs(Number(x.solde))>0.005):[];
  blocks.forEach((block,i)=>{const x=vals[i],saved=x&&data[x.compte];if(!saved)return;const old=block.querySelector('.sb-latent');if(old)old.remove();const div=document.createElement('div');div.className='sb-latent';const color=saved.value<0?'#ff6969':'#43d997';div.innerHTML=`Plus-value latente déclarée <strong style="color:${color}">${euro(saved.value)}</strong><div style="color:#a99b87;margin-top:4px">Source : établissement · ${escape(saved.date)} · hors calcul du gain global</div>`;block.appendChild(div)})
 };
 window.renderInvest();
})();
