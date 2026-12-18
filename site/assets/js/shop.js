/* Pre-order: launch countdown, order form, merch design studio */
(function(){
  "use strict";

  var CFG = window.ASTRAL_CONFIG || {};
  var PREORDER_ENDPOINT = CFG.preorderEndpoint || '';
  var LAUNCH_DATE = new Date(CFG.launchDate || '2026-12-31T00:00:00');
  var PRICES = CFG.prices || { 'Hardcover': 699, 'None': 0 };
  var SHIRT_PRICE = CFG.shirtPrice || 399;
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

  // T-shirt designs. Keep keys in sync with SHIRT_DESIGNS in backend/preorder-backend.gs.
  var SHIRT_SIZES = ['S', 'M', 'L', 'XL', '2XL', '3XL'];
  var DESIGNS = {
    cosmic: {
      name: 'AP Cosmic',
      desc: 'A vivid, full color take on the Astral Projection Philippines emblem: a glowing meditating figure wrapped in a golden orbit.',
      specs: ['Front: small cosmic emblem on the left chest', 'Back: ASTRAL PROJECTION wordmark, large cosmic emblem, PHILIPPINES', 'Black crew neck tee · 230GSM | 100% pure cotton | 1.75" neck rib']
    },
    minimalist: {
      name: 'AP Minimalist',
      desc: 'Understated and clean: a white line art meditating figure with spaced out lettering, for an everyday look.',
      specs: ['Front: small white line art figure on the left chest', 'Back: ASTRAL PROJECTION wordmark, line art figure between two rules, PHILIPPINES', 'Black crew neck tee · 230GSM | 100% pure cotton | 1.75" neck rib']
    },
    lucid: {
      name: 'Lucid Reality Check',
      desc: 'Count the fingers. Looking at your hands is a classic lucid dreaming reality check, and a hand with six fingers is a sign you may be dreaming.',
      specs: ['Front: small white six fingered hand on the left chest', 'Back: LUCID DREAMING lettering, large six fingered hand, PHILIPPINES', 'Black crew neck tee · 230GSM | 100% pure cotton | 1.75" neck rib']
    }
  };

  // Build the quantity and size dropdowns for each design row
  var shirtRows = {};
  Object.keys(DESIGNS).forEach(function(key){
    var qty = poForm.querySelector('[data-shirt-qty="' + key + '"]');
    var size = poForm.querySelector('[data-shirt-size="' + key + '"]');
    for(var n = 0; n <= 10; n++){ qty.add(new Option(n === 0 ? 'None' : String(n), String(n))); }
    size.add(new Option('Size', ''));
    SHIRT_SIZES.forEach(function(s){ size.add(new Option(s, s)); });
    shirtRows[key] = { qty: qty, size: size };
  });

  function selectedFormat(){
    var f = poForm.querySelector('input[name="format"]:checked');
    return f ? f.value : '';
  }
  function designCount(key){ return parseInt(shirtRows[key].qty.value, 10) || 0; }
  function shirtCount(){
    return Object.keys(shirtRows).reduce(function(sum, k){ return sum + designCount(k); }, 0);
  }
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
    var parts = [];
    if(bookQty) parts.push(bookQty + ' book' + (bookQty > 1 ? 's' : '') + ' × ' + peso(bookUnit));
    Object.keys(shirtRows).forEach(function(k){
      var n = designCount(k);
      if(n) parts.push(n + ' ' + DESIGNS[k].name + ' × ' + peso(SHIRT_PRICE));
    });
    return { total: bookUnit * bookQty + SHIRT_PRICE * shirtCount(), summary: parts.join(' + ') };
  }
  function updateTotal(){
    var t = orderTotal();
    document.getElementById('poTotal').textContent = peso(t.total);
    document.getElementById('poTotalBreakdown').textContent = (t.summary ? t.summary + ' · ' : '') + 'Pay later, nothing charged today';
    document.getElementById('poShipNote').hidden = !needsShipping();
  }
  poQty.addEventListener('change', updateTotal);
  Object.keys(shirtRows).forEach(function(key){
    var row = shirtRows[key];
    row.qty.addEventListener('change', function(){
      var on = designCount(key) > 0;
      row.size.disabled = !on;
      row.size.required = on;
      if(!on){ row.size.value = ''; setErr(row.size.id, ''); }
      Object.keys(shirtRows).forEach(function(k){ setErr(shirtRows[k].qty.id, ''); });
      refreshShipping();
      updateTotal();
    });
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

  // Merch studio: pick a design, flip front / back, enlarge
  var studio = document.getElementById('merchStudio');
  var studioImgs = studio.querySelectorAll('.studio-img');
  var studioState = { design: 'cosmic', view: 'back' };
  var addShirtBtn = document.getElementById('addShirtBtn');

  function renderStudio(){
    var d = DESIGNS[studioState.design];
    studioImgs.forEach(function(img){
      var on = img.getAttribute('data-design') === studioState.design && img.getAttribute('data-view') === studioState.view;
      img.classList.toggle('is-active', on);
      if(on) img.removeAttribute('loading');
    });
    studio.querySelectorAll('[data-view-btn]').forEach(function(b){
      b.setAttribute('aria-pressed', b.getAttribute('data-view-btn') === studioState.view ? 'true' : 'false');
    });
    studio.querySelectorAll('[data-thumb]').forEach(function(t){
      var cur = t.getAttribute('data-thumb') === studioState.design + ':' + studioState.view;
      if(cur) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current');
    });
    studio.querySelectorAll('[data-design-btn]').forEach(function(c){
      c.setAttribute('aria-checked', c.getAttribute('data-design-btn') === studioState.design ? 'true' : 'false');
    });
    document.getElementById('studioTag').textContent = d.name + ' · ' + (studioState.view === 'front' ? 'Front' : 'Back');
    document.getElementById('studioName').textContent = d.name;
    document.getElementById('studioDesc').textContent = d.desc;
    var specs = document.getElementById('studioSpecs');
    specs.innerHTML = '';
    d.specs.forEach(function(s){ var li = document.createElement('li'); li.textContent = s; specs.appendChild(li); });
    addShirtBtn.textContent = 'Reserve ' + d.name + ' · ' + peso(SHIRT_PRICE);
  }
  studio.querySelectorAll('[data-view-btn]').forEach(function(b){
    b.addEventListener('click', function(){ studioState.view = b.getAttribute('data-view-btn'); renderStudio(); });
  });
  studio.querySelectorAll('[data-design-btn]').forEach(function(c){
    c.addEventListener('click', function(){ studioState.design = c.getAttribute('data-design-btn'); renderStudio(); });
    c.addEventListener('keydown', function(e){
      // Arrow keys move between the design options, like a radio group
      if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].indexOf(e.key) === -1) return;
      e.preventDefault();
      var keys = Object.keys(DESIGNS);
      var step = (e.key === 'ArrowLeft' || e.key === 'ArrowUp') ? keys.length - 1 : 1;
      var next = keys[(keys.indexOf(studioState.design) + step) % keys.length];
      studioState.design = next;
      renderStudio();
      studio.querySelector('[data-design-btn="' + next + '"]').focus();
    });
  });
  studio.querySelectorAll('[data-thumb]').forEach(function(t){
    t.addEventListener('click', function(){
      var parts = t.getAttribute('data-thumb').split(':');
      studioState.design = parts[0]; studioState.view = parts[1];
      renderStudio();
    });
  });

  var lightbox = document.getElementById('merchLightbox');
  var lightboxImg = document.getElementById('lightboxImg');
  document.getElementById('studioZoom').addEventListener('click', function(){
    var active = studio.querySelector('.studio-img.is-active');
    lightboxImg.src = active.src;
    lightboxImg.alt = active.alt;
    if(typeof lightbox.showModal === 'function') lightbox.showModal();
    else window.open(active.src, '_blank');
  });
  document.getElementById('lightboxClose').addEventListener('click', function(){ lightbox.close(); });
  lightbox.addEventListener('click', function(e){ if(e.target === lightbox) lightbox.close(); });

  // "Reserve <design>" adds one of the selected design to the form
  addShirtBtn.addEventListener('click', function(){
    var row = shirtRows[studioState.design];
    if(designCount(studioState.design) === 0){
      row.qty.value = '1';
      row.qty.dispatchEvent(new Event('change'));
    }
    setTimeout(function(){ row.size.focus({ preventScroll: true }); }, 700);
  });
  renderStudio();

  // Size guide: switch between inches and centimeters
  var sizeCells = studio.querySelectorAll('.size-table td[data-in]');
  studio.querySelectorAll('[data-unit]').forEach(function(btn){
    btn.addEventListener('click', function(){
      var cm = btn.getAttribute('data-unit') === 'cm';
      studio.querySelectorAll('[data-unit]').forEach(function(b){ b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
      sizeCells.forEach(function(td){
        var inches = parseFloat(td.getAttribute('data-in'));
        td.textContent = cm ? (inches * 2.54).toFixed(1) : inches + '"';
      });
      document.getElementById('sizeUnitNote').textContent = 'Measurements in ' + (cm ? 'centimeters' : 'inches');
    });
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
      check('poCosmicQty', shirtCount() > 0, 'You chose "No book", so please add at least one shirt.');
    }
    Object.keys(shirtRows).forEach(function(k){
      if(designCount(k) > 0){
        check(shirtRows[k].size.id, !!shirtRows[k].size.value, 'Please choose a size.');
      }
    });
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
