function enableFooterGlow(wordmark) {
  const glow = wordmark.querySelector('.footer-glow');

  function followPointer(event) {
    if (event.pointerType === 'touch') return;
    const matrix = wordmark.getScreenCTM();
    if (!matrix) return;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    glow.setAttribute('cx', point.x);
    glow.setAttribute('cy', point.y);
    wordmark.classList.add('is-lit');
  }

  const hideGlow = () => wordmark.classList.remove('is-lit');
  wordmark.addEventListener('pointerenter', followPointer);
  wordmark.addEventListener('pointermove', followPointer);
  wordmark.addEventListener('pointerleave', hideGlow);
  wordmark.addEventListener('pointercancel', hideGlow);
}

function missing(title='Page not found',back='views') {
  return layout('Something’s','missing.',empty(title,'This item may have changed or been removed.',nav(back,'Go back','btn')));
}
function readRoute() {
  const [path,query]=location.hash.replace(/^#\/?/,'').split('?');
  const segments=path.split('/');
  page=segments.shift()||'home';
  if(landingAnchor()) page='home';
  if(page==='admin'&&segments[0]) page+='/'+segments.shift();
  arg=segments.shift();
  params=new URLSearchParams(query);
  if(page.startsWith('admin')) db.role='admin';
  else if(page.startsWith('vendor-')) db.role='vendor';
  else if(page==='developer') db.role='developer';
  else if(!['home','notifications','account','views','login','register'].includes(page)) db.role='customer';
  db.signed=db.role!=='customer'||!customer().guest;
}
function render(keepPosition=false) {
  const scroll=keepPosition?app.scrollTop:0;
  const previous=keepPosition?document.activeElement:null;
  modal.close();
  readRoute();
  applyTheme();
  document.documentElement.classList.toggle('still',!db.motion);
  unmountLanding();
  if(page==='home') homeScreen();
  else {
    app.innerHTML=Object.hasOwn(screens,page)?screens[page]():missing();
    const activeTab=app.querySelector('.mobile-tabs .active');
    if(activeTab) activeTab.parentElement.scrollLeft=activeTab.offsetLeft-48;
    const thread=app.querySelector('.thread');
    if(thread) thread.scrollTop=thread.scrollHeight;
    const hero=app.querySelector('[data-form=hero]');
    if(hero) heroPreview(hero);
  }
  document.title=(app.querySelector('h1')?.innerText.replace(/\n/g,' ')||'Preview')+' · Vendeze';
  app.scrollTo({top:scroll,behavior:'instant'});
  if(page==='home') {
    const section=landingAnchor();
    if(!keepPosition && section) document.getElementById(section)?.scrollIntoView({behavior:'instant'});
    updateLandingNav();
  }
  if(previous?.dataset.action) {
    const same=[...app.querySelectorAll('[data-action]')].find(b=>b.dataset.action===previous.dataset.action && b.dataset.id===previous.dataset.id);
    same?.focus({preventScroll:true});
  } else if(!keepPosition) app.querySelector('h1[tabindex]')?.focus({preventScroll:true});
  if(!keepPosition && !persist())toast('Local storage unavailable. This preview will reset on refresh.');
}
function values(f) {
  return Object.fromEntries([...new FormData(f)].map(([k,v])=>[k,typeof v==='string' && k!=='password'?v.trim():v]));
}
document.addEventListener('submit',async event=>{
  event.preventDefault();
  const f=event.target;
  if(f.querySelector('[type=submit]')?.disabled) return;
  try { await forms[f.dataset.form](values(f),f,f.dataset.id); }
  catch(error) { console.error(error);fail(f,error.message||'Something went wrong. Please try again.'); }
});
document.addEventListener('click',event=>{
  const action=event.target.closest('[data-action]');
  if(action) {
    actions[action.dataset.action]?.(action.dataset.id||'',action);
    return;
  }
  const a=event.target.closest('a[href^="#"]');
  if(!a||event.ctrlKey||event.metaKey) return;
  modal.close();
  if(!a.hash.startsWith('#/')){
    const el=document.getElementById(a.hash.slice(1));
    if(el){
      event.preventDefault();
      if(a.hash!==location.hash) history.pushState(null,'',a.hash);
      el.scrollIntoView({block:'start'});
    }
  } else if(a.hash===location.hash) {
    event.preventDefault();render();
  }
});
document.addEventListener('input',event=>{
  const el=event.target,f=el.form;
  if(f?.dataset.form==='filters') forms.filters(values(f));
  if(f?.dataset.form==='hero') heroPreview(f);
  if(['directory','status'].includes(el.name))filterDirectory();
});
document.addEventListener('change',event=>{
  const el=event.target;
  if(el.name==='switchEvent'){customer().event=el.value;update('Event selected');}
  if(el.name==='business'&&el.tagName==='SELECT'){db.vendor=el.value;db.useBaseVendorTheme=false;update('Business selected');}
  if(el.name==='task'){
    const e=currentEvent(),i=Number(el.value);
    e.done=el.checked?[...e.done,i]:e.done.filter(n=>n!==i);update();
  }
  if(el.name==='payment') document.querySelector('#breakdown').innerHTML=breakdown(invoice(currentEvent(),el.value==='full'));
  if(el.name==='package'&&el.type==='radio'){
    const v=vendorBy(arg),p=v.packages.find(k=>k.id===el.value);
    document.querySelector('#estimate').textContent=money(p.price*quantity(v.unit));
    params.set('package',p.id);
    history.replaceState(null,'','#/'+page+'/'+arg+'?'+params);
  }
});
window.addEventListener('hashchange',()=>{
  const id=landingAnchor();
  const anchor=id && document.getElementById(id);
  if(page==='home' && anchor) anchor.scrollIntoView({block:'start'});
  else render();
});
setInterval(()=>document.querySelectorAll('[data-expires]').forEach(el=>el.textContent=remaining(Number(el.dataset.expires))),30000);
render();
