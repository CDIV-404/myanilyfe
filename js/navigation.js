/* ANILyfe — extracted from the original single-file prototype (index.html) */

/* Hash router: renders the active view into #app and wires up global
   click / keydown / change / submit delegation for the whole prototype. */

let timers = [];
const clearTimers = () => { timers.forEach(t=>{clearInterval(t);clearTimeout(t);}); timers = []; };

let routeLoaderTimer = null;
let lastRenderedHash = '';
function showRouteLoader(msg){
  clearTimeout(routeLoaderTimer);
  routeLoaderTimer = setTimeout(()=>{
    const routeLoader=document.getElementById('anilyfe-route-loader');
    if(routeLoader){
      const loaderMessage = routeLoader.querySelector('.text-sm');
      if(loaderMessage && msg) loaderMessage.textContent = msg;
      routeLoader.classList.remove('hidden');
      routeLoader.classList.add('flex');
      routeLoader.setAttribute('aria-hidden','false');
    }
  }, 300);
}
function hideRouteLoader(){
  clearTimeout(routeLoaderTimer);
  const routeLoader=document.getElementById('anilyfe-route-loader');
  if(routeLoader){
    routeLoader.classList.add('hidden');
    routeLoader.classList.remove('flex');
    routeLoader.setAttribute('aria-hidden','true');
  }
}

/* The session the guards below read: loading covers both "who am I" (/api/auth/me still in flight)
   and the first data bootstrap. Both only ever delay a render — neither can bounce a user. */
function routeSession(){
  const api = window.ANILyfeAPI?.state;
  if(!api) return {loading:false,user:window.currentUser?.()||null};
  return {loading:Boolean(api.authLoading)||(!api.booted&&!api.bootTimedOut), user:api.user||null};
}

async function route(){
  clearTimers();
  const requestedHash = window.ANILyfeRouteAccess.initialRoute(location.hash);
  const loaderMessage = requestedHash.startsWith('#/admin') ? 'Loading admin workspace...' : requestedHash.startsWith('#/seller') ? 'Loading Seller Center...' : requestedHash.startsWith('#/checkout') ? 'Loading checkout...' : requestedHash.startsWith('#/orders') ? 'Loading orders...' : requestedHash.startsWith('#/cart') ? 'Loading cart...' : requestedHash.startsWith('#/auth') ? 'Loading authentication...' : requestedHash.startsWith('#/marketplace') ? 'Loading marketplace products...' : 'Loading marketplace view...';
  const sellerSection = window.ANILyfeRouteAccess.sellerWorkspaceSection;
  if(!(sellerSection(lastRenderedHash) && sellerSection(requestedHash))) showRouteLoader(loaderMessage);
  closeAllDrops();
  window.closeModal?.();
  const app = document.getElementById('app');
  if(!app){ hideRouteLoader(); return; }
  const access = window.ANILyfeRouteAccess.resolveRouteAccess(requestedHash, routeSession());
  if(access.kind==='loading'){
    app.innerHTML = window.ANILyfeUI.FullPageSpinner(loaderMessage);
    hideRouteLoader();
    return;
  }
  if(access.kind==='redirect'){
    try{sessionStorage.setItem('anilyfe-auth-return-to',access.route);}
    catch(e){console.warn('ANILyfe could not save the requested sign-in destination.');}
    location.hash = access.to; hideRouteLoader(); return;
  }
  if(access.kind==='forbidden'){
    app.innerHTML = window.ANILyfeUI.ForbiddenPage();
    afterRender();
    hideRouteLoader();
    return;
  }
  if(requestedHash==='#/control-room'||requestedHash.startsWith('#/control-room/')){ location.hash='#/admin-dashboard'; return; }
  const h = requestedHash;
  const globalSettings = window.getMarketplaceSettings ? window.getMarketplaceSettings() : LS.get('marketplaceSettings', {});
  const isAdminRoute = h.startsWith('#/admin');
  if(globalSettings.maintenanceMode && !isAdminRoute && !(window.currentAdmin && window.currentAdmin())) {
    app.innerHTML = `<div class="min-h-screen bg-[#F6FCFF] flex items-center justify-center px-5"><div class="card p-10 max-w-lg text-center"><div class="w-16 h-16 rounded-2xl bg-[#E7F1FF] flex items-center justify-center mx-auto mb-4"><i data-lucide="wrench" style="width:28px;height:28px;color:#334EAC"></i></div><div class="font-tech text-[10px] font-bold tracking-[.2em] text-[#708BD1]">MARKETPLACE NOTICE</div><h1 class="font-display font-extrabold text-2xl text-[#081F5C] mt-2">ANILyfe is temporarily unavailable</h1><p class="text-sm text-slate-500 mt-3">The marketplace is currently in maintenance mode. Please check back shortly.</p></div></div>`;
    afterRender();
    hideRouteLoader();
    return;
  }
  let html;
  try{
    html = await renderRouteView(h);
    app.innerHTML = `<div class="anilyfe-page-enter min-h-screen">${html}</div>`;
    if(!h.startsWith('#/seller') && !app.querySelector('footer')){
      app.insertAdjacentHTML('beforeend', siteFooter('border-t border-[#D0E3FF] bg-white mt-8'));
    }
  }
  catch(viewError){
    console.error('ANILyfe route render failed:', viewError);
    html = window.ANILyfeUI?.ServerErrorPage?.(viewError?.message || 'The page could not be rendered.') || '';
    app.innerHTML = `<div class="anilyfe-page-enter min-h-screen">${html}</div>`;
  }
  try{ afterRender(); }
  catch(renderError){ console.error('ANILyfe route finalization failed:', renderError); }
  lastRenderedHash = h;
  hideRouteLoader();
  if(h==='niches'||h==='#niches'||h==='sell'||h==='#sell'||h==='community'||h==='#community'){
    const id=h.replace(/^#/, '');
    setTimeout(()=>document.getElementById(id)?.scrollIntoView({behavior:'smooth',block:'start'}),80);
  }
  if(h.startsWith('#/marketplace')) startCountdown();
}

/* The view chain lives apart from route() so that a renderer which throws lands on the branded 500
   page instead of leaving #app showing a blank screen. */
async function renderRouteView(h){
  let html = '';
  if(h === '#niches' || h === 'niches' || h === '#sell' || h === 'sell' || h === '#community' || h === 'community') html = viewLanding();
  else if(h.startsWith('#/admin-dashboard') || h === '#/admin' || h.startsWith('#/admin/dashboard'))      html = viewAdminDash();
  else if(h==='#/admin-signup')                html = viewAdminSignup();
  else if(h.startsWith('#/admin-login'))      html = viewAdminLogin();
  else if(h==='#/login')                      { authMode='login'; html=viewAuth(); }
  else if(h.startsWith('#/forgot-password'))   html=viewForgotPassword();
  else if(h.startsWith('#/reset-password'))    html=viewResetPassword();
  else if(['#/signup','#/buyer/signup'].includes(h)) { authMode='create'; html=viewAuth(); }
  else if(h==='#/seller/signup')                 { authMode='create'; html=viewSellerSignup(); }
  else if(h.startsWith('#/buyer-protection'))  html = viewBuyerProtection();
  else if(h.startsWith('#/payment-security')) html = viewPaymentSecurity();
  else if(h.startsWith('#/seller-policy'))    html = viewSellerPolicy();
  else if(h.startsWith('#/marketplace-rules')) html = viewMarketplaceRules();
  else if(h.startsWith('#/kyc'))              html = viewKyc();
  else if(h.startsWith('#/cancellation'))     html = viewCancellation();
  else if(h.startsWith('#/help'))             html = viewHelp();
  else if(h.startsWith('#/faq'))              html = viewFaq();
  else if(h.startsWith('#/shipping'))         html = viewShipping();
  else if(h.startsWith('#/returns'))          html = viewReturns();
  else if(h.startsWith('#/privacy'))          html = viewPrivacy();
  else if(h.startsWith('#/terms'))            html = viewTerms();
  else if(h==='#/seller-application/policy')  html = viewSellerPolicyGate();
  else if(h==='#/seller-application/success')   html = viewSellerApplicationSuccess();
  else if(h==='#/seller/application')          html = viewSellerApplicationStatus();
  else if(h.startsWith('#/contact'))          html = viewContact();
  else if(h.startsWith('#/wishlist'))         html = viewWishlist();
  else if(h.startsWith('#/orders'))           html = viewOrders();
  else if(h.startsWith('#/product/'))         html = viewProduct(h.replace('#/product/','').split('/')[0].split('?')[0]);
  else if(h.startsWith('#/store/'))           html = viewSellerStore(h.replace('#/store/','').split('/')[0].split('?')[0]);
  else if(h.startsWith('#/category/'))        html = viewCategory(decodeURIComponent(h.replace('#/category/','').split('/')[0].split('?')[0]));
  else if(h.startsWith('#/seller/dashboard')) html = viewSellerCenter('dashboard');
  else if(h === '#/seller-center' || h.startsWith('#/seller-center/')) html = viewSellerCenter('dashboard');
  else if(h.startsWith('#/seller/orders/'))   html = viewSellerCenter('orders', h.replace('#/seller/orders/','').split('/')[0].split('?')[0]);
  else if(h.startsWith('#/seller/orders'))    html = viewSellerCenter('orders');
  else if(h.startsWith('#/seller/products/new')) html = viewSellerCenter('products', 'new');
  else if(h.startsWith('#/seller/products/')) html = viewSellerCenter('products', h.replace('#/seller/products/','').split('/')[0].split('?')[0]);
  else if(h.startsWith('#/seller/products'))  html = viewSellerCenter('products');
  else if(h.startsWith('#/seller/inventory')) html = viewSellerCenter('inventory');
  else if(h.startsWith('#/seller/reviews'))   html = viewSellerCenter('reviews');
  else if(h.startsWith('#/seller/earnings'))  html = viewSellerCenter('earnings');
  else if(h.startsWith('#/seller/payouts'))   html = viewSellerCenter('payouts');
  else if(h.startsWith('#/seller/analytics')) html = viewSellerCenter('analytics');
  else if(h.startsWith('#/seller/delivery'))  html = viewSellerCenter('delivery');
  else if(h.startsWith('#/seller/store/preview')) html = viewSellerCenter('storePreview');
  else if(h.startsWith('#/seller/store'))     html = viewSellerCenter('store');
  else if(h.startsWith('#/seller/founders'))  html = viewSellerCenter('founders');
  else if(h.startsWith('#/seller/verification')) html = viewSellerCenter('verification');
  else if(h.startsWith('#/seller/settings'))  html = viewSellerCenter('settings');
  else if(h.startsWith('#/seller/messages'))  html = viewStoreInbox();
  else if(h.startsWith('#/messages/'))        html = viewChatThread(h.replace('#/messages/','').split('/')[0].split('?')[0]);
  else if(h.startsWith('#/messages'))         html = viewMessages();
  else if(h.startsWith('#/seller/'))          html = viewSellerStore(h.replace('#/seller/','').split('/')[0].split('?')[0]);
  else if(h.startsWith('#/marketplace'))      html = viewMarketplace();
  else if(h.startsWith('#/seller'))           html = viewSellerCenter('dashboard');
  else if(h.startsWith('#/profile'))          html = viewProfile();
  else if(h.startsWith('#/auth'))             html = viewAuth();
  else if(h.startsWith('#/cart'))             html = viewCart();
  else if(h.startsWith('#/checkout'))         html = viewCheckout();
  else if(h.startsWith('#/anime'))            html = viewMarketplace();
  else if(h.startsWith('#/manga'))            html = viewCategory('Manga & Books');
  else if(h.startsWith('#/notifications'))    html = viewNotifications();
  else if(h.startsWith('#/search'))           html = viewSearchResults();
  else if(h !== '#/' && h !== '#')           html = view404();
  else                                        html = viewLanding();

  return html instanceof Promise ? await html : html;
}
function afterRender(){
  lucide.createIcons();
  const io = new IntersectionObserver(es=>es.forEach(e=>{ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target);} }),{threshold:.12});
  document.querySelectorAll('.reveal').forEach(el=>io.observe(el));
  window.scrollTo({top:0});
}
window.addEventListener('hashchange', route);

