const bizSwitcher=()=>select('business','Preview business',Object.fromEntries(db.vendors.map(v=>[v.id,v.name])),db.vendor);
const myJobs=()=>jobsFor(db.vendor);
const external=()=>db.outside.filter(x=>x.vendor===db.vendor);
const sum=(items,key)=>items.reduce((n,it)=>n+it[key],0);
const jobLink=({b,line})=>nav('vendor-jobs/'+b.id,`<span class="tile">${icon('calendar')}</span>
  <span class="grow"><b>${esc(b.event.name)}</b><small>${dateText(b.event.date)} · ${esc(b.contact)}</small></span>
  ${badge(line.response)}${icon('arrow')}`,'service');
screens['vendor-dashboard']=()=>{
  const v=business(),jobs=myJobs(),pending=jobs.filter(j=>j.line.response==='Awaiting reply');
  const accepted=jobs.filter(j=>j.line.response==='Accepted');
  const upcoming=accepted.filter(j=>j.b.event.date>=day()).sort((a,b)=>a.b.event.date.localeCompare(b.b.event.date));
  const complete=[v.bio,v.area,v.gallery.length,v.packages.length].filter(Boolean).length*25;
  const appIncome=sum(accepted.map(j=>j.line),'amount'),other=sum(external(),'amount');
  return layout('Business','overview.',`<div class="between">${bizSwitcher()}${badge(v.status)}</div>
    ${stats([['Awaiting reply',pending.length,'24-hour reply window'],['Upcoming',upcoming.length,'Accepted requests'],['Profile views',v.views,complete+'% profile complete'],['Rating',v.rating||'New',v.reviews+' reviews']])}
    <div class="split"><div class="stack">${panel(heading('New requests',nav('vendor-jobs','See all →','plain'))+(pending.map(jobLink).join('')||'<p>You’re all caught up.</p>'))}
    ${panel(heading('Coming up',nav('vendor-calendar','Calendar →','plain'))+(upcoming.map(jobLink).join('')||'<p>No upcoming app bookings.</p>'))}</div>
    <aside class="stack">${panel(over('Booked income')+`<h2>${money(appIncome+other)}</h2><progress max="${appIncome+other||1}" value="${appIncome}"></progress>`+
      pair('App bookings',money(appIncome))+pair('Outside jobs',money(other))+pair('Acceptance rate',jobs.length>pending.length?Math.round(100*accepted.length/(jobs.length-pending.length))+'%':'—')+
      btn('outside','+ Outside booking','','btn peach'),'dark')}
      ${panel(pic(v.image,v.name,'cover')+nav('vendor-profile','Manage listing →','plain'))}</aside></div>`,nav('vendor-profile','Edit business','btn ghost'));
};
function jobDetail({b,line}) {
  const e=b.event,pending=line.response==='Awaiting reply';
  return panel(`<div class="between">${over(b.id)}${badge(statusOf(b,line))}</div>${heading(esc(e.name))}${details(e)}
    ${pair('Contact',esc(b.contact))}${pair('Mobile',esc(b.phone))}${pair('Package',esc(line.pkg))}
    ${pair('Amount',money(line.amount))}${pair('Due now',money(line.paid))}${pair('Balance',money(line.amount-line.paid))}
    <p>${esc(b.note||'No special requests.')}</p><small>Requested ${stamp(b.created)} · ${pending?timerText(b.created+24*hour):line.response+' · '+stamp(line.answered)}</small>
    <div class="row">${pending?btn('accept','Accept request',b.id)+btn('decline','Decline',b.id,'btn light danger'):badge(line.response)}
    ${nav('vendor-messages/'+e.customer,'Message customer','plain')}</div>`);
}
screens['vendor-jobs']=()=>{
  const list=myJobs(),job=list.find(j=>j.b.id===arg)||(!arg&&list[0]);
  return layout('Booking','requests.',job?`<div class="split reverse">${panel(heading('All requests')+list.map(jobLink).join(''))}${jobDetail(job)}</div>`:
    empty('No matching requests','Choose another business from the overview.',nav('vendor-dashboard','Business overview','btn')),nav('vendor-calendar','Calendar','btn ghost'));
};
actions.openJob=id=>{ const [ref,v]=id.split(':');db.vendor=v;update('Vendor preview','vendor-jobs/'+ref); };
function respond(id,response) {
  const job=myJobs().find(j=>j.b.id===id);
  if(!job||job.line.response!=='Awaiting reply') return update('This request has already been answered.');
  job.line.response=response;job.line.answered=Date.now();
  notify(job.b.event.customer,'Request '+response.toLowerCase(),business().name+' · '+job.b.event.name,'bookings/'+id);
  activity(business().name+' '+response.toLowerCase()+' '+id);
  update('Response saved. Customer notified in this demo.');
}
actions.accept=id=>respond(id,'Accepted');
actions.decline=id=>confirmAction('Decline this request?','The customer will see your decision and available replacements.','declineJob',id,'Decline request');
actions.declineJob=id=>respond(id,'Declined');

