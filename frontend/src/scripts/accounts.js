let seenWelcome=false;
const authNext=()=>params.get('next')==='checkout'?'?next=checkout':'';
const roleIcons={customer:'people',vendor:'bag',admin:'grid',developer:'menu'};
function roleCard(action,id,title,subtitle,swatch,sym,active) {
  return `<button type="button" data-action="${action}" data-id="${esc(id)}" class="role-card${active?' active':''}" style="--swatch:${swatch}">
    <span class="role-swatch">${icon(sym)}</span>
    <span class="grow"><b>${esc(title)}</b><small>${esc(subtitle)}</small></span>
  </button>`;
}
function authPage() {
  const current=activeTheme();
  const primaryCards=Object.entries(roleThemes).map(([id,t])=>{
    const isActive=current.id===t.id;
    return roleCard('enterRole',id,t.label,t.colorName+' · '+t.desc,t.swatch,roleIcons[id],isActive);
  }).join('');
  const categoryCards=Object.entries(vendorCategoryThemes).map(([cat,t])=>{
    const sample=db.vendors.find(v=>v.category===cat);
    const isActive=current.id===t.id;
    const sub=t.colorName+(sample?' · '+sample.name:'');
    return roleCard('enterVendorCategory',cat,t.label,sub,t.swatch,cat,isActive);
  }).join('');
  return `<div class="workspace auth"><div class="auth-art">${logo()}<div>${over('Batticaloa · Sri Lanka')}<h1>Every role,<br><em>its own signature.</em></h1><span class="auth-theme-pill"><span class="role-dot" style="--swatch:${current.swatch}"></span>Active theme · ${esc(current.label)} (${esc(current.colorName)})</span></div></div>
    <main class="stack"><div class="between">${nav('home','← Home','plain')}${nav('views','All workspaces ↗','plain')}</div>
    <div><h2>Choose a workspace</h2><small>UI/UX demonstration · Click any role or vendor category to open its themed dashboard immediately. No credentials required.</small></div>
    <div class="role-section-label"><span>Primary roles</span><span>4 themes</span></div>
    <div class="role-grid">${primaryCards}</div>
    <div class="role-section-label"><span>Vendor categories</span><span>6 themes</span></div>
    <div class="role-grid">${categoryCards}</div>
    <div class="between">${btn('guest','Browse as a guest','','plain')}${nav('home','Preview landing page in this theme →','plain')}</div></main></div>`;
}
screens.login=()=>authPage();
screens.register=()=>authPage();
actions.terms=()=>dialog('Preview terms','<p>Only enter sample information. Your demo profile, uploads and activity are stored in this browser. You can clear them from Developer settings. No live agreements, charges or service requests are created.</p>');
function signIn(u) {
  const guest=customer();
  if(guest.guest && u.role==='customer'){
    u.saved=[...new Set([...u.saved,...guest.saved])];
    u.compare=guest.compare;
    const active=currentEvent();
    myEvents().forEach(e=>e.customer=u.id);
    if(active) u.event=active.id;
    db.messages.filter(m=>m.customer===guest.id).forEach(m=>m.customer=u.id);
  }
  db.signed=true;db.role=u.role;db.useBaseVendorTheme=false;seenWelcome=false;
  if(u.role==='customer') db.customer=u.id;
  if(u.vendor) db.vendor=u.vendor;
  update('Welcome, '+u.name,u.role==='customer'&&authNext()?'checkout':startPage[u.role]);
}
actions.enterRole=role=>{
  db.signed=true;db.role=role;seenWelcome=false;
  if(role==='customer'){
    db.useBaseVendorTheme=false;
    const u=person('c1')||db.users.find(x=>x.role==='customer'&&!x.guest);
    if(u) return signIn(u);
  }
  if(role==='vendor'){
    db.useBaseVendorTheme=true;
    return update('Vendor workspace · Royal purple','vendor-dashboard');
  }
  db.useBaseVendorTheme=false;
  const theme=roleThemes[role];
  update(`${theme.label} workspace · ${theme.colorName}`,startPage[role]);
};
actions.enterVendorCategory=cat=>{
  const v=db.vendors.find(x=>x.category===cat)||db.vendors[0];
  db.signed=true;db.role='vendor';db.useBaseVendorTheme=false;seenWelcome=false;
  if(v) db.vendor=v.id;
  const theme=vendorCategoryThemes[cat];
  update(`Vendor · ${theme.label} (${theme.colorName})`,'vendor-dashboard');
};
actions.sample=()=>actions.enterRole('customer');
actions.guest=()=>{
  if(!customer().guest) {
    const guest={id:'guest'+uid(),guest:true,name:'Guest',role:'customer',saved:[],compare:[]};
    db.users.push(guest);db.customer=guest.id;
  }
  db.signed=false;db.role='customer';db.useBaseVendorTheme=false;update('Guest preview','explore');
};
actions.logout=()=>go('login');
function contactErrors(d,id) {
  if(d.name.length<2) return 'Use at least two characters for your name.';
  if(!phoneNumber(d.phone)) return 'Enter a Sri Lankan number such as 077 123 4567.';
  if(db.users.some(u=>u.id!==id && u.email?.toLowerCase()===d.email.toLowerCase())) return 'This email is taken. Sign in or try another email.';
}
function newBusiness(name,category) {
  const v={id:uid(),name,category,area:'Batticaloa',image:category,rating:0,reviews:0,views:0,unit:category==='catering'?'guest':'event',
    status:'Paused',bio:'',gallery:[],blocked:[],packages:[]};
  db.vendors.push(v);return v.id;
}
screens.account=()=>{
  const u=account();
  if(!db.signed||!u?.email) return layout('Your','account.',empty('Guest profile','Sign in to manage your details.',nav('login','Sign in','btn')));
  return layout('Your','profile.',`<div class="split reverse">
    ${panel(`<span class="avatar big">${initials(u.name)}</span>${heading(esc(u.name))}${badge(roles[u.role])}<p>Member since ${dateText(u.joined)}</p>`+
      (u.vendor?nav('vendor-profile',esc(vendorBy(u.vendor).name)+' ↗','plain'):'')+
      '<a href="mailto:support@vendeze.lk" class="plain">Contact support ↗</a>'+btn('logout','Sign out','','btn light'))}
    ${panel(heading('Personal details')+form('contact',field('name','Full name',u.name,'text','required minlength="2" maxlength="60"')+
      field('email','Email',u.email,'email')+field('phone','Mobile',u.phone,'tel')+submit('Save changes')))}</div>`,nav('views','Switch view ↗','btn ghost'));
};
forms.contact=(d,f)=>{
  const u=account(),error=contactErrors(d,u.id);
  if(error) return fail(f,error);
  Object.assign(u,{name:d.name,email:d.email,phone:phoneNumber(d.phone)});update('Profile updated');
};
screens.notifications=()=>layout('Your','notifications.',inbox().length?
  panel(inbox().map(n=>btn('notice',`<span class="tile">${icon('bell')}</span><span class="grow"><b>${esc(n.title)}</b><small>${esc(n.body)}</small><small>${stamp(n.time)}</small></span>${n.read?'':badge('New')}${n.target?icon('arrow'):''}`,n.id,'service'+(n.read?'':' selected'))).join('')):
  empty('All quiet','Booking updates, messages and announcements appear here.','','bell'),btn('readAll','Mark all read','','btn ghost'));
actions.notice=id=>{const n=inbox().find(x=>x.id===id);n.read=true;update('',n.target);};
actions.readAll=()=>{inbox().forEach(n=>n.read=true);update('All caught up');};
screens.views=()=>{
  const groups=[
    ['Customer','couple',{home:'Landing page',...linksFor('customer'),compare:'Compare vendors','plan-edit':'Event details',checkout:'Checkout',confirmation:'Confirmation'}],
    ['Vendor','venue',linksFor('vendor')],
    ['Staff','dining',{...linksFor('admin'),developer:'Developer settings'}],
    ['Accounts','decor',{login:'Role & theme selector',account:'Profile',notifications:'Notifications'}]
  ];
  return layout('All','workspaces.',`<div class="two">${groups.map(([title,image,links])=>panel(pic(image,'','banner')+heading(title)+`<nav class="menu-links">${tabs(links)}</nav>`)).join('')}</div>`,nav('home','Back to home','btn ghost'),'Vendeze · Design preview');
};
