/* Snowball: reversible presentation privacy mode. Masks amounts, keeps percentages. */
(() => {
  'use strict';
  const KEY='snowball_privacy_mode';
  const css=document.createElement('style');
  css.textContent=`
    .sb-private-amount{filter:blur(8px)!important;user-select:none!important;-webkit-user-select:none!important;pointer-events:none!important}
    #sb-privacy-toggle{position:fixed;z-index:70;top:max(12px,env(safe-area-inset-top));right:max(12px,calc(50% - 202px));border:1px solid #6b5029;border-radius:24px;background:#1b1710;color:#f2ca82;padding:9px 12px;font-size:13px;font-weight:800;box-shadow:0 3px 14px #0008}
    #sb-privacy-toggle[aria-pressed="true"]{background:#d8aa60;color:#17110a}
  `;
  document.head.appendChild(css);
  const button=document.createElement('button');button.id='sb-privacy-toggle';button.type='button';
  button.setAttribute('aria-label','Masquer ou afficher les montants');
  document.body.appendChild(button);
  let enabled=localStorage.getItem(KEY)==='1';
  const amountPattern=/(?:[-+−]?\s*\d[\d\s\u00a0\u202f.,]*\s*€)|(?:€\s*[-+−]?\s*\d[\d\s\u00a0\u202f.,]*)/g;
  const shouldSkip=el=>!!el.closest('script,style,button,input,select,textarea,#sb-privacy-toggle') || !!el.closest('.modal,.sb-overlay');
  function mask(){
    if(!enabled){document.querySelectorAll('.sb-private-amount').forEach(el=>el.classList.remove('sb-private-amount'));return;}
    document.querySelectorAll('span[data-sb-money]').forEach(el=>el.classList.add('sb-private-amount'));
    const root=document.querySelector('.app')||document.body;
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
    const targets=[];
    while(walker.nextNode()){
      const node=walker.currentNode, parent=node.parentElement;
      if(!parent||parent.closest('[data-sb-money]')||shouldSkip(parent)||!amountPattern.test(node.textContent))continue;
      amountPattern.lastIndex=0;
      targets.push(node);
    }
    // Wrap only monetary tokens, never percentage figures or descriptive text.
    for(const node of targets){
      const text=node.textContent,frag=document.createDocumentFragment();let start=0,match;
      amountPattern.lastIndex=0;
      while((match=amountPattern.exec(text))){
        if(match.index>start)frag.append(document.createTextNode(text.slice(start,match.index)));
        const span=document.createElement('span');span.className='sb-private-amount';span.dataset.sbMoney='1';span.textContent=match[0];frag.append(span);start=match.index+match[0].length;
      }
      if(start<text.length)frag.append(document.createTextNode(text.slice(start)));
      node.replaceWith(frag);
    }
  }
  function update(){button.textContent=enabled?'◉ Montants masqués':'◉ Masquer €';button.setAttribute('aria-pressed',String(enabled));mask()}
  button.onclick=()=>{enabled=!enabled;localStorage.setItem(KEY,enabled?'1':'0');update()};
  // Dynamic views (tabs, periods, expanded categories) can replace content.
  let timer;
  const observer=new MutationObserver(()=>{clearTimeout(timer);timer=setTimeout(mask,100)});
  observer.observe(document.querySelector('.app')||document.body,{subtree:true,childList:true,characterData:true});
  update();
})();
