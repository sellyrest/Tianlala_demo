const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const rp=n=>'Rp '+n.toLocaleString('id-ID');

const DRINKS=[
  {id:'lemonade',image:'Assets/photo_menu/Fresh Lemonade.png',n:'Fresh Lemonade',c:'Fruit Tea',p:15000,r:'4.9',t:'#1 Best Seller',d:'Hand pressed fresh lemons with signature tea.'},
  {id:'sundae',image:'Assets/photo_menu/Mango Sundae.png',n:'Mango Sundae',c:'Ice Cream',p:16000,r:'4.9',t:'#2',d:'Creamy mango ice cream with fresh mango.'},
  {id:'berry',image:'Assets/photo_menu/Berry Blossom Tea.png',n:'Berry Blossom Tea',c:'Fruit Tea',p:18000,r:'4.8',t:'#3',d:'A fragrant berry tea with floral notes.'},
  {id:'coffee',image:'Assets/photo_menu/Tianlala Iced Coffee.png',n:'Tianlala Iced Coffee',c:'Coffee',p:17000,r:'4.8',t:'#4',d:'Smooth Tianlala coffee served over ice.'},
  {id:'jasmine',image:'Assets/photo_menu/Honey Jasmine Milk Tea.png',n:'Honey Jasmine Milk Tea',c:'Milk Tea',p:16000,r:'4.7',t:'#5',d:'Jasmine tea blended with creamy honey milk.'},
  {id:'strawberry-jasmine',image:'Assets/photo_menu/Strawberry Jasmine Tea.png',n:'Strawberry Jasmine Tea',c:'Fruit Tea',p:18000,r:'4.8',t:'New',d:'Strawberry and jasmine tea with refreshing crystal boba.'},
  {id:'latte',image:'Assets/photo_menu/Brown Sugar Latte.png',n:'Brown Sugar Latte',c:'Coffee',p:20000,r:'4.8',t:'Popular',d:'A rich latte with brown sugar.'}
];
const PROMOS=[
  {drinkId:'lemonade',price:12000,label:'20% OFF',note:'Today only'},
  {drinkId:'berry',price:15000,label:'Save Rp 3.000',note:'Ends 23:59'},
  {drinkId:'latte',price:16000,label:'20% OFF',note:'Member favorite'},
  {drinkId:'sundae',price:13000,label:'Save Rp 3.000',note:'Weekend special'}
];
const STORES=[
  {id:'grand-indonesia',n:'Grand Indonesia',a:'West Mall Level 3',d:'0.4 km',w:5,r:'Central Jakarta'},
  {id:'plaza-indonesia',n:'Plaza Indonesia',a:'Level LG',d:'0.8 km',w:4,r:'Central Jakarta'},
  {id:'senayan-city',n:'Senayan City',a:'Lower Ground',d:'2.5 km',w:3,r:'South Jakarta'},
  {id:'kota-kasablanka',n:'Kota Kasablanka',a:'Food Society LG',d:'3.2 km',w:6,r:'South Jakarta'},
  {id:'pondok-indah-mall',n:'Pondok Indah Mall',a:'PIM 2 Level 2',d:'5.4 km',w:4,r:'South Jakarta'}
];

let loggedIn=false,pendingIntent=null,cart=[],selectedStore=STORES[0],outletStore=STORES[0];
let selectedDrink=DRINKS[0],editingCartId=null,qty=1;
let selectedMenuCategory='All',selectedPopularCategory='All',selectedStoreRegion='All';
let appliedVoucher=false,selectedPayment='QRIS',currentOrder=null,orderNumber=24,timers=[];
let menuListScrollTop=0;

const getDrink=id=>DRINKS.find(d=>d.id===id)||DRINKS[0];
const promoFor=id=>PROMOS.find(p=>p.drinkId===id);
const drinkPrice=d=>{const promo=promoFor(d.id);return promo?promo.price:d.p};
const priceLabel=d=>{const promo=promoFor(d.id);return promo?`<s>${rp(d.p)}</s> ${rp(promo.price)}`:rp(d.p)};
const renderDrinkCard=(d,compact)=>`<div class="card ${compact?'':'item'}" data-category-name="${d.c}">
  <div class="thumb"><img src="${d.image}" alt="${d.n}" loading="lazy"></div><div class="f"><small>${d.c}${d.r?' ★ '+d.r:''}${promoFor(d.id)?' · Promo':''}</small><br><b>${d.n}</b><br><small>${priceLabel(d)}</small></div>
  <button class="add" data-custom="${d.id}" aria-label="Customize ${d.n}">+</button>
</div>`;

