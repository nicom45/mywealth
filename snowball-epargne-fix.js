/* Snowball: net savings transfers, using the user's actual subcategory names. */
(() => {
 'use strict';
 const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toUpperCase();
 const money=n=>new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(n);
 const previous=window.renderBudget;
 if(typeof previous!=='function')return;
 window.renderBudget=function(...args){
  previous.apply(this,args);
  if(typeof txPeriod!=='function')return;
  let deposits=0,withdrawals=0,otherInvestments=0;
  const categories=db.categories||[];
  for(const x of txPeriod()){
   const sub=norm(x.sous),amount=Number(x.montant)||0;
   if(sub==='EPARGNE DE SECURITE'){if(amount<0)deposits+=-amount;continue}
   if(sub==='VIREMENT LIVRET A - COMPTE COURANT'){if(amount>0)withdrawals+=amount;continue}
   const c=categories.find(y=>norm(y.sous)===sub);
   if(c&&(Number(c.inv)===1||norm(c.bucket).includes('20 - INVESTISSEMENTS'))&&amount<0)otherInvestments+=-amount;
  }
  const net=deposits-withdrawals,total=otherInvestments+net;
  const kpi=document.getElementById('binv');if(kpi){kpi.textContent=money(total);kpi.style.color=total<0?'#ff6969':''}
  const parse=id=>Number((document.getElementById(id)?.textContent||'').replace(/[^\d,.-]/g,'').replace(/\s/g,'').replace(',','.'))||0;
  const needs=parse('needs'),wants=parse('wants'),denom=needs+wants+Math.max(0,total);
  for(const [id,v] of [['needsPct',needs],['wantsPct',wants],['invPct',total]]){
   const el=document.getElementById(id);if(el)el.textContent=denom?`${(v/denom*100).toFixed(0)} %`:'0 %';
  }
  let note=document.getElementById('sb-offset-note');
  if(!note){note=document.createElement('div');note.id='sb-offset-note';note.className='sb-muted';kpi?.closest('.grid3')?.after(note)}
  if(note)note.textContent=`Épargne de sécurité nette : ${money(deposits)} versés − ${money(withdrawals)} retirés = ${money(net)}.`;
 };
 window.renderBudget();
})();
