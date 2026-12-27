const root = document.body.dataset.root;
const one = selector => document.querySelector(selector);
const all = selector => Array.from(document.querySelectorAll(selector));
const menu = one('#site-nav');
const searchPanel = one('#site-search');
const searchToggle = one('.search-open');
const menuToggle = one('.nav-open');
const mast = one('.mast');

// Keep the original photo link usable if native dialogs are unavailable.
if (one('[data-photo]') && typeof HTMLDialogElement !== 'undefined') {
  const view = document.createElement('dialog');
  view.className = 'photo-view';
  view.setAttribute('aria-labelledby', 'photo-name');
  view.innerHTML = '<header><h2 id="photo-name"></h2><button type="button" class="photo-scale">原尺寸</button><button type="button" class="end-view" autofocus aria-label="关闭图片">×</button></header><div class="zoom-body"></div>';
  document.body.append(view);
  const body = view.querySelector('.zoom-body');
  const scale = view.querySelector('.photo-scale');
  function resizePhoto(ev) {
    const photo = body.firstElementChild;
    if (!photo) return;
    const box = photo.getBoundingClientRect();
    const pinpoint = ev.target === photo;
    const x = pinpoint ? (ev.clientX-box.left)/box.width : .5;
    const y = pinpoint ? (ev.clientY-box.top)/box.height : .5;
    const actual = body.classList.toggle('actual');
    scale.textContent = actual ? '适应窗口' : '原尺寸';
    scale.setAttribute('aria-pressed',String(actual));
    body.scrollLeft = actual ? x*photo.clientWidth-body.clientWidth/2 : 0;
    body.scrollTop = actual ? y*photo.clientHeight-body.clientHeight/2 : 0;
  }
  scale.onclick = resizePhoto;
  view.querySelector('.end-view').onclick = () => view.close();
  view.onclick = ev => { if (ev.target === view || ev.target === body) view.close(); };
  view.onclose = () => { body.replaceChildren(); };
  all('[data-photo]').forEach(link => {
    link.addEventListener('click',event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      const picture = new Image();
      picture.alt = link.querySelector('img').alt;
      picture.src = link.href;
      picture.onclick = resizePhoto;
      view.querySelector('h2').textContent = link.dataset.photo;
      body.replaceChildren(picture);
      body.classList.remove('actual');
      scale.textContent = '原尺寸';
      scale.setAttribute('aria-pressed','false');
      view.showModal();
    });
  });
}
const navSections = all('.nav-item:has(.subnav)');
const wideNav = window.matchMedia('(min-width:1061px)');
// Reserve actual space below the masthead. Links still go directly to the directory.
function setSection(current) {
  navSections.forEach(item => {
    const open = item === current;
    item.classList.toggle('expanded',open);
    item.querySelector('.nav-disclosure').setAttribute('aria-expanded',String(open));
    item.querySelector('.subnav').hidden = !open;
  });
  reserveSection();
}
function reserveSection() {
  const open = mast.querySelector('.expanded .subnav');
  mast.style.paddingBottom = open && wideNav.matches ? open.offsetHeight+'px' : '';
}
navSections.forEach((item,index) => {
  const link = item.firstElementChild;
  const section = item.querySelector('.subnav');
  section.id = 'nav-section-'+index;
  section.hidden = true;
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'nav-disclosure';
  toggle.setAttribute('aria-expanded','false');
  toggle.setAttribute('aria-controls',section.id);
  toggle.setAttribute('aria-label',link.textContent.trim()+'分类');
  toggle.append(link.querySelector('svg'));
  link.after(toggle);
  toggle.addEventListener('click', () => {
    showSearch(false);
    setSection(item.classList.contains('expanded') ? null : item);
  });
  item.addEventListener('keydown', event => {
    if (event.key === 'ArrowDown' && !section.contains(event.target) && wideNav.matches) {
      event.preventDefault();
      showSearch(false);
      setSection(item);
      section.querySelector('a').focus();
    }
  });
});
function showMenu(open) {
  menu.classList.toggle('open', open);
  menuToggle.setAttribute('aria-expanded', String(open));
}
function showSearch(open) {
  searchPanel.hidden = !open;
  searchToggle.setAttribute('aria-expanded', String(open));
  searchToggle.setAttribute('aria-label', open ? '关闭搜索' : '打开搜索');
  if (open) searchPanel.querySelector('input').focus();
}
function closePanels() {
  setSection(null);
  showMenu(false);
  showSearch(false);
}
wideNav.addEventListener('change',closePanels);
window.addEventListener('resize',reserveSection);
document.fonts.ready.then(reserveSection);
menuToggle.addEventListener('click', () => {
  showSearch(false);
  showMenu(!menu.classList.contains('open'));
});
searchToggle.addEventListener('click', () => {
  setSection(null);
  showMenu(false);
  showSearch(searchPanel.hidden);
});
document.addEventListener('click', event => {
  if (!event.target.closest('.mast')) closePanels();
  else if (!event.target.closest('.nav-item, .nav-open, .search-open, #site-search')) closePanels();
  all('.quick-search').forEach(form => {
    if (!form.contains(event.target)) form.querySelector('.suggest').hidden = true;
  });
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  const expanded = mast.querySelector('.expanded .nav-disclosure');
  if (expanded) expanded.focus();
  if (!searchPanel.hidden) searchToggle.focus();
  if (menu.classList.contains('open')) menuToggle.focus();
  closePanels();
  all('.suggest').forEach(list => list.hidden = true);
});
all('.app-row button').forEach(toggle => {
  toggle.addEventListener('click', () => {
    const expand = toggle.getAttribute('aria-expanded') !== 'true';
    all('.app-row button').forEach(other => {
      const active = expand && toggle === other;
      other.setAttribute('aria-expanded',String(active));
      document.getElementById(other.getAttribute('aria-controls')).hidden = !active;
    });
    if (expand) {
      const picture = one('.app-visual img');
      picture.src = root+'assets/photos/'+toggle.dataset.image+'.webp';
      picture.alt = toggle.dataset.imageAlt;
      const caption = picture.parentElement.querySelector('.app-caption');
      if (caption) caption.textContent = picture.alt;
    }
  });
});

