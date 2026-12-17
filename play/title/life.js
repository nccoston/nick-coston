/* The title screen, alive. The painting (base.webp, 1920x864) stays as it is; a canvas laid over it
   draws the things that move: the palm crowns bend in the breeze, stars twinkle, the centre doors
   open and close, and people walk past, go in and come out.
   Art: base.webp, doors.webp (half open, open), people.webp (4 people x 10 frames:
   six side-walk frames facing right, two from behind, two from the front).
   No libraries. TitleLife.attach(img) lays the canvas over the title <img> and runs it. */
(function(){
  'use strict';
  var W=1920, H=864, ROOT=(document.currentScript&&document.currentScript.src||'/play/title/life.js').replace(/life\.js.*$/,'');
  var DOOR={x:850,y:560,w:225,h:292}, DX=957, IN={x:900,y:560,w:116,h:226};     // the centre doors and the doorway behind them
  var PCW=86, PCH=142, PH=140;                                                // people sheet cell
  var PEOPLE=false;   // passers-by off until their walk cycles are redrawn
  var FEET=815, STRIDE=19, SPEED=105;                                          // pavement line, px per frame, px per second
  var PALMS=[{x0:0,x1:430,y0:0,y1:270,ax:185,ay:150,tw:22,ph:0},{x0:1520,x1:1920,y0:0,y1:245,ax:1705,ay:150,tw:22,ph:1.7}];
  var TAXI=[[1660,681],[1722,681],[1722,697],[1795,699],[1822,735],[1920,745],[1920,852],[1428,852],[1420,812],[1422,778],[1437,752],[1570,735],[1645,699],[1660,697]];
  var TRUNK=[[136,380],[171,380],[163,600],[169,780],[181,832],[104,832],[116,780],[126,600]];

  function load(src){ return new Promise(function(res,rej){ var i=new Image(); i.onload=function(){res(i)}; i.onerror=rej; i.src=ROOT+src; }); }

  function scene(base, doors, people){
    var bc=document.createElement('canvas'); bc.width=W; bc.height=H; var bx=bc.getContext('2d'); bx.drawImage(base,0,0);
    var pix; try{ pix=bx.getImageData(0,0,W,H).data; }catch(e){ return null; }

    /* palms: a bend field per crown. Each frond turns about the top of the trunk, more at the tips,
       and the wave runs outwards so the tips trail the base. The trunk does not move. */
    var palms=PALMS.map(function(P){
      var w=P.x1-P.x0, h=P.y1-P.y0, n=w*h, m=new Float32Array(n), i, x, y;
      for(y=0;y<h;y++) for(x=0;x<w;x++){ var gx=P.x0+x, gy=P.y0+y, k=(gy*W+gx)*4, r=pix[k], g=pix[k+1], b=pix[k+2];
        var crown=!(b>r+25) && !(r+g+b>520 && Math.abs(r-b)<70) && !(gy>P.ay-10 && Math.abs(gx-P.ax)<P.tw+6);
        m[y*w+x]=crown?1:0; }
      m=blur(dilate(m,w,h,4),w,h,6); m=blur(m,w,h,4);
      var fx=new Float32Array(n), fy=new Float32Array(n), rr=new Uint16Array(n);
      for(y=0;y<h;y++) for(x=0;x<w;x++){ i=y*w+x; var dx=P.x0+x-P.ax, dy=P.y0+y-P.ay, r=Math.sqrt(dx*dx+dy*dy);
        var s=Math.min(1,Math.max(0,(r-25)/130)); s=s*s*(3-2*s); fx[i]=-m[i]*s*dy; fy[i]=m[i]*s*dx; rr[i]=Math.min(599,r|0); }
      var src=bx.getImageData(P.x0,P.y0,w,h), out=bx.createImageData(w,h);
      return {P:P,w:w,h:h,fx:fx,fy:fy,rr:rr,src:src.data,out:out,lag:new Float32Array(600),c:document.createElement('canvas')};
    });
    palms.forEach(function(p){ p.c.width=p.w; p.c.height=p.h; p.cx=p.c.getContext('2d'); });
    function bend(p,t){
      var P=p.P, w=p.w, h=p.h, gust=.75+.25*Math.sin(t*.31+P.ph), lag=p.lag, d=p.out.data, s=p.src;
      for(var r=0;r<600;r++) lag[r]=.05*gust*Math.sin(t*1.9+P.ph-r/160);
      for(var y=0,i=0;y<h;y++) for(var x=0;x<w;x++,i++){
        var L=lag[p.rr[i]], sx=x-Math.round(L*p.fx[i]), sy=y-Math.round(L*p.fy[i]);
        if(sx<0) sx=0; else if(sx>=w) sx=w-1; if(sy<0) sy=0; else if(sy>=h) sy=h-1;
        var k=(sy*w+sx)*4, o=i*4; d[o]=s[k]; d[o+1]=s[k+1]; d[o+2]=s[k+2]; d[o+3]=255; }
      p.cx.putImageData(p.out,0,0);
    }

    /* stars: small bright points with dark sky around them */
    var stars=[];
    function lum(x,y){ var k=(y*W+x)*4; return pix[k]+pix[k+1]+pix[k+2]; }
    for(var sy=8;sy<420 && stars.length<46;sy+=1) for(var sx=8;sx<W-8;sx+=1){
      var L=lum(sx,sy); if(L<560) continue;
      var k=(sy*W+sx)*4; if(pix[k+2]<170) continue;
      var ring=(lum(sx-7,sy)+lum(sx+7,sy)+lum(sx,sy-7)+lum(sx,sy+7))/4; if(ring>260) continue;
      var peak=true; for(var dy=-3;dy<=3&&peak;dy++) for(var dx=-3;dx<=3;dx++) if(lum(sx+dx,sy+dy)>L){ peak=false; break; }
      if(!peak || stars.some(function(s){ return Math.abs(s.x-sx)<12&&Math.abs(s.y-sy)<12; })) continue;
      var q=((sy)*W+sx-7)*4; stars.push({x:sx,y:sy,sky:'rgb('+pix[q]+','+pix[q+1]+','+pix[q+2]+')',ph:Math.random()*6.3,sp:.5+Math.random()*1.3});
    }

    /* the doors: 0 closed, 1 half open, 2 open; they move a step at a time */
    var door={f:0,to:0,acc:0};

    /* people */
    var crowd=[], doorBusy=false, next=1.2, used=[];
    function person(c){ return {c:c,x:0,y:FEET,s:1,face:'side',dir:1,f:0,walked:0,inside:false,steps:[],t:0}; }
    function pick(){ var c; do{ c=(Math.random()*4)|0; }while(used.indexOf(c)>=0 && used.length<4); used.push(c); if(used.length>2) used.shift(); return c; }
    function spawn(){
      var r=Math.random(), p=person(pick()), fromLeft=Math.random()<.55, edge=fromLeft?-70:W+70;
      if(!doorBusy && r<.38){                       // walks up and goes in
        doorBusy=true; p.x=edge; p.dir=fromLeft?1:-1;
        p.steps=[['walk',DX],['face','back'],['door',2],['move',DX,790,.92,.9],['inside'],['move',DX,770,.8,.45],
                 ['face','side'],['dir',fromLeft?-1:1],['walk',fromLeft?IN.x-40:IN.x+IN.w+40],['gone'],['door',0],['free']];
      } else if(!doorBusy && r<.72){                // comes out and walks away
        doorBusy=true; var toLeft=Math.random()<.55; p.inside=true; p.s=.8; p.y=770; p.dir=toLeft?1:-1; p.x=toLeft?IN.x-40:IN.x+IN.w+40; p.hidden=true;
        p.steps=[['door',2],['show'],['walk',DX],['face','front'],['move',DX,790,.92,.45],['outside'],['move',DX,FEET,1,.7],
                 ['closeDoor'],['face','side'],['dir',toLeft?-1:1],['walk',toLeft?-70:W+70],['gone']];
      } else {                                      // walks past
        p.x=edge; p.dir=fromLeft?1:-1; p.y=FEET+(Math.random()<.5?8:0); p.s=p.y>FEET?1.03:1;
        p.steps=[['walk',fromLeft?W+70:-70],['gone']];
      }
      crowd.push(p);
    }
    function run(p,dt){
      p.t+=dt;
      while(p.steps.length){
        var s=p.steps[0], op=s[0];
        if(op==='walk'){ var d=s[1]-p.x, v=SPEED*p.s*dt;
          if(Math.abs(d)>v){ p.x+=Math.sign(d)*v; p.walked+=v; p.dir=Math.sign(d); return; }
          p.x=s[1]; p.steps.shift(); continue; }
        if(op==='move'){ if(!p.m) p.m={x:p.x,y:p.y,s:p.s,t:0};
          p.m.t+=dt/s[4]; var k=Math.min(1,p.m.t); p.x=p.m.x+(s[1]-p.m.x)*k; p.y=p.m.y+(s[2]-p.m.y)*k; p.s=p.m.s+(s[3]-p.m.s)*k; p.walked+=SPEED*.55*dt;
          if(k<1) return; p.m=null; p.steps.shift(); continue; }
        if(op==='door'){ door.to=s[1]; if(door.f!==s[1]) return; p.steps.shift(); continue; }
        if(op==='closeDoor'){ setTimeout(function(){ door.to=0; doorBusy=false; }, 600); p.steps.shift(); continue; }
        if(op==='face'){ p.face=s[1]; p.walked=0; } else if(op==='dir'){ p.dir=s[1]; }
        else if(op==='inside'){ p.inside=true; } else if(op==='outside'){ p.inside=false; }
        else if(op==='show'){ p.hidden=false; } else if(op==='gone'){ p.done=true; }
        else if(op==='free'){ doorBusy=false; }
        p.steps.shift();
      }
    }
    function frame(p){
      if(p.face==='side') return p.c*10+(Math.floor(p.walked/STRIDE)%6);
      var two=Math.floor(p.walked/34)%2; return p.c*10+(p.face==='back'?6:8)+two;
    }
    function drawPerson(ctx,p){
      if(p.hidden) return;
      var f=frame(p), sx=(f%10)*PCW, sy=Math.floor(f/10)*PCH, w=PCW*p.s, h=PCH*p.s;
      var light=Math.max(0,1-Math.abs(p.x-DX)/520), b=.74+.26*light;
      ctx.save();
      if(p.inside){ ctx.beginPath(); ctx.rect(IN.x,IN.y,IN.w,IN.h); ctx.clip(); }
      if(!p.inside){ ctx.globalAlpha=.32; ctx.fillStyle='#000'; ctx.beginPath(); ctx.ellipse(p.x,p.y-2,24*p.s,5*p.s,0,0,6.3); ctx.fill(); ctx.globalAlpha=1; }
      if('filter' in ctx) ctx.filter='brightness('+b.toFixed(2)+')';
      if(p.face==='side' && p.dir<0){ ctx.translate(p.x,0); ctx.scale(-1,1); ctx.drawImage(people,sx,sy,PCW,PCH,-w/2,p.y-h,w,h); }
      else ctx.drawImage(people,sx,sy,PCW,PCH,p.x-w/2,p.y-h,w,h);
      ctx.restore();
    }
    function front(ctx,poly){ ctx.save(); ctx.beginPath(); ctx.moveTo(poly[0][0],poly[0][1]); for(var i=1;i<poly.length;i++) ctx.lineTo(poly[i][0],poly[i][1]); ctx.closePath(); ctx.clip(); ctx.drawImage(bc,0,0); ctx.restore(); }

    var last=0, palmT=-1;
    return { draw:function(ctx,t){
      var dt=Math.min(.1,Math.max(0,t-last)); last=t;
      ctx.drawImage(bc,0,0);
      // doors
      door.acc+=dt; if(door.f!==door.to && door.acc>.13){ door.acc=0; door.f+=door.f<door.to?1:-1; }
      if(door.f>0) ctx.drawImage(doors,0,(door.f-1)*DOOR.h,DOOR.w,DOOR.h,DOOR.x,DOOR.y,DOOR.w,DOOR.h);
      // palms, at about 15 frames a second
      if(t-palmT>.066){ palmT=t; palms.forEach(function(p){ bend(p,t); }); }
      palms.forEach(function(p){ ctx.drawImage(p.c,p.P.x0,p.P.y0); });
      // stars
      stars.forEach(function(s){ var v=.5+.5*Math.sin(t*s.sp+s.ph);
        if(v<.4){ ctx.globalAlpha=(.4-v)*2; ctx.fillStyle=s.sky; ctx.fillRect(s.x-3,s.y-3,7,7); ctx.globalAlpha=1; }
        else if(v>.93){ ctx.globalAlpha=(v-.93)*12; ctx.fillStyle='#fff'; ctx.fillRect(s.x-8,s.y,17,2); ctx.fillRect(s.x,s.y-8,2,17); ctx.globalAlpha=1; } });
      // people
      next-=dt; if(PEOPLE && next<=0 && crowd.length<2){ spawn(); next=4+Math.random()*7; }
      crowd.forEach(function(p){ run(p,dt); });
      crowd=crowd.filter(function(p){ return !p.done; });
      crowd.slice().sort(function(a,b){ return (a.inside?0:1)-(b.inside?0:1) || a.y-b.y; }).forEach(function(p){ drawPerson(ctx,p); });
      // what stands in front of the pavement
      front(ctx,TRUNK); front(ctx,TAXI);
    } };
  }

  function dilate(m,w,h,r){ var o=new Float32Array(m.length), x, y, k;
    for(y=0;y<h;y++) for(x=0;x<w;x++){ var v=0; for(k=-r;k<=r&&!v;k++){ var xx=x+k; if(xx>=0&&xx<w&&m[y*w+xx]) v=1; } o[y*w+x]=v; }
    var o2=new Float32Array(m.length);
    for(y=0;y<h;y++) for(x=0;x<w;x++){ var u=0; for(k=-r;k<=r&&!u;k++){ var yy=y+k; if(yy>=0&&yy<h&&o[yy*w+x]) u=1; } o2[y*w+x]=u; }
    return o2; }
  function blur(m,w,h,r){ var o=new Float32Array(m.length), o2=new Float32Array(m.length), x, y, s, n=2*r+1;
    for(y=0;y<h;y++){ s=0; for(x=-r;x<=r;x++) s+=m[y*w+Math.min(w-1,Math.max(0,x))];
      for(x=0;x<w;x++){ o[y*w+x]=s/n; s+=m[y*w+Math.min(w-1,x+r+1)]-m[y*w+Math.max(0,x-r)]; } }
    for(x=0;x<w;x++){ s=0; for(y=-r;y<=r;y++) s+=o[Math.min(h-1,Math.max(0,y))*w+x];
      for(y=0;y<h;y++){ o2[y*w+x]=s/n; s+=o[Math.min(h-1,y+r+1)*w+x]-o[Math.max(0,y-r)*w+x]; } }
    return o2; }

  function attach(img){
    if(!img || !window.Promise || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    function go(){
      Promise.all([load('doors.webp?v=1'), load('people.webp?v=1')]).then(function(a){
        var life=scene(img, a[0], a[1]); if(!life) return;
        var cv=document.createElement('canvas'); cv.width=W; cv.height=H; cv.setAttribute('aria-hidden','true');
        cv.style.cssText='position:absolute;pointer-events:none';
        img.parentNode.insertBefore(cv, img.nextSibling);
        function place(){ cv.style.left=(img.offsetLeft+img.clientLeft)+'px'; cv.style.top=(img.offsetTop+img.clientTop)+'px';
          cv.style.width=img.clientWidth+'px'; cv.style.height=img.clientHeight+'px'; }
        place(); addEventListener('resize',place);
        var ctx=cv.getContext('2d'), on=true, t0=performance.now(), lastDraw=0;
        if('IntersectionObserver' in window) new IntersectionObserver(function(es){ var was=on; on=es[0].isIntersecting; if(on&&!was) requestAnimationFrame(loop); }).observe(img);
        function loop(now){ if(!on) return; if(now-lastDraw>40){ lastDraw=now; life.draw(ctx,(now-t0)/1000); } requestAnimationFrame(loop); }
        requestAnimationFrame(loop);
      }).catch(function(){});
    }
    if(img.complete && img.naturalWidth) go(); else img.addEventListener('load',go,{once:true});
  }
  window.TitleLife={attach:attach};
})();