/* A typed deep link such as /this-page-does-not-exist carries no hash for the router to read, so it
   would otherwise land on viewLanding and look like a working page. Turning the path into a hash sends
   it through the normal 404 branch; the static 404.html covers the HTTP status for real. */
(function normalizePathToHash(){
  const path = String(location.pathname||'').replace(/^\/+|\/+$/g,'');
  if(!path || location.hash || /\.html?$/i.test(path)) return;
  location.hash = '#/' + path;
})();


function closeAllDrops(){ document.querySelectorAll('.drop.open').forEach(d=>d.classList.remove('open')); }

document.addEventListener('click', e=>{
  const t = e.target.closest('[data-action]');
  // close dropdowns when clicking outside
  if(!e.target.closest('.drop') && !t){ closeAllDrops(); }
  if(!t){
    const sellerLink=e.target.closest('a[href="#/auth"]');
    if(sellerLink&&/become a seller/i.test(sellerLink.textContent||'')){
      e.preventDefault();
      sellerTermsAccepted=false;
      location.hash='#/seller-application/policy';
    }
    const sellerCenterLink=e.target.closest('a[href="#/seller-center"]');
    if(sellerCenterLink&&String(window.sellerOf?.(window.currentUser?.()?.id)?.status||'').toLowerCase()!=='approved'){
      e.preventDefault();
      location.hash='#/seller/application';
    }
    return;
  }
  if(t.dataset.backdrop && e.target!==t) return;
  const act = t.dataset.action;
  const toggle = id => { const d=document.getElementById(id); const was=d.classList.contains('open'); closeAllDrops(); if(!was) d.classList.add('open'); };

  switch(act){
    case 'retry-bootstrap': window.ANILyfeAPI?.retryBootstrap?.(); break;
    /* Error pages re-run the router rather than location.reload(): a reload throws away the
       resolved session and starts the whole bootstrap again. */
    case 'error-page-retry': window.ANILyfeAPI?.auth?.retry?.().catch(()=>{}).finally(()=>route()) || route(); break;
    case 'auth-mode': authMode=t.dataset.mode; route(); break;
    case 'auth-switch': authMode=t.dataset.mode;if(t.dataset.mode==='create'&&t.dataset.role==='seller'){sellerTermsAccepted=false;location.hash='#/seller-application/policy';}else openAuthModal(t.dataset.mode,t.dataset.role);break;
    case 'auth-open': if(t.dataset.mode==='create'&&t.dataset.role==='seller'){sellerTermsAccepted=false;location.hash='#/seller-application/policy';}else openAuthModal(t.dataset.mode,t.dataset.role);break;
    case 'close-modal': case 'close-modal-bg': closeModal(); break;
    case 'open-seller-app': openSellerAppModal(); break;
    case 'seller-policy-continue': {
      if(!document.getElementById('seller-policy-accept')?.checked){toast('Accept the Founding Seller Programme Policy before continuing.','shield-alert');break;}
      sellerTermsAccepted=true;
      const u=window.currentUser?.();
      const seller=u?(window.ANILyfeAPI?.state?.seller||window.sellerOf?.(u.id)):null;
      if(seller){
        // Existing seller re-accepting after a founding status change: record it and send them to the dashboard.
        window.sellerService?.acceptFoundingPolicies?.()
          .then(()=>{toast('Founding Seller Programme Policy accepted.','shield-check');location.hash='#/seller-application/success';})
          .catch(error=>{sellerTermsAccepted=false;toast(error.message||'We could not record your policy acceptance. Please try again.','alert-triangle');});
        break;
      }
      if(u){openSellerAppModal();break;}
      location.hash='#/seller/signup';
      break;
    }
    case 'become-seller': {
      if(t.dataset.category){try{sessionStorage.setItem('anilyfe-selected-seller-niche',t.dataset.category);}catch{}}
      const u = window.currentUser ? window.currentUser() : null;
      if(!u){ sellerTermsAccepted=false;location.hash='#/seller-application/policy';break; }
      const seller = window.sellerOf ? window.sellerOf(u.id) : (typeof sellerOf==='function' ? sellerOf(u.id) : null);
      if(seller){ location.hash=String(seller.status).toUpperCase()==='APPROVED'?'#/seller-center':'#/seller/application';break; }
      sellerTermsAccepted=false;
      location.hash='#/seller-application/policy';
      break;
    }

    case 'set-region': /* handled on change */ break;
    case 'toggle-cart': toggle('drop-cart'); break;
    case 'toggle-notif': toggle('drop-notif'); break;
    case 'toggle-wish-drop': toggle('drop-wish'); break;
    case 'toggle-user': toggle('drop-user'); break;

    case 'mq-search': searchRun(); break;
    case 'mq-cat': searchSetCategory(t.dataset.cat); break;

    case 'wish': wishlistToggle(t.dataset.id); break;
    case 'add-cart': cartAdd(t.dataset.id,document.getElementById('productVariantSelect')?.value||undefined); break;
    case 'cart-remove': cartRemove(t.dataset.id); break;
    case 'checkout': checkoutNow(); break;

    case 'logout': {
      const api=window.ANILyfeAPI;
      const finish=()=>{api?.setUser?.(null);if(api?.state){api.state.user=null;api.state.seller=null;}toast('Logged out.','log-out');location.hash='#/';};
      if(api?.logout)api.logout().then(finish).catch(error=>toast(error.message||'Could not safely log out. Please try again.','alert-triangle'));
      else finish();
      break;
    }
    case 'prof-tab': profTab=t.dataset.tab; route(); break;
    case 'seller-tab': sellerTab=t.dataset.tab; route(); break;

    case 'copy': navigator.clipboard?.writeText(t.dataset.text); toast('Seller ID copied to clipboard.','clipboard-check'); break;
    case 'copy-prod-url': {
      const pid = t.dataset.id || '';
      const url = `${window.location.origin}${window.location.pathname}#/product/${pid}`;
      navigator.clipboard?.writeText(url);
      toast('Product share link copied to clipboard.', 'share-2');
      break;
    }
    case 'copy-store-url': {
      const slug = t.dataset.slug || '';
      if(!slug){ toast('This store does not have a public link yet.','store'); break; }
      const url = `${window.location.origin}${window.location.pathname}#/store/${slug}`;
      navigator.clipboard?.writeText(url);
      toast('Storefront link copied to clipboard.', 'share-2');
      break;
    }
    case 'contact-store-modal': {
      toast('Approved seller contact details are shown on the seller storefront.','store');
      break;
    }
    case 'store-message-seller': {
      const productRoute=location.hash.match(/^#\/product\/([^/?]+)/);
      const productId=t.dataset.productId||(productRoute?decodeURIComponent(productRoute[1]):'');
      const productName=t.dataset.productName||(productRoute?document.querySelector('h1')?.textContent:'');
      window.openStoreMessageModal?.(t.dataset.sellerId, t.dataset.sellerName, productId, productName);
      break;
    }
    case 'profile-tab': {
      const tab=t.dataset.tab||'profile';
      document.querySelectorAll('[data-action="profile-tab"]').forEach(btn=>{const active=btn.dataset.tab===tab;btn.classList.toggle('btn-primary',active);btn.classList.toggle('btn-ghost',!active);btn.setAttribute('aria-selected',String(active));});
      document.querySelectorAll('[data-profile-panel]').forEach(panel=>panel.classList.toggle('hidden',panel.dataset.profilePanel!==tab));
      break;
    }
    case 'profile-address-new': {
      const form=document.getElementById('addressBookForm');
      if(!form)break;
      form.reset();form.elements.addressId.value='';window.syncLgaSelect?.(form.elements.state);form.querySelector('[type="submit"]').textContent='Save address';
      form.scrollIntoView({behavior:'smooth',block:'center'});setTimeout(()=>form.elements.recipientName?.focus(),250);
      break;
    }
    case 'profile-address-delete': window.ANILyfeAPI.request('/api/auth/me/addresses/'+encodeURIComponent(t.dataset.id),{method:'DELETE'}).then(()=>route()).catch(e=>toast(e.message||'Unable to delete address.','alert-triangle')); break;
    case 'profile-address-default': window.ANILyfeAPI.request('/api/auth/me/addresses/'+encodeURIComponent(t.dataset.id),{method:'PATCH',body:JSON.stringify({isDefault:true})}).then(()=>route()).catch(e=>toast(e.message||'Unable to set default address.','alert-triangle')); break;
    case 'profile-address-edit': window.ANILyfeAPI.request('/api/auth/me/addresses').then(rows=>{const a=rows.find(x=>x.id===t.dataset.id),form=document.getElementById('addressBookForm');if(!a||!form)return;for(const key of ['recipientName','recipientPhone','state','city','addressLine'])form.elements[key].value=a[key]||'';/* the LGA select must be filled for this address's state before its saved value can be selected */form.elements.lga.innerHTML=window.lgaOptionsHtml(a.state||'',a.lga||'');form.elements.lga.value=a.lga||'';form.elements.addressId.value=a.id;form.elements.isDefault.checked=!!a.isDefault;form.querySelector('[type="submit"]').textContent='Update address';form.scrollIntoView({behavior:'smooth',block:'center'});}).catch(e=>toast(e.message||'Unable to load address.','alert-triangle'));break;
    case 'buyer-confirm-delivery': window.orderService.confirmDelivery(t.dataset.id).then(()=>window.ANILyfeAPI.refresh()).then(()=>{toast('Delivery confirmed. Your seller payout is now subject to the release hold.','badge-check');route();}).catch(e=>toast(e.message||'Unable to confirm delivery.','alert-triangle'));break;
    case 'buyer-open-dispute': {const reason=prompt('Tell us what went wrong (10–2,000 characters):','');if(reason===null)return;if(reason.trim().length<10||reason.trim().length>2000){toast('Enter a dispute reason between 10 and 2,000 characters.','alert-triangle');break;}window.orderService.openDispute(t.dataset.id,reason.trim()).then(()=>window.ANILyfeAPI.refresh()).then(()=>{toast('Dispute submitted. Seller funds are held while ANILyfe reviews it.','shield-alert');route();}).catch(e=>toast(e.message||'Unable to open dispute.','alert-triangle'));break;}
    case 'email-verification-resend': {const email=document.getElementById('emailVerificationForm')?.dataset.email||'';if(email)window.ANILyfeAPI.request('/api/auth/resend-verification',{method:'POST',body:JSON.stringify({email})}).then(()=>toast('A new verification code has been sent.','mail-check')).catch(err=>toast(err.message||'Unable to resend code.','alert-triangle'));else toast('Start signup again to request a new code.','alert-triangle');break;}
    case 'admin-application-resend': {const email=document.getElementById('adminApplicationOtpForm')?.dataset.email||'';window.ANILyfeAPI.request('/api/auth/resend-verification',{method:'POST',body:JSON.stringify({email})}).then(()=>toast('A new verification code has been sent.','mail-check')).catch(err=>toast(err.message||'Unable to resend code.','alert-triangle'));break;}
    case 'del-product': productDelete(t); break;

    case 'admin-tab': adminTab=t.dataset.tab; route(); break;
    case 'admin-view': adminView=t.dataset.view; adminDetailType=null; adminDetailId=null; adminProductPreviewId=null; route(); break;
    case 'admin-view-sel': /* handled on change */ break;
    case 'admin-user-tab': adminUserTab=['all','buyers','sellers','admins','suspended'].includes(t.dataset.tab)?t.dataset.tab:'all';route();break;
    case 'admin-product-filter': adminProductFilter=['all','pending','live','unavailable','other'].includes(t.dataset.filter)?t.dataset.filter:'all';route();break;
    case 'admin-seller-tab': adminSellerTab=['pending','suspended','founding'].includes(t.dataset.tab)?t.dataset.tab:'all';route();break;
    case 'admin-seller-status': adminUpdateSellerStatus(t.dataset.id, t.dataset.status); break;
    case 'admin-seller-commission-save': {const rate=Number(document.getElementById('admin-seller-commission')?.value);window.ANILyfeAPI.request('/api/admin/sellers/'+encodeURIComponent(t.dataset.id)+'/commission',{method:'PATCH',body:JSON.stringify({commissionRate:rate})}).then(()=>window.ANILyfeAPI.refresh()).then(()=>{toast('Seller commission updated.','check');route();}).catch(e=>toast(e.message||'Unable to update commission.','alert-triangle'));break;}
    case 'admin-seller-founding-toggle': window.ANILyfeAPI.request('/api/admin/sellers/'+encodeURIComponent(t.dataset.id)+'/founding-status',{method:'PATCH',body:JSON.stringify({active:t.dataset.active==='true'})}).then(()=>window.ANILyfeAPI.refresh()).then(()=>{toast('Founding Seller status updated.','badge-check');route();}).catch(e=>toast(e.message||'Unable to update Founding Seller status.','alert-triangle')); break;
    case 'admin-remove-admin': if(confirm('Remove administrator access from this account?'))window.ANILyfeAPI.request('/api/admin/management/'+encodeURIComponent(t.dataset.id),{method:'DELETE'}).then(()=>window.ANILyfeAPI.refresh()).then(()=>{toast('Administrator access removed.','shield-off');route();}).catch(e=>toast(e.message||'Unable to remove administrator.','alert-triangle')); break;
    case 'admin-product-preview': adminOpenProductPreview(t.dataset.id); break;
    case 'admin-product-preview-close': adminCloseProductPreview(); break;
    case 'admin-payout-hold': window.adminTogglePayoutHold(t.dataset.id,t.dataset.held==='true'); break;
    case 'admin-product-action': adminUpdateProductStatus(t.dataset.id, t.dataset.status); break;
    case 'admin-order-view': adminOpenDetail('order', t.dataset.id); break;
    case 'admin-order-action': toast('Order status is controlled by the seller. Admin order view is read-only.','shield'); break;
    case 'admin-user-status': adminUpdateUserStatus(t.dataset.id, t.dataset.status); break;
    case 'admin-application-review': {
      const decision=t.dataset.decision;
      const payload={decision};
      if(decision==='APPROVE')payload.role=document.getElementById('admin-role-'+t.dataset.id)?.value;
      window.ANILyfeAPI?.request('/api/admin/applications/'+encodeURIComponent(t.dataset.id)+'/review',{method:'PATCH',body:JSON.stringify(payload)}).then(()=>window.ANILyfeAPI.refresh()).then(()=>{toast(decision==='APPROVE'?'Application approved and role assigned.':'Application rejected.','shield-check');route();}).catch(e=>toast(e.message||'Unable to review admin application.','alert-triangle'));
      break;
    }
    case 'admin-user-view': adminOpenDetail('user', t.dataset.id); break;
    case 'admin-seller-view': adminOpenDetail('seller', t.dataset.id); break;
    case 'admin-seller-products': adminSearch=t.dataset.id; adminView='products'; route(); break;
    case 'admin-seller-orders': adminSearch=t.dataset.id; adminView='orders'; route(); break;
    case 'admin-alert': adminView=(t.dataset.kind||'').includes('seller')?'sellers':(t.dataset.kind||'').includes('product')?'products':(t.dataset.kind||'').includes('support')?'support':'reports'; route(); break;
    case 'admin-notification-open': if(window.adminNotificationService) window.adminNotificationService.markRead(t.dataset.id); if(t.dataset.orderId) adminOpenDetail('order',t.dataset.orderId); else route(); break;
    case 'admin-mark-notifications-read': window.adminNotificationService?.markAllRead(); route(); break;
    case 'mark-notifications-read': window.notificationService?.markAllAsRead().then(()=>route()).catch(e=>toast(e.message||'Unable to update notifications.','alert-triangle')); break;
    case 'admin-announcement-delete': window.ANILyfeAPI?.request('/api/admin/announcements/'+encodeURIComponent(t.dataset.id),{method:'DELETE'}).then(()=>window.ANILyfeAPI.refresh()).then(()=>route()).catch(e=>toast(e.message||'Unable to delete announcement.','alert-triangle')); break;
    case 'admin-ticket-view': adminOpenDetail('ticket', t.dataset.id); break;
    case 'admin-ticket-close': adminCloseDetail(); break;
    case 'dismiss-announcement': {const ids=LS.get('announcementDismissed',[]); if(!ids.includes(t.dataset.id)) ids.push(t.dataset.id); LS.set('announcementDismissed',ids); route(); break;}
    case 'announcement-dismiss': {
      const id=t.dataset.id, visitorKey=getAnnouncementVisitorKey();
      try{
        const dismissed=JSON.parse(localStorage.getItem('anilyfe_announcement_dismissed')||'{}');
        dismissed[id]=Date.now(); localStorage.setItem('anilyfe_announcement_dismissed',JSON.stringify(dismissed));
      }catch{}
      const card=t.closest('[data-announcement-card]');
      card?.remove();
      if(!document.querySelector('[data-announcement-card]'))document.getElementById('announcement-popup')?.remove();
      window.ANILyfeAPI?.request?.(`/api/announcements/${encodeURIComponent(id)}/dismiss`,{method:'POST',body:JSON.stringify({visitorKey})}).catch(()=>{});
      break;
    }
    case 'announcement-dismiss-all': document.getElementById('announcement-popup')?.remove(); break;
    case 'announcement-click': {
      const id=t.dataset.id, visitorKey=getAnnouncementVisitorKey();
      window.ANILyfeAPI?.request?.(`/api/announcements/${encodeURIComponent(id)}/click`,{method:'POST',body:JSON.stringify({visitorKey})}).catch(()=>{});
      break;
    }
    case 'admin-detail-close': adminCloseDetail(); break;
    case 'admin-seller-store': location.hash = '#/store/' + encodeURIComponent(t.dataset.id || ''); break;
    case 'admin-save-settings': (window.adminSetSettingsFromForm||adminSaveSettings)(); break;
    case 'admin-process-withdrawal': adminProcessWithdrawal(t.dataset.id); break;
    case 'admin-resolve-dispute': adminResolveDispute(t.dataset.id,t.dataset.status); break;
    case 'admin-expire-reservations': adminExpireReservations(); break;
    case 'admin-setting-toggle': (window.adminToggleSetting||adminHandleSettingToggle)(t.dataset.key, t.dataset.enabled === 'true'); break;
    case 'approve-seller': adminApproveSeller(t.dataset.id); break;
    case 'remove-seller': adminRemoveSeller(t.dataset.id); break;
    case 'restore-seller': adminRestoreSeller(t.dataset.id); break;
    case 'exit-admin': adminExit(); break;
    case 'toast': toast(t.dataset.msg,'info'); break;
  }
});

document.addEventListener('keydown', e=>{
  if(e.key==='Escape'&&document.querySelector('#modal-root .modal-back')){e.preventDefault();window.closeModal?.();return;}
  if(e.key==='Escape'){const scBackdrop=document.querySelector('#app [data-action="sc-close-modal"]');if(scBackdrop){e.preventDefault();scBackdrop.click();return;}}
  if(e.key==='Enter' && e.target.matches && e.target.matches('[data-mqi]')){ e.preventDefault(); searchRunFromKeydown(e.target.value); }
});

document.addEventListener('change', e=>{
  const t=e.target;
  if(t.id==='seller-policy-accept'){const button=document.querySelector('[data-action="seller-policy-continue"]');if(button)button.disabled=!t.checked;}
  if(t.dataset.action==='set-region'){ LS.set('region', t.value); toast(`Region set to ${region().flag} ${region().name} — prices now in ${region().symbol.trim()}.`,'globe-2'); route(); }
  if(t.id==='mqCat'){ searchSetCategoryFromSelect(t.value); }
  if(t.form?.id==='adminAnnouncementForm'&&t.name==='targetAudience'){
    const all=t.form.querySelector('[name="targetAudience"][value="ALL"]');
    const segments=[...t.form.querySelectorAll('[name="targetAudience"]:not([value="ALL"])')];
    if(t.value==='ALL'&&t.checked)segments.forEach(input=>{input.checked=false;});
    else if(t.value!=='ALL'&&t.checked&&all)all.checked=false;
    else if(!segments.some(input=>input.checked)&&all)all.checked=true;
  }
  if(t.form?.id==='adminAnnouncementForm'&&(t.name==='image'||t.name==='imageAspectRatio'||t.name==='frameHeight')){
    const preview=document.getElementById('announcement-image-preview');
    const image=t.form.querySelector('[name="image"]')?.files?.[0];
    if(preview&&image&&/^image\//.test(image.type)){
      const ratio=Math.min(4,Math.max(.25,Number(t.form.querySelector('[name="imageAspectRatio"]').value||1)));
      const height=Math.min(900,Math.max(120,Number(t.form.querySelector('[name="frameHeight"]').value||400)));
      preview.style.width=`min(${Math.round(height*ratio)}px, 100%)`;preview.style.height='auto';preview.style.maxHeight='55vh';preview.style.aspectRatio=String(ratio);preview.classList.remove('hidden');
      const imageElement=preview.querySelector('img');
      if(imageElement){if(imageElement.dataset.objectUrl)URL.revokeObjectURL(imageElement.dataset.objectUrl);imageElement.dataset.objectUrl=URL.createObjectURL(image);imageElement.src=imageElement.dataset.objectUrl;}
    }
  }
  if(t.id==='productVariantSelect'){const option=t.selectedOptions?.[0];const price=document.getElementById('productPrice');const stock=document.getElementById('productVariantStock');const add=document.querySelector('[data-action="add-cart"]');if(option?.value){if(price)price.textContent=fmt(Number(option.dataset.price||0));if(stock)stock.textContent=`${option.dataset.stock||0} available`;if(add)add.disabled=Number(option.dataset.stock||0)<1;}}
  if(t.dataset.action==='admin-view-sel'){ adminView=t.value; route(); }
  if(t.name==='images' && t.type==='file'){ previewProductImages(t); }
  if(t.id==='storeMessageImage'){const label=document.getElementById('storeMessageImageLabel');if(label)label.textContent=t.files?.[0]?.name||'Attach image';}
  if(t.matches?.('select[name="state"][data-lga-target]')) window.syncLgaSelect?.(t);
  if(t.id==='payoutAccountNumber'||t.id==='payoutBankCode') resolveSellerBankAccount();
});

let sellerBankResolveKey='';
document.addEventListener('input',e=>{
  if(e.target.id!=='payoutAccountNumber')return;
  if(/^\d{10}$/.test(e.target.value))resolveSellerBankAccount();
  else sellerBankResolveKey='';
});

async function resolveSellerBankAccount(){
  const number=document.getElementById('payoutAccountNumber'),bank=document.getElementById('payoutBankCode'),name=document.getElementById('payoutAccountName');
  if(!number||!bank||!name||!/^\d{10}$/.test(number.value)||!bank.value)return;
  const lookupKey=`${number.value}:${bank.value}`;
  if(sellerBankResolveKey===lookupKey)return;
  sellerBankResolveKey=lookupKey;
  name.value='Checking account…';
  try{const result=await window.ANILyfeAPI.request(`/api/payments/resolve-account?account_number=${encodeURIComponent(number.value)}&bank_code=${encodeURIComponent(bank.value)}`);if(`${number.value}:${bank.value}`===lookupKey)name.value=result.accountName||'';}
  catch(error){if(`${number.value}:${bank.value}`===lookupKey){sellerBankResolveKey='';name.value='';toast(error.message||'Could not verify this bank account.','alert-triangle');}}
}

function drawProfileAvatarCrop(crop){
  const side=crop.canvas.width;
  const scale=Math.max(side/crop.image.naturalWidth,side/crop.image.naturalHeight)*(crop.zoom.value/100);
  const width=crop.image.naturalWidth*scale,height=crop.image.naturalHeight*scale;
  const x=(side-width)/2-(width-side)/2*(crop.horizontal.value/100);
  const y=(side-height)/2-(height-side)/2*(crop.vertical.value/100);
  const context=crop.canvas.getContext('2d');
  context.fillStyle='#FFFFFF';
  context.fillRect(0,0,side,side);
  context.drawImage(crop.image,x,y,width,height);
  const preview=document.getElementById('profileAvatarPreview');
  if(preview){preview.src=crop.canvas.toDataURL('image/jpeg',0.92);preview.classList.remove('hidden');}
  document.getElementById('profileAvatarLetter')?.classList.add('hidden');
}
function setupProfileAvatarCrop(input){
  const file=input.files?.[0];
  if(!file)return;
  if(!/^image\/(jpeg|png|webp)$/.test(file.type)||file.size>8*1024*1024){
    toast('Choose a JPG, PNG or WEBP avatar under 8 MB.','alert-triangle');
    input.value='';
    return;
  }
  if(input._profileAvatarObjectUrl)URL.revokeObjectURL(input._profileAvatarObjectUrl);
  const objectUrl=URL.createObjectURL(file);
  input._profileAvatarObjectUrl=objectUrl;
  const image=new Image();
  const form=input.form;
  const container=input.parentElement;
  let editor=container.querySelector('[data-profile-avatar-crop]');
  if(!editor){
    editor=document.createElement('div');
    editor.dataset.profileAvatarCrop='true';
    editor.className='mt-4 flex flex-wrap items-start gap-4';
    container.appendChild(editor);
  }
  const canvas=document.createElement('canvas');
  canvas.width=512;
  canvas.height=512;
  canvas.className='h-40 w-40 rounded-2xl border border-[#D0E3FF] bg-white object-cover';
  canvas.setAttribute('aria-label','Profile picture crop preview');
  const controls=document.createElement('div');
  controls.className='min-w-[220px] flex-1 space-y-2';
  const instructions=document.createElement('p');
  instructions.className='text-xs font-semibold text-slate-500';
  instructions.textContent='Zoom and reposition the square crop to choose what appears in your profile photo.';
  controls.appendChild(instructions);
  function addCropControl(name,label,min,max,value){
    const controlLabel=document.createElement('label');
    controlLabel.className='lbl block';
    controlLabel.textContent=label;
    const range=document.createElement('input');
    range.type='range';
    range.name=name;
    range.min=String(min);
    range.max=String(max);
    range.value=String(value);
    range.className='mt-1 block w-full accent-[#334EAC]';
    controlLabel.appendChild(range);
    controls.appendChild(controlLabel);
    return range;
  }
  const crop={image,canvas,zoom:addCropControl('zoom','Zoom',100,300,100),horizontal:addCropControl('horizontal','Horizontal position',-100,100,0),vertical:addCropControl('vertical','Vertical position',-100,100,0),file,ready:false};
  editor.replaceChildren(canvas,controls);
  form._profileAvatarCrop=crop;
  [crop.zoom,crop.horizontal,crop.vertical].forEach(control=>control.addEventListener('input',()=>{if(crop.ready)drawProfileAvatarCrop(crop);}));
  image.onload=()=>{
    URL.revokeObjectURL(objectUrl);
    if(form._profileAvatarCrop!==crop)return;
    crop.ready=true;
    drawProfileAvatarCrop(crop);
  };
  image.onerror=()=>{
    URL.revokeObjectURL(objectUrl);
    if(form._profileAvatarCrop!==crop)return;
    crop.error=true;
    toast('This image could not be opened. Choose a different image.','alert-triangle');
  };
  image.src=objectUrl;
}

document.addEventListener('change',event=>{
  const avatarInput=event.target.closest?.('#profileSettingsForm input[name="avatar"]');
  if(avatarInput)setupProfileAvatarCrop(avatarInput);
  const ratioOrHeight=event.target.closest?.('#adminAnnouncementForm input[name="imageAspectRatio"], #adminAnnouncementForm input[name="frameHeight"]');
  if(ratioOrHeight)ratioOrHeight.form?.querySelector('[name="image"]')?.dispatchEvent(new Event('change',{bubbles:true}));
});

document.addEventListener('submit', e=>{
  if(e.target.id==='sellerAppForm'){ e.preventDefault(); sellerApply(e.target); }
  if(e.target.id==='sellerSignupForm'){ e.preventDefault(); submitSellerSignup(e.target); }
  if(e.target.id==='sellerVerificationForm'){ e.preventDefault(); submitSellerVerification(e.target); }
  if(e.target.id==='productForm'){ e.preventDefault(); productAdd(e.target); }
  if(e.target.id==='adminLoginForm'){ e.preventDefault(); adminLogin(e.target); }
  if(e.target.id==='adminRegForm'){ e.preventDefault(); adminRegister(e.target); }
  if(e.target.id==='supportContactForm'){ e.preventDefault(); submitSupportRequest(e.target); }
  if(e.target.id==='storeMessageForm'){ e.preventDefault(); sendStoreMessage(e.target); }
  if(e.target.classList?.contains('chatComposerForm')){ e.preventDefault(); sendChatMessage(e.target); }
  if(e.target.id==='adminAnnouncementForm'){ e.preventDefault(); publishAdminAnnouncement(e.target); }
  if(e.target.id==='adminThemeForm'){ e.preventDefault(); window.adminSaveThemeManager?.(e.target); }
  if(e.target.id==='adminManagementForm'){ e.preventDefault(); grantAdminAccess(e.target); }
  if(e.target.id==='adminUserNotesForm'){e.preventDefault();saveAdminUserNotes(e.target);}
  if(e.target.id==='profileSettingsForm'){ e.preventDefault(); saveProfileSettings(e.target); }
  if(e.target.id==='addressBookForm'){ e.preventDefault(); saveProfileAddress(e.target); }
  if(e.target.id==='changePasswordForm'){ e.preventDefault(); changeProfilePassword(e.target); }
  if(e.target.id==='emailChangeRequestForm'){ e.preventDefault(); requestProfileEmailChange(e.target); }
  if(e.target.id==='emailChangeConfirmForm'){ e.preventDefault(); confirmProfileEmailChange(e.target); }
});

async function grantAdminAccess(form){try{const f=new FormData(form);await window.ANILyfeAPI.request('/api/admin/management',{method:'POST',body:JSON.stringify({email:String(f.get('email')||'').trim().toLowerCase(),role:String(f.get('role')||'ADMIN')})});await window.ANILyfeAPI.refresh();toast('Administrator access granted.','shield-check');route();}catch(e){toast(e.message||'Unable to grant administrator access.','alert-triangle');}}
async function saveAdminUserNotes(form){try{const notes=String(new FormData(form).get('notes')||'');await window.ANILyfeAPI.request('/api/admin/users/'+encodeURIComponent(form.dataset.userId)+'/notes',{method:'PATCH',body:JSON.stringify({notes})});await window.ANILyfeAPI.refresh();toast('Admin notes saved.','notebook-pen');route();}catch(e){toast(e.message||'Unable to save admin notes.','alert-triangle');}}

async function submitSellerSignup(form){
  const button=form.querySelector('[type="submit"]');
  if(button)button.disabled=true;
  try{ await window.sellerDirectSignup(form); }
  catch(e){ toast(e.message||'Unable to start your seller application.','alert-triangle'); if(button)button.disabled=false; }
}
async function saveProfileSettings(form){
  try{
    const values=new FormData(form);
    let profileImageUrl;
    const avatar=values.get('avatar');
    if(avatar?.name){
      if(!/^image\/(jpeg|png|webp)$/.test(avatar.type)||avatar.size>8*1024*1024)
        throw new Error('Choose a JPG, PNG or WEBP avatar under 8 MB.');
      const crop=form._profileAvatarCrop;
      if(crop?.file===avatar){
        if(crop.error)throw new Error('This image could not be opened. Choose a different image.');
        if(!crop.ready)throw new Error('Wait for the profile picture preview to finish loading.');
      }
      const file=crop?.file===avatar
        ?await new Promise((resolve,reject)=>crop.canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('The cropped profile image could not be prepared.')),'image/jpeg',0.92))
        :avatar;
      const upload=new FormData();
      upload.append('file',file,crop?.file===avatar?'profile-avatar.jpg':avatar.name);
      profileImageUrl=(await window.ANILyfeAPI.request('/api/uploads/image',{method:'POST',body:upload})).url;
    }
    const body={};
    for(const key of ['firstName','lastName','phone','state','city','lga','favoriteAnime','favoriteCharacter'])body[key]=String(values.get(key)||'').trim();
    if(profileImageUrl)body.profileImageUrl=profileImageUrl;
    const updated=await window.ANILyfeAPI.request('/api/auth/me',{method:'PATCH',body:JSON.stringify(body)});
    window.ANILyfeAPI.setUser?.(updated);
    await window.ANILyfeAPI.refresh();
    toast('Profile updated.','check');
    route();
  }catch(error){
    toast(error.message||'Unable to save profile.','alert-triangle');
  }
}
async function saveProfileAddress(form){try{const f=new FormData(form);const data={};for(const key of ['recipientName','recipientPhone','state','city','lga','addressLine'])data[key]=String(f.get(key)||'').trim();data.isDefault=f.get('isDefault')==='on';const id=String(f.get('addressId')||'');await window.ANILyfeAPI.request(id?'/api/auth/me/addresses/'+encodeURIComponent(id):'/api/auth/me/addresses',{method:id?'PATCH':'POST',body:JSON.stringify(data)});toast(id?'Delivery address updated.':'Delivery address saved.','map-pin');route();}catch(e){toast(e.message||'Unable to save address.','alert-triangle');}}
async function changeProfilePassword(form){try{const f=new FormData(form);const next=String(f.get('newPassword')||''),confirm=String(f.get('confirmPassword')||'');if(next!==confirm)throw new Error('New password and confirmation do not match.');await window.ANILyfeAPI.request('/api/auth/change-password',{method:'POST',body:JSON.stringify({currentPassword:f.get('currentPassword'),newPassword:next})});await window.ANILyfeAPI.auth.retry();toast('Password updated. Other devices have been signed out.','shield-check');form.reset();}catch(e){toast(e.message||'Unable to change password.','alert-triangle');}}
async function requestProfileEmailChange(form){try{const email=String(new FormData(form).get('email')||'').trim().toLowerCase();await window.ANILyfeAPI.request('/api/auth/me/email-change/request',{method:'POST',body:JSON.stringify({email})});const confirm=document.getElementById('emailChangeConfirmForm')?.elements.email;if(confirm)confirm.value=email;toast('Confirmation code sent to the new email address.','mail-check');}catch(e){toast(e.message||'Unable to request email change.','alert-triangle');}}
async function confirmProfileEmailChange(form){try{const f=new FormData(form);const result=await window.ANILyfeAPI.request('/api/auth/me/email-change/confirm',{method:'POST',body:JSON.stringify({email:String(f.get('email')||'').trim().toLowerCase(),code:String(f.get('code')||'').trim()})});toast(`Email changed to ${result.email}.`,'mail-check');await window.ANILyfeAPI.refresh();route();}catch(e){toast(e.message||'Unable to verify new email.','alert-triangle');}}