const params = new URLSearchParams(location.search);
const normalize = value => String(value || '').replace(/[®™]/gu,'').normalize('NFKC').toLowerCase()
  .replace(/[\s·\-—–‐‑._，,、/（）()]+/gu,'');
const gradeAliases = {
  'hd-s':['hds','硫化锌','zns','萨克图立'],
  'hnp-11':['hnp11','日本精蜡','日本精蝋','精制石蜡'],
  'hi-wax-1105a':['1105a'], 'hi-wax-4202e':['4202e'], 'hi-wax-405mp':['405mp'],
  'ac-307':['ac307','ac307a'], 'nav101':['nav101'], 'cr-60-2':['cr602'],
  'sipernat-622s':['622s','sipernat622s'], 'carnauba-wax-t1':['棕榈蜡t1','t1','carnaubawaxtype1'],
  'ebs':['ebs','ebssf'], 'crodamide-series':['crodamide'],
  'basf-eva3-wax':['eva3','eva3蜡','eva3wax','basfeva3','luwaxeva3','露滑素eva3'],
  'bdo':['14butanediol'], 'glycerol':['丙三醇','glycerin','glycerine']
};
// Match whole headings against filter codes, not fragments of a group name.
const categoryNames = {
  family: {
    powder:['功能颜料与粉体'], wax:['蜡类材料'],
    additive:['加工与表面助剂','成核与加工助剂'], extended:['扩展询供材料']
  },
  function: {
    white:['白色颜料','白色颜料与无机粉体'], abrasion:['低磨耗'],
    flow:['白色颜料与无机粉体','助流 / 抗结块 / 载液'],
    dispersion:['分散 / 界面'], lubrication:['润滑 / 脱模'], nucleation:['成核 / 结晶'],
    slip:['爽滑 / 开口','爽滑与开口助剂','薄膜爽滑与开口助剂'],
    thermal:['熔融 / 热行为','热行为']
  },
  application: {
    reinforced:['玻纤增强塑料','玻纤增强','玻纤'], masterbatch:['色母 / 颜填料','色母','颜填料'],
    pvc:['PVC'], polyester:['PET / PBT','PET','PBT'], powder:['粉体 / 载液'],
    coatings:['涂料 / 油墨','涂料','油墨'], film:['薄膜 / 包装','薄膜'], printing:['打印耗材 / 热熔','打印耗材']
  }
};
const grades = catalogData.map(p => ({
  ...p,
  categories:Object.entries(categoryNames).flatMap(([field,labels]) =>
    p[field].split(' ').flatMap(code => labels[code] || [])).map(normalize),
  key:[p.name,p.kind,p.use,p.search,p.slug].map(normalize).join('|'),
  aliases:[normalize(p.name),normalize(p.slug),...(gradeAliases[p.slug] || [])]
}));
function matchesTerm(p,term) {
  // PE and PP in PET, SIPERNAT, Nippon or Type are not polymer keywords.
  if (term==='pe' || term==='pp') {
    return p.kind.includes(term==='pe' ? '聚乙烯' : '聚丙烯') ||
      p.use.toLowerCase().split(/[^a-z]+/).includes(term);
  }
  if (term==='无机粉体') return p.categories.includes('白色颜料与无机粉体');
  return p.categories.includes(term) || p.key.includes(term);
}
function matchRank(p,query) {
  const text = query.replace(/粘度/g,'黏度').replace(/pe\s*蜡/gi,'聚乙烯蜡');
  const value = normalize(text);
  if (!value) return query.trim() ? 0 : 1;
  // A bag without a grade cannot establish a grade or supply commitment.
  if (value==='实拍' || value==='材料实拍') return p.photo || ['hd-s','hnp-11','hi-wax-1105a','hi-wax-4202e','hi-wax-405mp','nav101'].includes(p.slug) ? 2 : 0;
  // An explicit grade takes precedence over a general material alias.
  const codes = text.normalize('NFKC').toLowerCase().replace(/[‐‑–—]/g,'-');
  // EVA alone is ambiguous. An explicit resin request must never select the wax.
  if (p.slug==='basf-eva3-wax') {
    if (/树脂|resin|塑料颗粒|发泡料/.test(value)) return 0;
    if (/luwax(?!eva)[a-z0-9]/.test(value)) return 0;
    if (value.includes('eva') && !/eva(?:3(?:wax|powder|granules|pulver)?(?![a-z0-9])|(?:共聚)?蜡|wax)/.test(value)) return 0;
  }
  if (p.slug==='hd-s') {
    const grade = codes.match(/(?:^|[^a-z0-9])hd[\s._-]*([a-z0-9]+(?:-[a-z0-9]+)*)/);
    if (grade && grade[1]!=='s') return 0;
  }
  if (/(?:sachtolith|硫化锌|zns)[®\s-]*l(?:$|[^a-z0-9])/.test(codes)) return 0;
  if (p.slug==='hnp-11') {
    const grade = codes.match(/hnp[\s._-]*(\d{2,}[a-z0-9]*(?:-[a-z0-9]+)*)/);
    if (grade && grade[1]!=='11') return 0;
  }
  if (p.slug==='carnauba-wax-t1' || p.slug==='field-starlight') {
    const types=[...value.matchAll(/(?:type|t)(\d+[a-z0-9]*)/g)];
    if (types.some(m=>m[1]!=='1') || (types.length && p.photo)) return 0;
  }
  if (p.slug==='nav101' && /nav101(?!pwd(?![a-z0-9]))[a-z0-9]/.test(value)) return 0;
  if (p.slug==='crodamide-series' && /croda(?!mide)(?![a-z])/.test(value)) return 0;
  if (p.aliases.includes(value)) return 4;
  // Match codes embedded in a sentence, but do not turn HD-SX into HD-S.
  const tokens=text.normalize('NFKC').toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  if (p.aliases.some(alias => alias.length>=3 && value.includes(alias) &&
      (!/^[a-z0-9]+$/.test(alias) || tokens.some((_,i) =>
        [1,2,3,4].some(n => tokens.slice(i,i+n).join('')===alias))))) return 3;
  if (matchesTerm(p,value)) return 2;
  const words = text.replace(/([a-z0-9])(?=[\u4e00-\u9fff])/gi,'$1 ')
    .replace(/([\u4e00-\u9fff])(?=[a-z0-9])/gi,'$1 ')
    .split(/[\s,，、/]+/u).map(normalize).filter(Boolean);
  return words.length && words.every(word => matchesTerm(p,word)) ? 1 : 0;
}
// A list of exact codes is an OR search. Descriptive searches keep the original ranking.
function batchMatch(query) {
  // Keep the locant in 1,4-丁二醇 intact when splitting lists of materials.
  const text = query.trim().replace(
    /(^|\D)[1１]\s*[,，]\s*[4４](?=\s*[-‐‑–—－]?\s*(?:丁二醇|butanediol))/gi,
    (_, prefix) => prefix+'14'
  );
  const pieces = text.split(/[,，、；;\n]+/u);
  const keys = pieces.length>1 ? pieces : text.split(/\s+/u);
  if(keys.length<2 || keys.length>24) return [];
  const result=new Set();
  for (const raw of keys) {
    const key=normalize(raw);
    if(!key) continue;
    const hits=grades.filter(p=>p.aliases.includes(key));
    if(hits.length!==1) return [];
    result.add(hits[0]);
  }
  return [...result];
}

