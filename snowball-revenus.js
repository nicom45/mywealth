/* Snowball: toggle expense / income category breakdown, without changing other budget KPIs. */
(() => {
  'use strict';
  const cats = document.getElementById('cats');
  if (!cats || typeof txPeriod !== 'function' || typeof renderBudget !== 'function') return;
  const heading = [...document.querySelectorAll('#budget .title')].find(x => x.textContent.trim() === 'Catégories');
  if (!heading) return;
  const normalize = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase();
  const escape = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const euros = n => new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(n);
  let mode = 'depenses';
  heading.style.display = 'flex';
  heading.style.alignItems = 'center';
  heading.style.justifyContent = 'space-between';
  const toggle = document.createElement('button');
  toggle.type='button';
  toggle.id='sb-income-toggle';
  toggle.textContent='Voir revenus';
  toggle.style.cssText='background:#eac27b;color:#15110a;border:0;border-radius:11px;padding:9px 12px;font-size:12px;font-weight:800;cursor:pointer';
  heading.appendChild(toggle);
  const originalRender = window.renderBudget;
  function renderIncome(){
    const categories = db.categories || [];
    const groups = new Map();
    let total=0;
    for(const x of txPeriod()){
      const c=categories.find(y=>normalize(y.sous)===normalize(x.sous));
      if(!c || Number(c.rev)!==1) continue;
      const amount=Number(x.montant)||0;
      if(amount<=0) continue;
      const name=c.categorie||'Autres revenus',sub=x.sous||'Non catégorisé';
      if(!groups.has(name))groups.set(name,{total:0,subs:new Map()});
      const g=groups.get(name);g.total+=amount;g.subs.set(sub,(g.subs.get(sub)||0)+amount);total+=amount;
    }
    cats.innerHTML=[...groups.entries()].sort((a,b)=>b[1].total-a[1].total).map(([name,g])=>{
      const pct=total?g.total/total*100:0;
      return `<details><summary><div class="between"><div><b>${escape(name)}</b><span class="pct">${pct.toFixed(1)} % des revenus</span></div><div class="amt">${euros(g.total)}</div></div><div class="bar"><i style="width:${pct}%"></i></div></summary>${[...g.subs.entries()].sort((a,b)=>b[1]-a[1]).map(([sub,value])=>`<div class="row"><div class="grow"><span class="sub">↳ ${escape(sub)}</span></div><div><span class="pct">${(value/g.total*100).toFixed(1)} %</span> <b>${euros(value)}</b></div></div>`).join('')}</details>`;
    }).join('') || '<div class="empty">Aucun revenu réel catégorisé sur cette période.</div>';
  }
  window.renderBudget=function(...args){
    originalRender.apply(this,args);
    if(mode==='revenus')renderIncome();
  };
  toggle.onclick=()=>{
    mode=mode==='depenses'?'revenus':'depenses';
    toggle.textContent=mode==='depenses'?'Voir revenus':'Voir dépenses';
    window.renderBudget();
  };
})();