function renderPromos(){
  const rail=$('#promoRail');
  if(!rail)return;
  rail.innerHTML=PROMOS.map(p=>{
    const d=getDrink(p.drinkId);
    return `<button type="button" class="promo-card" data-custom="${d.id}" aria-label="${d.n} promotion">
      <span class="promo-badge">${p.label}</span>
      <span class="thumb"><img src="${d.image}" alt="${d.n}" loading="lazy"></span>
      <span class="promo-name">${d.n}</span>
      <small>${p.note}</small>
      <span class="promo-price"><b>${rp(p.price)}</b><s>${rp(d.p)}</s></span>
    </button>`;
  }).join('');
  updatePromoNavs();
}
function updatePromoNavs(){
  const rail=$('#promoRail');
  if(!rail)return;
  const max=rail.scrollWidth-rail.clientWidth;
  $$('[data-promo-scroll]').forEach(button=>{
    const direction=Number(button.dataset.promoScroll);
    button.disabled=max<=1||(direction<0?rail.scrollLeft<=1:rail.scrollLeft>=max-1);
  });
}

function renderHome(){
  $('#homePop').innerHTML=DRINKS.slice(0,2).map(d=>renderDrinkCard(d,true)).join('');
}
function renderMenu(){
  const search=$('#menuSearch').value.trim().toLowerCase();
  const items=DRINKS.filter(d=>(selectedMenuCategory==='All'||d.c===selectedMenuCategory)&&
    (!search||(d.n+' '+d.c).toLowerCase().includes(search)));
  $('#menuItems').innerHTML=items.length?items.map(d=>renderDrinkCard(d,false)).join(''):
    '<div class="card">No drinks match your search. Try another name or category.</div>';
  updateCategorySlider();
}
function updateCategorySlider(){
  const strip=$('#menuFilters');
  if(!strip)return;
  const slider=strip.closest('.category-slider');
  const canScroll=strip.scrollWidth>strip.clientWidth+1;
  slider.querySelectorAll('[data-scroll-category]').forEach(button=>{
    button.hidden=!canScroll;
    button.disabled=!canScroll||
      (Number(button.dataset.scrollCategory)<0?strip.scrollLeft<=1:
        strip.scrollLeft+strip.clientWidth>=strip.scrollWidth-1);
  });
}
function setMenuNavHidden(hidden){
  const menu=$('#menu');
  const nav=$$('.nav-bar').find(item=>item.dataset.for==='menu');
  if(!menu||!nav||!menu.classList.contains('active'))return;
  menu.classList.toggle('nav-hidden',hidden);
  nav.classList.toggle('is-hidden',hidden);
}
function handleMenuListScroll(){
  const list=$('#menuItems');
  const current=list.scrollTop;
  if(current<=4)setMenuNavHidden(false);
  else if(current>menuListScrollTop+1)setMenuNavHidden(true);
  else if(current<menuListScrollTop-1)setMenuNavHidden(false);
  menuListScrollTop=current;
}
function renderPopular(){
  const featured=getDrink('lemonade');
  const featuredPrice=$('#featuredPrice');
  if(featuredPrice)featuredPrice.innerHTML=priceLabel(featured);
  const items=DRINKS.filter((d,i)=>i>0&&(selectedPopularCategory==='All'||d.c===selectedPopularCategory));
  $('#topPicks').innerHTML=items.length?items.map(d=>renderDrinkCard(d,false)).join(''):
    '<div class="card">No popular drinks in this category yet.</div>';
}
function renderStores(){
  const search=$('#storeSearch').value.trim().toLowerCase();
  const stores=STORES.filter(s=>(selectedStoreRegion==='All'||s.r===selectedStoreRegion)&&
    (!search||(s.n+' '+s.a+' '+s.r).toLowerCase().includes(search)));
  $('#storeList').innerHTML=stores.length?stores.map(s=>`<div class="card ${s.id===selectedStore.id?'y':''}">
    ${s.id===selectedStore.id?'<small>Selected Outlet</small><br>':''}
    <div class="row sp"><b>${s.n}</b><span class="pill g">${s.w} min wait</span></div>
    <small>${s.a} · ${s.d}</small>
    <div class="row store-actions"><button class="btn ${s.id===selectedStore.id?'k':'y'} sm f" data-select-store="${s.id}">${s.id===selectedStore.id?'Order Here':'Switch & Order'}</button>
    <button class="btn w sm f" data-store-details="${s.id}">Details</button></div></div>`).join(''):
    '<div class="card">No outlets match your search.</div>';
}
function showOutlet(store){
  outletStore=store;
  $('#outletHeadline').textContent=store.n+' · '+store.d;
  $('#outletName').textContent=store.n;
  $('#outletAddress').textContent=store.a+', '+store.r;
  $('#outletQueue').textContent=store.w+' min estimated wait';
  go('outlet');
}
function selectStore(store){
  selectedStore=store;
  $('#profileStore').textContent=store.n;
  $('#cartStore').textContent=store.n;
  $('#home .pill:not(.g)').textContent=store.n+' ⌄';
  renderStores();
  go('menu');
}

