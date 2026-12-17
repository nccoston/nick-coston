/* The title screen, gently alive. The painting (base.webp, 1920x864) stays as it is; a canvas laid
   over it draws the few things that move: the stars dim now and then, and once in a while someone
   walks up and goes in, comes out, or walks past. The centre doors open for them, and for the
   visitor: hovering over the doors opens them a little, clicking opens them and goes in.
   Art: doors.webp (half open, open), people.webp (4 people x 16 frames: eight side-walk frames
   facing right, four from behind, four from the front). No libraries.
   TitleLife.attach(img) runs it; TitleLife.hover(on) and TitleLife.enter(go) drive the doors. */
(function(){
  'use strict';
  var W=1920, H=864, ROOT=(document.currentScript&&document.currentScript.src||'/play/title/life.js').replace(/life\.js.*$/,'');
  var DOOR={x:850,y:560,w:225,h:292}, DX=957, IN={x:900,y:560,w:116,h:226};   // the centre doors and the doorway behind them
  var PCW=100, PCH=146;                                                       // people sheet cell
  var FEET=815, STRIDE=14, SPEED=72;                                          // pavement line, px walked per frame, px per second
  var TAXI=[[1660,681],[1722,681],[1722,697],[1795,699],[1822,735],[1920,745],[1920,852],[1428,852],[1420,812],[1422,778],[1437,752],[1570,735],[1645,699],[1660,697]];
  var TRUNK=[[136,380],[171,380],[163,600],[169,780],[181,832],[104,832],[116,780],[126,600]];
  var api={hover:function(){}, enter:function(){ return false; }};

  function load(src){ return new Promise(function(res,rej){ var i=new Image(); i.onload=function(){res(i)}; i.onerror=rej; i.src=ROOT+src; }); }

  function scene(base, doors, people){
    var bc=document.createElement('canvas'); bc.width=W; bc.height=H; var bx=bc.getContext('2d'); bx.drawImage(base,0,0,W,H);
    var pix; try{ pix=bx.getImageData(0,0,W,420).data; }catch(e){ return null; }

    /* stars: small bright points with dark sky around them; each dims a little for part of a slow cycle */
    var stars=[];
    function lum(x,y){ var k=(y*W+x)*4; return pix[k]+pix[k+1]+pix[k+2]; }
    for(var sy=8;sy<412 && stars.length<46;sy++) for(var sx=8;sx<W-8;sx++){
      var L=lum(sx,sy); if(L<560) continue;
      var k=(sy*W+sx)*4; if(pix[k+2]<170) continue;
      var ring=(lum(sx-7,sy)+lum(sx+7,sy)+lum(sx,sy-7)+lum(sx,sy+7))/4; if(ring>260) continue;
      var peak=true; for(var dy=-3;dy<=3&&peak;dy++) for(var dx=-3;dx<=3;dx++) if(lum(sx+dx,sy+dy)>L){ peak=false; break; }
      if(!peak || stars.some(function(s){ return Math.abs(s.x-sx)<12&&Math.abs(s.y-sy)<12; })) continue;
      var q=(sy*W+sx-7)*4; stars.push({x:sx,y:sy,sky:'rgb('+pix[q]+','+pix[q+1]+','+pix[q+2]+')',ph:Math.random()*6.3,sp:.35+Math.random()*.7});
    }

    /* the doors: 0 closed, 1 half open, 2 open; they move a step at a time */
    var door={f:0,to:0,acc:0}, visitor=0;            // visitor: 1 hovering, 2 going in
    function want(){ return visitor===2?2:(doorBusy?door.to:(visitor===1?1:0)); }
    api.hover=function(on){ if(visitor<2){ visitor=on?1:0; if(!doorBusy) door.to=want(); } };
    api.enter=function(go){ visitor=2; door.to=2; var t0=Date.now();
      (function wait(){ if(door.f===2 || Date.now()-t0>600) setTimeout(go,180); else setTimeout(wait,40); })(); return true; };

    /* people: one at a time, now and then */
    var crowd=[], doorBusy=false, next=5+Math.random()*4, used=[];
    function person(c){ return {c:c,x:0,y:FEET,s:1,face:'side',dir:1,walked:0,inside:false,steps:[]}; }
    function pick(){ var c; do{ c=(Math.random()*4)|0; }while(used.indexOf(c)>=0 && used.length<4); used.push(c); if(used.length>2) used.shift(); return c; }
    function spawn(){
      var r=Math.random(), p=person(pick()), fromLeft=Math.random()<.55, edge=fromLeft?-70:W+70;
      if(!doorBusy && visitor===0 && r<.55){        // walks up and goes in
        doorBusy=true; p.x=edge; p.dir=fromLeft?1:-1;
        p.steps=[['walk',DX],['face','back'],['door',2],['move',DX,790,.92,1.1],['inside'],['move',DX,770,.8,.6],
                 ['face','side'],['dir',fromLeft?-1:1],['walk',fromLeft?IN.x-40:IN.x+IN.w+40],['gone'],['door',0],['free']];
      } else if(!doorBusy && visitor===0 && r<.75){ // comes out and walks away
        doorBusy=true; var toLeft=Math.random()<.55; p.inside=true; p.s=.8; p.y=770; p.dir=toLeft?1:-1; p.x=toLeft?IN.x-40:IN.x+IN.w+40; p.hidden=true;
        p.steps=[['door',2],['show'],['walk',DX],['face','front'],['move',DX,790,.92,.6],['outside'],['move',DX,FEET,1,.9],
                 ['closeDoor'],['face','side'],['dir',toLeft?-1:1],['walk',toLeft?-70:W+70],['gone']];
      } else {                                      // walks past
        p.x=edge; p.dir=fromLeft?1:-1; p.y=FEET+(Math.random()<.5?8:0); p.s=p.y>FEET?1.03:1;
        p.steps=[['walk',fromLeft?W+70:-70],['gone']];
      }
      crowd.push(p);
    }
    function run(p,dt){
      while(p.steps.length){
        var s=p.steps[0], op=s[0];
        if(op==='walk'){ var d=s[1]-p.x, v=SPEED*p.s*dt;
          if(Math.abs(d)>v){ p.x+=Math.sign(d)*v; p.walked+=v/p.s; p.dir=Math.sign(d); return; }
          p.x=s[1]; p.steps.shift(); continue; }
        if(op==='move'){ if(!p.m) p.m={x:p.x,y:p.y,s:p.s,t:0};
          p.m.t+=dt/s[4]; var k=Math.min(1,p.m.t); p.x=p.m.x+(s[1]-p.m.x)*k; p.y=p.m.y+(s[2]-p.m.y)*k; p.s=p.m.s+(s[3]-p.m.s)*k; p.walked+=SPEED*.5*dt;
          if(k<1) return; p.m=null; p.steps.shift(); continue; }
        if(op==='door'){ if(visitor<2) door.to=s[1]; if(door.f!==s[1] && visitor<2) return; p.steps.shift(); continue; }
        if(op==='closeDoor'){ setTimeout(function(){ doorBusy=false; door.to=want(); }, 600); p.steps.shift(); continue; }
        if(op==='face'){ p.face=s[1]; p.walked=0; } else if(op==='dir'){ p.dir=s[1]; }
        else if(op==='inside'){ p.inside=true; } else if(op==='outside'){ p.inside=false; }
        else if(op==='show'){ p.hidden=false; } else if(op==='gone'){ p.done=true; }
        else if(op==='free'){ doorBusy=false; door.to=want(); }
        p.steps.shift();
      }
    }
    function frame(p){
      if(p.face==='side') return p.c*16+(Math.floor(p.walked/STRIDE)%8);
      return p.c*16+(p.face==='back'?8:12)+(Math.floor(p.walked/20)%4);
    }
    function drawPerson(ctx,p){
      if(p.hidden) return;
      var f=frame(p), sx=(f%16)*PCW, sy=Math.floor(f/16)*PCH, w=PCW*p.s, h=PCH*p.s;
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

    var last=0;
    return { draw:function(ctx,t){
      var dt=Math.min(.1,Math.max(0,t-last)); last=t;
      ctx.drawImage(bc,0,0);
      // stars
      stars.forEach(function(s){ var v=.5+.5*Math.sin(t*s.sp+s.ph);
        if(v<.35){ ctx.globalAlpha=(.35-v)*1.6; ctx.fillStyle=s.sky; ctx.fillRect(s.x-3,s.y-3,7,7); ctx.globalAlpha=1; } });
      // doors
      door.acc+=dt; if(door.f!==door.to && door.acc>.13){ door.acc=0; door.f+=door.f<door.to?1:-1; }
      if(door.f>0) ctx.drawImage(doors,0,(door.f-1)*DOOR.h,DOOR.w,DOOR.h,DOOR.x,DOOR.y,DOOR.w,DOOR.h);
      // people
      next-=dt; if(next<=0 && !crowd.length){ spawn(); next=15+Math.random()*10; }
      crowd.forEach(function(p){ run(p,dt); });
      crowd=crowd.filter(function(p){ return !p.done; });
      crowd.forEach(function(p){ if(p.inside) drawPerson(ctx,p); });
      crowd.forEach(function(p){ if(!p.inside) drawPerson(ctx,p); });
      // what stands in front of the pavement
      front(ctx,TRUNK); front(ctx,TAXI);
    } };
  }

  function attach(img){
    if(!img || !window.Promise || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    function go(){
      Promise.all([load('doors.webp?v=2'), load('people.webp?v=2')]).then(function(a){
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
  window.TitleLife={attach:attach, hover:function(on){ api.hover(on); }, enter:function(go){ return api.enter(go); }};
})();
