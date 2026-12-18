/* Site-wide behaviour: navigation, newsletter, scroll reveal, ambient effects */
(function(){
  "use strict";

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Footer year
  document.getElementById('year').textContent = new Date().getFullYear();

  // Mobile nav toggle
  var toggle = document.getElementById('navToggle');
  var links = document.getElementById('navLinks');
  toggle.addEventListener('click', function(){
    var open = links.classList.toggle('open');
    toggle.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  links.querySelectorAll('a').forEach(function(a){
    a.addEventListener('click', function(){
      links.classList.remove('open');
      toggle.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    });
  });

  // Nav turns into a glass pill once you scroll
  var nav = document.getElementById('siteNav');
  function onScroll(){ nav.classList.toggle('scrolled', window.scrollY > 40); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Newsletter form (placeholder submit handler)
  var form = document.getElementById('newsletterForm');
  var response = document.getElementById('formResponse');
  if(form) form.addEventListener('submit', function(e){
    e.preventDefault();
    var email = document.getElementById('newsletterEmail').value.trim();
    if(email){
      response.textContent = "Thank you, you're on the list. ✦";
      form.reset();
    }
  });

  // Scroll reveal
  if('IntersectionObserver' in window && !reduceMotion){
    var targets = document.querySelectorAll(
      '.section-head, .intro-copy, .placeholder-art, .book-copy, .app-grid > div:first-child > *, .article-row, .author-copy, .community-inner, .newsletter-card, .preorder-aside, .preorder-card, .studio-stage, .studio-panel'
    );
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(entry){
        if(entry.isIntersecting){
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    targets.forEach(function(el, i){
      el.classList.add('reveal');
      if(el.parentElement && el.parentElement.children.length > 1){
        var idx = Array.prototype.indexOf.call(el.parentElement.children, el);
        el.style.transitionDelay = Math.min(idx * 70, 420) + 'ms';
      }
      io.observe(el);
    });
  }

  // Constellation draws itself in when the community section comes into view
  var constellation = document.getElementById('constellation');
  if(!constellation){
    // not on this page
  } else if(reduceMotion){
    constellation.querySelectorAll('.pulse').forEach(function(p){ p.remove(); });
    constellation.classList.add('lit');
  } else if('IntersectionObserver' in window){
    var cio = new IntersectionObserver(function(entries){
      if(entries[0].isIntersecting){ constellation.classList.add('lit'); cio.disconnect(); }
    }, { threshold: 0.3 });
    cio.observe(constellation);
  } else {
    constellation.classList.add('lit');
  }

  // Cursor aura — soft light that trails the pointer (fine pointers only)
  var aura = document.getElementById('cursorAura');
  var mouse = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  var auraPos = { x: mouse.x, y: mouse.y };
  var finePointer = window.matchMedia('(pointer: fine)').matches;
  if(finePointer && !reduceMotion){
    window.addEventListener('pointermove', function(e){
      mouse.x = e.clientX; mouse.y = e.clientY;
      aura.classList.add('on');
    }, { passive: true });
    document.addEventListener('pointerleave', function(){ aura.classList.remove('on'); });
  }

  // Ambient star field — depth layers, scroll/pointer parallax, shooting stars
  var canvas = document.getElementById('stars');
  var ctx = canvas.getContext('2d');
  var stars = [];
  var meteors = [];
  var W, H, DPR;
  var nextMeteor = 3000;
  var palette = ['242,241,247', '236,212,155', '167,139,250', '126,231,225'];

  function resize(){
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W * DPR;
    canvas.height = H * DPR;
    ctx.setTransform(DPR,0,0,DPR,0,0);
    seed();
  }

  function seed(){
    var count = Math.round((W * H) / 5200);
    stars = [];
    for(var i=0;i<count;i++){
      var z = Math.random();
      var tint = Math.random() < 0.82 ? palette[0] : palette[1 + Math.floor(Math.random() * 3)];
      stars.push({
        x: Math.random() * W,
        y: Math.random() * H,
        z: z,
        r: 0.25 + z * 1.35,
        base: 0.2 + z * 0.55,
        speed: Math.random() * 0.0018 + 0.0004,
        phase: Math.random() * Math.PI * 2,
        tint: tint
      });
    }
  }

  function spawnMeteor(){
    var fromLeft = Math.random() < 0.5;
    meteors.push({
      x: fromLeft ? Math.random() * W * 0.5 : W * 0.5 + Math.random() * W * 0.5,
      y: Math.random() * H * 0.4,
      vx: (fromLeft ? 1 : -1) * (5 + Math.random() * 4),
      vy: 2.2 + Math.random() * 2,
      life: 0,
      max: 60 + Math.random() * 40
    });
  }

  var last = 0;
  function draw(t){
    var dt = Math.min(t - last, 50); last = t;
    ctx.clearRect(0,0,W,H);

    var sy = window.scrollY || 0;
    var px = (mouse.x - W/2) / W;
    var py = (mouse.y - H/2) / H;

    for(var i=0;i<stars.length;i++){
      var s = stars[i];
      var depth = 0.15 + s.z;
      var x = s.x - px * 24 * depth;
      var y = ((s.y - sy * 0.12 * depth - py * 24 * depth) % H + H) % H;
      var tw = reduceMotion ? s.base : s.base + Math.sin(t * s.speed + s.phase) * 0.3;
      var a = Math.max(0, Math.min(1, tw));
      ctx.beginPath();
      ctx.fillStyle = 'rgba(' + s.tint + ',' + a + ')';
      ctx.arc(x, y, s.r, 0, Math.PI*2);
      ctx.fill();
      if(s.r > 1.3){
        ctx.beginPath();
        ctx.fillStyle = 'rgba(' + s.tint + ',' + (a * 0.12) + ')';
        ctx.arc(x, y, s.r * 4, 0, Math.PI*2);
        ctx.fill();
      }
    }

    if(!reduceMotion){
      nextMeteor -= dt;
      if(nextMeteor <= 0){ spawnMeteor(); nextMeteor = 5000 + Math.random() * 7000; }
      for(var m = meteors.length - 1; m >= 0; m--){
        var mt = meteors[m];
        mt.life++;
        mt.x += mt.vx; mt.y += mt.vy;
        var fade = 1 - mt.life / mt.max;
        var tx = mt.x - mt.vx * 14, ty = mt.y - mt.vy * 14;
        var g = ctx.createLinearGradient(mt.x, mt.y, tx, ty);
        g.addColorStop(0, 'rgba(255,248,230,' + (0.9 * fade) + ')');
        g.addColorStop(0.3, 'rgba(167,139,250,' + (0.35 * fade) + ')');
        g.addColorStop(1, 'rgba(167,139,250,0)');
        ctx.strokeStyle = g;
        ctx.lineWidth = 1.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(mt.x, mt.y);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        if(mt.life >= mt.max){ meteors.splice(m, 1); }
      }

      if(finePointer){
        auraPos.x += (mouse.x - auraPos.x) * 0.08;
        auraPos.y += (mouse.y - auraPos.y) * 0.08;
        aura.style.transform = 'translate3d(' + auraPos.x + 'px,' + auraPos.y + 'px,0)';
      }
      requestAnimationFrame(draw);
    }
  }

  window.addEventListener('resize', resize);
  resize();
  if(reduceMotion){ draw(0); } else { requestAnimationFrame(draw); }

})();