const NAV=[
  ['home','Home','Assets/navbar_icon/home_iconnavbar.svg'],
  ['menu','Menu','Assets/navbar_icon/menu_navbaricon.svg'],
  ['stores','Stores','Assets/navbar_icon/store_icon.svg'],
  ['rewards','Rewards','Assets/navbar_icon/Rewards_iconnavbar.svg'],
  ['profile','Profile','Assets/navbar_icon/profile_icon.svg']
];
$$('.screen.nav').forEach(screen=>{
  const id=screen.id;
  screen.insertAdjacentHTML('afterend',`<nav class="nav-bar is-hidden" data-for="${id}" aria-label="Main navigation">
    ${NAV.map(([target,label,icon])=>`<button type="button" class="nav-link" data-go="${target}" aria-label="${label}">
      <img src="${icon}" alt=""><span>${label}</span></button>`).join('')}
  </nav>`);
});

function open(id){const sheet=$('#'+id);if(sheet)sheet.classList.add('open')}
function close(){ $$('.sheetwrap').forEach(s=>s.classList.remove('open')) }
function showNotice(title,message){
  $('#noticeTitle').textContent=title;
  $('#noticeText').textContent=message;
  open('notice');
}
function setHelpChatOpen(isOpen,restoreFocus=true){
  const panel=$('#helpChat');
  const button=$('#helpFab');
  panel.classList.toggle('open',isOpen);
  panel.setAttribute('aria-hidden',String(!isOpen));
  button.setAttribute('aria-expanded',String(isOpen));
  if(isOpen){
    requestAnimationFrame(()=>{
      if(panel.classList.contains('open'))$('#helpChatClose').focus();
    });
  }else if(restoreFocus&&button.classList.contains('visible')){
    requestAnimationFrame(()=>{
      if(!panel.classList.contains('open')&&button.classList.contains('visible'))button.focus();
    });
  }
}
function go(id){
  const screen=$('#'+id);
  if(!screen)return;
  if(id==='edit-profile'){
    $('#editName').value=$('#profileName').textContent;
    const contact=$('#profileContact').textContent;
    const parts=contact.split(' · ');
    $('#editEmail').value=parts[0]||'';
    $('#editPhone').value=parts[1]||'';
    $('#profileError').textContent='';
  }
  if(id==='cart'&&!loggedIn){
    pendingIntent={type:'openCart'};
    open('guest');
    return;
  }
  if(id==='payment'&&!cart.length){
    showNotice('Your cart is empty','Add a drink before choosing a payment method.');
    return;
  }
  if(id==='status'&&!currentOrder){
    showNotice('No active order','Place an order first to track its status.');
    return;
  }
  $$('.screen').forEach(s=>s.classList.toggle('active',s===screen));
  if(id==='menu'){
    menuListScrollTop=0;
    $('#menuItems').scrollTop=0;
    screen.classList.remove('nav-hidden');
  }
  $('#helpFab').classList.toggle('visible',id==='profile');
  if(id!=='profile'&&$('#helpChat').classList.contains('open'))setHelpChatOpen(false,false);
  const navTarget=id==='popular'?'home':id;
  $$('.nav-bar').forEach(nav=>{
    const active=nav.dataset.for===navTarget;
    nav.classList.toggle('is-hidden',!active);
    nav.querySelectorAll('.nav-link').forEach(link=>{
      const current=link.dataset.go===navTarget;
      link.classList.toggle('on',current);
      if(current)link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    });
  });
  screen.scrollTo(0,0);
  if(id==='menu')requestAnimationFrame(updateCategorySlider);
  if(id==='home')requestAnimationFrame(updatePromoNavs);
  if(id==='status')startStatus();
}

