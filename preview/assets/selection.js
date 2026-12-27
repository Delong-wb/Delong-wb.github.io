(() => {
  const bySlug=new Map(grades.filter(p=>Object.hasOwn(specRows,p.slug)).map(p=>[p.slug,p]));
  const valid = raw => [...new Set(raw.split(','))].filter(key=>bySlug.has(key)).slice(0,3);
  const key='dl-compare-v1';
  function recall() {
    try {return valid(sessionStorage.getItem(key) || '');} catch {return [];}
  }
  const initial=valid(params.get('compare')||'');
  let selected=initial.length ? initial : recall();
  const make=(tag,label='',cls='')=>{
    const el=document.createElement(tag);
    el.className=cls;
    el.textContent=label;
    if(tag==='button') el.type='button';
    return el;
  };
  const strip=make('aside','','selection-strip');
  strip.setAttribute('aria-label','已选产品');
  strip.innerHTML='<div class="wrap"><button type="button" class="selection-count"></button><div class="selection-names"></div><button class="selection-reset" type="button">清空</button><button class="selection-view" type="button">参数对比</button><a class="selection-ask">合并询价</a><span role="status"></span></div>';
  const panel=make('dialog','','spec-panel');
  panel.setAttribute('aria-labelledby','compare-title');
  panel.innerHTML='<div class="compare-heading"><h2 id="compare-title">产品对比</h2><button type="button" class="export-specs">导出表格</button><button class="close-specs" type="button" aria-label="关闭对比" autofocus>×</button></div><div class="comparison-body" tabindex="0"></div><div class="compare-end"><span>各项以原测试条件为准。空白项不代表数值为零。</span><a class="selection-doc">申请资料</a><a class="selection-ask">合并询价</a></div>';
  document.body.append(strip,panel);
  const count=one('.selection-count'),names=one('.selection-names'),region=one('.comparison-body');
  const status=strip.querySelector('[role=status]');
  const defaultAnchor = one('.matches') || one('.pd-hero');
  let statusTimer;
  function placeTray(anchor = defaultAnchor) {
    if (anchor.nextElementSibling !== strip) anchor.after(strip);
  }
  function inform(text) {
    clearTimeout(statusTimer);
    status.textContent = text;
    statusTimer = setTimeout(() => {status.textContent='';}, 3200);
  }
  placeTray();
  if (finder) {
    finder.addEventListener('input',()=>placeTray());
    one('#clear-products').addEventListener('click',()=>placeTray());
    all('[data-product-filter]').forEach(field=>field.addEventListener('change',()=>placeTray()));
  }

  const note=panel.querySelector('.compare-end span');
  const inquire=intent=>root+'contact/index.html?intent='+intent+'&'+(selected.length>1?'products=':'product=')+selected.join(',');
  function remove(id) {
    selected=selected.filter(item=>item!==id);
    render();
    if (panel.open) {
      if(selected.length) {drawTable();one('.close-specs').focus();}
      else panel.close();
    }
  }
  function render(){
    status.textContent='';
    try{sessionStorage.setItem(key,selected.join(','));}catch{}
    document.body.classList.toggle('has-selections',Boolean(selected.length));
    strip.hidden=!selected.length;
    count.textContent='已选 '+selected.length+' 款';
    names.replaceChildren();
    for(const id of selected){
      const name=bySlug.get(id).name;
      const del=make('button',name+'  ×');
      del.setAttribute('aria-label','移除 '+name);
      del.onclick=()=>remove(id);
      names.append(del);
    }
    for(const t of all('.select-product')){
      const on=selected.includes(t.dataset.id);
      t.textContent=on?'✓ 已选中':'+ 加入对比';
      t.setAttribute('aria-pressed',String(on));
      t.setAttribute('aria-label',(on?'取消对比 ':'加入对比 ')+bySlug.get(t.dataset.id).name);
    }
    all('.selection-ask').forEach(a=>{
      a.href=inquire('price');
      a.textContent=selected.length>1?'合并询价':'产品询价';
    });
    one('.selection-doc').href=inquire('document');
    one('.selection-view').textContent=selected.length>1?'参数对比':'再选一款';
  }
  function drawTable(){
    const items=selected.map(id=>bySlug.get(id));
    const table=make('table');
    table.setAttribute('aria-label','所选材料与公开信息');
    table.style.setProperty('--items',items.length);
    table.dataset.size=items.length;
    const head=table.createTHead().insertRow();
    const col=make('th','产品');col.scope='col';head.append(col);
    for (const p of items){
      const th=make('th');
      th.scope='col';
      const a=make('a');
      const mark=p.name.replace(/ 蜡$/, '').lastIndexOf(' ');
      if(mark>0) a.append(make('span',p.name.slice(0,mark)+' '));
      a.append(make('span',p.name.slice(mark+1)+' ↗'));
      a.href=root+p.href;
      const button=make('button','移除');
      button.setAttribute('aria-label','移除 '+p.name);
      button.onclick=()=>remove(p.slug);
      th.append(a,button);
      head.append(th);
    }
    const body=table.createTBody();
    function line(title,values){
      const tr=body.insertRow();
      const [prop,unit]=title.split('（');
      const label=make('th',prop);
      if(unit)label.append(make('small',unit.replace('）','')));
      label.scope='row';
      tr.append(label);
      for(const value of values){
        const td=tr.insertCell();
        if(!value){td.textContent='—';td.className='missing';continue;}
        const [v,test]=value;
        td.textContent=v;
        if(test) td.append(make('small',test));
      }
    }
    line('材料类型',items.map(p=>[p.kind]));
    line('用途',items.map(p=>[p.use]));
    // Preserve distinct test conditions even for repeated names, e.g. penetration at three temperatures.
    const grouped=new Map();
    items.forEach((p,idx)=>{
      const seen=new Map();
      for(const [title,val,test] of specRows[p.slug]){
        const n=seen.get(title)||0;
        seen.set(title,n+1);
        const id=title+'|'+n;
        if(!grouped.has(id)) grouped.set(id,{title,values:Array(items.length).fill(null)});
        grouped.get(id).values[idx]=[val,test];
      }
    });
    const rows=[...grouped.values()];
    const freq=row=>row.values.filter(Boolean).length;
    rows.sort((a,b)=>freq(b)-freq(a));
    const shared=rows.filter(row=>freq(row)===items.length);
    for(const row of shared)line(row.title,row.values);
    const different=rows.filter(row=>freq(row)<items.length);
    if(different.length){
      const tr=body.insertRow();
      const label=make('th','各自资料');
      label.scope='row';tr.append(label);
      for(let i=0;i<items.length;i++){
        const cell=tr.insertCell();
        for(const row of different){
          const value=row.values[i];
          if(!value)continue;
          const section=make('div','','individual-fact');
          section.append(make('strong',row.title),make('span',value[0]));
          if(value[1])section.append(make('small',value[1]));
          cell.append(section);
        }
        if(!cell.children.length)cell.textContent='无其他列项';
      }
    }
    note.textContent=items.length===1?'再选一款即可对比。':different.length?'各自资料按产品分列，不能按行对照。':'选型参考，采购规格以双方确认文件为准。';
    panel.querySelector('.export-specs').onclick=()=>{
      const csv=[['产品',...items.map(p=>p.name)],['材料类型',...items.map(p=>p.kind)],['用途',...items.map(p=>p.use)]];
      for(const row of rows){
        csv.push([row.title,...row.values.map(v=>v?v[0]:'')]);
        if(row.values.some(v=>v?.[1]))csv.push([row.title+' · 条件或备注',...row.values.map(v=>v?v[1]:'')]);
      }
      csv.push(['德尔隆官网资料摘录，空白表示该表未列出。不同测试条件须另行核对，不替代厂家 TDS、SDS 或批次 COA。']);
      const escape=value=>'"'+String(value).replace(/^(?=[=+@-])/,"'").replaceAll('"','""')+'"';
      const data=csv.map(cells=>cells.map(escape).join(',')).join('\r\n');
      const download=document.createElement('a');
      download.href=URL.createObjectURL(new Blob(['\ufeff',data],{type:'text/csv;charset=utf-8'}));
      download.download='德尔隆_'+items.map(p=>p.slug).join('_')+'.csv';
      panel.append(download);download.click();download.remove();
      setTimeout(()=>URL.revokeObjectURL(download.href),30000);
    };
    one('#compare-title').textContent=items.length>1?'产品对比':'已选产品';
    region.replaceChildren(table);
    region.scrollTo(0,0);
  }
  function view(){
    if(!selected.length)return;
    drawTable();
    panel.showModal();
  }
  panel.querySelector('.close-specs').onclick=()=>panel.close();
  panel.onclick=e=>{if(e.target===panel && (e.clientX<panel.getBoundingClientRect().left||e.clientX>panel.getBoundingClientRect().right||e.clientY<panel.getBoundingClientRect().top||e.clientY>panel.getBoundingClientRect().bottom))panel.close();};
  count.onclick=view;
  one('.selection-reset').onclick=()=>{selected=[];render();};
  one('.selection-view').onclick=()=>{
    if(selected.length>1)return view();
    if(!finder){location.href=root+'products/index.html?compare='+selected[0];return;}
    one('#clear-products').click();
    finder.scrollIntoView({block:'center'});
    inform('可继续搜索，已选产品会保留');
  };
  function toggle(id,anchor) {
    if(selected.includes(id)) return remove(id);
    placeTray(anchor);
    if(selected.length===3) inform('最多对比 3 款，请先移除一款');
    else {
      selected.push(id);
      render();
    }
    strip.scrollIntoView({block:'nearest'});
  }
  function buttonFor(id) {
    const btn=make('button','','select-product');
    btn.dataset.id=id;
    btn.onclick=()=>toggle(btn.dataset.id,btn.closest('[data-grade]') || defaultAnchor);
    return btn;
  }
  if(finder){
    for (const row of all('#result-list [data-grade]')) {
      if(bySlug.has(row.dataset.grade))row.querySelector('.grade-actions').append(buttonFor(row.dataset.grade));
    }
    const group=make('button','','batch-view');
    one('.matches').insertBefore(group,one('#clear-products'));
    const sync=()=>{
      const matches=batchMatch(finder.value);
      const show=matches.length>1&&matches.length<=3&&matches.every(p=>bySlug.has(p.slug)&&!one('[data-grade="'+p.slug+'"]').hidden);
      group.hidden=!show;
      if(!show)return;
      group.textContent='对比这 '+matches.length+' 款';
      group.onclick=()=>{selected=matches.map(p=>p.slug);render();view();};
    };
    finder.addEventListener('input',sync);
    one('#clear-products').addEventListener('click',sync);
    all('[data-product-filter]').forEach(field=>field.addEventListener('change',sync));
    sync();
  } else {
    const anchor=one('.pd-hero .pd-actions');
    const link=anchor.querySelector('a[href*="product="]');
    function updateButton(){
      const id=new URL(link.href).searchParams.get('product');
      anchor.querySelector('.select-product')?.remove();
      if(bySlug.has(id)) anchor.append(buttonFor(id));
      render();
    }
    updateButton();
    window.addEventListener('hashchange',updateButton);
  }
  render();
  if(initial.length>1)view();
  window.addEventListener('pageshow',ev=>{
    if(ev.persisted){selected=recall();render();if(panel.open){if(selected.length)drawTable();else panel.close();}}
  });
})();
