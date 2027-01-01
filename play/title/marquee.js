/* The front of the cinema. HD by default; the pixel painting when the lobby's 1992 switch is on.
   The switch is thrown inside, at the arcade cabinet, so the front changes the next time the visitor
   sees it: one clip plays (to-hd.mp4, or to-pixel.mp4, the same clip backwards) and the new front stays.
   Kept for this visit only (sessionStorage), so every new visit opens in HD: nc-1992 = the switch is on; nc-front = the front hasn't caught up with it yet.
   <html class="r1992"> means the pixel front is showing. A line in each page's head sets it before
   anything is drawn. Marquee.mount(art) runs it. No libraries.
   A lettered sign: put data-sign="name" on the art and use hd-name.webp and hd-name-loop.mp4. The clips
   end on the blank sign, and the lettering fades in from there. */
(function(){
  'use strict';
  var ROOT='/play/title/', root=document.documentElement, FADE=420;
  var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function get(k){ try{ return sessionStorage.getItem(k)==='1'; }catch(e){ return false; } }
  function caughtUp(){ try{ sessionStorage.removeItem('nc-front'); }catch(e){} }
  function pixelNow(){ return root.classList.contains('r1992'); }
  function el(tag,cls){ var n=document.createElement(tag); n.className=cls; n.setAttribute('aria-hidden','true'); return n; }
  function clip(src,cls){ var v=el('video',cls); v.muted=true; v.playsInline=true; v.setAttribute('muted',''); v.setAttribute('playsinline',''); v.preload='auto'; v.tabIndex=-1; v.src=ROOT+src; return v; }

  /* A few stars in the HD sky catch the light now and then. Found in the picture, never invented. */
  function sparkle(still, art){
    var W=1920,H=440,c=document.createElement('canvas'); c.width=W; c.height=H;
    var x=c.getContext('2d'); x.drawImage(still,0,0); var p; try{ p=x.getImageData(0,0,W,H).data; }catch(e){ return null; }
    function lum(a,b){ var k=(b*W+a)*4; return p[k]+p[k+1]+p[k+2]; }
    var stars=[];
    for(var sy=10;sy<H-20;sy++) for(var sx=10;sx<W-20;sx++){
      var L=lum(sx,sy); if(L<300) continue;
      if((lum(sx-8,sy)+lum(sx+8,sy)+lum(sx,sy-8)+lum(sx,sy+8))/4>170) continue;
      var k=(sy*W+sx)*4; if(p[k]>p[k+2]+12) continue;                                   // gold and palm green aren't stars
      var warm=false; for(var wy=Math.max(0,sy-20);wy<=sy+20&&!warm;wy+=2) for(var wx=Math.max(0,sx-20);wx<=Math.min(W-1,sx+20);wx+=2){ var m=(wy*W+wx)*4; if(p[m]>50&&p[m]>p[m+2]+14){ warm=true; break; } }
      if(warm || stars.some(function(s){ return Math.abs(s.x-sx)<14&&Math.abs(s.y-sy)<14; })) continue;
      stars.push({x:sx,y:sy,ph:Math.random()*6.3,sp:.45+Math.random()*.7,r:L>560?15:9});
    }
    var cv=el('canvas','sky'); cv.width=W; cv.height=H; art.appendChild(cv); var g=cv.getContext('2d');
    return { n:stars.length, draw:function(t){ g.clearRect(0,0,W,H); stars.forEach(function(s){
      var v=Math.sin(t*s.sp+s.ph); if(v<.72) return; var a=(v-.72)/.28;
      var gr=g.createRadialGradient(s.x,s.y,0,s.x,s.y,s.r); gr.addColorStop(0,'rgba(255,255,255,'+(.95*a)+')'); gr.addColorStop(.25,'rgba(215,228,255,'+(.4*a)+')'); gr.addColorStop(1,'rgba(200,215,255,0)');
      g.fillStyle=gr; g.fillRect(s.x-s.r,s.y-s.r,s.r*2,s.r*2);
      g.fillStyle='rgba(240,245,255,'+(.55*a)+')'; g.fillRect(s.x-s.r*1.3*a,s.y-.5,s.r*2.6*a,1); g.fillRect(s.x-.5,s.y-s.r*1.3*a,1,s.r*2.6*a); }); } };
  }

  /* The centre doors. hd-doors.webp: 24 frames of them swinging open, cut out with soft edges, so only
     the doorway changes. Hovering opens them part way; going in opens them all the way. */
  var api={hover:function(){}, enter:function(){ return false; }, shut:function(){}};
  function doorway(art){
    var W=280,H=320,N=24,HALF=12, cv=el('canvas','doorway'), g=cv.getContext('2d'), img=new Image(), ok=false, at=0, to=0, rate=26, on=false, then=null, last=0;
    cv.width=W; cv.height=H; art.insertBefore(cv,art.querySelector('.enter'));
    function paint(){ g.clearRect(0,0,W,H); if(at<=0) return; var f=Math.min(N,at), i=Math.floor(f), r=f-i;
      function cell(n,a){ n=Math.max(1,Math.min(N,n))-1; g.globalAlpha=a; g.drawImage(img,(n%6)*W,Math.floor(n/6)*H,W,H,0,0,W,H); }
      if(f<1) cell(1,f); else { cell(i,1); if(r>.02) cell(i+1,r); } g.globalAlpha=1; }
    function run(now){ var dt=Math.min(.05,(now-last)/1000); last=now; at=at<to?Math.min(to,at+rate*dt):Math.max(to,at-rate*dt); paint();
      if(at!==to) requestAnimationFrame(run); else { on=false; if(then){ var go=then; then=null; setTimeout(go,90); } } }
    function go(target,speed){ to=target; rate=speed; if(!ok||on||at===to) return; on=true; last=performance.now(); requestAnimationFrame(run); }
    img.onload=function(){ ok=true; if(to!==at) go(to,rate); };
    function load(){ if(!img.src) img.src=ROOT+'hd-doors.webp?v=1'; }
    if(document.readyState==='complete') load(); else addEventListener('load',load);
    api.hover=function(h){ if(then||pixelNow()) return; load(); go(h?HALF:0,26); };
    api.enter=function(f){ if(!ok||pixelNow()) return false; if(!then){ then=f; go(N,34); } return true; };
    api.shut=function(){ then=null; to=at=0; paint(); };
  }

  function mount(art){
    if(!art) return;
    var still=art.querySelector('.hd'), loop=null, px=null, flip=null, seen=true, sky=null, busy=false;

    function needLoop(){ if(loop||reduce) return; loop=clip('hd'+(art.dataset.sign?'-'+art.dataset.sign:'')+'-loop.mp4?v=1','loop'); loop.loop=true;
      loop.addEventListener('playing',function(){ loop.classList.add('on'); }); still.after(loop); }
    /* The pixel painting shows more street than the HD picture. wide: 1 = the whole painting, 0 = lined up with HD. */
    var wide=pixelNow()?1:0, gate=art.querySelector('.enter'), box=art.parentNode;
    function frame(){
      if(!px) return; var A=art.offsetHeight, top=art.getBoundingClientRect().top-box.getBoundingClientRect().top-box.clientTop;
      var k=1+(Math.max(box.clientHeight/A,.8)-1)*wide, dy=-top*wide;   // .8: never narrower than the frame
      px.style.transform=wide?'translateY('+dy+'px) scale('+k+')':'none';
      if(gate){ if(!wide) gate.style.cssText=''; else { gate.style.left=(50+(44.6-50)*k)+'%'; gate.style.width=(10.8*k)+'%'; gate.style.top=(71.5*k+dy/A*100)+'%'; gate.style.height=(20.6*k)+'%'; } }
    }
    function step(to,then){ var from=wide, t0=performance.now(); if(reduce||from===to){ wide=to; frame(); if(then) then(); return; }
      (function f(now){ var t=Math.min(1,Math.max(0,(now-t0)/600)); wide=from+(to-from)*(t<.5?2*t*t:1-2*(1-t)*(1-t)); frame(); if(t<1) requestAnimationFrame(f); else if(then) then(); })(t0); }
    if('ResizeObserver' in window) new ResizeObserver(frame).observe(box); else addEventListener('resize',frame);

    function needPixel(){ if(px) return px.ready;
      px=document.createElement('span'); px.className='px'; var i=new Image(); i.width=1920; i.height=864; i.alt='';
      px.appendChild(i); art.insertBefore(px,art.querySelector('.enter'));
      px.ready=new Promise(function(ok){ i.onload=i.onerror=ok; });
      i.src=ROOT+(matchMedia('(max-width:700px) and (orientation:portrait)').matches?'base-phone.webp?v=1':'base.webp?v=1');
      if(window.TitleLife) TitleLife.attach(i);
      frame();
      return px.ready; }
    function play(){ if(loop){ if(seen && !pixelNow()){ var p=loop.play(); if(p&&p.catch) p.catch(function(){}); } else loop.pause(); } }
    function show(pixel){ root.classList.toggle('r1992',pixel); if(!pixel) needLoop(); play(); }

    /* The front catches up with the switch. */
    function change(){
      var to=get('nc-1992'); if(busy) return;
      if(to===pixelNow()){ caughtUp(); return; }
      if(reduce){ caughtUp(); (to?needPixel():Promise.resolve()).then(function(){ show(to); wide=to?1:0; frame(); }); return; }
      busy=true; api.shut(); if(to) needPixel(); else needLoop();
      flip=clip((to?'to-pixel.mp4':'to-hd.mp4')+'?v=1','flip'); art.insertBefore(flip,art.querySelector('.enter'));
      var done=false, started=false;
      function land(){ if(done) return; done=true; caughtUp(); var f=flip; flip=null;
        (to?px.ready:Promise.resolve()).then(function(){ root.classList.add('cut'); show(to); frame(); void art.offsetWidth; root.classList.remove('cut');   // the new front waits underneath
          f.classList.remove('on'); setTimeout(function(){ f.remove(); if(to) step(1,function(){ busy=false; }); else busy=false; },FADE+80); }); }
      flip.addEventListener('playing',function(){ started=true; flip.classList.add('on'); });
      flip.addEventListener('ended',land); flip.addEventListener('error',land);
      setTimeout(function(){ if(!started) land(); },6000); setTimeout(land,16000);
      function roll(){ var p=flip.play(); if(p&&p.catch) p.catch(land); }
      if(to){ wide=0; roll(); } else step(0,roll);
    }

    if(!reduce && art.querySelector('.enter')) doorway(art);
    if(pixelNow()) needPixel(); else needLoop();
    function twinkle(){ if(reduce) return; sky=sparkle(still,art); if(!sky) return; var last=0;
      (function f(now){ if(seen && !pixelNow() && now-last>50){ last=now; sky.draw(now/1000); } requestAnimationFrame(f); })(0); }
    if(still.complete&&still.naturalWidth) twinkle(); else still.addEventListener('load',twinkle,{once:true});

    function look(){ if(pixelNow()) needPixel(); if(seen && get('nc-front')) setTimeout(change,500); else if(seen && !busy && get('nc-1992')!==pixelNow()) change(); }
    if('IntersectionObserver' in window) new IntersectionObserver(function(es){ seen=es[es.length-1].intersectionRatio>=.4; play(); look(); },{threshold:[0,.4,.8]}).observe(art.parentNode);
    else look();
    addEventListener('pageshow',function(e){ if(e.persisted){ api.shut(); play(); look(); } });
    document.addEventListener('visibilitychange',function(){ if(!document.hidden) play(); });
  }
  window.Marquee={mount:mount, pixel:pixelNow, hover:function(on){ api.hover(on); }, enter:function(go){ return api.enter(go); }};
})();
