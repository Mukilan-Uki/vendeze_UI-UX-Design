// The landing sections have shareable fragment links alongside the #/ workspace routes.
const landingIds=['home','features','discover','vendors','local-favorites','services','categories','how','vendors-cta','pricing','faq'];
function landingAnchor(){
  const id=location.hash.slice(1);
  return landingIds.includes(id)?id:null;
}
let unmountLanding=()=>{};
function updateLandingNav() {
  const header=app.querySelector('.topbar');
  if(!header) return;
  const sections=[...app.querySelectorAll('.landing > section[id]')];
  const activeSection=sections.filter(s=>s.getBoundingClientRect().top<=innerHeight*.38).at(-1)||sections[0];
  for(const s of sections) s.classList.toggle('is-active',s===activeSection);
  const links=[...header.querySelectorAll('.nav-links a')];
  const section=links.find(a=>a.hash==='#'+activeSection?.id);
  for(const link of links){
    if(link===section && !link.hasAttribute('aria-current')) link.setAttribute('aria-current','location');
    if(link!==section && link.hasAttribute('aria-current')) link.removeAttribute('aria-current');
  }
  const logoY=header.getBoundingClientRect().top+32;
  const logoX=header.querySelector('.brand').getBoundingClientRect().right-16;
  const dark=[...app.querySelectorAll('.landing .night,.site-footer,.evergreen,.tour-screen')].some(el=>{
    const rect=el.getBoundingClientRect();
    return rect.left<=logoX&&rect.right>=logoX&&rect.top<=logoY&&rect.bottom>=logoY;
  });
  header.classList.toggle('on-paper',!dark);
}
function homeScreen() {
  const fragment=document.querySelector('#home-template').content.cloneNode(true);
  const find=s=>fragment.querySelector(s);
  if(db.hero.title) find('h1').innerHTML=esc(db.hero.title)+'<br><span>'+esc(db.hero.subtitle)+'</span>';
  if(db.hero.body) find('.hero-copy p').textContent=db.hero.body;
  fragment.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
  mountHeroCalendar(find('#hero-calendar'));
  mountDiscovery(fragment);
  mountEstimate(find('#bundle'));
  const stopTour=mountWalkthrough(find('.walkthrough'),fragment.querySelectorAll('.guide-art'));
  app.replaceChildren(fragment,document.querySelector('#footer-template').content.cloneNode(true));
  enableFooterGlow(app.querySelector('.footer-wordmark'));
  const stage=app.querySelector('.hero-stage');
  const resize=new ResizeObserver(updateLandingNav);
  resize.observe(stage);
  const stopCounting=animateCounters(app.querySelector('.metric-grid'));
  app.addEventListener('scroll',updateLandingNav,{passive:true});
  unmountLanding=()=>{
    resize.disconnect();
    stopCounting();
    stopTour();
    app.removeEventListener('scroll',updateLandingNav);
  };
  if(db.popup.enabled&&!seenWelcome) {seenWelcome=true;showWelcome(db.popup);}
}

