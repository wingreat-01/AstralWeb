/* Pre-order: launch countdown, order form, merch lightbox */
(function(){
  "use strict";

  var CFG = window.ASTRAL_CONFIG || {};
  var PREORDER_ENDPOINT = CFG.preorderEndpoint || '';
  var LAUNCH_DATE = new Date(CFG.launchDate || '2026-12-31T00:00:00');
  var PRICES = CFG.prices || { 'Hardcover': 699, 'None': 0 };
  var SHIRT_PRICE = CFG.shirtPrice || 349;
  function peso(n){ return '₱' + n.toLocaleString('en-PH'); }

  // Launch countdown
  var cd = document.getElementById('countdown');
  var cdParts = {};
  cd.querySelectorAll('[data-cd]').forEach(function(el){ cdParts[el.getAttribute('data-cd')] = el; });
  var launchNote = document.getElementById('launchNote');
  launchNote.textContent = 'Until launch day: ' + LAUNCH_DATE.toLocaleDateString(undefined, { month:'long', day:'numeric', year:'numeric' });
  function pad(n){ return n < 10 ? '0' + n : String(n); }
  function tick(){
    var diff = Math.max(0, LAUNCH_DATE - new Date());
    var s = Math.floor(diff / 1000);
    cdParts.d.textContent = Math.floor(s / 86400);
    cdParts.h.textContent = pad(Math.floor(s % 86400 / 3600));
    cdParts.m.textContent = pad(Math.floor(s % 3600 / 60));
    cdParts.s.textContent = pad(s % 60);
    if(diff === 0){ launchNote.textContent = 'The book is out now!'; return false; }
    return true;
  }
  if(tick()){ var cdTimer = setInterval(function(){ if(!tick()) clearInterval(cdTimer); }, 1000); }

  // Pre-order form
  var poForm = document.getElementById('preorderForm');
  var poWrap = document.getElementById('poFormWrap');
  var poSuccess = document.getElementById('poSuccess');
  var poSubmit = document.getElementById('poSubmit');
  var poStatus = document.getElementById('poStatus');
  var shipping = document.getElementById('shippingFields');
  var shipInputs = ['poAddress', 'poCity', 'poZip'].map(function(id){ return document.getElementById(id); });

  var poShirtQty = document.getElementById('poShirtQty');
  var poShirtSize = document.getElementById('poShirtSize');
  function selectedFormat(){
    var f = poForm.querySelector('input[name="format"]:checked');
    return f ? f.value : '';
  }
  function shirtCount(){ return parseInt(poShirtQty.value, 10) || 0; }
  function needsShipping(){
    return selectedFormat().indexOf('Hardcover') !== -1 || shirtCount() > 0;
  }
  function refreshShipping(){
    var show = needsShipping();
    shipping.hidden = !show;
    shipInputs.forEach(function(i){ i.required = show; });
  }
  // Prices and running total
  poForm.querySelectorAll('[data-price-for]').forEach(function(el){
    var p = PRICES[el.getAttribute('data-price-for')];
    if(p != null) el.textContent = peso(p);
  });
  document.querySelectorAll('[data-shirt-price]').forEach(function(el){ el.textContent = peso(SHIRT_PRICE); });
  var poQty = document.getElementById('poQty');
  var poQtyField = document.getElementById('poQtyField');
  function orderTotal(){
    var fmt = selectedFormat();
    var bookUnit = fmt ? PRICES[fmt] : 0;
    var bookQty = fmt && fmt !== 'None' ? (parseInt(poQty.value, 10) || 1) : 0;
    var shirts = shirtCount();
    var parts = [];
    if(bookQty) parts.push(bookQty + ' book' + (bookQty > 1 ? 's' : '') + ' × ' + peso(bookUnit));
    if(shirts) parts.push(shirts + ' shirt' + (shirts > 1 ? 's' : '') + ' × ' + peso(SHIRT_PRICE));
    return { total: bookUnit * bookQty + SHIRT_PRICE * shirts, summary: parts.join(' + ') };
  }
  function updateTotal(){
    var t = orderTotal();
    document.getElementById('poTotal').textContent = peso(t.total);
    document.getElementById('poTotalBreakdown').textContent = (t.summary ? t.summary + ' · ' : '') + 'Pay later, nothing charged today';
    document.getElementById('poShipNote').hidden = !needsShipping();
  }
  poQty.addEventListener('change', updateTotal);
  poShirtQty.addEventListener('change', function(){
    var on = shirtCount() > 0;
    poShirtSize.disabled = !on;
    poShirtSize.required = on;
    if(!on){ poShirtSize.value = ''; setErr('poShirtSize', ''); }
    setErr('poShirtQty', '');
    refreshShipping();
    updateTotal();
  });

  poForm.querySelectorAll('input[name="format"]').forEach(function(r){
    r.addEventListener('change', function(){
      poQty.disabled = selectedFormat() === 'None';
      poQtyField.style.opacity = poQty.disabled ? '.45' : '';
      refreshShipping();
      setErr('poFormat', '');
      updateTotal();
    });
  });
  updateTotal();

  // Merch: lightbox and "Reserve a shirt" shortcut
  var lightbox = document.getElementById('merchLightbox');
  document.getElementById('merchPhoto').addEventListener('click', function(){
    if(typeof lightbox.showModal === 'function') lightbox.showModal();
    else window.open('assets/images/astral-tshirt.jpg', '_blank');
  });
  document.getElementById('lightboxClose').addEventListener('click', function(){ lightbox.close(); });
  lightbox.addEventListener('click', function(e){ if(e.target === lightbox) lightbox.close(); });
  document.getElementById('addShirtBtn').addEventListener('click', function(){
    if(shirtCount() === 0){
      poShirtQty.value = '1';
      poShirtQty.dispatchEvent(new Event('change'));
    }
    setTimeout(function(){ poShirtSize.focus({ preventScroll: true }); }, 700);
  });

  function setErr(id, msg){
    var errEl = document.getElementById(id + '-err');
    if(errEl) errEl.textContent = msg;
    var input = document.getElementById(id);
    if(input){
      if(msg){ input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', id + '-err'); }
      else { input.removeAttribute('aria-invalid'); }
    }
  }

  function validate(){
    var firstBad = null;
    function check(id, ok, msg){
      setErr(id, ok ? '' : msg);
      if(!ok && !firstBad) firstBad = document.getElementById(id) || poForm.querySelector('input[name="format"]');
    }
    var v = function(id){ return document.getElementById(id).value.trim(); };
    check('poName', v('poName').length >= 2, 'Please enter your full name.');
    check('poEmail', /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v('poEmail')), 'Please enter a valid email address.');
    check('poPhone', v('poPhone') === '' || /^[+()\d\s-]{7,}$/.test(v('poPhone')), 'Please enter a valid phone number.');
    check('poCountry', v('poCountry').length >= 2, 'Please enter your country.');
    check('poFormat', !!selectedFormat(), 'Please choose a book format, or "No book" for a T-shirt only order.');
    if(selectedFormat() === 'None'){
      check('poShirtQty', shirtCount() > 0, 'You chose "No book", so please add at least one shirt.');
    }
    if(shirtCount() > 0){
      check('poShirtSize', !!poShirtSize.value, 'Please choose a shirt size.');
    }
    if(needsShipping()){
      check('poAddress', v('poAddress').length >= 5, 'Please enter your shipping address.');
      check('poCity', v('poCity').length >= 2, 'Please enter your city or province.');
      check('poZip', v('poZip').length >= 3, 'Please enter your postal code.');
    }
    check('poConsent', document.getElementById('poConsent').checked, 'Please tick this box to continue.');
    if(firstBad) firstBad.focus();
    return !firstBad;
  }

  // Clear a field's error as soon as the visitor fixes it
  poForm.addEventListener('input', function(e){ if(e.target.id) setErr(e.target.id, ''); });

  function showSuccess(ref, demo){
    document.getElementById('poSuccessName').textContent = document.getElementById('poName').value.trim().split(' ')[0] || 'traveler';
    document.getElementById('poSuccessEmail').textContent = document.getElementById('poEmail').value.trim();
    var t = orderTotal();
    document.getElementById('poSuccessTotal').textContent = 'Order total: ' + peso(t.total) + ' (' + t.summary + '), payable before launch.';
    document.getElementById('poRef').textContent = 'Reference: ' + ref;
    document.getElementById('poDemo').hidden = !demo;
    poWrap.hidden = true;
    poSuccess.hidden = false;
    poSuccess.focus();
  }

  poForm.addEventListener('submit', function(e){
    e.preventDefault();
    poStatus.textContent = '';
    if(!validate()) return;

    var data = new URLSearchParams(new FormData(poForm));
    if(!data.has('updates')) data.set('updates', 'No');
    data.set('submittedFrom', location.href);

    if(!PREORDER_ENDPOINT){
      console.warn('PREORDER_ENDPOINT is empty: running in demo mode, nothing was saved.');
      showSuccess('AP-DEMO', true);
      return;
    }

    poSubmit.disabled = true;
    poSubmit.textContent = 'Reserving…';
    fetch(PREORDER_ENDPOINT, { method: 'POST', body: data })
      .then(function(r){ return r.json(); })
      .then(function(res){
        if(res && res.ok){ showSuccess(res.ref, false); }
        else { throw new Error((res && res.error) || 'Unknown error'); }
      })
      .catch(function(err){
        console.error(err);
        poStatus.textContent = (err && err.message && err.message.indexOf('already') !== -1)
          ? err.message
          : 'Sorry, something went wrong. Please try again in a moment.';
      })
      .then(function(){
        poSubmit.disabled = false;
        poSubmit.textContent = 'Reserve my copy';
      });
  });

})();