function searchProducts(query, list = grades) {
  // The catalogue order is editorial. Only rank actual search results.
  if (!query.trim()) return list.map(product=>({product,rank:1}));
  const several = batchMatch(query);
  if (several.length>1) return several.filter(p=>list.includes(p)).map(product=>({product,rank:4}));
  // Optislip links to family references only, never a confirmed equivalent grade.
  const referenceOnly = normalize(query).includes('optislip');
  return list.map(product => ({product,referenceOnly,rank:matchRank(product,query)}))
    .filter(item => item.rank > 0).sort((a,b) => b.rank-a.rank ||
      Number(b.product.href.startsWith('products/')) - Number(a.product.href.startsWith('products/')));
}
function singleMatch(results) {
  if (results[0]?.referenceOnly || results[0]?.product.photo) return false;
  return results.length === 1 || (results[0]?.rank >= 3 && results[1]?.rank < results[0]?.rank);
}
all('.quick-search').forEach(form => {
  const input = form.querySelector('input');
  const list = form.querySelector('.suggest');
  function suggest() {
    list.replaceChildren();
    list.hidden = !input.value.trim();
    if (list.hidden) return;
    const results = searchProducts(input.value).slice(0,5);
    for (const {product} of results) {
      const link = document.createElement('a');
      link.href = root+product.href;
      link.textContent = product.name;
      const sub = document.createElement('span');
      sub.textContent = results[0].referenceOnly ? '酰胺类参考资料 · 牌号待核' : product.kind;
      link.append(sub);
      list.append(link);
    }
    if (!results.length) {
      const link = document.createElement('a');
      link.href = root+'contact/index.html?intent=alternative&product='+encodeURIComponent(input.value);
      link.textContent = '未找到对应牌号，联系业务核对';
      list.append(link);
    }
  }
  input.addEventListener('input',suggest);
  input.addEventListener('focus',suggest);
  form.addEventListener('keydown',event => {
    const links = Array.from(list.querySelectorAll('a'));
    if (!links.length || list.hidden) return;
    const index = links.indexOf(document.activeElement);
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      (links[index+step] || input).focus();
    }
  });
  form.addEventListener('submit',event => {
    const query = input.value.trim();
    const hits = searchProducts(query);
    if (query && singleMatch(hits)) {
      event.preventDefault();
      location.href = root+hits[0].product.href;
    }
  });
});
const finder=one('#product-search');
if (finder) {
  const filters=all('[data-product-filter]');
  const rows=new Map(all('[data-grade]').map(el => [el.dataset.grade,el]));
  const details = one('#result-list');
  const requests = one('#inquiry-list');
  function filterProducts() {
    const type=one('[data-product-filter="family"]');
    const fn=one('[data-product-filter="function"]');
    const category=fn.value==='slip' && ['all','additive'].includes(type.value) ? 'slip' : type.value;
    const label=one('.current-line');
    one('.catalog').dataset.line=({powder:'mineral',wax:'wax',additive:'modifier',slip:'film'})[category] || '';
    label.textContent=category==='slip' ? '薄膜爽滑与开口助剂' : type.selectedOptions[0].textContent;
    label.hidden=category==='all';
    const active=grades.filter(p => filters.every(field => field.value==='all' ||
      p[field.dataset.productFilter].split(' ').includes(field.value)));
    const items=searchProducts(finder.value,active);
    rows.forEach(row => row.hidden = true);
    const browsing = !finder.value.trim() && filters.every(field=>field.value==='all');
    let listed = 0;
    let inRequestSection = 0;
    for (const {product} of items) {
      const row=rows.get(product.slug);
      row.hidden=false;
      const hasDetail=product.href.startsWith('products/');
      if (hasDetail) listed++;
      // Keep the PP inquiry row near the top without counting it as a published grade.
      if (hasDetail || (browsing && product.slug==='field-pp')) {
        details.append(row);
      } else {
        requests.append(row);
        inRequestSection++;
      }
    }
    const other = items.length - listed;
    details.hidden = listed === 0;
    const range = one('.inquiry-range');
    range.hidden = inRequestSection === 0;
    const pictures = ['实拍','材料实拍'].includes(normalize(finder.value));
    range.querySelector('h2').textContent = pictures ? '材料实拍与咨询' : '其他材料咨询';
    if (pictures && range.previousElementSibling === details) details.before(range);
    if (!pictures && range.nextElementSibling === details) details.after(range);
    one('#product-count').textContent = [listed && listed+' 个产品条目', other && other+' 项材料咨询'].filter(Boolean).join(' · ') || '无匹配结果';
    if (items[0]?.referenceOnly) one('#product-count').textContent = items.length+' 项酰胺类参考资料 · 牌号对应关系待核';
    one('#empty-state').hidden=items.length>0;
    const ask=one('#ask-unmatched');
    const term=items.length?'':finder.value.trim();
    ask.textContent=term?'核对所询材料':'询问替代材料';
    ask.href=term ? root+'contact/index.html?intent=technical&product='+encodeURIComponent(term) :
      root+'contact/index.html?intent=alternative';
    return items;
  }
  function sync() {
    const url = new URL(location.href);
    url.search='';
    if (finder.value.trim()) url.searchParams.set('q',finder.value.trim());
    for (const field of filters) if (field.value!=='all') url.searchParams.set(field.dataset.productFilter,field.value);
    if (location.protocol!=='file:') history.replaceState(null,'',url);
    filterProducts();
  }
  finder.value=params.get('q') || '';
  for (const field of filters) {
    const legacy={pigment:'powder',engineering:'additive',food:'extended'};
    const key=field.dataset.productFilter;
    const wanted=params.get(key) || (key==='family' ? legacy[params.get('category')] : '');
    if ([...field.options].some(option=>option.value===wanted)) field.value=wanted;
    field.addEventListener('change',sync);
  }
  finder.addEventListener('input',sync);
  finder.addEventListener('keydown',event=>{
    if (event.key==='Enter' && !event.isComposing) {
      const items=filterProducts();
      if (singleMatch(items)) location.href=root+items[0].product.href;
    }
  });
  one('#clear-products').onclick=()=>{
    finder.value='';
    filters.forEach(field=>field.value='all');
    sync();
    finder.focus();
  };
  filterProducts();
}
const documents=one('#document-search');
if (documents) {
  const index=one('.sheet-index');
  const rows=all('[data-document]');
  function showDocuments() {
    const query=documents.value.normalize('NFKC').trim();
    const files=/msds|sds|安全技术说明书|安全数据表|tds|技术数据表/ig;
    const kind=query.match(files)?.[0];
    const type=kind ? (/tds|技术数据表/i.test(kind)?'TDS':'SDS') : '';
    const text=query.replace(files,' ').replace(/原厂|厂家|下载|pdf|技术资料/gi,' ').trim();
    const term=normalize(text);
    const matches=new Set(term ? searchProducts(text).map(x=>x.product.slug) : []);
    const rank={direct:0,source:1,request:2};
    // A similar material name or number alone does not identify a document.
    function eligible(row){
      if(!term)return true;
      const slug=row.dataset.slug;
      if(slug==='cr-60-2' && /cr\d/.test(term) && !/cr602(?![a-z0-9])/.test(term))return false;
      if(slug==='hd-s' && /hd[.\s-]*s[\s-]+l\b/i.test(text))return false;
      if(slug==='basf-eva3-wax' && /eva/.test(term) && !matches.has(slug))return false;
      if(slug.startsWith('hi-wax-') && term==='hiwaxseries')return true;
      return matches.has(slug) || normalize(row.dataset.document).includes(term) ||
        (!/\d/.test(term) && normalize(row.textContent).includes(term));
    }
    // Show direct manufacturer PDFs first for a document-type search.
    const priority=row=>rank[row.querySelector('[data-kind="'+type+'"]')?.dataset.access] ?? 3;
    const ordered=type ? [...rows].sort((a,b)=>priority(a)-priority(b)) : rows;
    for(const row of ordered){
      row.hidden=!eligible(row);
      if(index)index.append(row);
    }
    one('#no-document').hidden=rows.some(row=>!row.hidden);
  }
  documents.value=params.get('q')||'';
  documents.addEventListener('input',showDocuments);
  showDocuments();
}
async function copy(value,button,done) {
  try { await navigator.clipboard.writeText(value); button.textContent=done; }
  catch { window.prompt('请复制以下内容',value); }
}

