(function(){
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var nav = document.getElementById('nav');
  function navState(){ if(!nav) return; if(window.scrollY > 30){ nav.classList.add('solid'); } else { nav.classList.remove('solid'); } }
  window.addEventListener('scroll', navState, {passive:true}); navState();

  var els = document.querySelectorAll('.reveal');
  if(!('IntersectionObserver' in window) || reduced){
    for(var i=0;i<els.length;i++){ els[i].classList.add('visible'); }
  } else {
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(en){ if(en.isIntersecting){ en.target.classList.add('visible'); io.unobserve(en.target); } });
    },{threshold:.12});
    for(var j=0;j<els.length;j++){ io.observe(els[j]); }
  }

  var fill = document.getElementById('railfill');
  var jr = document.querySelector('.journey');
  function railUpdate(){
    if(!fill || !jr) return;
    var r = jr.getBoundingClientRect(), vh = window.innerHeight;
    var p = (vh*.78 - r.top) / (r.height || 1);
    p = Math.max(0, Math.min(1, p));
    fill.style.height = (p*100) + '%';
  }
  if(reduced){ if(fill){ fill.style.height = '100%'; } }
  else { window.addEventListener('scroll', railUpdate, {passive:true}); window.addEventListener('resize', railUpdate); railUpdate(); }

  function rails(canvas, density, pulseMax){
    var ctx = canvas.getContext('2d');
    var W, H, dpr, nodes = [], edges = [], pulses = [], running = true, inview = true;
    function size(){
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      build();
    }
    function build(){
      nodes = []; edges = []; pulses = [];
      var count = Math.max(18, Math.min(54, Math.floor(W * H / density)));
      for(var i = 0; i < count; i++){
        nodes.push({ x: Math.random()*W, y: Math.random()*H, vx: (Math.random()-.5)*.12, vy: (Math.random()-.5)*.12, r: Math.random()*1.5 + .8 });
      }
      for(var a = 0; a < nodes.length; a++){
        var d = [];
        for(var b = 0; b < nodes.length; b++){
          if(a === b) continue;
          var dx = nodes[a].x - nodes[b].x, dy = nodes[a].y - nodes[b].y;
          d.push({ b: b, dist: dx*dx + dy*dy });
        }
        d.sort(function(p, q){ return p.dist - q.dist; });
        for(var k = 0; k < 2; k++){ if(d[k]){ edges.push([a, d[k].b]); } }
      }
    }
    function spawn(){
      if(pulses.length >= pulseMax || edges.length === 0) return;
      var e = edges[Math.floor(Math.random()*edges.length)];
      pulses.push({ a: e[0], b: e[1], t: 0, sp: .004 + Math.random()*.008, col: Math.random() < .75 ? '123,180,232' : '200,154,94' });
    }
    function frame(){
      if(!running) return;
      if(inview){
        ctx.clearRect(0, 0, W, H);
        ctx.lineWidth = 1;
        for(var i = 0; i < edges.length; i++){
          var p = nodes[edges[i][0]], q = nodes[edges[i][1]];
          ctx.strokeStyle = 'rgba(125,150,185,.10)';
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
        }
        for(var j2 = 0; j2 < nodes.length; j2++){
          var n = nodes[j2];
          n.x += n.vx; n.y += n.vy;
          if(n.x < 0 || n.x > W){ n.vx *= -1; }
          if(n.y < 0 || n.y > H){ n.vy *= -1; }
          ctx.fillStyle = 'rgba(159,180,207,.5)';
          ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, 6.2832); ctx.fill();
        }
        if(Math.random() < .25){ spawn(); }
        for(var m = pulses.length - 1; m >= 0; m--){
          var pl = pulses[m];
          pl.t += pl.sp;
          if(pl.t >= 1){ pulses.splice(m, 1); continue; }
          var pa = nodes[pl.a], pb = nodes[pl.b];
          var x = pa.x + (pb.x - pa.x)*pl.t, y = pa.y + (pb.y - pa.y)*pl.t;
          var g = ctx.createRadialGradient(x, y, 0, x, y, 9);
          g.addColorStop(0, 'rgba(' + pl.col + ',.95)');
          g.addColorStop(1, 'rgba(' + pl.col + ',0)');
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(x, y, 9, 0, 6.2832); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,.95)';
          ctx.beginPath(); ctx.arc(x, y, 1.7, 0, 6.2832); ctx.fill();
        }
      }
      requestAnimationFrame(frame);
    }
    function staticDraw(){
      ctx.clearRect(0, 0, W, H);
      for(var i = 0; i < edges.length; i++){
        var p = nodes[edges[i][0]], q = nodes[edges[i][1]];
        ctx.strokeStyle = 'rgba(125,150,185,.12)';
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
      }
      for(var j3 = 0; j3 < nodes.length; j3++){
        ctx.fillStyle = 'rgba(159,180,207,.5)';
        ctx.beginPath(); ctx.arc(nodes[j3].x, nodes[j3].y, nodes[j3].r, 0, 6.2832); ctx.fill();
      }
    }
    size();
    window.addEventListener('resize', size);
    if(reduced){ staticDraw(); return; }
    if('IntersectionObserver' in window){
      var vio = new IntersectionObserver(function(en){ inview = en[0].isIntersecting; },{threshold:0});
      vio.observe(canvas);
    }
    document.addEventListener('visibilitychange', function(){ running = !document.hidden; if(running){ requestAnimationFrame(frame); } });
    requestAnimationFrame(frame);
  }
  var canvases = document.querySelectorAll('canvas[data-rails]');
  for(var c = 0; c < canvases.length; c++){
    rails(canvases[c], parseInt(canvases[c].getAttribute('data-density') || '16000', 10), parseInt(canvases[c].getAttribute('data-pulses') || '12', 10));
  }
})();
