/* The title screen, gently alive. The painting (base.webp, 1920x864) stays as it is; a canvas laid
   over it draws the few things that move: the stars dim now and then, and the centre doors open
   for the visitor: hovering over them opens them, clicking opens them and goes in.
   Art: doors.webp (half open, open). No libraries.
   TitleLife.attach(img) runs it; TitleLife.hover(on) and TitleLife.enter(go) drive the doors. */
(function(){
  'use strict';
  var W=1920, H=864, ROOT=(document.currentScript&&document.currentScript.src||'/play/title/life.js').replace(/life\.js.*$/,'');
  var DOOR={x:850,y:560,w:225,h:292};                                         // the centre doors
  var api={hover:function(){}, enter:function(){ return false; }};

  function load(src){ return new Promise(function(res,rej){ var i=new Image(); i.onload=function(){res(i)}; i.onerror=rej; i.src=ROOT+src; }); }

  function scene(base, doors){
    var bc=document.createElement('canvas'); bc.width=W; bc.height=H; var bx=bc.getContext('2d'); bx.drawImage(base,0,0,W,H);
    var pix; try{ pix=bx.getImageData(0,0,W,420).data; }catch(e){ return null; }

    /* stars: small bright points with dark sky around them; each dims for part of its cycle and flares into a small pixel sparkle at the top of it */
    var stars=[];
    function lum(x,y){ var k=(y*W+x)*4; return pix[k]+pix[k+1]+pix[k+2]; }
    for(var sy=8;sy<412 && stars.length<46;sy++) for(var sx=8;sx<W-8;sx++){
      var L=lum(sx,sy); if(L<560) continue;
      var k=(sy*W+sx)*4; if(pix[k+2]<170) continue;
      var ring=(lum(sx-7,sy)+lum(sx+7,sy)+lum(sx,sy-7)+lum(sx,sy+7))/4; if(ring>260) continue;
      var peak=true; for(var dy=-3;dy<=3&&peak;dy++) for(var dx=-3;dx<=3;dx++) if(lum(sx+dx,sy+dy)>L){ peak=false; break; }
      if(!peak || stars.some(function(s){ return Math.abs(s.x-sx)<12&&Math.abs(s.y-sy)<12; })) continue;
      // open sky only: skip points with the building's gold or a palm's olive within 18 px (rim lights, not stars)
      var warm=0; for(var wy=Math.max(0,sy-18);wy<=sy+18&&warm<2;wy++) for(var wx=sx-18;wx<=sx+18;wx++){ var m=(wy*W+wx)*4; if(pix[m]>80 && pix[m]+pix[m+1]>2*pix[m+2] && ++warm>=2) break; }
      if(warm>=2) continue;
      var q=(sy*W+sx-7)*4; stars.push({x:sx,y:sy,sky:'rgb('+pix[q]+','+pix[q+1]+','+pix[q+2]+')',ph:Math.random()*6.3,sp:.5+Math.random()*.9,big:L>690});
    }

    /* the doors: 0 closed, 1 half open, 2 open; they move a step at a time */
    var door={f:0,to:0,acc:0}, visitor=0;            // visitor: 1 hovering, 2 going in
    function want(){ return visitor===2?2:(doorBusy?door.to:(visitor===1?1:0)); }
    api.hover=function(on){ if(visitor<2){ visitor=on?1:0; if(!doorBusy) door.to=want(); } };
    api.enter=function(go){ visitor=2; door.to=2; var t0=Date.now();
      (function wait(){ if(door.f===2 || Date.now()-t0>600) setTimeout(go,180); else setTimeout(wait,40); })(); return true; };

    var doorBusy=false;

    var last=0;
    return { draw:function(ctx,t){
      var dt=Math.min(.1,Math.max(0,t-last)); last=t;
      ctx.drawImage(bc,0,0);
      // stars
      stars.forEach(function(s){ var v=.5+.5*Math.sin(t*s.sp+s.ph);
        if(v<.3){ ctx.globalAlpha=(.3-v)*2.6; ctx.fillStyle=s.sky; ctx.fillRect(s.x-3,s.y-3,7,7); ctx.globalAlpha=1; }   // dim
        else if(v>.9){ var a=(v-.9)*10, r=s.big?7:5;                                                              // flare: a pixel sparkle
          ctx.globalAlpha=a; ctx.fillStyle='#fff6d8';
          ctx.fillRect(s.x-1,s.y-1,3,3); ctx.fillRect(s.x-r,s.y,2*r+1,1); ctx.fillRect(s.x,s.y-r,1,2*r+1);
          ctx.globalAlpha=a*.55; ctx.fillRect(s.x-2,s.y-2,5,5); ctx.globalAlpha=1; } });
      // doors
      door.acc+=dt; if(door.f!==door.to && door.acc>.13){ door.acc=0; door.f+=door.f<door.to?1:-1; }
      if(door.f>0) ctx.drawImage(doors,0,(door.f-1)*DOOR.h,DOOR.w,DOOR.h,DOOR.x,DOOR.y,DOOR.w,DOOR.h);
    } };
  }

  function attach(img){
    if(!img || !window.Promise || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    function go(){
      load('doors.webp?v=3').then(function(d){
        var life=scene(img, d); if(!life) return;
        var cv=document.createElement('canvas'); cv.setAttribute('aria-hidden','true');
        cv.style.cssText='position:absolute;pointer-events:none';
        var at=img.parentNode.tagName==='PICTURE'?img.parentNode:img; at.parentNode.insertBefore(cv, at.nextSibling);
        function place(){ cv.style.left=(img.offsetLeft+img.clientLeft)+'px'; cv.style.top=(img.offsetTop+img.clientTop)+'px';
          cv.style.width=img.clientWidth+'px'; cv.style.height=img.clientHeight+'px';
          var n=img.clientWidth*(window.devicePixelRatio||1)>W*1.1?2:1;      // enlarge by a whole number with hard edges, so the pixels stay crisp
          if(cv.width!==W*n){ cv.width=W*n; cv.height=H*n; ctx.setTransform(n,0,0,n,0,0); ctx.imageSmoothingEnabled=false; } }
        var ctx=cv.getContext('2d'); place(); addEventListener('resize',place);
        var on=true, t0=performance.now(), lastDraw=0;
        if('IntersectionObserver' in window) new IntersectionObserver(function(es){ var was=on; on=es[0].isIntersecting; if(on&&!was) requestAnimationFrame(loop); }).observe(img);
        function loop(now){ if(!on) return; if(now-lastDraw>40){ lastDraw=now; life.draw(ctx,(now-t0)/1000); } requestAnimationFrame(loop); }
        requestAnimationFrame(loop);
      }).catch(function(){});
    }
    if(img.complete && img.naturalWidth) go(); else img.addEventListener('load',go,{once:true});
  }
  window.TitleLife={attach:attach, hover:function(on){ api.hover(on); }, enter:function(go){ return api.enter(go); }};
})();