async function sendStoreMessage(form){
  const button=form.querySelector('[type="submit"]');
  if(button){button.disabled=true;button.textContent='Sending…';}
  try{
    const file=form.querySelector('[name="image"]')?.files?.[0];
    const attachment=file?await window.chatService.uploadImage(file):null;
    const result=await window.chatService.send(form.dataset.sellerId,String(new FormData(form).get('message')||''),attachment,form.dataset.productId);
    window.renderChatModalThread?.(result.conversationId);
  }catch(e){
    toast(e.message||'Unable to send your message.','alert-triangle');
    if(button&&document.body.contains(button)){button.disabled=false;button.textContent='Start conversation';}
  }
}
async function sendChatMessage(form){
  const button=form.querySelector('[type="submit"]'),input=form.querySelector('[name="message"]'),fileInput=form.querySelector('[name="image"]');
  if(button)button.disabled=true;
  try{
    const file=fileInput?.files?.[0];
    const attachment=file?await window.chatService.uploadImage(file):null;
    await window.chatService.reply(form.dataset.conversation,String(input?.value||''),attachment);
    if(input)input.value='';
    if(fileInput)fileInput.value='';
    /* inside the storefront modal the thread is live, so refetch it; on a full page let the router redraw */
    if(document.getElementById('chatModalBody'))await window.renderChatModalThread?.(form.dataset.conversation);
    else route();
  }catch(e){
    toast(e.message||'Unable to send your message.','alert-triangle');
  }
  if(button&&document.body.contains(button))button.disabled=false;
}
async function submitSupportRequest(form){  const f=new FormData(form);
  const customer=String(f.get('name')||'').trim(), email=String(f.get('email')||'').trim(), category=String(f.get('topic')||'Other'), message=String(f.get('message')||'').trim();
  if(!customer||!email||!message){toast('Complete your name, email and message.','alert-circle');return;}
  try{
    await window.ANILyfeAPI.request('/api/support',{method:'POST',body:JSON.stringify({subject:category,message,email})});
    toast('Support request sent. The admin team has received it.','mail');
    form.reset();
  }catch(e){toast(e.message||'Support is unavailable. Please try again.','alert-triangle');}
}