function mountHeroCalendar(root){
  if(!root) return;
  const today=day();
  let selectedDate=currentEvent()?.date||day(7);
  const monthIndex=iso=>{
    const [y,m]=iso.slice(0,7).split('-').map(Number);
    return y*12+m-1;
  };
  let monthOffset=monthIndex(selectedDate)-monthIndex(today);
  const vendors=catalog();

  function renderCalendar(){
    const base=new Date(today.slice(0,7)+'-01T12:00:00Z');
    base.setUTCMonth(base.getUTCMonth()+monthOffset);
    const year=base.getUTCFullYear(), month=base.getUTCMonth();
    const totalDays=new Date(Date.UTC(year,month+1,0)).getUTCDate();
    const lead=(base.getUTCDay()+6)%7;
    const monthTitle=base.toLocaleString('en-GB',{month:'long',year:'numeric',timeZone:'UTC'});
    const prefix=`${year}-${String(month+1).padStart(2,'0')}-`;

    const cells=['<i></i>'.repeat(lead)];
    for(let d=1; d<=totalDays; d++){
      const iso=prefix+String(d).padStart(2,'0');
      const isPast=iso<today;
      const isSelected=iso===selectedDate;
      const isToday=iso===today;
      const hasEvent=db.events.some(e=>e.date===iso);
      const hasBooking=db.bookings.some(b=>b.event.date===iso&&b.lines.some(l=>l.response!=='Declined'))||db.outside.some(x=>x.date===iso);
      const cls=['cal-day',isPast?'is-past':'',isToday?'is-today':'',isSelected?'is-selected':''].filter(Boolean).join(' ');
      const dots=(hasEvent?'<span class="cal-dot"></span>':'')+(hasBooking?'<span class="cal-dot booked"></span>':'');
      cells.push(`<button type="button" class="${cls}" data-cal-date="${iso}" ${isPast?'disabled':''} aria-label="${dateText(iso)}" aria-pressed="${isSelected}"><span>${d}</span><span class="cal-dots">${dots}</span></button>`);
    }

    const weekday=new Date(selectedDate+'T12:00:00Z').toLocaleDateString('en-GB',{weekday:'long',timeZone:'UTC'});
    const available=vendors.filter(v=>availability(v,selectedDate,null)==='Available');
    const dayEvent=db.events.find(e=>e.date===selectedDate);
    const dayBooking=db.bookings.find(b=>b.event.date===selectedDate);
    const eventBox=dayEvent
      ? `<div class="cal-event-box"><b>${esc(dayEvent.name)}</b><small>${esc(dayEvent.type)} · ${dayEvent.guests} guests · ${esc(dayEvent.place)}</small></div>`
      : dayBooking
        ? `<div class="cal-event-box"><b>${esc(dayBooking.event.name)}</b><small>Booking ${esc(dayBooking.id)} · ${dayBooking.lines.length} vendor(s)</small></div>`
        : `<div class="cal-event-box"><b>Open celebration date</b><small>${available.length} of ${vendors.length} local vendors available to book.</small></div>`;

    const catRows=Object.entries(categories).map(([key,label])=>{
      const free=available.filter(v=>v.category===key).length;
      return `<a class="cal-cat" href="#/explore?cat=${key}"><span>${icon(key)} ${esc(label)}</span><b>${free} free</b></a>`;
    }).join('');

    const ctaHref=dayEvent?'#/plan':'#/explore';
    const ctaLabel=dayEvent?'Open my event →':'Explore available vendors →';

    root.innerHTML=`<div class="cal-toolbar">
      <div class="cal-brand"><span class="brand-mark">v</span><span>vendeze <span>/</span> Event calendar</span></div>
      <div class="cal-month-nav">
        <button type="button" class="cal-today-btn" data-cal-today>Today</button>
        <button type="button" class="cal-nav-btn" data-cal-nav="-1" aria-label="Previous month">←</button>
        <strong>${monthTitle}</strong>
        <button type="button" class="cal-nav-btn" data-cal-nav="1" aria-label="Next month">→</button>
      </div>
    </div>
    <div class="cal-body">
      <div class="cal-grid-wrap">
        <div class="cal-weekdays">${'Mo Tu We Th Fr Sa Su'.split(' ').map(w=>`<span>${w}</span>`).join('')}</div>
        <div class="cal-days">${cells.join('')}</div>
        <div class="cal-legend">
          <span><i></i>My event</span>
          <span><i></i>Reserved</span>
          <span><i></i>Selected</span>
        </div>
      </div>
      <aside class="cal-side">
        <div class="cal-side-head">
          <div><div class="cal-side-kicker">${weekday}</div><h3>${dateText(selectedDate)}</h3></div>
          <span class="cal-pill">${available.length}/${vendors.length} free</span>
        </div>
        ${eventBox}
        <div class="cal-cats">${catRows}</div>
        <a class="cal-cta" href="${ctaHref}"><span>${ctaLabel}</span></a>
      </aside>
    </div>`;
  }

  root.addEventListener('click',e=>{
    const dateBtn=e.target.closest('[data-cal-date]');
    if(dateBtn){ selectedDate=dateBtn.dataset.calDate; renderCalendar(); return; }
    const navBtn=e.target.closest('[data-cal-nav]');
    if(navBtn){ monthOffset=Math.max(-6,Math.min(36,monthOffset+Number(navBtn.dataset.calNav))); renderCalendar(); return; }
    if(e.target.closest('[data-cal-today]')){ selectedDate=today; monthOffset=0; renderCalendar(); }
  });
  renderCalendar();
}

