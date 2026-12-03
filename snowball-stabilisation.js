/* Snowball stabilisation: additive patch; preserves existing data and layouts. */
(() => {
'use strict';
const $=id=>document.getElementById(id);
const normLocal=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().trim();
const escapeHTML=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR'}).format(Number(n)||0);
const key=x=>`${x.date}|${normLocal(x.libelle)}|${Number(x.montant).toFixed(2)}`;
const categories=()=>db.categories||[];
const getCat=x=>categories().find(c=>normLocal(c.sous)===normLocal(x.sous))||{};
const persist=()=>{save();render();refreshUI()};
const css=document.createElement('style');css.textContent=`
 .sb-panel{background:#101010;border:1px solid #302a20;border-radius:17px;padding:15px;margin:14px 0;color:#f6f0e5}
 .sb-row{display:flex;gap:9px;align-items:center;justify-content:space-between;border-bottom:1px solid #29251e;padding:12px 0}
 .sb-row:last-child{border-bottom:0}.sb-small{font-size:12px;color:#a7a097}.sb-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:9px}
 .sb-btn{background:#eac27b;color:#17130e;border:0;border-radius:10px;padding:10px 12px;font-weight:700;cursor:pointer}
 .sb-btn.alt{background:#252019;color:#edc98c;border:1px solid #554329}.sb-input{width:100%;padding:12px;margin:6px 0 12px;border-radius:10px;border:1px solid #534630;background:#111;color:#f4f0e9;font-size:16px}
 .sb-overlay{display:none;position:fixed;inset:0;z-index:100;background:#000b;align-items:flex-end;justify-content:center}
 .sb-sheet{width:min(430px,100%);max-height:88vh;overflow:auto;background:#111;border:1px solid #45351f;border-radius:24px 24px 0 0;padding:20px;color:#f5efe7}
 .sb-toolbar{display:flex;justify-content:space-between;gap:12px;align-items:center}.sb-close{background:#2b241b;border:1px solid #594a34;color:#f6d89f;border-radius:12px;font-size:22px;min-width:44px;min-height:44px;cursor:pointer}
 .sb-muted{color:#9d9488;font-size:12px}.sb-label{display:block;font-size:12px;color:#b4a99a;margin-top:8px}
 `;document.head.appendChild(css);

// Modal accessibility: close buttons, tapping backdrop, Escape, and Android back.
function activeModal(){return [...document.querySelectorAll('.modal,.sb-overlay')].reverse().find(m=>getComputedStyle(m).display!=='none')}
function closeModal(m){if(m)m.style.display='none'}
document.addEventListener('click',e=>{if(e.target.matches('.modal,.sb-overlay'))closeModal(e.target)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&activeModal()){closeModal(activeModal());e.preventDefault()}});
// Keep a history state while a modal is open so the Android back gesture closes it, not the app.
const oldPush=window.openAdd;
if(typeof oldPush==='function')window.openAdd=function(){return oldPush.apply(this,arguments)};
window.addEventListener('popstate',()=>{const m=activeModal();if(m)closeModal(m)});
const observer=new MutationObserver(()=>{const m=activeModal();if(m&&!m.dataset.sbHistory){m.dataset.sbHistory='1';if(!history.state?.snowballModal)history.pushState({snowballModal:true},'','#snowball-dialog')}document.querySelectorAll('.modal,.sb-overlay').forEach(x=>{if(getComputedStyle(x).display==='none')delete x.dataset.sbHistory})});
observer.observe(document.body,{attributes:true,attributeFilter:['style'],subtree:true});

// Add panels to existing Données page without replacing any current sections.
const data=$('data');if(!data)return;
const wrap=data.querySelector('.wrap')||data;
const panel=document.createElement('div');panel.className='sb-panel';panel.innerHTML=`<h3>Contrôle des données</h3><div class="sb-small">Consulter, corriger les opérations et gérer les règles de catégorisation.</div><div class="sb-actions"><button class="sb-btn" id="sb-view-tx">Toutes les opérations</button><button class="sb-btn alt" id="sb-view-rules">Règles de gestion</button></div><div class="sb-small" id="sb-counts" style="margin-top:10px"></div>`;wrap.appendChild(panel);
const overlay=document.createElement('div');overlay.className='sb-overlay';overlay.id='sb-overlay';overlay.innerHTML=`<div class="sb-sheet"><div class="sb-toolbar"><h3 id="sb-title">Données</h3><button class="sb-close" id="sb-close" aria-label="Fermer">×</button></div><div id="sb-content"></div></div>`;document.body.appendChild(overlay);
$('sb-close').onclick=()=>closeModal(overlay);
let page='tx',query='',index=0,ruleIndex=0;
function show(){overlay.style.display='flex';history.pushState({snowballModal:true},'','#snowball-dialog');overlay.dataset.sbHistory='1'}
function refreshUI(){$('sb-counts').textContent=`${db.transactions.length} opérations · ${(db.mapping||[]).length} règles · ${db.transactions.filter(x=>!x.sous||x.sous==='Non catégorisé').length} non catégorisées`}
function txList(){page='tx';$('sb-title').textContent='Toutes les opérations';show();renderTxList()}
function renderTxList(){const all=db.transactions.map((x,i)=>({...x,i})).filter(x=>normLocal(`${x.date} ${x.libelle} ${x.sous}`).includes(normLocal(query))).sort((a,b)=>b.date.localeCompare(a.date));$('sb-content').innerHTML=`<input class="sb-input" id="sb-search" placeholder="Rechercher date, libellé, catégorie" value="${escapeHTML(query)}"><div class="sb-muted">${all.length} opérations. Les modifications ne changent pas les autres lignes.</div><div id="sb-items">${all.slice(0,150).map(x=>`<div class="sb-row"><div style="min-width:0"><b>${escapeHTML(x.libelle)}</b><div class="sb-small">${escapeHTML(x.date)} · ${escapeHTML(x.sous||'Non catégorisé')}</div></div><div style="text-align:right;white-space:nowrap"><b>${money(x.montant)}</b><br><button class="sb-btn alt" data-edit-tx="${x.i}">Modifier</button></div></div>`).join('')}</div>${all.length>150?'<p class="sb-muted">150 premières opérations affichées. Affine la recherche pour les autres.</p>':''}`;$('sb-search').oninput=e=>{query=e.target.value;renderTxList();$('sb-search').focus();$('sb-search').setSelectionRange(query.length,query.length)};$('sb-content').querySelectorAll('[data-edit-tx]').forEach(b=>b.onclick=()=>editTx(+b.dataset.editTx))}
function editTx(i){index=i;const x=db.transactions[i];$('sb-title').textContent='Modifier une opération';$('sb-content').innerHTML=`<div class="sb-muted">${escapeHTML(x.libelle)} · ${money(x.montant)}</div><label class="sb-label">Date de rattachement budgétaire</label><input type="date" class="sb-input" id="sb-date" value="${escapeHTML(x.date)}"><label class="sb-label">Sous-catégorie</label><select class="sb-input" id="sb-sub">${[...new Set(categories().map(c=>c.sous).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'fr')).map(c=>`<option ${c===x.sous?'selected':''}>${escapeHTML(c)}</option>`).join('')}</select><div class="sb-actions"><button class="sb-btn" id="sb-save-tx">Enregistrer</button><button class="sb-btn alt" id="sb-back">Retour</button></div>`;$('sb-save-tx').onclick=()=>{const d=$('sb-date').value;if(!/^\d{4}-\d{2}-\d{2}$/.test(d))return alert('Date invalide');x.date=d;x.sous=$('sb-sub').value;persist();renderTxList();$('sb-title').textContent='Toutes les opérations'};$('sb-back').onclick=()=>{renderTxList();$('sb-title').textContent='Toutes les opérations'}}
function rulesList(){page='rules';$('sb-title').textContent='Règles de gestion';show();renderRules()}
function renderRules(){const rules=db.mapping||[];$('sb-content').innerHTML=`<div class="sb-muted">${rules.length} règles. Une modification s’applique aux prochains imports, sans écraser les catégories déjà validées.</div>${rules.map((r,i)=>`<div class="sb-row"><div><b>${escapeHTML(r.keyword)}</b><div class="sb-small">→ ${escapeHTML(r.sous)}</div></div><button class="sb-btn alt" data-rule="${i}">Modifier</button></div>`).join('')}`;$('sb-content').querySelectorAll('[data-rule]').forEach(b=>b.onclick=()=>editRule(+b.dataset.rule))}
function editRule(i){ruleIndex=i;const r=db.mapping[i];$('sb-title').textContent='Modifier une règle';$('sb-content').innerHTML=`<label class="sb-label">Mot-clé</label><input class="sb-input" id="sb-keyword" value="${escapeHTML(r.keyword)}"><label class="sb-label">Sous-catégorie</label><select class="sb-input" id="sb-rule-sub">${[...new Set(categories().map(c=>c.sous).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'fr')).map(c=>`<option ${c===r.sous?'selected':''}>${escapeHTML(c)}</option>`).join('')}</select><div class="sb-actions"><button class="sb-btn" id="sb-save-rule">Enregistrer</button><button class="sb-btn alt" id="sb-delete-rule">Supprimer la règle</button><button class="sb-btn alt" id="sb-back">Retour</button></div>`;$('sb-save-rule').onclick=()=>{const k=$('sb-keyword').value.trim();if(!k)return alert('Mot-clé obligatoire');if(db.mapping.some((x,j)=>j!==i&&normLocal(x.keyword)===normLocal(k)))return alert('Ce mot-clé existe déjà');r.keyword=k;r.sous=$('sb-rule-sub').value;persist();rulesList()};$('sb-delete-rule').onclick=()=>{if(confirm('Supprimer cette règle pour les prochains imports ?')){db.mapping.splice(i,1);persist();rulesList()}};$('sb-back').onclick=rulesList}
$('sb-view-tx').onclick=txList;$('sb-view-rules').onclick=rulesList;refreshUI();

// Categorizer: restore skip option without changing any transaction.
const catModal=$('catModal');if(catModal&&!$('sb-skip')){const btn=document.createElement('button');btn.id='sb-skip';btn.className='btn secondary wide';btn.textContent='Ignorer pour l’instant';btn.style.marginTop='10px';catModal.querySelector('.sheet')?.appendChild(btn);let skipped=new Set();const originalNext=window.next;window.next=function(){const todo=db.transactions.filter(x=>(!x.sous||x.sous==='Non catégorisé')&&!skipped.has(key(x)));if(!todo.length){if($('remaining'))$('remaining').textContent='Aucune opération restante pour cette session';if($('cLabel'))$('cLabel').textContent='Terminé pour le moment';cur=null;return}const first=todo[0];if(typeof originalNext==='function')originalNext();cur=first;if($('cLabel'))$('cLabel').textContent=first.libelle;if($('cDate'))$('cDate').textContent=first.date;if($('cAmount'))$('cAmount').textContent=money(first.montant);if($('remaining'))$('remaining').textContent=`${todo.length} opérations restant à traiter`;if($('cKeyword'))$('cKeyword').value=normLocal(first.libelle).replace(/\d+/g,' ').split(' ').filter(x=>x.length>2).slice(0,2).join(' ');if(typeof impact==='function')impact()};btn.onclick=()=>{if(cur){skipped.add(key(cur));window.next()}}}

// Offset Pioche épargne against Épargne de sécurité only in the budget bucket presentation.
const oldBudget=window.renderBudget;
window.renderBudget=function(){oldBudget?.apply(this,arguments);if(typeof txPeriod!=='function')return;const tx=txPeriod();let withdrawal=0,safety=0;tx.forEach(x=>{const sub=normLocal(x.sous);if(sub==='PIOCHE EPARGNE'&&x.montant<0)withdrawal+=Math.abs(Number(x.montant));if(sub==='EPARGNE DE SECURITE'&&x.montant<0)safety+=Math.abs(Number(x.montant))});const offset=Math.min(withdrawal,safety);if(!offset){const prior=$('sb-offset-note');if(prior)prior.remove();return}const el=$('binv');if(el){const current=Number((el.textContent||'').replace(/[^\d,.-]/g,'').replace(/\s/g,'').replace(',','.'));if(Number.isFinite(current))el.textContent=money(Math.max(0,current-offset))}const noteId='sb-offset-note';let note=$(noteId);if(!note){note=document.createElement('div');note.id=noteId;note.className='sb-muted';$('binv')?.closest('.grid3')?.after(note)}if(note)note.textContent=`Épargne de sécurité nette de pioche : ${money(offset)} compensés sur la période.`};
})();