async function publishAdminAnnouncement(form){
  const f=new FormData(form), file=f.get('image');
  const text=String(f.get('text')||'').trim(), link=String(f.get('link')||'').trim();
  const title=String(f.get('title')||'').trim(), ctaText=String(f.get('ctaText')||'').trim();
  const category=String(f.get('category')||'IMPORTANT_NOTICE');
  const targetAudience=f.getAll('targetAudience').map(value=>String(value));
  const frequency=String(f.get('frequency')||'ONCE');
  const customIntervalSeconds=Number(f.get('customIntervalSeconds')||60);
  const imageAspectRatio=Number(f.get('imageAspectRatio')||1);
  const frameHeight=Number(f.get('frameHeight')||400);
  const activeFrom=String(f.get('activeFrom')||'');
  const activeUntil=String(f.get('activeUntil')||'');
  if(!text||!ctaText||!link){toast('Announcement message, CTA text, and destination URL are required.','alert-circle');return;}
  if(!targetAudience.length||(targetAudience.includes('ALL')&&targetAudience.length>1)){toast('Choose All Users or one or more specific audience segments.','alert-circle');return;}
  if(frequency==='CUSTOM_INTERVAL'&&(!Number.isInteger(customIntervalSeconds)||customIntervalSeconds<1||customIntervalSeconds>31536000)){toast('Enter a repeat interval between 1 and 31,536,000 seconds.','alert-circle');return;}
  if(!Number.isFinite(imageAspectRatio)||imageAspectRatio<0.25||imageAspectRatio>4||!Number.isInteger(frameHeight)||frameHeight<120||frameHeight>900){toast('Use an aspect ratio between 0.25 and 4 and a frame height between 120 and 900 pixels.','alert-circle');return;}
  try{
    let imageUrl='';
    if(file&&file.name){
      if(!/^image\/(jpeg|png|webp|gif)$/.test(file.type)){toast('Announcement image must be JPG, PNG, WEBP or GIF.','alert-circle');return;}
      if(file.size>8*1024*1024){toast('Announcement image must be 8 MB or smaller.','alert-circle');return;}
      const fd=new FormData();fd.append('file',file);
      const uploaded=await window.ANILyfeAPI.request('/api/uploads/image',{method:'POST',body:fd}); imageUrl=uploaded.url;
    }
    await window.ANILyfeAPI.request('/api/admin/announcements',{method:'POST',body:JSON.stringify({title:title||undefined,text,category,targetAudience:targetAudience.includes('ALL')?'ALL':targetAudience,frequency,customIntervalSeconds:frequency==='CUSTOM_INTERVAL'?customIntervalSeconds:undefined,imageUrl,imageAspectRatio,frameHeight,linkUrl:link,ctaText,activeFrom:activeFrom?new Date(activeFrom).toISOString():undefined,activeUntil:activeUntil?new Date(activeUntil).toISOString():undefined,active:true})});
    await window.ANILyfeAPI.refresh(); toast('Announcement published.','megaphone'); route();
  }catch(e){toast(e.message||'Announcement publishing failed.','alert-triangle');}
}

