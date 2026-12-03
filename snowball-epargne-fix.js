/* Snowball: correct net safety-savings calculation, layered after snowball-stabilisation.js.
   No transaction is modified. All calculations are scoped to selected budget period. */
(() => {
  'use strict';
  const normalize = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toUpperCase();
  const numeric = v => Number(v) || 0;
  const money = n => new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(n);
  const previousRender = window.renderBudget;
  if(typeof previousRender !== 'function') return;
  window.renderBudget = function(...args) {
    previousRender.apply(this,args);
    if(typeof txPeriod !== 'function') return;
    const transactions=txPeriod();
    let deposits=0, withdrawals=0, otherInvestments=0;
    const categories=Array.isArray(db.categories)?db.categories:[];
    for(const x of transactions){
      const sub=normalize(x.sous);
      const amount=numeric(x.montant);
      if(sub==='EPARGNE DE SECURITE'){
        // Current-account -> savings-account transfers are bank debits (negative).
        if(amount<0)deposits+=-amount;
        continue;
      }
      if(sub==='PIOCHE EPARGNE'){
        // Savings-account -> current-account transfers are bank credits (positive).
        if(amount>0)withdrawals+=amount;
        continue;
      }
      const category=categories.find(c=>normalize(c.sous)===sub);
      if(category && (numeric(category.inv)===1 || normalize(category.bucket).includes('20 - INVESTISSEMENTS'))){
        // Other investments: outgoing transfers are contributions.
        if(amount<0)otherInvestments+=-amount;
      }
    }
    const netSavings=deposits-withdrawals;
    const totalInvestments=otherInvestments+netSavings;
    const kpi=document.getElementById('binv');
    if(kpi){kpi.textContent=money(totalInvestments);kpi.style.color=totalInvestments<0?'#ff6969':'';}
    // Recompute the three percentages from their displayed monetary amounts.
    const readMoney=id=>{
      const t=document.getElementById(id)?.textContent||'';
      return Number(t.replace(/[^\d,.-]/g,'').replace(/\s/g,'').replace(',','.'))||0;
    };
    const needs=readMoney('needs'), wants=readMoney('wants');
    const denominator=needs+wants+Math.max(0,totalInvestments);
    const percentage=n=>denominator?`${(n/denominator*100).toFixed(0)} %`:'0 %';
    const needsPct=document.getElementById('needsPct'),wantsPct=document.getElementById('wantsPct'),invPct=document.getElementById('invPct');
    if(needsPct)needsPct.textContent=percentage(needs);
    if(wantsPct)wantsPct.textContent=percentage(wants);
    if(invPct)invPct.textContent=percentage(totalInvestments);
    let note=document.getElementById('sb-offset-note');
    if(!note){note=document.createElement('div');note.id='sb-offset-note';note.className='sb-muted';kpi?.closest('.grid3')?.after(note);}
    if(note)note.textContent=`Épargne de sécurité : ${money(deposits)} versés − ${money(withdrawals)} retirés = ${money(netSavings)} nets.`;
  };
  window.renderBudget();
})();
