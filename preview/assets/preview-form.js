(()=>{
 const form=document.getElementById('quote-form');if(!form)return;
 const ask=params.get('file'), details=document.getElementById('order-files');
 if(form.elements.intent.value==='技术资料'){
  details.open=true;
  for(const cb of form.querySelectorAll('input[name=documents]'))cb.checked=cb.value===ask;
 }
 function counts(){
   const n=form.querySelectorAll('input[name=documents]:checked').length;
   document.getElementById('file-count').textContent=n?'已选 '+n+' 项':'可多选';
 }
 counts();form.addEventListener('change',counts);
 form.elements.intent.onchange=()=>{if(form.elements.intent.value==='技术资料')details.open=true;};
})();