function monthView() {
  const start=new Date(day().slice(0,7)+'-01T12:00:00Z');
  const offset=Math.max(-12,Math.min(36,Number(params.get('month'))||0));
  start.setUTCMonth(start.getUTCMonth()+offset);
  const days=new Date(Date.UTC(start.getUTCFullYear(),start.getUTCMonth()+1,0)).getUTCDate();
  const title=start.toLocaleString('en-GB',{month:'long',year:'numeric',timeZone:'UTC'});
  const cells=Array.from({length:days},(_,i)=>{
    const date=start.toISOString().slice(0,8)+String(i+1).padStart(2,'0');
    const state=availability(business(),date,null);
    const cls=state==='Available'?'free':state==='Blocked'?'blocked':'busy';
    return btn('date',i+1,date,cls,`title="${date} · ${state}" aria-label="${date} · ${state}" ${date<day()?'disabled':''}`);
  });
  return panel(heading(title,`<div class="row">${nav('vendor-calendar?month='+(offset-1),'←','round')}${nav('vendor-calendar?month='+(offset+1),'→','round')}</div>`)+
    `<div class="calendar">${'Mo Tu We Th Fr Sa Su'.split(' ').map(s=>'<small>'+s+'</small>').join('')}${'<i></i>'.repeat((start.getUTCDay()+6)%7)}${cells.join('')}</div>
    <div class="row legend"><span>Available</span><span>Reserved</span><span>Blocked</span></div><small>Select a date to change availability or inspect work.</small>`);
}
screens['vendor-calendar']=()=>layout('Your','calendar.',`<div class="split">${monthView()}<aside class="stack">
  ${panel(heading('Outside bookings')+(external().map(x=>`<div class="between ruled"><div><b>${esc(x.name)}</b><small>${dateText(x.date)} · ${money(x.amount)}</small></div>${btn('dropOutside','Remove',x.id,'plain danger')}</div>`).join('')||'<p>No outside work recorded.</p>'))}
  ${panel(heading('Blocked dates')+business().blocked.sort().map(date=>pair(dateText(date),btn('block','Unblock',date,'plain'))).join(''))}</aside></div>`,btn('outside','+ Outside booking','','btn ghost'));
actions.date=date=>{
  const state=availability(business(),date,null),job=myJobs().find(j=>j.b.event.date===date&&j.line.response!=='Declined');
  dialog(dateText(date),`<div class="stack">${badge(state)}${job?jobLink(job):''}
    ${['Available','Blocked'].includes(state)?btn('block',state==='Blocked'?'Make available':'Block date',date):''}
    ${state==='Available'?btn('outside','Add outside booking',date,'btn light'):''}</div>`);
};
actions.block=date=>{
  const v=business();
  if(v.blocked.includes(date)) v.blocked=v.blocked.filter(x=>x!==date);
  else if(availability(v,date,null)==='Available') v.blocked.push(date);
  update('Calendar updated');
};
actions.outside=date=>dialog('Outside booking',form('outside',field('name','Event name')+field('date','Event date',date,'date','required min="'+day()+'"')+amountField('amount')+submit('Save booking')));
forms.outside=(d,f)=>{
  if(!d.name||availability(business(),d.date,null)!=='Available') return fail(f,'Enter a name and choose an available date.');
  db.outside.push({...d,amount:Number(d.amount),id:uid(),vendor:db.vendor});update('Added to your calendar');
};
actions.dropOutside=id=>confirmAction('Remove booking?','This will release its date and remove the amount from outside income.','deleteOutside',id);
actions.deleteOutside=id=>{db.outside=db.outside.filter(x=>x.vendor!==db.vendor||x.id!==id);update('Outside booking removed');};