function selectedOption(group){
  return $(`#custom [data-g="${group}"] .on`);
}
function customPrice(){
  const size=selectedOption('size');
  const toppings=$$('#custom [data-g="top"] .on');
  return drinkPrice(selectedDrink)+(size?Number(size.dataset.p||0):0)+
    toppings.reduce((total,item)=>total+Number(item.dataset.p||0),0);
}
function calc(){
  $('#qty').textContent=qty;
  $('#customBasePrice').innerHTML=priceLabel(selectedDrink);
  $('#addBtn').textContent=(editingCartId?'Save Changes · ':'Add · ')+rp(customPrice()*qty);
}
function openCustom(id,cartId){
  selectedDrink=getDrink(id);
  editingCartId=cartId||null;
  const existing=cart.find(item=>item.cartId===editingCartId);
  qty=existing?existing.qty:1;
  const customImage=$('#customImage');
  customImage.src=selectedDrink.image;
  customImage.alt=selectedDrink.n;
  $('#customName').textContent=selectedDrink.n;
  $('#customDescription').textContent=selectedDrink.d;
  const sizeOptions=$$('#custom [data-g="size"] span');
  sizeOptions.forEach(item=>item.classList.toggle('on',existing?item.textContent.startsWith(existing.size):item.dataset.p==='0'));
  const sugarOptions=$$('#custom [data-g="sugar"] span');
  sugarOptions.forEach((item,index)=>item.classList.toggle('on',existing?item.textContent===existing.sugar:index===1));
  const iceOptions=$$('#custom [data-g="ice"] span');
  iceOptions.forEach((item,index)=>item.classList.toggle('on',existing?item.textContent===existing.ice:index===0));
  const toppings=existing?existing.toppings:[];
  $$('#custom [data-g="top"] span').forEach(item=>item.classList.toggle('on',toppings.includes(item.firstChild.textContent.trim())));
  calc();
  go('custom');
}
function captureCustomItem(){
  const size=selectedOption('size');
  const sugar=selectedOption('sugar');
  const ice=selectedOption('ice');
  const toppings=$$('#custom [data-g="top"] .on').map(item=>item.firstChild.textContent.trim());
  return {
    cartId:editingCartId||'cart-'+Date.now()+'-'+Math.random().toString(36).slice(2,7),
    drink:selectedDrink,qty,size:size?size.textContent.split(' ')[0]:'Regular',
    sugar:sugar?sugar.textContent:'Less Sugar',ice:ice?ice.textContent:'Normal Ice',
    toppings,unitPrice:customPrice()
  };
}
function addCapturedItem(item){
  const index=cart.findIndex(existing=>existing.cartId===item.cartId);
  if(index>=0)cart[index]=item;
  else cart.push(item);
  appliedVoucher=false;
  refreshCart();
  go('cart');
}
function requestLogin(intent){
  pendingIntent=intent;
  open('guest');
}
function completeLogin(){
  loggedIn=true;
  $('#menuStatus').textContent='Member';
  const intent=pendingIntent;
  pendingIntent=null;
  close();
  if(intent&&intent.type==='add')addCapturedItem(intent.item);
  else if(intent&&intent.type==='reorder'){
    intent.items.forEach(id=>addCapturedItem(defaultCartItem(getDrink(id))));
    go('cart');
  }else if(intent&&intent.type==='voucher'){
    go('cart');
    if(cartSubtotal()>=30000){appliedVoucher=true;refreshCart()}
    else showNotice('Voucher not ready','Add items worth at least Rp 30.000 to use HEMAT5.');
  }else if(intent&&intent.type==='openCart')go('cart');
  else go('home');
}
function defaultCartItem(drink){
  return {cartId:'cart-'+Date.now()+'-'+Math.random().toString(36).slice(2,7),drink,qty:1,
    size:'Regular',sugar:'Less Sugar',ice:'Normal Ice',toppings:[],unitPrice:drinkPrice(drink)};
}
function addToCart(){
  const item=captureCustomItem();
  if(loggedIn)addCapturedItem(item);
  else requestLogin({type:'add',item});
}
function cartSubtotal(){return cart.reduce((total,item)=>total+item.unitPrice*item.qty,0)}
function cartDiscount(){return appliedVoucher&&cartSubtotal()>=30000?5000:0}
function refreshCart(){
  if(cartSubtotal()<30000)appliedVoucher=false;
  const quantity=cart.reduce((total,item)=>total+item.qty,0);
  const subtotal=cartSubtotal(),discount=cartDiscount();
  ['menuCartBar','popularCartBar'].forEach(id=>{
    const bar=$('#'+id);
    bar.querySelector('.cart-label span').textContent=
      `${quantity?quantity+' item'+(quantity===1?'':'s')+' · ':''}View Cart`;
    bar.querySelector('b').textContent=rp(subtotal-discount);
  });
  $('#cartItems').innerHTML=cart.map(item=>`<div class="card item cart-item">
    <div class="thumb"><img src="${item.drink.image}" alt="${item.drink.n}"></div><div class="f"><b>${item.drink.n}</b>
    <br><small>${item.size} · ${item.sugar} · ${item.ice}${item.toppings.length?' · '+item.toppings.join(', '):''}</small>
    <br><b>${rp(item.unitPrice*item.qty)}</b></div>
    <div class="cart-controls"><button class="btn w sm" data-edit-item="${item.cartId}">Edit</button>
    <div class="step s"><button data-cart-change="-1" data-item="${item.cartId}" aria-label="Remove one">−</button>
    <span>${item.qty}</span><button data-cart-change="1" data-item="${item.cartId}" aria-label="Add one">+</button></div>
    <button class="btn red-o sm remove-item" data-remove-item="${item.cartId}">Remove</button></div></div>`).join('');
  $('#emptyCart').style.display=cart.length?'none':'block';
  $('#subtotal').textContent=rp(subtotal);
  $('#disc').textContent=discount?`− ${rp(discount)}`:rp(0);
  $('#tot').textContent=rp(subtotal-discount);
  $('#applyV').textContent=appliedVoucher?'Remove':'Apply';
  $('#applyV').disabled=false;
  $('#applyV').title=cartSubtotal()<30000&&!appliedVoucher?'Add items worth Rp 30.000 to use this voucher':'';
  const checkout=$('#cart [data-go="payment"]');
  checkout.textContent=cart.length?'Choose Payment · '+rp(subtotal-discount):'Add drinks to continue';
  renderPayment();
}
function renderPayment(){
  const total=cartSubtotal()-cartDiscount();
  const heading=$('#paymentTotal');
  if(heading)heading.textContent=rp(total);
  const pay=$('#payment [data-action="pay"]');
  if(pay)pay.textContent=(selectedPayment==='Cash at Counter'?'Place Order · ':'Pay ')+rp(total);
}
function updatePaymentUI(){
  const isCash=selectedPayment==='Cash at Counter';
  const qrCard=$('#qrCard');
  if(qrCard)qrCard.hidden=selectedPayment!=='QRIS';
  const cashNote=$('#cashNote');
  if(cashNote)cashNote.hidden=!isCash;
  renderPayment();
}
function updateHistoryFilter(status){
  historyFilter=status;
  $('#historyFilters [data-history="All"]').textContent='All ('+(3+(currentOrder?1:0))+')';
  $('#historyFilters').querySelectorAll('[data-history]').forEach(button=>button.classList.toggle('on',button.dataset.history===status));
  $$('.history-entry').forEach(entry=>entry.style.display=status==='All'||entry.dataset.status===status?'block':'none');
}
let historyFilter='All';
function renderCurrentOrderHistory(){
  const container=$('#newHistory');
  if(!currentOrder){container.innerHTML='';return}
  const statusClass=currentOrder.status==='Cancelled'?'red':currentOrder.status==='Completed'?'g':'';
  const names=currentOrder.items.map(item=>item.drink.n).join(', ');
  const ids=currentOrder.items.map(item=>item.drink.id).join(',');
  const itemCount=currentOrder.items.reduce((count,item)=>count+item.qty,0);
  container.innerHTML=`<div class="card history-entry" data-status="${currentOrder.status}">
    <div class="row sp"><b>${currentOrder.store.n}</b><span class="pill ${statusClass}">${currentOrder.status}</span></div>
    <b>${names}</b><br><small>${itemCount} item${itemCount===1?'':'s'} · ${new Date().toLocaleDateString('en-GB')} · #${currentOrder.number}</small>
    <div class="row sp"><span><small>Total</small><br><b>${rp(currentOrder.total)}</b></span>
    <span><button class="btn w sm" data-receipt="${currentOrder.number}">Receipt</button>
    <button class="btn y sm" data-order-again="${ids}">Order Again</button></span></div></div>`;
  updateHistoryFilter(historyFilter);
}

