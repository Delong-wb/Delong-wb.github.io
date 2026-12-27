// Keep only explicitly saved catalogue IDs in this browser. No contact details or search history.
(() => {
  const box = document.querySelector('.mast .tools');
  if (!box || typeof grades==='undefined' || !window.HTMLDialogElement) return;
  const catalog = new Map(grades.filter(p=>p.href.startsWith('products/')).map(p=>[p.slug,p]));
  const storageKey = 'delong.saved.catalog.v1';
  const element = (type, cls, label) => {
    const e=document.createElement(type);
    e.className=cls;
    if(type==='button') e.type='button';
    if(label) e.textContent=label;
    return e;
  };
  const icon='<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="1.65" aria-hidden="true"><path d="M6 4a1.5 1.5 0 0 1 1.5-1.5h9A1.5 1.5 0 0 1 18 4v16.5l-6-4-6 4z"/></svg>';
  const stash = element('button','shelf-open');
  stash.innerHTML=icon;
  stash.title='我的选材';
  stash.setAttribute('aria-haspopup','dialog');
  box.querySelector('.search-open').after(stash);
  const panel=element('dialog','materials-shelf');
  panel.setAttribute('aria-labelledby','saved-heading');
  panel.innerHTML='<div class="shelf-title"><h2 id="saved-heading">我的选材</h2><button type="button" class="shelf-close" aria-label="关闭收藏" autofocus>×</button></div><p class="shelf-help"></p><ul class="shelf-list"></ul><div class="shelf-actions"></div>';
  const toast=element('div','shelf-note');
  toast.setAttribute('role','status');
  document.body.append(panel,toast);
  const list=panel.querySelector('ul');
  const help=panel.querySelector('p');
  const actions=panel.querySelector('.shelf-actions');
  let saved=new Set(),picked=new Set(),persistent=true,clearNote;
  function reload(){
    try {
      const ids=JSON.parse(localStorage.getItem(storageKey)||'[]');
      saved=new Set(Array.isArray(ids)?ids.filter(id=>catalog.has(id)):[]);
    } catch { persistent=false; }
  }
  function notify(msg){
    clearTimeout(clearNote); toast.textContent=msg;
    clearNote=setTimeout(()=>{toast.textContent='';},2300);
  }
  function reflect(){
    stash.setAttribute('aria-label','我的选材，已收藏 '+saved.size+' 款');
    if(saved.size) stash.dataset.count=saved.size;
    else delete stash.dataset.count;
    for(const btn of document.querySelectorAll('.save-grade')){
      const item=catalog.get(btn.dataset.save);
      if(!item) continue;
      const yes=saved.has(item.slug);
      btn.title=(yes?'取消收藏 ':'收藏 ')+item.name;
      btn.setAttribute('aria-label',btn.title);
      btn.setAttribute('aria-pressed',String(yes));
    }
  }
  function toggle(id){
    if(!catalog.has(id))return;
    if(persistent)reload();
    if(saved.has(id)){ saved.delete(id); picked.delete(id); }
    else saved.add(id);
    try {localStorage.setItem(storageKey,JSON.stringify([...saved]));persistent=true;}
    catch {persistent=false;}
    reflect();
    if(!panel.open)notify((saved.has(id)?'已收藏 ':'已取消收藏 ')+catalog.get(id).name+(persistent?'':' · 仅本页有效'));
  }
  function saveButton(id){
    const b=element('button','save-grade');
    b.dataset.save=id;
    b.innerHTML=icon;
    b.onclick=()=>toggle(id);
    return b;
  }
  for(const row of document.querySelectorAll('#result-list [data-grade]')){
    if(catalog.has(row.dataset.grade))row.querySelector('.grade-actions')?.append(saveButton(row.dataset.grade));
  }
  const detail=document.querySelector('.pd-hero .pd-actions a[href*="product="]');
  if(detail){
    const headline=document.querySelector('.pd-hero h1');
    const sync=()=>{
      const id=new URL(detail.href).searchParams.get('product');
      headline.querySelector('.save-grade')?.remove();
      if(catalog.has(id)) headline.append(saveButton(id));
      reflect();
    };
    sync();
    window.addEventListener('hashchange',sync);
    window.addEventListener('pageshow',sync);
    for(const a of document.querySelectorAll('.pack-list .bag-row')){
      const key='hi-wax-'+a.querySelector('strong').textContent.toLowerCase();
      if(!catalog.has(key))continue;
      const group=element('div','save-wrap');
      a.before(group);group.append(a,saveButton(key));
    }
  }
  const anchor=(label,href,cls='')=>{
    const a=element('a',cls,label);
    a.href=root+href;
    return a;
  };
  function updateActions(){
    const ids=[...picked].filter(id=>saved.has(id));
    actions.replaceChildren();
    if(!saved.size){
      help.textContent='在产品中心或牌号详情点收藏图标，下次可以从这里继续选材。';
      actions.append(anchor('去产品中心','products/index.html','shelf-primary'));
      return;
    }
    help.textContent=(persistent?'仅保存在此浏览器。':'当前无法长期保存。')+'勾选最多 3 款，可对比参数或一起询价。';
    for(const input of list.querySelectorAll('input'))input.disabled=ids.length>=3&&!input.checked;
    actions.append(element('span','','已选 '+ids.length+' / 3'));
    if(!ids.length){actions.append(anchor('继续选材','products/index.html'));return;}
    if(ids.length>1)actions.append(anchor('对比参数','products/index.html?compare='+ids.join(',')));
    const param=(ids.length>1?'products=':'product=')+ids.join(',');
    actions.append(anchor('申请资料','contact/index.html?intent=document&'+param),
      anchor(ids.length>1?'合并询价':'产品询价','contact/index.html?intent=price&'+param,'shelf-primary'));
  }
  function draw(){
    list.replaceChildren();
    for(const id of saved){
      const row=element('li','');
      const p=catalog.get(id);
      const check=element('input','');
      check.type='checkbox';
      check.checked=picked.has(id);
      check.setAttribute('aria-label','选择 '+p.name);
      check.onchange=()=>{if(check.checked)picked.add(id);else picked.delete(id);updateActions();};
      const link=anchor(p.name,p.href);
      link.append(element('small','',p.kind));
      const remove=element('button','shelf-remove','移除');
      remove.setAttribute('aria-label','移除 '+p.name);
      remove.onclick=()=>{
        const index=[...list.children].indexOf(row);
        toggle(id);draw();
        (list.children[Math.min(index,list.children.length-1)]?.querySelector('button')||panel.querySelector('.shelf-close')).focus();
      };
      row.append(check,link,remove);list.append(row);
    }
    updateActions();
  }
  panel.querySelector('.shelf-close').onclick=()=>panel.close();
  panel.addEventListener('click',e=>{
    const r=panel.getBoundingClientRect();
    if(e.target===panel&&(e.clientX<r.x||e.clientX>r.right||e.clientY<r.y||e.clientY>r.bottom)) panel.close();
  });
  stash.onclick=()=>{
    if(persistent)reload();
    if(typeof showMenu==='function')showMenu(false);
    if(typeof showSearch==='function')showSearch(false);
    picked=new Set(saved.size<=3?saved:[]);
    draw();panel.showModal();
  };
  function syncAll(){
    if(persistent)reload();reflect();
    if(panel.open){picked=new Set([...picked].filter(id=>saved.has(id)));draw();}
  }
  window.addEventListener('storage',e=>{if(!e.key||e.key===storageKey)syncAll();});
  window.addEventListener('pageshow',syncAll);
  syncAll();
})();