function getAnnouncementVisitorKey(){
  try{
    let key=localStorage.getItem('anilyfe_announcement_visitor');
    if(!key){key=(crypto.randomUUID?crypto.randomUUID():`${Date.now()}-${Math.random()}`);localStorage.setItem('anilyfe_announcement_visitor',key);}
    return key;
  }catch{return 'anonymous';}
}

function showAnnouncementPopup(){
  if(document.getElementById('announcement-popup'))return;
  const items=(window.ANILyfeAPI?.getAnnouncements?.()||[]);
  if(!items.length)return;
  const now=Date.now();
  const loginKey=`${window.location.pathname}:announcement-login`;
  const loginSeen=(()=>{
    try{return JSON.parse(sessionStorage.getItem(loginKey)||'{}')}catch{return {}}
  })();
  const localDismissed=(()=>{
    try{return JSON.parse(localStorage.getItem('anilyfe_announcement_dismissed')||'{}')}catch{return {}}
  })();
  const announcements=items.filter(a=>{
    if(a.frequency==='EVERY_LOGIN'&&loginSeen[a.id])return false;
    if(a.frequency==='ONCE'&&localDismissed[a.id])return false;
    if(a.frequency==='CUSTOM_INTERVAL'&&localDismissed[a.id]){
      const seconds=Math.max(1,Number(a.customIntervalSeconds||Number(a.customIntervalHours||24)*3600));
      if(now-Number(localDismissed[a.id])<seconds*1000)return false;
    }
    return true;
  });
  if(!announcements.length)return;
  announcements.filter(a=>a.frequency==='EVERY_LOGIN').forEach(a=>{loginSeen[a.id]=true;});
  try{sessionStorage.setItem(loginKey,JSON.stringify(loginSeen));}catch{}
  const visitorKey=getAnnouncementVisitorKey();
  const root=document.createElement('div');
  root.id='announcement-popup';
  root.className='fixed inset-0 z-[220] flex items-center justify-center p-3 sm:p-5 bg-[#081F5C]/45 backdrop-blur-sm';
  root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label',`${announcements.length} ANILyfe announcement${announcements.length===1?'':'s'}`);
  root.innerHTML=`<div class="w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-3xl bg-white/95 p-3 shadow-2xl sm:p-5"><div class="mb-3 flex items-center justify-between"><h2 class="font-display text-lg font-extrabold text-[#081F5C]">Updates For You</h2><button type="button" data-action="announcement-dismiss-all" class="btn btn-ghost !py-2 !px-3 text-xs">Close All</button></div><div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">${announcements.map(announcement=>{
    const ratio=Math.min(4,Math.max(.25,Number(announcement.imageAspectRatio||1)));
    const height=Math.min(900,Math.max(120,Number(announcement.frameHeight||400)));
    return `<article data-announcement-card class="relative min-w-0 overflow-hidden rounded-3xl border border-[#E7F1FF] bg-white shadow-lg">
      <button type="button" data-action="announcement-dismiss" data-id="${esc(announcement.id)}" class="absolute right-3 top-3 z-10 rounded-full bg-white/90 p-2 text-slate-600 shadow" aria-label="Dismiss announcement"><i data-lucide="x" style="width:18px;height:18px"></i></button>
      ${announcement.image?`<div class="mx-auto max-w-full overflow-hidden bg-slate-100" style="width:min(${Math.round(height*ratio)}px,100%);aspect-ratio:${ratio};max-height:55vh"><img src="${esc(announcement.imageUrl||announcement.image)}" class="h-full w-full object-cover" alt=""></div>`:''}
      <div class="p-5">${announcement.title?`<h3 class="font-display text-lg font-extrabold text-[#081F5C]">${esc(announcement.title)}</h3>`:''}<p class="text-sm leading-relaxed text-slate-600 ${announcement.title?'mt-2':''}">${esc(announcement.text)}</p>${announcement.linkUrl||announcement.link?`<a href="${esc(announcement.linkUrl||announcement.link)}" target="_blank" rel="noopener noreferrer" data-action="announcement-click" data-id="${esc(announcement.id)}" class="btn btn-primary mt-4 w-full">${esc(announcement.ctaText||'Learn More')}</a>`:''}<button type="button" data-action="announcement-dismiss" data-id="${esc(announcement.id)}" class="btn btn-ghost mt-2 w-full">Not Now</button></div>
    </article>`;
  }).join('')}</div></div>`;
  document.body.appendChild(root);
  try{lucide?.createIcons?.();}catch{}
  announcements.forEach(announcement=>window.ANILyfeAPI?.request?.(`/api/announcements/${encodeURIComponent(announcement.id)}/view`,{method:'POST',body:JSON.stringify({visitorKey})}).catch(()=>{}));
}

