const occasions=['Wedding','Engagement','Birthday','Kovil Festival','Corporate','Other'];
const eventEmpty = ()=>empty('Start with your date','Add your occasion, time and guest count to see matching prices and availability.',nav('plan-edit','Create an event','btn'),'calendar');
const timerText = end=>`<span data-expires="${end}">${remaining(end)}</span>`;
const eventCard = e=>panel(over(e.type)+heading(esc(e.name),nav('plan-edit','Edit →','plain'))+details(e),'tinted');
const eventSelect = ()=>myEvents().length>1?select('switchEvent','Current event',Object.fromEntries(myEvents().map(e=>[e.id,e.name+' · '+dateText(e.date)])),currentEvent().id):'';
screens.plan=()=>{
  const e=currentEvent();
  if(!e) return layout('Your','event.',eventEmpty());
  const days=Math.round((Date.parse(e.date)-Date.parse(day()))/86400000);
  const planned=db.bookings.filter(b=>b.event.id===e.id && b.event.date===e.date).flatMap(b=>b.lines.filter(l=>l.response!=='Declined').map(l=>({...l,booking:b.id})));
  const services=Object.entries(categories).map(([key,name])=>{
    const match=x=>vendorBy(x.vendor).category===key;
    const pick=planned.find(match)||activeHolds(e).find(match),v=pick&&vendorBy(pick.vendor);
    const path=pick?(pick.booking?'bookings/'+pick.booking:'holds'):'explore?cat='+key;
    return nav(path,`<span class="tile">${icon(key)}</span><span class="grow"><b>${name}</b><small>${v?esc(v.name):'Browse options'}</small></span>${pick?badge(pick.response||availability(v)):icon('plus')}`,'service');
  });
  const count=new Set([...planned,...activeHolds(e)].map(h=>vendorBy(h.vendor).category)).size;
  return layout(esc(e.name),days>0?days+' days to go.':days===0?'Today.':'Past event.',`
    <div class="between">${details(e)}${nav('plan-edit','Edit details →','plain')}</div>
    <div class="split"><div class="stack">
      ${panel(heading('Your services',badge(count+' of 6'))+`<progress value="${count}" max="6"></progress><div class="two">${services.join('')}</div>`)}
      ${panel(heading('Planning checklist',badge(e.done.length+' of '+tasks.length))+tasks.map((t,i)=>toggle('task',t,e.done.includes(i),'value="'+i+'"')).join(''))}
    </div><aside class="stack">${eventSelect()}${panel(over('On hold')+`<h2>${money(invoice(e).total)}</h2><p>${activeHolds(e).length} services held for your date. Each hold lasts 24 hours.</p>`+nav('holds','Review holds →','btn peach')+nav('bookings','View bookings','btn ghost'),'dark')}
    ${pic('florals','Floral arrangement','cover')}</aside></div>`,nav('plan-edit/new','+ New event','btn ghost'),e.type+' planner');
};
screens['plan-edit']=()=>{
  const e=arg==='new'?null:currentEvent();
  const body=field('name','Event name',e?.name,'text','required maxlength="80" placeholder="Nila & Arun"')+
    select('type','Occasion',Object.fromEntries(occasions.map(t=>[t,t])),e?.type)+
    `<div class="two">${field('date','Event date',e?.date,'date','required min="'+day()+'"')}${field('time','Start time',e?.time||'16:30','time','required')}</div>`+
    field('guests','Number of guests',e?.guests||100,'number','required min="10" max="5000"')+
    field('place','Venue or address',e?.place,'text','required maxlength="120" placeholder="Kallady, Batticaloa"')+
    `<div class="row">${submit('Save event →')}${nav('plan','Cancel','plain')}</div>`;
  return layout(e?'Edit your':'Create an','event.',`<div class="split">${panel(form('event',body,e?.id))}${panel(pic('couple','','cover')+heading('Make it yours.')+'<p>We use your date to check availability and your guest count to calculate catering. Existing booking requests keep their original details.</p>')}</div>`);
};
forms.event=(data,f,id)=>{
  if(!data.name||!data.place||data.date<day()) return fail(f,'Enter the event name, a current or future date and the location.');
  const e=myEvents().find(x=>x.id===id) || {id:uid(),customer:db.customer,holds:[],done:[]};
  if(data.date!==e.date) {
    const conflict=activeHolds(e).find(h=>db.events.some(other=>
      other.id!==e.id && other.date===data.date && activeHolds(other).some(x=>x.vendor===h.vendor)));
    if(conflict) return fail(f,vendorBy(conflict.vendor).name+' is already held for that date. Choose another date or release this vendor first.');
  }
  Object.assign(e,data,{guests:Number(data.guests)});
  if(!id) db.events.unshift(e);
  customer().event=e.id;
  const back=params.get('vendor');
  update('Event saved',vendorBy(back)?'vendor/'+back+'?package='+encodeURIComponent(params.get('package')||''):e.holds.length?'holds':'plan');
};
function placeHold(v,p,quote) {
  const e=currentEvent();
  if(!e || e.date<day()) return go('plan-edit/new?vendor='+v.id+'&package='+p.id);
  if(!['Available','Your hold'].includes(availability(v))) return update('That date is unavailable. Please choose another.');
  const existing=activeHolds(e).find(h=>vendorBy(h.vendor).category===v.category);
  const now=Date.now();
  const hold={vendor:v.id,package:p.id,created:now,expires:existing?.vendor===v.id?existing.expires:now+24*hour};
  if(quote) Object.assign(hold,{quote:quote.offer,unit:quote.unit});
  e.holds=e.holds.filter(h=>vendorBy(h.vendor).category!==v.category);
  e.holds.push(hold);
  update(existing && existing.vendor!==v.id?'Replaced '+vendorBy(existing.vendor).name+' with '+v.name:'Held for your event','holds');
}
actions.hold=id=>{
  const v=vendorBy(id),p=v.packages.find(k=>k.id===document.querySelector('[name=package]:checked')?.value);
  if(p) placeHold(v,p);
};
let removedHold;
actions.removeHold=id=>{
  const e=currentEvent(),h=e.holds.find(h=>h.vendor===id);
  removedHold={event:e.id,h};
  e.holds=e.holds.filter(x=>x!==h);
  update('Hold released','',btn('undoHold','Undo','','plain'));
};
actions.undoHold=()=>{
  const e=currentEvent(),h=removedHold?.h;
  if(!h||removedHold.event!==e?.id||h.expires<=Date.now()||availability(vendorBy(h.vendor))!=='Available'||activeHolds(e).some(x=>vendorBy(x.vendor).category===vendorBy(h.vendor).category)) return toast('This hold can no longer be restored.');
  e.holds.push(h);removedHold=null;update('Hold restored');
};
function holdDetails(e,h) {
  const v=vendorBy(h.vendor),pkg=v.packages.find(p=>p.id===h.package);
  const unit=h.unit||v.unit,price=h.quote??pkg?.price??0,qty=quantity(unit,e);
  const status=h.expires<=Date.now()?'Expired':!pkg?'Unavailable':availability(v,e.date,e);
  return {vendor:v.id,name:v.name,pkg:pkg?.name||'Package removed',later:pkg?.later,unit,price,qty,status,expires:h.expires,amount:price*qty};
}
function invoice(e,full=false) {
  const lines=(e?.holds||[]).map(h=>holdDetails(e,h)).filter(l=>l.status==='Your hold');
  return priceBundle(lines,full);
}
// Share the estimate with the landing page. Cumulative rounding keeps the line totals in sync.
function priceBundle(lines,full=false) {
  const subtotal=lines.reduce((n,l)=>n+l.amount,0);
  const percent=lines.length>=3?10:lines.length===2?5:0;
  const discount=Math.round(subtotal*percent/100),total=subtotal-discount;
  const paid=full?total:Math.min(total,Math.round(total/400)*100);
  let running=0,allocated=0,advance=0;
  for(const line of lines){
    running+=line.amount;
    line.amount=Math.round(total*running/subtotal)-allocated;
    line.paid=Math.round(paid*running/subtotal)-advance;
    allocated+=line.amount; advance+=line.paid;
  }
  return {lines,subtotal,discount,total,paid,percent};
}
function breakdown(b) {
  return pair('Subtotal',money(b.subtotal))+pair('Bundle savings'+(b.percent?' · '+b.percent+'%':''),'− '+money(b.discount))+
    `<hr>${pair('Total',money(b.total))}${pair('Due now',money(b.paid))}${pair('Remaining',money(b.total-b.paid))}`;
}
function suggestions(v,e) {
  return sameService(v,e).map(x=>nav('vendor/'+x.id,esc(x.name)+' ↗','plain')).join(' · ');
}
// Build a separate example so the preview shortcut never replaces a real selection.
const exampleBusinesses=()=>['kallady-lagoon-convention-hall','amma-s-kitchen-catering'].map(vendorBy);
function createExample(guests=100) {
  const vendors=exampleBusinesses();
  const date=Array.from({length:90},(_,i)=>day(45+i)).find(d=>vendors.every(v=>availability(v,d,null)==='Available'));
  if(!date) return toast('The example businesses are unavailable. Choose vendors from Explore.');
  const now=Date.now();
  const e={id:uid(),name:'Lagoon reception',place:'Kallady, Batticaloa',date,time:'17:00',guests,
    type:'Wedding',customer:db.customer,done:[],holds:vendors.map(v=>({
      vendor:v.id,package:v.packages[0].id,created:now,expires:now+24*hour
    }))};
  db.events.unshift(e);customer().event=e.id;
  update('Created a separate sample event','checkout');
}
actions.example=()=>createExample();
const sampleCheckout = ()=>btn('example','Create a sample checkout','','btn light');
screens.holds=()=>{
  const e=currentEvent(),b=invoice(e);
  const content=!e?eventEmpty():!e.holds.length?empty('No holds yet','Select a vendor package to reserve your date for 24 hours.',nav('explore','Browse vendors','btn'),'bag'):`
  <div class="split"><div class="stack">${eventCard(e)}
    ${e.holds.map(h=>{
      const l=holdDetails(e,h),v=vendorBy(h.vendor);
      return panel(`<div class="row">${pic(v.image)}<div class="grow"><h3>${esc(v.name)}</h3><small>${esc(l.pkg)} · ${l.qty} × ${money(l.price)}</small></div><b>${money(l.amount)}</b></div>
        <div class="between">${badge(l.status)}${l.status==='Your hold'?timerText(h.expires):'Excluded from total'}
        <div class="row">${nav('explore?cat='+v.category,'Swap','plain')}${btn('removeHold','Remove',v.id,'plain danger')}</div></div>
        <details ${l.status!=='Your hold'?'open':''}><summary>Available alternatives</summary><p>${suggestions(v,e)||'No alternatives for this date.'}</p></details>`);
    }).join('')}</div>
    ${panel(heading('Price summary')+breakdown(b)+'<p>Save 5% with two services or 10% with three or more.</p>'+
      (b.lines.length===e.holds.length?nav('checkout','Review request →','btn peach'):'<p>Remove or swap unavailable holds to continue.</p>'),'dark sticky')}</div>`;
  return layout('Your','holds.',eventSelect()+content,nav('explore','+ Add service','btn ghost'));
};
const checkoutReady = (e,b)=>e&&b.lines.length>0&&b.lines.length===e.holds.length;
const invoiceLines = b=>b.lines.map(l=>pair(esc(l.name),money(l.amount))).join('');
screens.checkout=()=>{
  const e=currentEvent(),b=invoice(e),c=customer();
  let body;
  if(!checkoutReady(e,b)) body=empty('Review your selections','You need an event and an available hold to make a request.','<div class="row centered">'+nav('holds','Review holds','btn')+sampleCheckout()+'</div>');
  else if(!db.signed) body=empty('Sign in to continue','We’ll keep your selected packages here.',nav('login?next=checkout','Sign in','btn'));
  else body=`<div class="split"><div class="stack">${eventCard(e)}
    ${panel(heading('Contact details')+form('checkout',field('name','Contact name',c.name,'text','required minlength="2" maxlength="60"')+
      field('phone','Sri Lankan mobile',c.phone,'tel')+areaField('note','Requests for the vendors','','maxlength="500"')+
      heading('Payment preference')+`<label class="choice"><input type="radio" name="payment" value="advance" checked>25% advance · ${money(b.paid)}</label>
      <label class="choice"><input type="radio" name="payment" value="full">Full amount · ${money(b.total)}</label>
      <small>Design preview only. No payment is taken and no request leaves this browser.</small>`+submit('Send demo request →'),e.id))}
    </div>${panel(heading('Your request')+invoiceLines(b)+'<hr><div id="breakdown" class="stack">'+breakdown(b)+'</div>'+nav('holds','Edit holds →','plain'),'sticky')}</div>`;
  return layout('Review your','request.',body);
};
forms.checkout=(d,f,id)=>{
  const phone=phoneNumber(d.phone),e=currentEvent(),b=invoice(e,d.payment==='full');
  if(!phone||d.name.length<2) return fail(f,'Enter your name and a mobile number such as 077 123 4567.');
  if(!db.signed||id!==e?.id||!checkoutReady(e,b)) return update('Please check your holds again.','holds');
  Object.assign(b,{id:'VZ-'+uid().slice(-6).toUpperCase(),event:{...e,holds:[]},created:Date.now(),contact:d.name,phone,note:d.note});
  for(const line of b.lines){
    line.response='Awaiting reply';
    notify(line.vendor,'New booking request',e.name+' · '+dateText(e.date),'vendor-jobs/'+b.id);
  }
  db.bookings.unshift(b);e.holds=[];
  activity('Created request '+b.id);
  f.querySelector('[type=submit]').textContent='Sending…';
  f.querySelector('[type=submit]').disabled=true;
  persist();
  setTimeout(()=>update('Demo request created','confirmation/'+b.id),300);
};
const myBookings=()=>db.bookings.filter(b=>b.event.customer===db.customer);
function requestCard(b) {
  return panel(`<div class="between">${over(b.id)}${btn('calendar','Add to calendar ↗',b.id,'plain')}</div>
    <h2>${esc(b.event.name)}</h2>${details(b.event)}<small>${esc(b.contact)} · ${esc(b.phone)} · Requested ${stamp(b.created)}</small>
    ${b.lines.map(l=>{
      const v=vendorBy(l.vendor);
      return `<div class="stack ruled"><div class="row">${pic(v.image)}<div class="grow"><h3>${esc(l.name)}</h3><small>${esc(l.pkg)} · ${money(l.amount)}</small></div>${badge(statusOf(b,l))}</div>
        <small>${l.response} ${l.answered?'· '+stamp(l.answered):''} · ${money(l.paid)} now · ${money(l.amount-l.paid)} ${l.later?'after delivery':'on event day'}</small>
        ${l.response==='Declined'?`<div>Find a replacement · ${suggestions(v,b.event)||nav('explore','Explore','plain')}</div>`:''}
        <div class="between">${nav('messages/'+v.id,'Message vendor','plain')}${btn('openJob','View as vendor ↗',b.id+':'+v.id,'plain')}</div></div>`;
    }).join('')}
    <details><summary>Original estimate · ${money(b.total)}</summary><div class="stack">${breakdown(b)}<p>${esc(b.note)} · No funds transferred.</p></div></details>`);
}
screens.confirmation=()=>{
  const b=myBookings().find(b=>!arg||b.id===arg);
  if(!b) return layout('Your','request.',empty('No requests yet','Start with a sample event and two services to preview checkout.',sampleCheckout()));
  return layout('Request','created.',`<div class="split">${requestCard(b)}${panel(icon('check')+heading('What happens next?')+'<p>Each vendor can reply independently. Check your notifications for decisions. This preview stays on your device.</p>'+nav('bookings','My bookings →','btn peach'),'dark')}</div>`);
};
screens.bookings=()=>{
  const past=params.has('past');
  const list=myBookings().filter(b=>arg?b.id===arg:(b.event.date<day())===past);
  const single=list.length===1?list[0]:null;
  const summary=single?panel(over('Request summary')+heading(esc(single.id))+
    single.lines.map(line=>pair(esc(line.name),badge(statusOf(single,line)))).join('')+
    pair('Original estimate',money(single.total))+'<small>Changes in this preview stay on your device.</small>'+nav('messages','Open inbox →','btn peach'),'dark sticky'):'';
  return layout('Your','bookings.',`<div class="chips">${tabs({bookings:'Upcoming','bookings?past=1':'Past'},arg?'':past?'bookings?past=1':'bookings')}</div><div class="${single?'split':'booking-grid'}">${list.map(requestCard).join('')||empty('No requests here','You’ll see your vendor responses here after checkout.',nav('explore','Explore vendors','btn'))}${summary}</div>`,nav('holds','Review holds','btn ghost'));
};
actions.calendar=id=>{
  const b=myBookings().find(b=>b.id===id),e=b.event;
  const escapeICS=s=>s.replace(/[\\,;]/g,'\\$&').replace(/\r?\n/g,'\\n');
  const time=new Date(e.date+'T'+e.time+':00+05:30');
  const utc=d=>d.toISOString().replace(/[-:]/g,'').split('.')[0]+'Z';
  const data=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Vendeze//Event//EN','BEGIN:VEVENT','UID:'+id+'@vendeze.local',
    'DTSTAMP:'+utc(new Date()),'DTSTART:'+utc(time),'SUMMARY:'+escapeICS(e.name),'LOCATION:'+escapeICS(e.place),'END:VEVENT','END:VCALENDAR',''].join('\r\n');
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([data],{type:'text/calendar'}));
  a.download=id+'.ics';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