function mountDiscovery(fragment){
  const vendors=catalog();
  const find=s=>fragment.querySelector(s);
  const metrics=[
    ['Local','Vendors in the area.','Browse profiles, packages and reviews.',vendors.length,''],
    ['Services','Six ways to get started.','Find a venue, food, music and more.',Object.keys(categories).length,''],
    ['Holds','Time to decide.','Hold a package while you check the details.',24,'h']
  ];
  find('.metric-grid').innerHTML=metrics.map(([label,title,body,n,unit])=>`<div class="metric">
    <div class="lights" aria-hidden="true">${'<i></i>'.repeat(77)}</div>
    <span>${label}</span><p><b>${title}</b> ${body}</p><strong data-value="${n}" data-unit="${unit}">${n}${unit}</strong></div>`).join('');
  find('#categories').innerHTML=Object.entries(categories).map(([key,label])=>{
    const items=vendors.filter(v=>v.category===key);
    const rates=[...new Set(items.map(v=>v.unit))].map((unit,i)=>{
      const price=Math.min(...items.filter(v=>v.unit===unit).map(v=>starting(v)));
      return `<span>${i===0?'From ':''}${money(price)} / ${unit}</span>`;
    });
    return nav('explore?cat='+key,`<b>${icon(key)} ${label}</b><span class="service-rate">${items.length?rates.join(''):'No listings'}</span><span class="service-key">${items.length} ↗</span>`);
  }).join('');
  const featured=vendors.slice(0,3);
  find('#local-favorites').innerHTML=featured.map(v=>listing(v)).join('');
  find('.favorite-list').innerHTML=featured.map(v=>`<div>${heart(v)}${nav('vendor/'+v.id,esc(v.name))}</div>`).join('')||'No listings yet';
  const comparable=vendors.filter(v=>v.category==='venue').sort(byRating).slice(0,3);
  find('.comparison').innerHTML=comparable.map(v=>`<div><strong>${esc(v.name)}</strong><small>${esc(v.area)}</small><b>${money(starting(v))}</b><span>${reviewScore(v)}</span></div>`).join('')+
    (comparable.length?btn('compareVenues','Compare venues →','','plain'):nav('explore','Browse all vendors →','plain'));
  find('.announcements').innerHTML=db.ads.filter(a=>a.active).map(adCard).join('');
}
actions.compareVenues=()=>{
  customer().compare=catalog().filter(v=>v.category==='venue').sort(byRating).slice(0,3).map(v=>v.id);
  update('Venues selected','compare');
};