window.showAnnouncementPopup=showAnnouncementPopup;
window.addEventListener('anilyfe:api-ready',()=>setTimeout(showAnnouncementPopup,350));

/* ---------- countdown ---------- */

async function submitSellerVerification(formEl){
  const statusEl=document.getElementById('ninVerificationStatus');
  const setStatus=(text,cls)=>{if(statusEl){statusEl.className=`mt-2 text-xs ${cls||'text-[#5A6A9C]'}`;statusEl.textContent=text;}};
  try {
    const f=new FormData(formEl);
    const legalName=String(f.get('directorName')||'').trim();
    if(!legalName)throw new Error('Enter your full legal name.');
    const rawNin=String(f.get('nationalIdNumber')||'').trim();
    if(!/^\d{11}$/.test(rawNin))throw new Error('Enter your complete 11-digit NIN.');
    const state=String(f.get('state')||'').trim();
    const lga=String(f.get('lga')||'').trim();
    if(!state)throw new Error('Select your state of residence.');
    if(!lga)throw new Error('Select your LGA of residence.');

    /* The NIN check itself belongs to Verify Identity, which pairs it with a live face match. */
    const identity=window.currentUser?.()||{};
    const payload={
      directorName:legalName,
      nationalIdType:'NIN',
      nationalIdNumber:rawNin,
      registeredAddress:[state,lga].filter(Boolean).join(', ').slice(0,500),
      submittedDocuments:{identity:{state,lga,email:identity.email||'',phone:identity.phone||''}}
    };
    const businessName=String(f.get('legalBusinessName')||'').trim();
    const registrationType=String(f.get('registrationType')||'').trim();
    const cac=String(f.get('cacRegistrationNumber')||'').trim();
    const tax=String(f.get('taxIdentificationNumber')||'').trim();
    if(cac&&!/^[A-Za-z0-9-]{4,20}$/.test(cac))throw new Error('Enter a valid CAC registration number (letters, numbers and dashes only).');
    if(businessName)payload.legalBusinessName=businessName.slice(0,180);
    if(registrationType)payload.registrationType=registrationType.slice(0,80);
    if(cac)payload.cacRegistrationNumber=cac;
    if(tax)payload.taxIdentificationNumber=tax.slice(0,80);

    setStatus('Saving your verification details…');
    await window.verificationService.submitVerification(payload);
    setStatus('Details saved. Select "Verify Identity" to run the live face check and publish your store instantly.','text-emerald-700');
    toast('Verification details saved.','check');
    route();
  } catch(err){
    setStatus(err.message||'Verification details could not be saved.','text-rose-600');
    toast(err.message||'Verification details could not be saved.','alert-triangle');
  }
}