// Keep application context in explicit same-site links, never in global browser storage.
// A fresh visit to the form must stay blank.
const applicationNames = new Map([
  ['glass-fiber-white-pigment','玻纤增强白色体系'],
  ['pvc-lubrication','PVC 外润滑与金属脱模'],
  ['powder-flow','粉体助流与载液'],
  ['pet-pbt-nucleation','PET / PBT 成核与结晶']
]);
const initialTargets = new WeakMap();
function carrySelection() {
  const path=location.pathname;
  const solution=path.match(/\/solutions\/([a-z0-9-]+)\.html$/)?.[1] ||
    (path.includes('/solutions/glass-fiber-guide/') ? 'glass-fiber-white-pigment' : '');
  const product=path.match(/\/(?:products|resources\/briefs)\/([a-z0-9-]+)\.html$/)?.[1];
  const current=product && product!=='index' ? product : '';
  const context=solution || (current && params.get('application'));
  if(!current && !applicationNames.has(context))return;
  // The shared HI-WAX brief is used by three distinct grades. Never infer one
  // from a series-only visit or copy a different grade's explicit CTA.
  let grade=current;
  if(current==='hi-wax-series'){
    const picked=path.includes('/briefs/') ? params.get('grade') : 'hi-wax-'+location.hash.slice(1);
    if(['hi-wax-4202e','hi-wax-405mp','hi-wax-1105a'].includes(picked))grade=picked;
  }
  for(const link of all('a[href]')){
    const url=new URL(initialTargets.get(link) || link.href);
    if(url.origin!==location.origin || url.protocol!==location.protocol)continue;
    const inquiry=/\/contact\/(?:index\.html)?$/.test(url.pathname);
    const target=url.pathname.match(/\/(?:products|resources\/briefs)\/([a-z0-9-]+)\.html$/)?.[1];
    // Don't attach the current project to unrelated navigation or to another grade.
    const related=target && target!=='index' && link.closest('main') &&
      (solution || target===current || (target==='hi-wax-series' && current.startsWith('hi-wax-')));
    if(!inquiry && !related)continue;
    if(!initialTargets.has(link))initialTargets.set(link,link.href);
    if(inquiry && grade && !url.searchParams.has('products') &&
       (!url.searchParams.has('product') || (current==='hi-wax-series' && url.searchParams.get('product')===current))){
      url.searchParams.set('product',grade);
    }
    if(related && target==='hi-wax-series' && url.pathname.includes('/briefs/') && grade && grade!==target){
      url.searchParams.set('grade',grade);
    }
    if(applicationNames.has(context) && !url.searchParams.has('application')){
      url.searchParams.set('application',context);
    }
    link.href=url.href;
  }
}
carrySelection();
if(one('.pd-matrix th[id]')){
  window.addEventListener('hashchange',carrySelection);
  window.addEventListener('pageshow',carrySelection);
}
const quote=one('#quote-form');
if (quote) {
  const chosen=quote.elements.product;
  // These choices carry a text request only. They are not published API products.
  for (const entry of grades.filter(x=>x.photo)) {
    if ([...chosen.options].some(item=>item.dataset.slug===entry.slug)) continue;
    const option=new Option(entry.name,entry.name);
    option.dataset.slug=entry.slug;
    chosen.add(option);
  }
  const grade=(params.get('product') || '').trim().slice(0,120);
  const requested=params.get('intent');
  const intent={price:'价格与交期',technical:'应用选型',sample:'样品与小试',document:'技术资料',alternative:'替代牌号'}[requested];
  if (intent) quote.elements.intent.value=intent;
  const key=normalize(grade);
  if (['bdog','14丁二醇或甘油','14丁二醇甘油'].includes(key)) {
    // An old shared inquiry link does not tell us which material was intended.
    chosen.value='';
    chosen.options[0].textContent='请选择具体材料，或在下方说明';
  } else if (grade) {
    let option=[...chosen.options].find(item=>item.dataset.slug===grade || normalize(item.value)===normalize(grade));
    const matches=searchProducts(grade);
    const exact=matches[0]?.product.aliases.includes(key) && (/[a-z0-9]/.test(key) || key==='丙三醇');
    if (!option && exact && singleMatch(matches)) option=[...chosen.options].find(x=>x.dataset.slug===matches[0].product.slug);
    if (!option) {
      option=new Option(grade,grade);
      chosen.add(option);
    }
    chosen.value=option.value;
  }
}
