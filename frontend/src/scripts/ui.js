// Shared template primitives. Escape all form data before placing it in markup.
const app = document.querySelector('#app');
const modal = document.querySelector('#modal');
const feedback = document.querySelector('#feedback');
const screens = {}, actions = {}, forms = {};
let page, arg, params;
const esc = (s='') => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paths = {
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',
  heart:'M12 21 3 12C-3 4 8 0 12 7c4-7 15-3 9 5Z',
  venue:'M2 10 12 3l10 7H2Zm3 3v6m5-6v6m4-6v6m5-6v6M2 21h20',
  photo:'M3 7h4l2-3h6l2 3h4v13H3ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z',
  decor:'M12 4c5-7 9 2 4 4 9-2 8 10 0 8 5 6-5 9-5 2-2 7-11 1-6-3-7-1-4-10 2-7-4-5 2-9 5-4Zm3 8a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  makeup:'M11 2q0 10-9 10 9 0 9 10 0-10 9-10-9 0-9-10ZM19 2v6m-3-3h6',
  catering:'M3 3v5q0 5 8 2V3M7 3v18M20 21V3q-5 0-5 11h5',
  sound:'M9 17V5l11-2v12M9 17a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0Zm11-2a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0Z',
  pin:'M20 10q0 5-8 12-8-7-8-12a8 8 0 1 1 16 0Zm-5 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  grid:'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z',
  calendar:'M3 5h18v16H3zM7 3v4m10-4v4M3 10h18M7 15h3m4 0h3',
  bell:'M5 10a7 7 0 1 1 14 0l2 7H3Zm5 10q2 3 4 0',
  menu:'M3 6h18M3 12h18M3 18h18', check:'m4 12 5 5L20 6', close:'M5 5l14 14M5 19 19 5',
  chat:'M4 4h16v13H9l-5 4V4ZM8 9h8m-8 4h5', arrow:'M4 12h16m-7-7 7 7-7 7',
  people:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21q0-7 8-7t8 7',
  bag:'M4 7h16l1 14H3ZM8 10V6a4 4 0 0 1 8 0v4', plus:'M4 12h16M12 4v16'
};
const icon = name => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
const pic = (image,alt='',cls='thumb') => `<img loading="lazy" class="${cls}" src="${image.startsWith('data:image/')?esc(image):'assets/images/'+esc(image)+'.jpg'}" alt="${esc(alt)}">`;
const nav = (to,label,cls='') => `<a class="${cls}" href="#/${esc(to)}">${label}</a>`;
const btn = (action,label,id='',cls='btn',attrs='')=>`<button type="button" data-action="${action}" data-id="${esc(id)}" class="${cls}" ${attrs}>${label}</button>`;
const submit = (text,cls='btn')=>`<button class="${cls}" type="submit">${text}</button>`;
const badge = text => `<span class="pill ${['Blocked','Declined','Unavailable','Cancelled','Expired','Suspended'].includes(text)?'bad':['Pending','Held','Awaiting reply','Paused','Requested'].includes(text)?'wait':''}">${esc(text)}</span>`;
const over = text => `<div class="kicker">${esc(text)}</div>`;
const heading = (title,side='') => `<div class="between"><h2>${title}</h2>${side}</div>`;
const panel = (body,cls='')=>`<section class="panel stack ${cls}">${body}</section>`;
const empty = (title,text,cta='',symbol='makeup')=>`<div class="panel empty"><span class="tile">${icon(symbol)}</span><h2>${title}</h2><p>${text}</p>${cta}</div>`;
const field = (name,title,value='',type='text',attrs='required maxlength="80"')=>`<label class="field">${title}<input name="${name}" type="${type}" value="${esc(value)}" ${attrs}></label>`;
const areaField = (name,title,value='',attrs='required maxlength="500"')=>`<label class="field">${title}<textarea rows="3" name="${name}" ${attrs}>${esc(value)}</textarea></label>`;
const options = (pairs,selected) => Object.entries(pairs).map(([id,name])=>`<option value="${esc(id)}" ${selected===id?'selected':''}>${esc(name)}</option>`).join('');
const select = (name,title,pairs,selected,attrs='')=>`<label class="field">${title}<select name="${name}" ${attrs}>${options(pairs,selected)}</select></label>`;
const toggle = (name,title,on=false,attrs='')=>`<label class="tick"><input type="checkbox" name="${name}" ${on?'checked':''} ${attrs}>${title}</label>`;
const form = (name,body,id='',cls='stack') => `<form data-form="${name}" data-id="${esc(id)}" class="${cls}">${body}<div class="error" role="alert"></div></form>`;
const stats = items => `<div class="stats">${items.map(([title,n,note])=>panel(`<small>${title}</small><strong>${n}</strong><small>${note||''}</small>`)).join('')}</div>`;
const pair = (key,val)=>`<div class="between detail"><span>${key}</span><b>${val}</b></div>`;
const initials = name=>esc(name.trim().split(/\s+/).slice(0,2).map(s=>s[0]).join('').toUpperCase());
const details = e=>`<div class="row facts"><span>${icon('calendar')} ${dateText(e.date)} · ${esc(e.time)}</span><span>${icon('people')} ${e.guests} guests</span><span>${icon('pin')} ${esc(e.place)}</span></div>`;
function linksFor(role) {
  const count = activeHolds(currentEvent()).length;
  return {
    customer:{explore:'Explore',plan:'My event',saved:'Saved',holds:'Holds'+(count?' · '+count:''),bookings:'Bookings',messages:'Messages'},
    vendor:{'vendor-dashboard':'Overview','vendor-jobs':'Requests','vendor-calendar':'Calendar','vendor-profile':'Business','vendor-messages':'Messages'},
    admin:{admin:'Overview','admin/users':'Members','admin/vendors':'Vendors','admin/marketing':'Marketing'},
    developer:{developer:'Settings',admin:'Administration',views:'All screens'}
  }[role];
}
function tabs(items,current) {
  return Object.entries(items).map(([path,label])=>nav(path,label,current===path?'active':'')).join('');
}
const logo = () => nav('home','<span class="brand-mark">v</span>vendeze','brand');
function layout(title,accent,content,cta='',tag='') {
  const active = ({'plan-edit':'plan',vendor:'explore',compare:'saved',confirmation:'bookings',checkout:'holds'})[page]||page;
  const theme = activeTheme();
  const identity = db.signed ? (db.role==='vendor' && !db.useBaseVendorTheme ? 'Vendor · '+theme.label : roles[db.role]) : 'Guest';
  return `<div class="workspace">
    <header class="mast">
      <div class="workspace-nav">
        <div class="wrap between toolbar">${logo()}
          <nav class="desk-tabs">${tabs(linksFor(db.role),active)}</nav>
          <div class="row">
            ${nav('notifications',icon('bell')+(unread()?`<sup>${unread()}</sup>`:'')+'<span class="sr">Notifications</span>','round')}
            ${btn('menu',`<span class="avatar">${db.signed?initials(account()?.name||identity):icon('people')}</span><span>${identity}</span> ${icon('menu')}`,'','switch','aria-label="Account and workspaces"')}
          </div>
        </div>
        <nav class="wrap mobile-tabs">${tabs(linksFor(db.role),active)}</nav>
      </div>
      <div class="wrap between title-row"><div>${over(tag || (db.role==='vendor'?(db.useBaseVendorTheme?'Vendor workspace · '+theme.colorName:business().name+' · '+theme.label):identity+' workspace'))}
        <h1 tabindex="-1">${title} <em>${accent}</em></h1></div><div class="row">${cta}</div></div>
    </header>
    <main class="wrap content stack">${content}</main>
    <footer class="wrap between endbar"><span>Vendeze · Local design preview</span><div class="row">${nav('home','Home')}${nav('views','All workspaces ↗')}</div></footer>
  </div>`;
}
function dialog(title,body) {
  modal.innerHTML=`<div class="between"><h2 id="dialog-title">${title}</h2>${btn('close',icon('close'),'','round','aria-label="Close"')}</div>${body}`;
  if(!modal.open) modal.showModal();
  modal.scrollTop=0;
}
function confirmAction(title,text,action,id,label='Confirm') {
  dialog(title,`<p>${text}</p><div class="row">${btn(action,label,id)}${btn('close','Cancel','','btn light')}</div>`);
}
let timer;
function toast(message,extra=''){
  clearTimeout(timer);
  feedback.innerHTML=esc(message)+extra;
  feedback.classList.add('visible');
  timer=setTimeout(()=>feedback.classList.remove('visible'),extra?7000:3500);
}
function fail(f,message) {
  const box=f.querySelector('.error');
  box.textContent=message;
  box.scrollIntoView({block:'nearest'});
}
function go(to) {
  if(location.hash==='#/'+to) render();
  else location.hash='/'+to;
}
function update(message='',to='',extra='') {
  modal.close();
  const saved=persist();
  if(to) go(to); else render(true);
  if(!saved) toast('Storage is full or unavailable. Changes last until refresh.');
  else if(message) toast(message,extra);
}
actions.close=()=>modal.close();
actions.menu=()=>dialog('Your workspace',`<div class="stack">
  <div class="row">${nav('login','Switch role & theme','btn')}${nav('notifications','Updates · '+unread(),'btn light')}</div>
  <nav class="menu-links">${tabs(linksFor(db.role),page)}</nav>
  ${over('Switch preview')}
  <div class="menu-links">${tabs(startPageLabels(),page)}${nav('views','All screens ↗')}</div>
  ${db.signed?nav('account','My profile','plain'):''}
</div>`);
function startPageLabels(){ return Object.fromEntries(Object.keys(roles).map(r=>[startPage[r],roles[r]])); }