const amountField=(name,value='')=>field(name,'Amount in LKR',value,'number','required min="1" max="99999999"');
const mediaField=()=>field('photo','Choose a photo (optional)','','file','accept="image/png,image/jpeg,image/webp"');
async function photoData(f,current) {
  const file=f.elements.photo.files[0];
  if(!file) return current;
  if(file.size>450000 || !['image/png','image/jpeg','image/webp'].includes(file.type)) throw Error('Choose a JPG, PNG or WebP up to 450 KB.');
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(reader.result);
    reader.onerror=()=>reject(Error('Could not read this photo.'));
    reader.readAsDataURL(file);
  });
}
screens['vendor-profile']=()=>{
  const v=business();
  const body=field('name','Business name',v.name,'text','required maxlength="60"')+`<div class="two">${select('category','Category',categories,v.category)}${field('area','Based in',v.area)}</div>`+
    areaField('bio','About your services',v.bio)+select('unit','Package rates',{event:'Per event',guest:'Per guest'},v.unit)+mediaField()+
    toggle('active','Publish listing',publicVendor(v),v.status==='Suspended'?'disabled':'')+submit('Save changes');
  return layout('Business','profile.',`<div class="split"><div class="stack">${panel(pic(v.image,v.name,'cover')+heading('Listing details',badge(v.status))+form('business',body))}</div>
    <aside class="stack">${panel(heading('Packages',btn('package','+ Add','','plain'))+v.packages.map(p=>`<div class="stack ruled"><b>${esc(p.name)}</b><small>${rate(v,p.price)}</small><div class="row">${btn('package','Edit',p.id,'plain')}${v.packages.length>1?btn('dropPackage','Remove',p.id,'plain danger'):''}</div></div>`).join(''))}
      ${panel(heading('Portfolio',btn('project','+ Add','','plain'))+v.gallery.map(p=>`<div class="row ruled">${pic(p.image)}<div class="grow"><b>${esc(p.name)}</b><small>${dateText(p.date)}</small></div>${btn('project','Edit',p.id,'plain')}</div>`).join(''))}
    </aside></div>`,publicVendor(v)?nav('vendor/'+v.id,'Public listing ↗','btn ghost'):'');
};
forms.business=async(d,f)=>{
  const v=business();
  if(d.active && !v.packages.length) return fail(f,'Add at least one package before publishing, or uncheck Publish listing to save a draft.');
  if(!d.name||!d.area||!d.bio) return fail(f,'Complete all listing details.');
  if(v.category!==d.category && db.events.some(e=>activeHolds(e).some(h=>h.vendor===v.id))) return fail(f,'Changing category is unavailable while this listing is on hold.');
  const image=await photoData(f,v.image);
  const status=v.status==='Suspended'?v.status:d.active?'Active':'Paused';
  Object.assign(v,{name:d.name,category:d.category,area:d.area,bio:d.bio,unit:d.unit,image,status});
  update('Business updated');
};
actions.package=id=>{
  const p=business().packages.find(x=>x.id===id);
  dialog(p?'Edit package':'New package',form('package',field('name','Package name',p?.name)+amountField('price',p?.price)+areaField('items','Inclusions, one per line',p?.items.join('\n'))+
    toggle('later','Balance after delivery',p?.later)+submit('Save package'),id));
};
forms.package=(d,f,id)=>{
  const v=business(),items=d.items.split('\n').map(s=>s.trim()).filter(Boolean);
  if(!items.length||!d.name) return fail(f,'Add a name and at least one inclusion.');
  const p={id:id||uid(),name:d.name,price:Number(d.price),items,later:!!d.later};
  if(id) Object.assign(v.packages.find(x=>x.id===id),p);else v.packages.push(p);
  update('Package saved');
};
actions.dropPackage=id=>confirmAction('Remove this package?','Customers holding this package will need to choose another.','deletePackage',id);
actions.deletePackage=id=>{const v=business();if(v.packages.length>1) v.packages=v.packages.filter(p=>p.id!==id);update('Package removed');};
actions.project=id=>{
  const p=business().gallery.find(x=>x.id===id);
  dialog(p?'Edit project':'New project',form('project',field('name','Project title',p?.name)+field('date','Project date',p?.date||day(),'date','required')+mediaField()+
    submit('Save project')+(p?btn('removeProject','Remove project',id,'plain danger'):''),id));
};
forms.project=async(d,f,id)=>{
  const v=business(),p=v.gallery.find(x=>x.id===id);
  if(!d.name) return fail(f,'Add a project title.');
  const image=await photoData(f,p?.image||v.image);
  const item={id:id||uid(),name:d.name,date:d.date,image};
  if(p) Object.assign(p,item);else v.gallery.unshift(item);
  update('Portfolio updated');
};
actions.removeProject=id=>{const v=business();v.gallery=v.gallery.filter(x=>x.id!==id);update('Project removed');};

