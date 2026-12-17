/* The title screen, alive: stars twinkle, the palms sway, people come and go.
   The painting stays exactly as it is; this only draws over it.
   No libraries. Used by the homepage, /play/ and /play/m/.
   TitleLife.scene(titleImg, passersImg) -> { draw(ctx, seconds) } for a 320x144 canvas.
   TitleLife.attach(imgElement) lays a canvas over a title <img> and animates it. */
(function(){
  var W=320, H=144;
  var PALMS=[{x0:0,x1:70,y0:0,y1:44,ax:28,ay:26,ph:0},{x0:246,x1:320,y0:0,y1:43,ax:286,ay:25,ph:1.9}];
  var FEET=138, DOORX=[142,178], CABX=229, FW=14, FH=21, STRIDE=1.4, SPEED=14;

  function scene(title, passers){
    var c=document.createElement('canvas'); c.width=W; c.height=H;
    var x=c.getContext('2d'); x.drawImage(title,0,0);
    var d; try{ d=x.getImageData(0,0,W,H); }catch(e){ return null; }
    var p=d.data;
    function at(px,py){ var i=(py*W+px)*4; return [p[i],p[i+1],p[i+2]]; }
    function bluish(px,py){ var q=at(px,py); return q[2]>q[0]+25; }
    function bright(px,py){ var q=at(px,py); return q[0]+q[1]+q[2]; }

    /* palm crowns: the non-blue pixels in each palm's box, biggest connected patch, trunk left still */
    var crownMask=new Uint8Array(W*H), crowns=[];
    PALMS.forEach(function(pm){
      var m=new Uint8Array(W*H);
      for(var py=pm.y0;py<pm.y1;py++) for(var px=pm.x0;px<pm.x1;px++){
        var q=at(px,py);
        if(bluish(px,py)) continue;
        if(q[0]+q[1]+q[2]>480 && Math.abs(q[0]-q[2])<60) continue;      // a star
        if(py>=pm.ay && Math.abs(px-pm.ax)<=4) continue;                // the trunk
        m[py*W+px]=1;
      }
      var seen=new Uint8Array(W*H), best=[];
      for(var i=0;i<W*H;i++){ if(!m[i]||seen[i]) continue;
        var st=[i], comp=[]; seen[i]=1;
        while(st.length){ var k=st.pop(); comp.push(k); var kx=k%W, ky=(k-kx)/W;
          for(var dy=-1;dy<=1;dy++) for(var dx=-1;dx<=1;dx++){ var nx=kx+dx, ny=ky+dy;
            if(nx<0||ny<0||nx>=W||ny>=H) continue; var n=ny*W+nx; if(m[n]&&!seen[n]){ seen[n]=1; st.push(n); } } }
        if(comp.length>best.length) best=comp; }
      best.forEach(function(k){ crownMask[k]=1; });
      var top=H, bot=0; best.forEach(function(k){ var ky=(k/W)|0; if(ky<top) top=ky; if(ky>bot) bot=ky; });
      crowns.push({pm:pm, top:top, bot:bot});
    });
    /* the crown on its own layer, and the picture with the crown painted out from its row neighbours */
    var crownC=document.createElement('canvas'); crownC.width=W; crownC.height=H;
    var cd=x.createImageData(W,H), bg=x.createImageData(W,H); bg.data.set(p);
    for(var py=0;py<H;py++) for(var px=0;px<W;px++){ var i=py*W+px; if(!crownMask[i]) continue;
      cd.data.set([p[i*4],p[i*4+1],p[i*4+2],255], i*4);
      for(var s=1;s<60;s++){ var l=px-s, r=px+s, j=-1;
        if(l>=0 && !crownMask[py*W+l]) j=py*W+l; else if(r<W && !crownMask[py*W+r]) j=py*W+r;
        if(j>=0){ bg.data.set([p[j*4],p[j*4+1],p[j*4+2],255], i*4); break; } } }
    crownC.getContext('2d').putImageData(cd,0,0);
    var bgC=document.createElement('canvas'); bgC.width=W; bgC.height=H; bgC.getContext('2d').putImageData(bg,0,0);

    /* stars: lone bright pixels in the sky */
    var stars=[];
    for(var sy=1;sy<48;sy++) for(var sx=1;sx<W-1;sx++){
      if(!(sy<20 || (sy<30 && (sx<95||sx>225)) || (sx<66||sx>246))) continue;
      if(crownMask[sy*W+sx]) continue;
      var bsum=bright(sx,sy), around=(bright(sx-1,sy)+bright(sx+1,sy)+bright(sx,sy-1)+bright(sx,sy+1))/4;
      if(bsum>330 && bsum>around+150 && at(sx,sy)[2]>120){
        var sk=at(sx,sy+2>H-1?sy-2:sy+2); if(!bluish(sx,sy+1)&&!bluish(sx,sy-1)) continue;
        var n=[at(sx-1,sy),at(sx+1,sy)]; stars.push({x:sx,y:sy,sky:'rgb('+((n[0][0]+n[1][0])>>1)+','+((n[0][1]+n[1][1])>>1)+','+((n[0][2]+n[1][2])>>1)+')',
          ph:Math.random()*6.3, sp:.6+Math.random()*1.4}); }
    }

    /* the left trunk stands in front of the pavement: keep its band to redraw over walkers */
    var band=[]; (function(){ var pts=[];
      for(var ty=60;ty<96;ty++){ var xs=[]; for(var tx=14;tx<40;tx++) if(!bluish(tx,ty)) xs.push(tx);
        if(xs.length) pts.push([ty,(xs[0]+xs[xs.length-1])/2]); }
      if(pts.length<5) return;
      var n=pts.length, sy=0,sxv=0,syy=0,syx=0; pts.forEach(function(q){ sy+=q[0]; sxv+=q[1]; syy+=q[0]*q[0]; syx+=q[0]*q[1]; });
      var k=(n*syx-sy*sxv)/(n*syy-sy*sy), b0=(sxv-k*sy)/n;
      for(var by=96;by<H;by++){ var cx=Math.round(k*by+b0); band.push([by,cx-5,11]); } })();
    var orig=title;

    /* people */
    var people=[], next=1.5+Math.random()*2, last=0;
    function spawn(){
      var kinds=['in','out','cab','in','out'], k=kinds[(Math.random()*kinds.length)|0], v=(Math.random()*4)|0;
      var door=DOORX[0]+Math.random()*(DOORX[1]-DOORX[0]);
      var y=FEET+((Math.random()*3)|0)-1;
      if(k==='in') people.push({x:-8,  to:door, dir:1,  y:y, v:v, a:1, fade:'end'});
      if(k==='out') people.push({x:door,to:-10, dir:-1, y:y, v:v, a:0, fade:'start'});
      if(k==='cab') people.push({x:door,to:CABX,dir:1,  y:y, v:v, a:0, fade:'both'});
    }
    function step(dt){
      next-=dt; if(next<=0 && people.length<2){ spawn(); next=6+Math.random()*9; }
      people.forEach(function(m){
        if(m.fade==='start'||m.fade==='both'){ if(m.a<1){ m.a=Math.min(1,m.a+dt*1.6); if(m.a<1) return; } }
        var left=m.to-m.x;
        if(Math.abs(left)>.3){ m.x+=Math.sign(left)*Math.min(Math.abs(left),SPEED*dt); m.walked=(m.walked||0)+SPEED*dt; }
        else if(m.fade==='end'||m.fade==='both'){ m.a-=dt*1.6; m.still=true; }
        else m.a=0;
      });
      people=people.filter(function(m){ return m.a>0 && m.x>-12; });
    }
    function drawPerson(ctx,m){
      var f=m.still?0:Math.floor((m.walked||0)/STRIDE)%8, sx=f*FW, sy=m.v*FH, px=Math.round(m.x), py=Math.round(m.y);
      ctx.save(); ctx.globalAlpha=m.a;
      ctx.fillStyle='rgba(0,0,0,.3)'; ctx.fillRect(px-4,py,9,1);
      if(m.dir<0){ ctx.translate(px,0); ctx.scale(-1,1); ctx.drawImage(passers,sx,sy,FW,FH,-FW/2,py-FH+1,FW,FH); }
      else ctx.drawImage(passers,sx,sy,FW,FH,px-FW/2,py-FH+1,FW,FH);
      ctx.restore();
    }

    return { draw:function(ctx,t){
      var dt=Math.min(.1,Math.max(0,t-last)); last=t;
      ctx.drawImage(bgC,0,0);
      crowns.forEach(function(cr){ var pm=cr.pm, gust=.65+.35*Math.sin(t*.23+pm.ph);
        for(var ry=cr.top; ry<=cr.bot; ry++){
          var w=ry<pm.ay ? (pm.ay-ry)/(pm.ay-cr.top||1) : Math.min(1,(ry-pm.ay)/10)*.7;
          var dx=Math.round(1.7*gust*w*Math.sin(t*1.05+pm.ph+ry*.06));
          ctx.drawImage(crownC, pm.x0,ry,pm.x1-pm.x0,1, pm.x0+dx,ry,pm.x1-pm.x0,1); } });
      stars.forEach(function(s){ var v=.5+.5*Math.sin(t*s.sp+s.ph);
        if(v<.45){ ctx.globalAlpha=(.45-v)*1.8; ctx.fillStyle=s.sky; ctx.fillRect(s.x,s.y,1,1); ctx.globalAlpha=1; }
        else if(v>.97){ ctx.fillStyle='rgba(255,255,255,.75)'; ctx.fillRect(s.x-1,s.y,3,1); ctx.fillRect(s.x,s.y-1,1,3); } });
      if(passers && passers.complete && passers.naturalWidth){ step(dt);
        people.sort(function(a,b){ return a.y-b.y; }).forEach(function(m){ drawPerson(ctx,m); });
        band.forEach(function(r){ ctx.drawImage(orig, r[1],r[0],r[2],1, r[1],r[0],r[2],1); }); }
    } };
  }

  function attach(el, passersSrc){
    if(!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var passers=new Image(); passers.src=passersSrc||'/play/passers.png?v=1';
    function go(){
      var life=scene(el, passers); if(!life) return;
      var cv=document.createElement('canvas'); cv.width=W; cv.height=H; cv.setAttribute('aria-hidden','true');
      cv.style.cssText='position:absolute;image-rendering:pixelated;pointer-events:none';
      el.parentNode.insertBefore(cv, el.nextSibling);
      function place(){ cv.style.left=(el.offsetLeft+el.clientLeft)+'px'; cv.style.top=(el.offsetTop+el.clientTop)+'px';
        cv.style.width=el.clientWidth+'px'; cv.style.height=el.clientHeight+'px'; }
      place(); addEventListener('resize',place);
      var ctx=cv.getContext('2d'), on=true, t0=performance.now(), lastDraw=0;
      if('IntersectionObserver' in window) new IntersectionObserver(function(es){ on=es[0].isIntersecting; if(on) requestAnimationFrame(loop); }).observe(el);
      function loop(now){ if(!on) return; if(now-lastDraw>33){ lastDraw=now; place(); life.draw(ctx,(now-t0)/1000); } requestAnimationFrame(loop); }
      requestAnimationFrame(loop);
    }
    if(el.complete && el.naturalWidth) go(); else el.addEventListener('load',go,{once:true});
  }
  window.TitleLife={scene:scene, attach:attach};
})();
