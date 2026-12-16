const members=()=>db.users.filter(u=>!u.guest);
screens.admin=()=>{
  const pending=db.bookings.flatMap(b=>b.lines).filter(l=>l.response==='Awaiting reply');
  return layout('Community','overview.',stats([
    ['Members',members().length,'All accounts'],['Live vendors',catalog().length,'Visible in search'],
    ['Bookings',db.bookings.length,pending.length+' pending replies'],['Needs review',db.vendors.filter(v=>v.status==='Paused').length,'Paused listings']
  ])+`<div class="split"><div class="stack">
    ${panel(heading('Recent activity')+(db.activity.slice(0,8).map(a=>`<div class="ruled"><b>${esc(a.text)}</b><small>${esc(a.by)} · ${stamp(a.time)}</small></div>`).join('')||
      db.bookings.slice(0,4).map(b=>pair(esc(b.event.name),esc(b.id))).join('')))}
    ${panel(heading('Community reports',badge('0 open'))+'<p>No complaints in this preview.</p>')}</div>
    ${panel(over('Staff tools')+heading('Manage Vendeze')+`<nav class="stack">${tabs({'admin/users':'Member directory →','admin/vendors':'Business listings →','admin/marketing':'Campaigns & announcements →',developer:'Developer settings ↗'})}</nav>`,'dark')}</div>`,nav('admin/marketing','New campaign','btn ghost'));
};
const vendorOwner=v=>members().find(u=>u.role==='vendor'&&u.vendor===v.id);
function directory(isVendor) {
  const data=isVendor?db.vendors:members();
  const statusList=isVendor?{Active:'Active',Paused:'Paused',Downgraded:'Downgraded',Suspended:'Suspended'}:roles;
  return layout(isVendor?'Vendor':'Member','directory.',panel(`
    <div class="two">${field('directory','Search','','search','placeholder="Name, category or email"')}${select('status','Filter',{'':'Show all',...statusList})}</div>
    <div id="directory">${data.map(item=>{
      const state=isVendor?item.status:item.role;
      const caption=isVendor?categories[item.category]+' · '+item.area+' · '+item.reviews+' reviews':item.email;
      const sub=isVendor?'Owner · '+(vendorOwner(item)?.name||'Unassigned'):'Joined '+dateText(item.joined)+(item.vendor?' · '+vendorBy(item.vendor).name:'');
      return `<article data-state="${state}" class="between ruled">
        <div class="row grow">${isVendor?pic(item.image):`<span class="avatar">${initials(item.name)}</span>`}
        <div class="grow"><b>${esc(item.name)}</b><small>${esc(caption)}</small><small>${esc(sub)}</small></div></div>${badge(isVendor?state:roles[state])}
        <div class="row">${isVendor?nav('admin/listing/'+item.id,'Inspect','plain')+btn('manage','Manage',item.id,'btn light'):btn('role','Change role',item.id,'btn light')}</div>
      </article>`;
    }).join('')}<p hidden>No matches. Try another search or filter.</p></div>`),nav('admin','Overview','btn ghost'));
}
screens['admin/users']=()=>directory(false);
screens['admin/vendors']=()=>directory(true);
screens['admin/listing']=()=>profile(vendorBy(arg),true);
function filterDirectory(){
  const q=document.querySelector('[name=directory]').value.toLowerCase().trim(),status=document.querySelector('[name=status]').value;
  let count=0;
  document.querySelectorAll('[data-state]').forEach(row=>{
    row.hidden=!!((status && row.dataset.state!==status)||!row.textContent.toLowerCase().includes(q));
    if(!row.hidden) count++;
  });
  document.querySelector('#directory p').hidden=!!count;
}
actions.manage=id=>{
  const v=vendorBy(id);
  dialog(esc(v.name),form('manage',select('statusChoice','Listing status',{Active:'Active',Paused:'Paused',Downgraded:'Downgraded',Suspended:'Suspended'},v.status)+
    '<small>Paused and suspended businesses disappear from public search. Suspended vendors cannot republish their own listing.</small>'+submit('Confirm status'),id));
};
forms.manage=(d,f,id)=>{
  const v=vendorBy(id);
  if(!v.packages.length&&['Active','Downgraded'].includes(d.statusChoice)) return fail(f,'Add a package before publishing.');
  v.status=d.statusChoice;activity(v.name+' · '+v.status);notify(v.id,'Listing updated',v.status,'vendor-profile');update('Listing status saved');
};
actions.role=id=>{
  const u=person(id);
  if(!u) return toast('Member not found');
  dialog(esc(u.name),form('role',select('roleChoice','Account role',roles,u.role)+
    '<small>New vendors receive a paused business profile. Existing listings stay linked to their original account.</small>'+submit('Confirm role change'),id));
};
forms.role=(d,f,id)=>{
  const u=person(id);
  if(!u||!Object.hasOwn(roles,d.roleChoice))return fail(f,'Choose a valid member and role.');
  if(u.role!==d.roleChoice&&['admin','developer'].includes(u.role)&&members().filter(x=>x.role===u.role).length===1) return fail(f,'Assign another member to this staff role first to keep its preview available.');
  if(d.roleChoice==='vendor'&&!u.vendor) u.vendor=newBusiness(u.name,'venue');
  if(u.role==='vendor'&&u.role!==d.roleChoice&&vendorBy(u.vendor).status!=='Suspended') vendorBy(u.vendor).status='Paused';
  u.role=d.roleChoice;activity(u.name+' · '+roles[u.role]);update('Member role saved');
};
function showWelcome(p){
  dialog(esc(p.title),`<p>${esc(p.body)}</p>${btn('close',esc(p.button),'','btn')}`);
}
const adTools=()=>panel(heading('Home promotions')+form('ad',field('label','Short label','','text','required maxlength="30"')+areaField('body','Promotion','','required maxlength="140"')+
  toggle('active','Show on landing page',true)+submit('Create promotion'))+
  db.ads.map(a=>adCard(a)+`<div class="row">${btn('toggleAd',a.active?'Pause':'Enable',a.id,'plain')}${btn('removeAd','Remove',a.id,'plain danger')}</div>`).join(''));