// Threads use the same customer and business IDs in both inboxes.
function messages() {
  const owner=db.role==='vendor',me=owner?'vendor':'customer',other=owner?'customer':'vendor';
  const history=db.messages.filter(m=>m[me]===db[me]);
  const peers=[...new Set(history.map(m=>m[other]))];
  const contact=id=>owner?person(id):vendorBy(id);
  const id=arg||peers[0];
  if(!contact(id)) return layout('Your','messages.',empty('No conversations','New conversations will appear here.',owner?'':nav('explore','Find vendors','btn'),'chat'));
  if(!peers.includes(id)) peers.unshift(id);
  const list=peers.map(key=>nav(page+'/'+key,`<span class="avatar">${initials(contact(key).name)}</span>${esc(contact(key).name)}`,'service'+(key===id?' selected':''))).join('');
  const thread=history.filter(m=>m[other]===id).map(m=>`<article class="bubble ${m.from===me?'mine':''}"><small>${m.from===me?'You':esc(contact(id).name)} · ${stamp(m.time)}</small>
    <p>${esc(m.text)}</p>${m.offer?`<b>${money(m.offer)} per ${m.unit}</b>
    ${m.accepted?badge('Agreed'):owner?'<small>Offer sent</small>':btn('agree','Agree & hold',m.id,'btn light')}`:''}</article>`).join('');
  const quote=owner?`<details><summary>Include an offer</summary>${select('package','Package',Object.fromEntries(business().packages.map(p=>[p.id,p.name])))}${field('offer','LKR per '+business().unit,'','number','min="1" max="99999999"')}</details>`:'';
  return layout('Your','messages.',`<div class="split reverse">${panel(heading('Conversations')+list)}
    ${panel(heading(esc(contact(id).name),owner?'':nav('vendor/'+id,'Profile ↗','plain'))+`<div class="thread stack">${thread||'<p>Ask about a package, the date or a custom quote.</p>'}</div>`+
    form('message',quote+`<div class="row">${field('text','Message','','text','required maxlength="1000" placeholder="Write a message…"')}${submit('Send →')}</div>`,id))}</div>`,
    btn('otherSide',owner?'Customer view':'Vendor view',id,'btn ghost'));
}
screens.messages=messages;
screens['vendor-messages']=messages;
actions.otherSide=id=>{
  if(db.role==='vendor'){db.customer=id;update('Customer preview','messages/'+db.vendor);}
  else {db.vendor=id;update('Vendor preview','vendor-messages/'+db.customer);}
};
forms.message=(d,f,id)=>{
  const owner=db.role==='vendor';
  if(!d.text) return fail(f,'Write a message first.');
  const m={id:uid(),customer:owner?id:db.customer,vendor:owner?db.vendor:id,time:Date.now(),text:d.text,from:db.role};
  if(owner && d.offer) Object.assign(m,{offer:Number(d.offer),package:d.package,unit:business().unit});
  db.messages.push(m);
  notify(id,'Message from '+(owner?business().name:customer().name),d.text,owner?'messages/'+db.vendor:'vendor-messages/'+db.customer);
  update('Sent in this preview');
};
actions.agree=id=>{
  const m=db.messages.find(x=>x.id===id&&x.customer===db.customer),v=vendorBy(m.vendor);
  const p=v.packages.find(k=>k.id===m.package);
  if(!currentEvent()) return toast('Create an event first.',nav('plan-edit','Create event'));
  if(!p||!['Available','Your hold'].includes(availability(v))) return toast('This offer is unavailable for your date.');
  m.accepted=true;placeHold(v,p,m);
};