function setStep(step){
  $$('#steps p').forEach(p=>{
    const value=Number(p.dataset.i);
    p.className=value<step?'done':value===step?'cur':'';
  });
  $('#cancelBtn').style.display=step<2?'block':'none';
  $('#est').textContent=step>=2?'Almost ready!':'Est. wait '+(3-step)+' min';
}
function startStatus(){
  timers.forEach(clearTimeout);
  if(currentOrder){
    $('#statusStore').textContent=currentOrder.store.n+' · '+currentOrder.payment;
    $('#statusQueue').textContent=currentOrder.number;
    if(currentOrder.status==='Ready for Pickup'){setStep(3);return}
  }
  setStep(0);
  timers=[setTimeout(()=>setStep(1),4000),setTimeout(()=>setStep(2),8000)];
}
function placeOrder(){
  if(!cart.length){showNotice('Your cart is empty','Add a drink before placing an order.');return}
  const subtotal=cartSubtotal(),discount=cartDiscount();
  currentOrder={
    number:'A-'+String(++orderNumber).padStart(3,'0'),store:selectedStore,
    items:cart.map(item=>({...item})),total:subtotal-discount,payment:selectedPayment,
    status:'In Queue'
  };
  const isCash=currentOrder.payment==='Cash at Counter';
  const itemCount=currentOrder.items.reduce((sum,item)=>sum+item.qty,0);
  $('#queueNumber').textContent=currentOrder.number;
  $('#confirmedMessage').textContent=isCash
    ?'Your order is sent to '+currentOrder.store.n+'. Pay '+rp(currentOrder.total)+' in cash at the pickup counter.'
    :'We sent your order to '+currentOrder.store.n+'. Skip the line and wait anywhere.';
  $('#confirmedSummary').textContent=itemCount+
    ' items · '+currentOrder.store.n+' · '+rp(currentOrder.total)+' · '+currentOrder.payment;
  $('#readyQueue').textContent=currentOrder.number;
  $('#readyMessage').textContent=isCash
    ?'Head to the pickup counter at '+currentOrder.store.n+', show your number, and pay '+rp(currentOrder.total)+' in cash.'
    :'Head to the pickup counter at '+currentOrder.store.n+' and show your number.';
  $('#readySummary').textContent=itemCount+' items · '+
    currentOrder.items.map(item=>item.drink.n).join(', ');
  $('#ready [data-action="picked-up"]').textContent=isCash?'Paid & picked up':"I've picked it up";
  cart=[];appliedVoucher=false;
  refreshCart();
  renderCurrentOrderHistory();
  go('confirmed');
}

