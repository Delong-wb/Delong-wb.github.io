/* Uses the same catalogue and alias ranking as the directory and header. */
(() => {
  const photos = {"hd-s": ["assets/photos/dl-bag-hd-s.jpg", "SACHTOLITH® HD-S · 包装实拍", "包装实拍"], "hnp-11": ["assets/photos/dl-bag-hnp-11.jpg", "日本精蜡 HNP-11 · 包装实拍", "包装实拍"], "hi-wax-1105a": ["assets/photos/dl-bag-hi-wax-1105a.jpg", "HI-WAX™ 1105A · 包装实拍", "包装实拍"], "hi-wax-4202e": ["assets/photos/dl-bag-hi-wax-4202e.jpg", "4202E · 牌号近照", "牌号近照"], "hi-wax-405mp": ["assets/photos/dl-bag-hi-wax-405mp.jpg", "HI-WAX™ 405MP · 包装实拍", "包装实拍"], "nav101": ["assets/photos/dl-bag-nav101.jpg", "LICOMONT NAV101 PWD", "包装实拍"], "ac-307": ["assets/photos/pvc-calender.webp", "PVC 片材与金属辊接触示意", "辊面接触示意"], "cr-60-2": ["assets/speed/titanium-dioxide-960.webp", "二氧化钛样品", "类别照片"], "sipernat-622s": ["assets/speed/silica-960.webp", "二氧化硅粉末 · 类别照片", "类别照片"], "crodamide-series": ["assets/photos/film-roll.webp", "透明卷膜与展开的膜边", "薄膜应用示意"], "ebs": ["assets/speed/ebs-960.webp", "乙撑双硬脂酰胺", "材料示意"], "carnauba-wax-t1": ["assets/photos/carnauba.jpg", "棕榈蜡片", "类别照片"]};
  const form = one('#material-search');
  const field = one('#material-input');
  const rows = one('#matched-rows');
  const preview = one('#material-preview');
  const results = one('#material-results');
  const allLink = one('#see-matches');
  const families = one('#material-families');
  const plates = one('#material-plates');
  const make = (tag, text) => {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    return el;
  };
  function showProduct(product) {
    if (preview.dataset.active === product.slug) return;
    preview.dataset.active=product.slug;
    rows.querySelectorAll('a').forEach(link => link.classList.toggle('matched',link.dataset.key === product.slug));
    preview.replaceChildren();
    const image = product.photo ? ['assets/photos/'+product.photo, product.photoAlt, product.photoType] : photos[product.slug];
    const a = make('a');
    a.href = product.href;
    if (!image) {
      a.className='request-only';
      a.append(make('strong',product.referenceName || product.name),
        make('span',product.referenceNote || product.kind),
        make('b',product.href.startsWith('products/') ? '查看产品与资料 ↗' : '咨询该材料 ↗'));
      preview.append(a);
      return;
    }
    const pic = make('img');
    pic.alt = image[1];
    pic.src = image[0];
    if (image[0].includes('/dl-bag-')) a.classList.add('pack-result');
    if (product.photo) a.classList.add('field-result');
    if (product.slug === 'sipernat-622s') pic.classList.add('bottle');
    a.classList.add('material-photo');
    a.setAttribute('aria-label',product.name+(product.photo?' 材料咨询':' 产品详情'));
    a.append(pic);
    const fig = make('figure');
    const caption = make('figcaption');
    const link = make('a', product.photo?'咨询材料 ↗':'查看产品 ↗');
    link.href = product.href;
    caption.append(make('span',product.name+' · '+image[2]),link);
    fig.append(a,caption);
    preview.append(fig);
  }
  function refresh() {
    const query=field.value.trim();
    form.closest('.finder-stage').classList.toggle('is-searching', Boolean(query));
    families.hidden=plates.hidden=Boolean(query);
    preview.hidden=results.hidden=!query;
    rows.replaceChildren();
    preview.replaceChildren();
    delete preview.dataset.active;
    if (!query) return;
    const found=searchProducts(query);
    results.querySelector('[role=status]').textContent=found.length ? '匹配结果  /  '+found.length+' 项' : '暂无匹配的材料';
    allLink.hidden=found.length<=1;
    allLink.href='products/index.html?q='+encodeURIComponent(query);
    const compare = batchMatch(query);
    if (compare.length>=2 && compare.length<=3 && compare.every(p=>p.href.startsWith('products/'))) {
      allLink.href+='&compare='+compare.map(p=>p.slug).join(',');
      allLink.textContent='对比这 '+compare.length+' 款产品 →';
    } else {
      allLink.textContent='查看全部匹配结果 →';
    }
    if(!found.length) {
      const tip=make('p','可换一个关键词，或带上原牌号询价。');
      const ask=make('a','询问这个牌号 ↗');
      ask.href='contact/index.html?intent=technical&product='+encodeURIComponent(query);
      rows.append(tip,ask);
      const browse=make('a','浏览全部产品 →');
      browse.href='products/index.html';
      rows.append(browse);
      preview.hidden=true;
      plates.hidden=true;
      return;
    }
    if (found[0].referenceOnly) rows.append(make('p','以下为酰胺类参考资料，具体牌号对应关系待核。'));
    for (const {product} of found) {
      const a=make('a');
      a.dataset.key=product.slug;
      a.href=product.href;
      a.append(make('strong',product.name),make('span',product.photo || product.href.startsWith('products/') ? product.kind : '材料咨询'),make('b','↗'));
      a.addEventListener('focus',()=>showProduct(product));
      a.addEventListener('pointerenter',()=>showProduct(product));
      rows.append(a);
    }
    if (found.length===1 && !found[0].referenceOnly && found[0].product.href.startsWith('products/')) {
      const item=found[0].product;
      const next=make('a','产品询价 ↗');
      next.href='contact/index.html?product='+encodeURIComponent(item.slug)+'&intent=price';
      next.className='direct-ask';
      rows.append(make('p',item.use),next);
    }
    showProduct(found[0].product);
  }
  function clear() {
    field.value='';
    refresh();
    field.focus({preventScroll:true});
  }
  field.addEventListener('input',e=>{if (!e.isComposing)refresh();});
  field.addEventListener('compositionend',refresh);
  one('#reset-material').onclick=clear;
  form.addEventListener('submit',e=>{
    const q=field.value.trim();
    if(!q){e.preventDefault();field.focus();return;}
    const hits=searchProducts(q);
    if(!hits.length){e.preventDefault();refresh();return;}
    if(singleMatch(hits)){
      e.preventDefault();
      location.href=hits[0].product.href;
    }
  });
  one('.material-desk').addEventListener('keydown',e=>{
    if(e.isComposing||results.hidden)return;
    if(e.key==='Escape'){e.preventDefault();clear();return;}
    if(e.target!==field&&!rows.contains(e.target))return;
    if(!['ArrowDown','ArrowUp'].includes(e.key))return;
    e.preventDefault();
    const items=[field,...rows.querySelectorAll('a')];
    const step=e.key==='ArrowDown'?1:-1;
    items[(items.indexOf(e.target)+step+items.length)%items.length].focus();
  });
  window.addEventListener('pageshow',refresh);
  refresh();
})();
