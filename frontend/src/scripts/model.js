// Data for this browser's design preview. All calendar dates use Sri Lankan time.
const storageKey = 'vendeze-preview-v1';
const hour = 3600000;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2,7);
const day = (offset=0) => new Date(Date.now() + (offset*24 + 5.5)*hour).toISOString().slice(0,10);
const money = amount => 'LKR ' + Number(amount).toLocaleString('en-US');
const dateText = value => new Date(value+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
const stamp = time => new Date(time).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Colombo'});
const remaining = expiry => {
  const mins = Math.ceil((expiry-Date.now())/60000);
  return mins>0 ? Math.floor(mins/60)+'h '+(mins%60)+'m left' : 'Expired';
};
function phoneNumber(input) {
  const value = input.replace(/[\s()\-]/g,'');
  if (/^0\d{9}$/.test(value)) return '+94'+value.slice(1);
  if (/^\+?94\d{9}$/.test(value)) return '+'+value.slice(-11);
  return '';
}
function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}
const roles = {customer:'Customer',vendor:'Vendor',admin:'Admin',developer:'Developer'};
const startPage = {customer:'plan',vendor:'vendor-dashboard',admin:'admin',developer:'developer'};
const roleThemes = {
  customer: {id:'customer',label:'Customer',colorName:'Deep emerald',swatch:'#005349',meta:'#031b18',desc:'Plan events, compare & book'},
  vendor: {id:'vendor',label:'Vendor',colorName:'Royal purple',swatch:'#6941C6',meta:'#140b29',desc:'General vendor workspace'},
  admin: {id:'admin',label:'Admin',colorName:'Midnight blue',swatch:'#234E86',meta:'#081426',desc:'Moderation, listings & campaigns'},
  developer: {id:'developer',label:'Developer',colorName:'Graphite',swatch:'#353941',meta:'#111317',desc:'Preview settings & demo reset'}
};
const vendorCategoryThemes = {
  photo: {id:'vendor-photo',label:'Photography',colorName:'Amber gold',swatch:'#9a5804',meta:'#1a1103'},
  catering: {id:'vendor-catering',label:'Catering',colorName:'Burnt orange',swatch:'#b83b0a',meta:'#1d0b04'},
  venue: {id:'vendor-venue',label:'Venues',colorName:'Royal blue',swatch:'#1d4ed8',meta:'#07122b'},
  makeup: {id:'vendor-makeup',label:'Beauty',colorName:'Rose pink',swatch:'#be185d',meta:'#210713'},
  sound: {id:'vendor-sound',label:'Music',colorName:'Electric purple',swatch:'#6d28d9',meta:'#110626'},
  decor: {id:'vendor-decor',label:'Decoration',colorName:'Lavender',swatch:'#5e43b8',meta:'#131026'}
};
function activeTheme() {
  if (db.role === 'vendor') {
    if (db.useBaseVendorTheme) return roleThemes.vendor;
    const cat = business()?.category;
    return vendorCategoryThemes[cat] || roleThemes.vendor;
  }
  return roleThemes[db.role] || roleThemes.customer;
}
function applyTheme() {
  const theme = activeTheme();
  document.documentElement.dataset.theme = theme.id;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme.meta);
  return theme;
}
const tasks = ['Confirm the guest list','Choose a venue','Arrange food and music','Send invitations','Confirm the final schedule'];
function sampleData(migrate=false) {
  const vendors = sampleVendors();
  const people = [
    ['c1','Nila Rajan','customer'],['c2','Ari Kumar','customer'],['staff','Kavi Silva','admin'],['dev','Sam Perera','developer'],
    ...vendors.map((v,i)=>['owner'+i,['Maya Joseph','Ravi Kumar','Sara Ali','Lina David','Dilan Fernando','Mira Rose'][i] || v.name+' team','vendor',v.id])
  ].map(([id,name,role,vendor],i)=>({id,name,role,vendor,email:id+'@example.test',phone:'+9477000'+String(1000+i),joined:day(-120-i),saved:[],compare:[]}));
  people[0].saved = migrate ? read('vendeze-saved',['golden-hour','wild-petal']) : ['golden-hour','wild-petal'];
  const events = [
    {id:'e1',customer:'c1',name:'Nila & Arun',type:'Wedding',date:day(63),time:'16:30',place:'Kallady, Batticaloa',guests:100,done:[0],holds:[]},
    {id:'e2',customer:'c2',name:'Ari’s engagement',type:'Engagement',date:day(18),time:'14:00',place:'The Fern House',guests:85,done:[],holds:[]},
  ];
  const old = migrate ? read('vendeze-jobs',{}) : {};
  const bookings = [18,39,12,-24,63].map((offset,i)=>{
    const event = {...events[i===4?0:1],date:day(offset)};
    if(i>0 && i<4) Object.assign(event,{name:['','Family reunion','Annual dinner','Birthday lunch'][i],id:'past'+i,type:['','Other','Corporate','Birthday'][i]});
    if(i===3) event.customer='c1';
    const contact = people[event.customer==='c1'?0:1];
    const v = vendors[i===4?3:0], pkg=v.packages[0];
    const response = i<2 ? ({Accepted:'Accepted',Declined:'Declined'}[old[104+i]] || 'Awaiting reply') : 'Accepted';
    const created = Date.now() - (i<2?i+1:900)*hour;
    const paid = i===3 ? pkg.price : pkg.price/4;
    return {id:'VZ-'+(104+i),event,contact:contact.name,phone:contact.phone,created,note:'Please confirm the setup time.',
      subtotal:pkg.price,discount:0,total:pkg.price,paid,lines:[{vendor:v.id,name:v.name,pkg:pkg.name,unit:v.unit,price:pkg.price,qty:1,
        amount:pkg.price,paid,response,answered:response==='Awaiting reply'?null:created+hour}]};
  });
  return {
    vendors, users:people, customer:'c1', vendor:'fern-house', role:'customer', signed:true, events, bookings,
    outside:[{id:'x1',vendor:'fern-house',name:'Garden reception',date:day(4),amount:110000}],
    messages:[
      {id:'m1',customer:'c1',vendor:'fern-house',from:'customer',text:'Can we host 100 guests on the lawn?',time:Date.now()-3*hour},
      {id:'m2',customer:'c1',vendor:'fern-house',from:'vendor',text:'Yes, the lawn and bridal suite are both included.',time:Date.now()-hour,offer:170000,unit:'event',package:'p0'}
    ],
    notices:[
      {id:'n1',to:'c1',title:'Your garden quote is ready',body:'The Fern House sent you a new offer.',target:'messages/fern-house',time:Date.now()-hour},
      {id:'n2',to:'fern-house',title:'New booking request',body:'Ari’s engagement · 85 guests',target:'vendor-jobs/VZ-104',time:Date.now()-hour}
    ],
    ads:[], broadcasts:[], activity:[], popup:{}, hero:{}, motion:true
  };
}
let db = read(storageKey,null) || sampleData(true);
function persist() {
  try { localStorage.setItem(storageKey,JSON.stringify(db)); return true; }
  catch { return false; }
}
const vendorBy = id => db.vendors.find(v=>v.id===id);
const person = id => db.users.find(u=>u.id===id);
const customer = () => person(db.customer);
const business = () => vendorBy(db.vendor);
const account = () => db.role==='customer' ? customer() : db.users.find(u=>db.role==='vendor'?u.vendor===db.vendor:u.role===db.role) || db.users.find(u=>u.role===db.role);
const recipient = () => db.role==='vendor' ? db.vendor : account()?.id;
const myEvents = () => db.events.filter(e=>e.customer===db.customer);
const currentEvent = () => myEvents().find(e=>e.id===customer().event) || myEvents()[0];
const publicVendor = v => ['Active','Downgraded'].includes(v.status) && v.packages.length>0;
const catalog = () => db.vendors.filter(publicVendor);
const byRating = (a,b)=>b.rating-a.rating || b.reviews-a.reviews;
const starting = v => Math.min(...v.packages.map(p=>p.price));
const quantity = (unit,event=currentEvent()) => unit==='guest' ? event?.guests || 1 : 1;
const estimate = v => starting(v)*quantity(v.unit);
const jobsFor = id => db.bookings.flatMap(b=>b.lines.filter(l=>l.vendor===id).map(line=>({b,line})));
const statusOf = (b,line) => line.response==='Declined' ? 'Cancelled' : line.response==='Awaiting reply' ? 'Pending' : b.event.date<day() ? 'Completed' : 'Confirmed';
const activeHolds = event => event?.holds.filter(h=>h.expires>Date.now()) || [];
function availability(v,date=currentEvent()?.date,event=currentEvent()) {
  if(!publicVendor(v)) return 'Unavailable';
  if(!date) return 'Choose a date';
  if(date<day() || v.blocked.includes(date)) return 'Blocked';
  if(db.outside.some(x=>x.vendor===v.id && x.date===date)) return 'Booked';
  const job = jobsFor(v.id).find(({b,line})=>b.event.date===date && line.response!=='Declined');
  if(job) return job.line.response==='Accepted'?'Booked':'Requested';
  const held = db.events.find(e=>e.date===date && activeHolds(e).some(h=>h.vendor===v.id));
  return held ? (held.id===event?.id?'Your hold':'Held') : 'Available';
}
function notify(to,title,body,target) {
  db.notices.unshift({id:uid(),to,title,body,target,time:Date.now()});
}
function activity(text) {
  db.activity.unshift({text,time:Date.now(),by:account()?.name || 'Preview'});
}
const inbox = () => db.notices.filter(n=>n.to===recipient());
const unread = () => inbox().filter(n=>!n.read).length;
const sameService = (v,e) => catalog().filter(x=>x.id!==v.id && x.category===v.category && (!e || availability(x,e.date,e)==='Available')).sort(byRating).slice(0,2);