renderHome();
renderPromos();
renderMenu();
renderPopular();
renderStores();
refreshCart();
updateCategorySlider();

document.addEventListener('click',event=>{
  const target=event.target.closest('button,a,[data-go],.opts span,.card.pay,.tg,.cartbar');
  if(!target)return;

  if(target.matches('[data-auth-success]')){completeLogin();return}
  if(target.matches('[data-dismiss-auth]')){pendingIntent=null;close();return}
  if(target.matches('[data-action="toggle-help-chat"]')){
    setHelpChatOpen(!$('#helpChat').classList.contains('open'));
    return;
  }
  if(target.matches('[data-action="close-help-chat"]')){
    setHelpChatOpen(false);
    return;
  }
  if(target.matches('#saveProfile')){
    const name=$('#editName').value.trim();
    const email=$('#editEmail').value.trim();
    const phone=$('#editPhone').value.trim();
    const error=$('#profileError');
    error.textContent='';
    if(!name||!email||!phone){
      error.textContent='Please complete your name, email, and phone number.';
      return;
    }
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){
      error.textContent='Please enter a valid email address.';
      return;
    }
    $('#profileName').textContent=name;
    $('#profileContact').textContent=email+' · '+phone;
    go('profile');
    showNotice('Profile updated','Your profile changes have been saved.');
    return;
  }
  if(target.matches('[data-action="register"]')){
    const form=$('#register');
    const fields=[...form.querySelectorAll('input:not([type="checkbox"])')];
    const [name,email,password,confirm]=fields;
    const error=$('#registerError');
    error.textContent='';
    if(fields.some(input=>!input.value.trim()))error.textContent='Please complete all fields.';
    else if(password.value.length<8)error.textContent='Password must be at least 8 characters.';
    else if(password.value!==confirm.value)error.textContent='Passwords do not match.';
    else if(!form.querySelector('[type="checkbox"]').checked)error.textContent='Please accept the terms to continue.';
    else{$('#created h2').textContent='Welcome, '+name.value.trim()+'!';$('#created input').value=email.value.trim();go('created')}
    return;
  }
  if(target.matches('[data-action="forgot-password"]')){
    showNotice('Reset your password','Password recovery is not available yet. Please sign in with your current credentials or contact Customer Care.');
    return;
  }
  if(target.matches('[data-action="logout"]')){
    loggedIn=false;pendingIntent=null;$('#menuStatus').textContent='Guest';close();go('login');return;
  }
  if(target.matches('[data-action="contact-chat"]')){
    showNotice('Customer Care','Chat support is available daily from 09:00–21:00 WIB. Live chat is not connected in this build.');
    return;
  }
  if(target.matches('[data-action="order-at-outlet"]')){selectStore(outletStore);return}
  if(target.matches('[data-action="use-voucher"]')){
    if(!loggedIn){requestLogin({type:'voucher'});return}
    go('cart');
    if(cartSubtotal()>=30000){appliedVoucher=true;refreshCart()}
    else showNotice('Voucher not ready','Add items worth at least Rp 30.000 to use HEMAT5.');
    return;
  }
  if(target.matches('[data-action="picked-up"]')){
    if(currentOrder){currentOrder.status='Completed';renderCurrentOrderHistory()}
    go('history');return;
  }
  if(target.matches('[data-action="pay"]')){placeOrder();return}
  if(target.matches('#addBtn')){addToCart();return}
  if(target.matches('#applyV')){
    if(appliedVoucher)appliedVoucher=false;
    else if(cartSubtotal()>=30000)appliedVoucher=true;
    else{showNotice('Voucher not ready','Add items worth at least Rp 30.000 to use HEMAT5.');return}
    refreshCart();return;
  }
  if(target.matches('#simBtn')){
    timers.forEach(clearTimeout);setStep(3);
    if(currentOrder){currentOrder.status='Ready for Pickup';renderCurrentOrderHistory()}
    setTimeout(()=>go('ready'),600);
    if(navigator.vibrate)navigator.vibrate([200,100,200]);
    return;
  }
  if(target.matches('#confirmCancel')){
    timers.forEach(clearTimeout);close();
    if(currentOrder)currentOrder.status='Cancelled';
    renderCurrentOrderHistory();
    const reason=$('#cancel .opts .on')?.textContent||'Cancelled by customer';
    const isCash=currentOrder&&currentOrder.payment==='Cash at Counter';
    $('#cancelledMessage').textContent=currentOrder
      ?(isCash?'Order '+currentOrder.number+' at '+currentOrder.store.n+' has been cancelled. No payment was collected.':'Order '+currentOrder.number+' at '+currentOrder.store.n+' has been cancelled. Your payment is refunded automatically.')
      :'Your order has been cancelled. Your payment is refunded automatically.';
    $('#refundLabel').textContent=isCash?'Amount Charged':'Refund Amount';
    $('#refundAmount').textContent=rp(isCash?0:(currentOrder?currentOrder.total:0));
    $('#refundMethod').textContent=isCash?'Cash at Counter · Not paid':((currentOrder?currentOrder.payment:'QRIS')+' · Instant');
    $('#cancelReason').textContent=reason;
    open('cancelled');return;
  }
  if(target.matches('[data-receipt]')){
    const order=currentOrder&&currentOrder.number===target.dataset.receipt?currentOrder:null;
    showNotice('Receipt · '+target.dataset.receipt,order?
      order.items.map(item=>item.drink.n+' × '+item.qty).join(', ')+' · '+rp(order.total)+' · '+order.payment:
      'This demo receipt is for the sample order. No payment was processed.');
    return;
  }
  if(target.matches('[data-order-again]')){
    const ids=target.dataset.orderAgain.split(',');
    const intent={type:'reorder',items:ids};
    if(loggedIn){intent.items.forEach(id=>cart.push(defaultCartItem(getDrink(id))));refreshCart();go('cart')}
    else requestLogin(intent);
    return;
  }
  if(target.matches('[data-remove-item]')){
    cart=cart.filter(item=>item.cartId!==target.dataset.removeItem);refreshCart();return;
  }
  if(target.matches('[data-cart-change]')){
    const item=cart.find(entry=>entry.cartId===target.dataset.item);
    if(item){item.qty+=Number(target.dataset.cartChange);if(item.qty<=0)cart=cart.filter(entry=>entry!==item)}
    refreshCart();return;
  }
  if(target.matches('[data-edit-item]')){
    const item=cart.find(entry=>entry.cartId===target.dataset.editItem);
    if(item)openCustom(item.drink.id,item.cartId);
    return;
  }
  if(target.matches('[data-custom]')){openCustom(target.dataset.custom);return}
  if(target.matches('[data-category]')){
    selectedMenuCategory=target.dataset.category;
    $('#menuFilters').querySelectorAll('[data-filter]').forEach(button=>button.classList.toggle('on',button.dataset.filter===selectedMenuCategory));
    renderMenu();go('menu');return;
  }
  if(target.matches('[data-filter]')){
    const group=target.closest('#popularFilters')?'popular':'menu';
    const category=target.dataset.filter;
    const container=group==='popular'?$('#popularFilters'):$('#menuFilters');
    container.querySelectorAll('[data-filter]').forEach(button=>button.classList.toggle('on',button===target));
    if(group==='popular'){selectedPopularCategory=category;renderPopular()}
    else{selectedMenuCategory=category;renderMenu()}
    return;
  }
  if(target.matches('[data-region]')){
    selectedStoreRegion=target.dataset.region;
    $('#storeFilters').querySelectorAll('[data-region]').forEach(button=>button.classList.toggle('on',button===target));
    renderStores();return;
  }
  if(target.matches('[data-scroll-category]')){
    const strip=$('#menuFilters');
    strip.scrollBy({left:Number(target.dataset.scrollCategory)*180,behavior:'smooth'});
    return;
  }
  if(target.matches('[data-promo-scroll]')){
    const rail=$('#promoRail');
    rail.scrollBy({left:Number(target.dataset.promoScroll)*Math.max(220,rail.clientWidth*.75),behavior:'smooth'});
    return;
  }
  if(target.matches('[data-history]')){updateHistoryFilter(target.dataset.history);return}
  if(target.matches('[data-store-details]')){
    const store=STORES.find(item=>item.id===target.dataset.storeDetails);
    if(store)showOutlet(store);
    return;
  }
  if(target.matches('[data-select-store]')){
    const store=STORES.find(item=>item.id===target.dataset.selectStore);
    if(store)selectStore(store);
    return;
  }
  if(target.matches('.opts span')){
    const group=target.parentElement;
    if(!group.dataset.m)group.querySelectorAll('span').forEach(item=>item.classList.remove('on'));
    target.classList.toggle('on',group.dataset.m? !target.classList.contains('on'):true);
    calc();return;
  }
  if(target.matches('[data-s]')){qty=Math.max(1,qty+Number(target.dataset.s));calc();return}
  if(target.matches('.card.pay')){
    $$('.card.pay').forEach(item=>item.classList.remove('on'));
    target.classList.add('on');selectedPayment=target.dataset.method;
    updatePaymentUI();
    return;
  }
  if(target.matches('.tg')){
    target.classList.toggle('on');
    target.setAttribute('aria-checked',String(target.classList.contains('on')));
    if(target.id==='bigText')document.body.classList.toggle('big',target.classList.contains('on'));
    if(target.id==='darkMode')document.body.classList.toggle('dark',target.classList.contains('on'));
    return;
  }
  if(target.matches('[data-close]'))close();
  if(target.matches('[data-open]')){open(target.dataset.open);return}
  if(target.matches('[data-go]'))go(target.dataset.go);
});

$('#menuSearch').addEventListener('input',renderMenu);
$('#storeSearch').addEventListener('input',renderStores);
$('#menuFilters').addEventListener('scroll',updateCategorySlider,{passive:true});
$('#menuItems').addEventListener('scroll',handleMenuListScroll,{passive:true});
$('#promoRail').addEventListener('scroll',updatePromoNavs,{passive:true});
window.addEventListener('resize',()=>{updateCategorySlider();updatePromoNavs()});
$('#simBtn').setAttribute('type','button');
$$('.tg').forEach(toggle=>{
  toggle.setAttribute('role','switch');
  toggle.setAttribute('tabindex','0');
  toggle.setAttribute('aria-checked',String(toggle.classList.contains('on')));
});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&$('#helpChat').classList.contains('open')){
    setHelpChatOpen(false);
    return;
  }
  const toggle=event.target.closest('.tg');
  if(toggle&&(event.key==='Enter'||event.key===' ')){
    event.preventDefault();toggle.click();
  }
});
updatePaymentUI();
go('login');
