/* Snowball - correct budget accounting, without modifying stored transactions or category rules.
   Load LAST, after all other Snowball scripts. */
(() => {
  'use strict';
  const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toUpperCase();
  const euros=n=>new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(n);
  const find=id=>document.getElementById(id);
  const isWithdrawal=x=>norm(x.sous)==='VIREMENT LIVRET A - COMPTE COURANT';
  const isSavings=x=>norm(x.sous)==='EPARGNE DE SECURITE';
  const getCat=x=>(db.categories||[]).find(c=>norm(c.sous)===norm(x.sous))||{};
  const base=window.renderBudget;
  if(typeof base!=='function'||typeof txPeriod!=='function')return;
  function calculate(){
    const totals={revenues:0,expenses:0,needs:0,wants:0,invest:0,savingsIn:0,savingsOut:0,groups:new Map()};
    for(const x of txPeriod()){
      const amount=Number(x.montant)||0,c=getCat(x),bucket=norm(c.bucket);
      if(isSavings(x)){if(amount<0){totals.savingsIn-=amount;totals.invest-=amount}continue}
      if(isWithdrawal(x)){if(amount>0){totals.savingsOut+=amount;totals.invest-=amount}continue}
      if(Number(c.rev)===1){if(amount>0)totals.revenues+=amount;continue}
      if(Number(c.inv)===1||bucket.includes('20 - INVESTISSEMENTS')){
        totals.invest-=amount;continue;
      }
      if(Number(c.dep)!==1)continue;
      // Debit -> positive expense; credit/avoir -> negative expense.
      const value=-amount;
      totals.expenses+=value;
      if(bucket.includes('50'))totals.needs+=value;
      else if(bucket.includes('30'))totals.wants+=value;
      const cat=c.categorie||x.sous||'Non catégorisé',sub=x.sous||'Non catégorisé';
      if(!totals.groups.has(cat))totals.groups.set(cat,{total:0,subs:new Map()});
      const g=totals.groups.get(cat);g.total+=value;g.subs.set(sub,(g.subs.get(sub)||0)+value);
    }
    return totals;
  }
  const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const render=()=>{
    const t=calculate();
    const set=(id,value)=>{const el=find(id);if(el)el.textContent=euros(value)};
    set('rev',t.revenues);set('spend',t.expenses);set('needs',t.needs);set('wants',t.wants);set('binv',t.invest);
    const balance=find('balance');if(balance){const v=t.revenues-t.expenses;balance.textContent=euros(v);balance.className='val '+(v>0?'balance-positive':v<0?'balance-negative':'balance-neutral')}
    const denominator=t.needs+t.wants+Math.max(0,t.invest);
    for(const [id,v] of [['needsPct',t.needs],['wantsPct',t.wants],['invPct',t.invest]]){
      const el=find(id);if(el)el.textContent=denominator?`${(100*v/denominator).toFixed(0)} %`:'0 %';
    }
    const invest=find('binv');if(invest)invest.style.color=t.invest<0?'#ff6969':'';
    const note=find('sb-offset-note');if(note)note.textContent=`Épargne de sécurité nette : ${euros(t.savingsIn)} versés − ${euros(t.savingsOut)} retirés = ${euros(t.savingsIn-t.savingsOut)}.`;
    // The income toggle owns the category container while in income mode.
    const toggle=find('sb-income-toggle');
    if(toggle?.textContent.trim()==='Voir dépenses')return;
    const holder=find('cats');if(!holder)return;
    holder.innerHTML=[...t.groups.entries()].filter(([,g])=>Math.abs(g.total)>0.005).sort((a,b)=>b[1].total-a[1].total).map(([name,g])=>{
      const pct=t.expenses?100*g.total/t.expenses:0;
      return `<details><summary><div class="between"><div><b>${escape(name)}</b><span class="pct">${pct.toFixed(1)} % des dépenses</span></div><div class="amt">${euros(g.total)}</div></div><div class="bar"><i style="width:${Math.max(0,Math.min(100,pct))}%"></i></div></summary>${[...g.subs.entries()].sort((a,b)=>b[1]-a[1]).map(([sub,value])=>`<div class="row"><div class="grow"><span class="sub">↳ ${escape(sub)}</span></div><div><span class="pct">${g.total?(100*value/g.total).toFixed(1):0} %</span> <b>${euros(value)}</b></div></div>`).join('')}</details>`;
    }).join('')||'<div class="empty">Aucune dépense réelle sur cette période.</div>';
  };
  window.renderBudget=function(...args){base.apply(this,args);render()};
  window.renderBudget();
})();