function animateCounters(root){
  const items=[...root.querySelectorAll('strong')];
  let frame;
  const observer=new IntersectionObserver(entries=>{
    if(!entries[0].isIntersecting) return;
    observer.disconnect();
    if(!db.motion||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
    root.classList.add('lighting');
    const start=performance.now();
    function tick(t){
      items.forEach((item,i)=>{
        const progress=Math.max(0,Math.min((t-start-i*120)/950,1));
        item.textContent=Math.round(item.dataset.value*(1-(1-progress)**3))+item.dataset.unit;
      });
      if(t-start<1200)frame=requestAnimationFrame(tick);
    }
    frame=requestAnimationFrame(tick);
  },{root:app,threshold:.15});
  observer.observe(root);
  return ()=>{observer.disconnect();cancelAnimationFrame(frame);};
}

function mountEstimate(root){
  const vendors=exampleBusinesses();
  if(!vendors.every(publicVendor)){
    root.innerHTML=nav('explore','Build your own estimate ↗','glow-button');
    return;
  }
  const [hall,food]=vendors;
  root.innerHTML=`<div class="estimate-card">
    <form class="estimate-form" data-form="estimate">
      <div><h3>Lagoon reception</h3><span>2 services</span></div>
      <label>Estimate for <input type="number" name="guests" value="100" min="10" max="5000" required aria-label="Number of guests"> guests</label>
      <output aria-live="polite"></output>
      <div class="estimate-advance"></div>
      <button type="submit">Try this event ↗</button>
      <a href="#/explore">Choose different vendors →</a>
      <div class="error" role="alert"></div>
    </form>
    <div class="included"><h3>Included in this estimate</h3><ul></ul></div>
  </div>`;
  const input=root.querySelector('input'),result=root.querySelector('output');
  function preview(){
    const guests=input.valueAsNumber;
    const valid=input.validity.valid;
    const lines=vendors.map(v=>({amount:v.packages[0].price*(v.unit==='guest'?guests:1)}));
    const estimate=valid?priceBundle(lines):null;
    result.innerHTML=valid?`<span>LKR</span> ${estimate.total.toLocaleString('en-US')}`:'—';
    root.querySelector('.estimate-advance').textContent=valid?'25% advance · '+money(estimate.paid):'Enter 10 to 5,000 guests.';
    root.querySelector('ul').innerHTML=[
      esc(hall.name),esc(hall.packages[0].name)+' · '+rate(hall,hall.packages[0].price),
      esc(food.name),esc(food.packages[0].name)+' · '+rate(food,food.packages[0].price),
      '5% bundle savings'+(valid?' · '+money(estimate.discount):''),
      '24-hour vendor holds','Individual vendor replies',
      'Event day balance'+(valid?' · '+money(estimate.total-estimate.paid):'')
    ].map(t=>`<li>${icon('check')}${t}</li>`).join('');
  }
  input.addEventListener('input',preview);
  preview();
}
forms.estimate=d=>createExample(Number(d.guests));

// An inline three-chapter demo runs only on request. The controls share one timeline.
function mountWalkthrough(root,cards){
  const titles=['Set the date','Choose a package','Review your request'];
  const images=['couple','venue','dining'];
  const steps=[
    `<b>Lagoon reception</b><span>${icon('calendar')} ${dateText(day(45))}</span><span>${icon('people')} 100 guests</span><span>${icon('pin')} Kallady</span>`,
    `<b>Garden venue</b><span>${icon('check')} Ceremony lawn</span><span>${icon('check')} Reception space</span><span>${icon('check')} Bridal suite</span>`,
    `<b>Booking request</b><span>Venue <em>On hold</em></span><span>Catering <em>On hold</em></span><span>Bundle savings <em>5%</em></span>`
  ];
  cards.forEach((el,i)=>el.innerHTML=`<div>${steps[i]}</div>`);
  const cover=root.querySelector('.play-center'),button=root.querySelector('.play-toggle');
  const seek=root.querySelector('input'),clock=root.querySelector('.tour-time');
  const stage=root.querySelector('.tour-scene');
  const label=root.querySelector('.chapter-title');
  let time=0,chapter=-1,start,raf,playing=false;
  function display(){
    const index=Math.min(Math.floor(time/6),2);
    if(chapter!==index){
      chapter=index;
      label.textContent='0'+(index+1)+'   '+titles[index];
      stage.innerHTML=`<div><span class="brand"><span class="brand-mark">v</span> vendeze</span>
        <h3>${titles[index]}</h3><div class="scene-details">${steps[index]}</div></div>${pic(images[index],'','scene-photo')}`;
    }
    clock.textContent='0:'+String(Math.floor(time)).padStart(2,'0')+' / 0:18';
    seek.value=time;
    seek.style.setProperty('--elapsed',(time/18)*100+'%');
  }
  function tick(now){
    time=Math.min(18,Math.max(0,(now-start)/1000));
    display();
    if(time>=18) toggle(false);
    else raf=requestAnimationFrame(tick);
  }
  function toggle(on){
    playing=on;
    cancelAnimationFrame(raf);
    root.classList.toggle('playing',on);
    [cover,button].forEach(b=>b.setAttribute('aria-label',on?'Pause walkthrough':time>=18?'Replay walkthrough':'Play walkthrough'));
    if(on){
      if(time>=18) time=0;
      start=performance.now()-time*1000;
      raf=requestAnimationFrame(tick);
    }
  }
  [cover,button].forEach(b=>b.addEventListener('click',()=>toggle(!playing)));
  seek.addEventListener('input',()=>{
    time=Number(seek.value);
    start=performance.now()-time*1000;
    display();
    if(time===18) toggle(false);
  });
  display();
  return ()=>cancelAnimationFrame(raf);
}
