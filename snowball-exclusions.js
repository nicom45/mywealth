/* Snowball: reversible exclusions from financial analysis, with audit trail. */
(() => {
  'use strict';
  const KEY='snowball_exclusions_v1';
  const normalize=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toUpperCase();
  const txKey=x=>`${x.date}|${normalize(x.libelle)}|${Number(x.montant).toFixed(2)}`;
  const saved=()=>new Set(JSON.parse(localStorage.getItem(KEY)||'[]'));
  const isExcluded=x=>Boolean(x.excluded)||saved().has(txKey(x));
  const originalPeriod=window.txPeriod;
  if(typeof originalPeriod==='function')window.txPeriod=function(...args){return originalPeriod.apply(this,args).filter(x=>!isExcluded(x))};
  const originalRender=window.render;
  if(typeof originalRender==='function')window.render=function(...args){originalRender.apply(this,args);updateCount()};
  const updateCount=()=>{const el=document.getElementById('sb-exclusion-count');if(el)el.textContent=`${(db.transactions||[]).filter(isExcluded).length} opération(s) exclue(s) de l'analyse`};
  const css=document.createElement('style');css.textContent='.sb-exclusion{display:flex;align-items:center;gap:9px;margin:14px 0;padding:12px;border:1px solid #53412a;border-radius:12px;background:#1d1913;color:#f2d49e}.sb-exclusion input{width:20px;height:20px;accent-color:#eac27b}.sb-exclusion-note{font-size:12px;color:#afa69b}';document.head.appendChild(css);
  const data=document.querySelector('#data .wrap');
  if(data){const note=document.createElement('div');note.id='sb-exclusion-count';note.className='sb-muted';note.style.marginTop='10px';data.appendChild(note)}
  const overlay=document.getElementById('sb-overlay');
  if(!overlay)return;
  const editor=()=>document.getElementById('sb-save-tx');
  const install=()=>{
    const btn=editor(),content=document.getElementById('sb-content');
    if(!btn||!content||document.getElementById('sb-exclusion-control'))return;
    const date=document.getElementById('sb-date'),sub=document.getElementById('sb-sub');
    if(!date||!sub)return;
    const list=(db.transactions||[]).filter(x=>x.date===date.value&&x.sous===sub.value);
    // Transaction identity is resolved from the original editor's heading, not by ambiguous date/category alone.
    const heading=content.querySelector('.sb-muted')?.textContent||'';
    const matches=(db.transactions||[]).filter(x=>heading.includes(x.libelle));
    const tx=matches.length===1?matches[0]:null;
    if(!tx)return;
    const box=document.createElement('label');box.className='sb-exclusion';box.id='sb-exclusion-control';box.innerHTML='<input type="checkbox" id="sb-excluded"><span>Exclure cette opération de l’analyse</span>';
    box.querySelector('input').checked=isExcluded(tx);
    const note=document.createElement('div');note.className='sb-exclusion-note';note.textContent='L’opération reste dans l’historique et peut être réactivée. Elle ne compte plus dans les KPI et catégories du Budget.';
    btn.parentElement.before(box,note);
    btn.addEventListener('click',()=>{
      const set=saved();const old=txKey(tx);set.delete(old);
      tx.excluded=box.querySelector('input').checked;
      if(tx.excluded)set.add(`${date.value}|${normalize(tx.libelle)}|${Number(tx.montant).toFixed(2)}`);
      localStorage.setItem(KEY,JSON.stringify([...set]));
      setTimeout(()=>{if(typeof render==='function')render();if(typeof renderBudget==='function')renderBudget();updateCount()},0);
    },{capture:true});
  };
  const observer=new MutationObserver(install);observer.observe(overlay,{childList:true,subtree:true});
  updateCount();
})();
