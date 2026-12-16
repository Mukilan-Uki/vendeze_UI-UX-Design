const checkedVendor = (v,list)=>customer()[list].includes(v.id);
const reviewScore = v=>v.reviews?`<span class="score">★ ${v.rating.toFixed(1)} <small>(${v.reviews})</small></span>`:badge('New');
const rate = (v,price=starting(v))=>money(price)+(v.unit==='guest'?' / guest':' / event');
function heart(v) {
  const saved=checkedVendor(v,'saved');
  return btn('save',icon('heart'),v.id,'round favorite'+(saved?' on':''),`aria-pressed="${saved}" aria-label="${saved?'Unsave':'Save'} ${esc(v.name)}"`);
}
function listing(v,compare=false) {
  const selected=checkedVendor(v,'compare');
  return `<article class="listing">
    <div class="art">${nav('vendor/'+v.id,pic(v.image,v.name,'cover'))}
      <span class="glass">${categories[v.category]}</span>${heart(v)}</div>
    <div class="listing-copy">
      <div class="between"><h3>${nav('vendor/'+v.id,esc(v.name))}</h3>${reviewScore(v)}</div>
      <small>${icon('pin')} ${esc(v.area)} · ${availability(v)}</small>
      <div class="between price"><div><small>From</small> <b>${rate(v)}</b></div>${nav('vendor/'+v.id,icon('arrow')+'<span class="sr">View listing</span>','round')}</div>
      ${compare?btn('compare',selected?'✓ Comparing':'+ Compare',v.id,'plain','aria-pressed="'+selected+'"'):''}
    </div>
  </article>`;
}
const grid = (items,compare=false)=>`<div class="listing-grid">${items.map(v=>listing(v,compare)).join('')}</div>`;
function eventLink(){
  const e=currentEvent();
  return nav(e?'plan':'plan-edit',icon('calendar')+(e?dateText(e.date)+' · '+e.guests+' guests':'Set event date'),'btn ghost');
}
function adCard(a) {
  return `<div class="promo">${icon('makeup')}<b>${esc(a.label)}</b> ${esc(a.body)}</div>`;
}
forms.search = data=>go('explore?'+new URLSearchParams(data));
function compareLink() {
  const n=customer().compare.length;
  return n?nav('compare','Compare ('+n+') →','btn'):'';
}
screens.explore=()=>{
  const get=k=>params.get(k)||'';
  const fields=field('q','Search',get('q'),'search','placeholder="Vendor or service"')+
    field('area','Location',get('area'),'search','placeholder="Any area" list="areas"')+
    `<datalist id="areas">${[...new Set(catalog().map(v=>v.area))].map(a=>`<option value="${esc(a)}"></option>`).join('')}</datalist>`+
    field('max','Budget in LKR',get('max'),'number','min="0" placeholder="Any amount"')+
    select('sort','Sort by',{rating:'Top rated',count:'Most reviews',low:'Price, low to high',high:'Price, high to low'},get('sort'));
  return layout('Find your','people.',`
    ${form('filters',fields+`<div class="between span">${currentEvent()?toggle('available','Available for my date',get('available')):nav('plan-edit','Add a date to check availability','plain')}${nav('explore','Clear filters','plain')}</div>`,'','filters panel')}
    <nav class="chips">${Object.entries({'':'All vendors',...categories}).map(([key,name])=>{
      const q=new URLSearchParams(params); q.set('cat',key);
      return nav('explore?'+q,icon(key||'grid')+name,key===get('cat')?'active':'');
    }).join('')}</nav>
    <div id="results" class="stack" aria-live="polite">${results()}</div>`,eventLink(),'Vendor directory');
};
function results(){
  const p=Object.fromEntries(params);
  const matches=(value,input)=>value.toLowerCase().includes((input||'').trim().toLowerCase());
  const sort={rating:byRating,count:(a,b)=>b.reviews-a.reviews,low:(a,b)=>estimate(a)-estimate(b),high:(a,b)=>estimate(b)-estimate(a)};
  const items=catalog().filter(v=>(!p.cat||v.category===p.cat) && matches([v.name,v.area,v.bio,categories[v.category],...v.packages.map(k=>k.name)].join(' '),p.q)
    && matches(v.area,p.area) && (!p.max || estimate(v)<=Number(p.max)) && (!p.available||['Available','Your hold'].includes(availability(v))));
  items.sort(Object.hasOwn(sort,p.sort)?sort[p.sort]:byRating);
  return heading(items.length+' vendor'+(items.length===1?'':'s'),compareLink())+(items.length?grid(items,true):
    empty('No matches','Try another location, service or budget.',nav('explore','Clear filters','btn'),'search'));
}
forms.filters = data=>{
  const cat=params.get('cat');
  params=new URLSearchParams(Object.entries(data).filter(([,v])=>v));
  if(cat) params.set('cat',cat);
  history.replaceState(null,'','#/explore?'+params);
  document.querySelectorAll('.chips a').forEach(a=>{
    const q=new URLSearchParams(params);q.set('cat',new URL(a.href.split('#/')[1],location.href).searchParams.get('cat')||'');
    a.hash='/explore?'+q;
  });
  document.querySelector('#results').innerHTML=results();
};
actions.save=id=>{
  const c=customer(),on=c.saved.includes(id);
  c.saved=on?c.saved.filter(x=>x!==id):[id,...c.saved];
  const message=on?'Removed from saved':'Added to saved';
  if(page==='home'){
    // Update both copies of the heart without restarting the preview or moving the page.
    app.querySelectorAll('[data-action="save"]').forEach(button=>{
      if(button.dataset.id!==id) return;
      button.classList.toggle('on',!on);
      button.setAttribute('aria-pressed',String(!on));
      button.setAttribute('aria-label',(on?'Save ':'Unsave ')+vendorBy(id).name);
    });
    const count=app.querySelector('.preview-side [href="#/saved"] small');
    if(count)count.textContent=c.saved.length;
    toast(persist()?message:'Changes last until refresh',' '+nav('saved','View saved'));
    return;
  }
  update(message,'',nav('saved','View saved'));
};
actions.compare=id=>{
  const c=customer(),on=c.compare.includes(id);
  if(!on && c.compare.length===3) return toast('Compare up to three vendors.',' '+nav('compare','Review list'));
  c.compare=on?c.compare.filter(x=>x!==id):[...c.compare,id];
  update(on?'Removed from comparison':'Added to comparison','',nav('compare','Compare →'));
};
screens.saved=()=>{
  const items=customer().saved.map(vendorBy).filter(Boolean).filter(publicVendor);
  return layout('Saved','vendors.',items.length?heading(items.length+' favorites',compareLink())+grid(items,true):empty('Your shortlist is empty','Use the heart on a listing to save it here.',nav('explore','Explore vendors','btn'),'heart'),eventLink());
};
screens.compare=()=>{
  const items=customer().compare.map(vendorBy).filter(Boolean).filter(publicVendor);
  return layout('Side by','side.',items.length?`<div class="listing-grid">${items.map(v=>panel(pic(v.image,v.name,'cover')+heading(esc(v.name),reviewScore(v))+
    pair('Service',categories[v.category])+pair('Location',esc(v.area))+pair('Starting rate',rate(v))+pair('Estimate',money(estimate(v)))+pair('Date',badge(availability(v)))+
    '<p>'+esc(v.bio)+'</p>'+nav('vendor/'+v.id,'View packages →','btn')+btn('compare','Remove',v.id,'plain'))).join('')}</div>`:
    empty('Compare your favorites','Choose up to three listings using Compare.',nav('explore','Find vendors','btn')),nav('explore','Add a vendor','btn ghost'));
};
function profile(v,preview=false) {
  if(!v || (!preview && !publicVendor(v))) return missing('Listing unavailable','explore');
  const e=currentEvent(), availabilityText=availability(v);
  const held=activeHolds(e).find(h=>h.vendor===v.id);
  const selected=v.packages.find(p=>p.id===(params.get('package')||held?.package)) || v.packages[0];
  const similar=sameService(v,e);
  const projects=[{name:v.name,image:v.image},...v.gallery];
  const gallery=`<div class="gallery">${projects.slice(0,3).map((p,i)=>btn('gallery',pic(p.image,p.name,'cover')+`<span>${i===2?'View all '+projects.length:esc(p.name)}</span>`,v.id+':'+i,'')).join('')}</div>`;
  const about=panel(heading('About the business',reviewScore(v))+`<p>${esc(v.bio)}</p>${pair('Service',categories[v.category])}${pair('Based in',esc(v.area))}`);
  const packages=v.packages.map(p=>`<label class="choice"><input type="radio" name="package" value="${p.id}" ${selected===p?'checked':''}><span class="grow"><b>${esc(p.name)}</b><small>${esc(p.items.join(' · '))}</small>${p.later?badge('Balance after delivery'):''}</span><b>${rate(v,p.price)}</b></label>`).join('');
  const feedback=v.reviews?`<blockquote>“${esc(({venue:'The garden was ready before we arrived and our guests loved the space.',photo:'The candid moments are the photos we keep coming back to.',decor:'They got the colours and flowers just right.',sound:'The dance floor was full all evening.',makeup:'My look lasted through the entire reception.',catering:'Our guests loved the menu, especially the desserts.'})[v.category])}”</blockquote><small>Thara · Wedding · Sample review</small>`:'<p>This new business has no reviews yet.</p>';
  const canHold=['Available','Your hold','Choose a date'].includes(availabilityText);
  const summary=panel(over('Your estimate')+`<h2 id="estimate">${selected?money(selected.price*quantity(v.unit)):'Price on request'}</h2>`+
    (e?`<h3>${esc(e.name)}</h3>${details(e)}${badge(availabilityText)}`:'<p>Set your guest count and date to check the final estimate.</p>')+
    (preview?nav('admin/vendors','Back to directory','btn'):`${nav('plan-edit','Edit event details →','plain')}
      ${canHold?btn('hold',held?'Update hold':'Hold for 24 hours',v.id):'<p>This date is unavailable. Try a different date or a similar vendor.</p>'}
      ${nav('messages/'+v.id,icon('chat')+' Message vendor','btn light')}${btn('compare',checkedVendor(v,'compare')?'Remove from comparison':'Add to comparison',v.id,'plain')}`),'sticky');
  return layout(esc(v.name),'',gallery+`<div class="split"><div class="stack">${about}${panel(heading('Choose a package')+(packages||'<p>No packages listed yet.</p>'))}${panel(heading('Customer feedback')+feedback)}</div>${summary}</div>`+
    (similar.length&&!preview?heading('Similar vendors',nav('explore?cat='+v.category,'See all →','plain'))+grid(similar):''),preview?badge(v.status):heart(v)+btn('share','Share ↗',v.id,'btn ghost'),categories[v.category]+' · '+v.area);
}
screens.vendor=()=>profile(vendorBy(arg));
actions.gallery=id=>{
  const [key,index]=id.split(':'),v=vendorBy(key);
  const items=[{name:v.name,image:v.image},...v.gallery],p=items[index];
  dialog(esc(p.name),pic(p.image,p.name,'large-art')+`<div class="between">${p.date?dateText(p.date):'Cover photo'}${btn('gallery','Next →',key+':'+((Number(index)+1)%items.length),'btn light')}</div>`);
};
actions.share=async id=>{
  const url=location.href.split('#')[0]+'#/vendor/'+id;
  try { await navigator.clipboard.writeText(url);toast('Profile link copied'); }
  catch { dialog('Share this profile',field('link','Copy link',url,'text','readonly')); }
};