screens['admin/marketing']=()=>{
  const p=db.popup;
  return layout('Marketing','studio.',`<div class="two"><div class="stack">${adTools()}
    ${panel(heading('Welcome popup')+form('popup',field('title','Title',p.title)+areaField('body','Message',p.body)+field('button','Dismiss button',p.button||'Get started')+
      toggle('enabled','Show once per visit',p.enabled)+`<div class="row">${submit('Save popup')}${btn('previewPopup','Preview','','plain')}</div>`))}
    </div><div class="stack">${panel(heading('Announcement')+form('broadcast',select('audience','Send to',{customer:'Customers',vendor:'Vendors'})+
      field('title','Title','','text','required maxlength="120"')+areaField('body','Message')+submit('Preview announcement')))}
    ${panel(heading('Sent history')+(db.broadcasts.map(b=>`<div class="ruled"><b>${esc(b.title)}</b><p>${esc(b.body)}</p><small>${b.count} recipients · ${stamp(b.time)}</small></div>`).join('')||'<p>No messages sent yet.</p>'))}</div></div>`,
    nav('home','See landing page ↗','btn ghost'));
};
forms.ad=(d,f)=>{
  if(!d.label||!d.body) return fail(f,'Complete the promotion.');
  db.ads.unshift({...d,id:uid(),active:!!d.active});update('Promotion created');
};
actions.toggleAd=id=>{const a=db.ads.find(x=>x.id===id);a.active=!a.active;update('Promotion updated');};
actions.removeAd=id=>{db.ads=db.ads.filter(x=>x.id!==id);update('Promotion removed');};
actions.previewPopup=(_,el)=>{if(el.form.reportValidity()) showWelcome(values(el.form));};
forms.popup=d=>{db.popup=d;seenWelcome=false;update('Welcome message saved');};
let draft;
forms.broadcast=(d,f)=>{
  if(!d.title||!d.body) return fail(f,'Enter a title and message.');
  const ids=members().filter(u=>u.role===d.audience).map(u=>u.role==='vendor'?u.vendor:u.id);
  draft={...d,ids};
  dialog(esc(d.title),`<div class="stack"><p>${esc(d.body)}</p>${badge(ids.length+' '+roles[d.audience].toLowerCase()+' accounts')}${btn('broadcast','Send in local preview')}</div>`);
};
actions.broadcast=()=>{
  const {ids,...entry}=draft;
  ids.forEach(id=>notify(id,entry.title,entry.body));
  db.broadcasts.unshift({...entry,count:ids.length,time:Date.now()});activity('Sent '+entry.title);
  update('Posted to local inboxes');
};
screens.developer=()=>layout('Preview','settings.',`<div class="two"><div class="stack">
  ${panel(heading('Landing page')+form('hero',field('title','First line',db.hero.title||'Every detail,','text','required maxlength="24"')+
    field('subtitle','Second line',db.hero.subtitle||'beautifully planned.','text','required maxlength="26"')+
    areaField('body','Introduction',db.hero.body||document.querySelector('#home-template').content.querySelector('.hero-copy p').textContent,'required maxlength="145"')+
    toggle('motion','Play the stage lights and transitions',db.motion)+submit('Apply & preview →')))}
  ${panel(heading('Local demo data')+'<p>Reset removes preview accounts, events, saved vendors, holds, requests, conversations, profile edits, photos, calendar entries, campaigns and settings in this browser. Sample content will be restored.</p>'+btn('reset','Reset demo data','','btn light danger'))}
  </div><div class="stack">${panel(over('Live preview')+'<h2 id="live-title"></h2><p id="live-body"></p>'+pic('celebration','','cover'),'dark')}${adTools()}</div></div>`,nav('admin','Admin workspace ↗','btn ghost'));
function heroPreview(f) {
  const d=values(f);
  document.querySelector('#live-title').innerHTML=esc(d.title)+'<br><em>'+esc(d.subtitle)+'</em>';
  document.querySelector('#live-body').textContent=d.body;
}
forms.hero=d=>{db.hero={title:d.title,subtitle:d.subtitle,body:d.body};db.motion=!!d.motion;update('Saved in this browser','home');};
actions.reset=()=>confirmAction('Restore sample data?','All local Vendeze changes described on this page will be lost.','resetConfirmed','','Reset preview');
actions.resetConfirmed=()=>{
  try { [storageKey,'vendeze-saved','vendeze-jobs'].forEach(key=>localStorage.removeItem(key)); } catch {}
  db=sampleData();seenWelcome=false;removedHold=null;draft=null;update('Sample data restored','views');
};
