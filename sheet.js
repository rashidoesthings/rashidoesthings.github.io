/* One sheet of paper, bent but never stretched. Every point is found by walking along the sheet
   and only changing its angle, so its length and width stay the same in every state. */
(()=>{
document.body.classList.add('js');
document.querySelectorAll('#plain [data-ch]').forEach(e=>e.style.setProperty('--c',e.dataset.color));
const $=s=>document.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const canvas=$('#gl'), gl=canvas.getContext('webgl2',{antialias:true,alpha:true});
if(!gl){document.body.classList.add('nogl');return}
const PAPER='#f6f1e7',INK='#1a1a1a',BG=[25/255,25/255,25/255];
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), lerp=(a,b,k)=>a+(b-a)*k, ease=k=>{k=clamp(k);return k*k*k*(k*(k*6-15)+10)};


/* ---------- layout: the plain HTML is the only source of the words ---------- */
let vw,vh,phone,W,H,PW,PH,dpr,ops,chapters,tiles=[],TOTAL,HERO,intro,trackLen,segs;
const meas=document.createElement('canvas').getContext('2d');
const F={disp:(s,w=900)=>`${w} ${s}px Fraunces`,body:(s,w=400)=>`${w} ${s}px "Source Serif 4"`,mono:s=>`600 ${s}px "IBM Plex Mono"`};
function wrap(text,font,max){meas.font=font;const out=[];let line='';for(const w of text.split(/\s+/)){const t=line?line+' '+w:w;if(meas.measureText(t).width>max&&line){out.push(line);line=w}else line=t}if(line)out.push(line);return out}
const onCol=c=>c==='#e92420'?'#111':'#fff';

/* drawing helpers that paint straight onto a canvas and return the new y */
function words(c,str,font,size,lh,color,x,y,max){for(const l of wrap(str,font,max)){c.font=font;c.fillStyle=color;c.fillText(l,x,y+size);y+=size*lh}return y}
function box(c,x,y,w,h,fill,r=8){c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
function wave(c,x,y,color){c.strokeStyle=color;c.lineWidth=4;c.lineCap='round';c.beginPath();for(let q=0;q<=70;q+=3){const wy=y+Math.sin(q/6.7)*4+Math.sin(q/23)*1.5;q?c.lineTo(x+q,wy):c.moveTo(x+q,wy)}c.stroke()}
function art(c,kind,x,y,w,h,color,label){
  if(h<50)return; c.save();c.beginPath();c.roundRect(x,y,w,h,10);c.clip();box(c,x,y,w,h,'#e6ddcb',10);const g='#c4b9a1';
  if(kind==='people'){const n=Math.max(2,Math.floor(w/70)),r=Math.max(2,Math.floor((h-20)/74));for(let j=0;j<r;j++)for(let i=0;i<n;i++){const cx=x+(i+.5)*w/n,cy=y+24+j*74;c.fillStyle=(i+j*2)%5===0?color:g;c.beginPath();c.arc(cx,cy,13,0,7);c.fill();c.beginPath();c.roundRect(cx-18,cy+17,36,22,[18,18,4,4]);c.fill()}}
  else if(kind==='themes'){for(let i=0;i<3;i++){c.strokeStyle=i===1?color:'#a99d83';c.lineWidth=9;c.beginPath();c.arc(x+w/2+[-1,0,1][i]*w*.19,y+h*.44+(i===1?h*.13:-h*.07),Math.min(w*.2,h*.24),0,7);c.stroke()}}
  else if(kind==='feed'){for(let i=0;i<3;i++){const yy=y+14+i*(h-14)/3;box(c,x+14,yy,w-28,(h-14)/3-12,'#fbf7ee');c.fillStyle=color;c.beginPath();c.arc(x+34,yy+20,10,0,7);c.fill();box(c,x+52,yy+14,w*.4,6,g,3);box(c,x+52,yy+26,w*.28,6,g,3)}}
  else if(kind==='rank'){for(let i=0;i<5;i++)box(c,x+18,y+20+i*Math.min(38,(h-30)/5),(w-36)*(1-i*.16),18,i<1?color:g,5)}
  else if(kind==='search'){box(c,x+14,y+16,w-28,36,'#fff',18);for(let i=0;i<4;i++){box(c,x+22,y+72+i*48,w*.45,11,color,4);box(c,x+22,y+90+i*48,w*.7,7,g,3)}}
  else if(kind==='blog'){box(c,x+18,y+20,w*.7,18,g);box(c,x+18,y+46,w*.45,18,g);for(let i=0;i<14;i++)box(c,x+18,y+86+i*19,w-36-(i%3)*30,7,g,3)}
  else if(kind==='wrap'){c.globalAlpha=.24;c.fillStyle=color;for(let i=-12;i<30;i++){const xx=x+i*40;c.beginPath();c.moveTo(xx,y+h);c.lineTo(xx+h,y);c.lineTo(xx+h+18,y);c.lineTo(xx+18,y+h);c.fill()}c.globalAlpha=1}
  else {box(c,x,y,w,28,color,0);box(c,x+18,y+48,w*.62,18,g);box(c,x+18,y+74,w*.4,18,g);box(c,x+18,y+108,Math.min(120,w*.4),28,color,14);for(let i=0;i<3;i++)box(c,x+18+i*((w-36)/3),y+152,(w-36)/3-10,Math.max(0,h-170),g,6)}
  c.restore();
  if(label){const ls=wrap(label,F.mono(12),w-44),bh=ls.length*17+14;box(c,x+12,y+h-bh-10,w-24,bh,INK,6);ls.forEach((l,i)=>{c.font=F.mono(12);c.fillStyle='#fff';c.fillText(l,x+22,y+h-bh+9+i*17)})}
}
/* a real screenshot, shown whole (never cut) on its own page colour, with its source underneath */
const IMGS={};
function shotImg(c,src,x,y,w,h,label){
  const im=IMGS[src];if(h<50||!im)return;c.font=F.mono(11);const ls=label?wrap(label,F.mono(11),w-16):[],bh=ls.length?ls.length*14+8:0,room=h-bh,k=Math.min((w-12)/im.width,(room-8)/im.height),iw=im.width*k,ih=im.height*k;
  const p=document.createElement('canvas').getContext('2d');p.canvas.width=p.canvas.height=1;p.drawImage(im,0,0,2,2,0,0,1,1);const d=p.getImageData(0,0,1,1).data;
  c.save();c.beginPath();c.roundRect(x,y,w,h,10);c.clip();box(c,x,y,w,h,`rgb(${d[0]},${d[1]},${d[2]})`,0);c.imageSmoothingQuality='high';c.drawImage(im,x+(w-iw)/2,y+4+(room-8-ih)/2,iw,ih);box(c,x,y+h-bh,w,bh,INK,0);c.restore();
  c.strokeStyle='#c4b9a1';c.lineWidth=1.5;c.beginPath();c.roundRect(x,y,w,h,10);c.stroke();
  c.textAlign='center';ls.forEach((l,i)=>{c.font=F.mono(11);c.fillStyle='#fff';c.fillText(l,x+w/2,y+h-bh+15+i*14)});c.textAlign='left';
  return {x,y,w,h,src,bh,fill:`rgb(${d[0]},${d[1]},${d[2]})`,ix:x+(w-iw)/2,iy:y+4+(room-8-ih)/2,iw,ih};
}
/* where there is no public picture: the steps of the work, drawn. Words come from data-flow in the HTML */
function flow(c,steps,x,y,w,h,color,label){
  if(h<50)return;
  const set=steps[0][0]==='~';if(set)steps=[steps[0].slice(1),...steps.slice(1)];
  const ls=label?wrap(label,F.mono(12),w-44):[],bh=label?ls.length*17+14:0,room=h-16-(bh?bh+10:0),n=steps.length,gap=Math.min(18,Math.max(5,room*.06)),rh=Math.min(52,(room-gap*(n-1))/n);
  if(rh<26&&!label){ /* tighter: a plain list, numbered only where order matters */
    const lh=Math.min(22,(h-10)/n),fz=Math.min(13,lh*.74);
    if(lh>=13){c.save();c.beginPath();c.roundRect(x,y,w,h,10);c.clip();box(c,x,y,w,h,'#e6ddcb',10);const y0=y+(h-lh*n)/2;
      steps.forEach((t,i)=>{const yy=y0+i*lh+lh/2+fz*.34;c.font=F.disp(fz,800);c.fillStyle=color;c.fillText(set?'\u2022':String(i+1),x+10,yy);c.fillStyle=INK;const m=c.measureText(t).width,room2=w-34;if(m>room2)c.font=F.disp(fz*room2/m,800);c.fillText(t,x+24,yy)});c.restore();return}
  }
  let line=null,lz=15;if(rh<26){const fit=()=>wrap(steps.join(set?' \u00b7 ':' \u2192 '),F.disp(lz,800),w-28);line=fit();while(lz>11&&line.length*lz*1.3>room){lz-=.5;line=fit()}if(line.length*lz*1.3>room+8&&!label)return}
  c.save();c.beginPath();c.roundRect(x,y,w,h,10);c.clip();box(c,x,y,w,h,'#e6ddcb',10);
  if(rh<26){ /* too little room for boxes: the same steps as one readable line, or nothing */
    if(line.length*lz*1.3<=room+8){c.font=F.disp(lz,800);c.fillStyle=INK;c.textAlign='center';line.forEach((t,i)=>c.fillText(t,x+w/2,y+8+(room-line.length*lz*1.3)/2+i*lz*1.3+lz));c.textAlign='left'}
    if(bh){box(c,x+12,y+h-bh-10,w-24,bh,INK,6);ls.forEach((t,i)=>{c.font=F.mono(12);c.fillStyle='#fff';c.fillText(t,x+22,y+h-bh+9+i*17)})}
    c.restore();return;
  }
  let z=Math.min(16,Math.max(9,rh*.42));const fit=()=>steps.map(t=>wrap(t,F.disp(z,800),w-48));let L=fit();
  while(z>9&&L.some(l=>l.length*z*1.15>rh-4)){z-=.5;L=fit()}
  let yy=y+8+Math.max(0,(room-n*rh-(n-1)*gap)/2);
  L.forEach((l,i)=>{box(c,x+12,yy,w-24,rh,'#fbf7ee',8);box(c,x+12,yy,6,rh,color,3);c.font=F.disp(z,800);c.fillStyle=INK;l.forEach((t,k)=>c.fillText(t,x+28,yy+rh/2-(l.length-1)*z*.575+k*z*1.15+z*.34));
    if(!set&&i<n-1&&gap>=7){c.strokeStyle=color;c.lineWidth=2;c.lineCap='round';const cx=x+w/2,a=yy+rh+1,b=yy+rh+gap-2;c.beginPath();c.moveTo(cx,a);c.lineTo(cx,b);c.moveTo(cx-4,b-4);c.lineTo(cx,b);c.lineTo(cx+4,b-4);c.stroke()}
    yy+=rh+gap});
  if(bh){box(c,x+12,y+h-bh-10,w-24,bh,INK,6);ls.forEach((t,i)=>{c.font=F.mono(12);c.fillStyle='#fff';c.fillText(t,x+22,y+h-bh+9+i*17)})}
  c.restore();
}
/* the highlight face: W x H. The same drawing is used on the long sheet and on the closed flaps, so opening has no jump */
function paintCover(c,ch){
  const H=ch.h;
  /* the lowest 78px stay clear for the Unfold button; type steps down until everything fits above it */
  const dry=document.createElement('canvas').getContext('2d');let f=1;while(f>.66&&coverBody(dry,ch,f,true)>H-78)f-=.03;coverBody(c,ch,f,false);
}
function coverBody(c,ch,f,measure){
  const H=ch.h;
  const top=ch.top, m=phone?20:(top?42:46), inner=W-m*2, color=ch.color;let y=(phone?22:34)*f;
  c.fillStyle=PAPER;c.fillRect(0,0,W,H);
  if(top)box(c,0,0,W,10,color,0);
  const k=wrap(ch.kicker.toUpperCase(),F.mono(phone?12:13),inner-24);box(c,m,y,inner,k.length*19+14,color,6);k.forEach((l,i)=>{c.font=F.mono(phone?12:13);c.fillStyle=onCol(color);c.fillText(l,m+12,y+22+i*19)});y+=k.length*19+14+(phone?16:24)*f;
  const hs=f*(top?(phone?36:Math.min(58,W*.092)):(phone?28:Math.min(38,W*.062)));
  y=words(c,ch.title,F.disp(hs),hs,1.08,INK,m,y,inner)+12*f;
  const ls=Math.max(15,f*(top?(phone?18:20):(phone?17:18)));y=words(c,ch.line,F.body(ls,600),ls,1.42,INK,m,y,inner)+(phone?12:18)*f;
  if(ch.proof){meas.font=F.disp(100);const s=Math.min((phone?58:92)*f*f,100*(inner-4)/meas.measureText(ch.big).width);c.font=F.disp(s);c.fillStyle=color;c.fillText(ch.big,m-2,y+s*.88);y+=s*1.04;const ps=Math.max(14,(phone?15:16)*f);y=words(c,ch.proof,F.body(ps,600),ps,1.38,INK,m,y,inner)+12*f}
  if(top){ /* what it consists of, at a glance */
    const rh=(phone?28:34)*f,need=2*rh+22;let yy=measure?y:Math.max(y,H-78-need);ch.gap=yy-y;wave(c,m,yy+4,color);yy+=16;
    ch.rows=[];ch.parts.forEach((p,i)=>{const x=m+(i%2)*(inner/2),ry=yy+Math.floor(i/2)*rh;let z=(phone?14:18)*f;c.font=F.disp(z,800);const t=`${i+1}  ${p.name}  ›`;const wd=c.measureText(t).width;if(wd>inner/2-6){z*=(inner/2-6)/wd;c.font=F.disp(z,800)}c.fillStyle=INK;c.fillText(t,x,ry+14);ch.rows.push({x,y:ry-6,w:inner/2-4,h:rh})});
    return y+need;
  }
  if(!measure){if(ch.pic)ch.picRect=shotImg(c,ch.pic,m,y+4,inner,H-y-86,ch.cap);else if(ch.flow)flow(c,ch.flow,m,y+4,inner,H-y-86,color,ch.shot);else art(c,ch.shotKind,m,y+4,inner,H-y-86,color,ch.shot)}
  return y+110;
}
/* one inside panel: number, name, one picture, one short line */
function paintPart(c,ch,i,w,h){
  const p=ch.parts[i],m=Math.max(16,w*.075),inner=w-m*2;c.fillStyle=i%2?'#efe8da':PAPER;c.fillRect(0,0,w,h);box(c,0,0,w,10,ch.color,0);
  const tight=!phone&&ch.parts.some(q=>q.pic&&h-34-58-wrap(q.name,F.disp(Math.min(30,w*.092)),inner).length*34-10-wrap(q.line,F.body(Math.max(15,Math.min(18,w*.056)),600),inner).length*26-14-66<90);
  let y=phone?24:tight?18:34;c.font=F.disp(phone?30:tight?24:40);c.fillStyle=ch.color;c.fillText(String(i+1),m,y+(tight?20:34));y+=phone?44:tight?26:58;
  const ts=Math.max(20,Math.min(phone?24:30,w*.092));y=words(c,p.name,F.disp(ts),ts,1.12,INK,m,y,inner)+10;
  const bs=Math.max(15,Math.min(18,w*.056));y=words(c,p.line,F.body(bs,600),bs,1.42,INK,m,y,inner)+14;
  const moreH=ch.nomore?6:48;
  if(p.list){const rh=Math.min(46,(h-y-moreH-16)/p.list.length);p.list.forEach((t,k)=>{box(c,m,y+k*rh,inner,rh-8,'#e6ddcb',8);box(c,m,y+k*rh,7,rh-8,ch.color,3);let z=Math.min(17,w*.052);c.font=F.disp(z,800);c.fillStyle=INK;c.fillText(t,m+18,y+k*rh+(rh-8)/2+z*.34)})}
  else if(p.pic)p.picRect=shotImg(c,p.pic,m,y,inner,h-y-moreH-18,p.cap);
  else if(p.flow)flow(c,p.flow,m,y,inner,h-y-moreH-18,ch.color);
  else art(c,p.shotKind,m,y,inner,h-y-moreH-18,ch.color,w<260?'Placeholder':'Placeholder picture');
  if(!ch.nomore){box(c,m,h-moreH-6,inner,38,INK,19);c.font=F.mono(13);c.fillStyle='#fff';c.textAlign='center';c.fillText('READ MORE  +',w/2,h-moreH+18);c.textAlign='left'}
}
function layout(){
  chapters=$$('[data-ch]').map(sec=>{const q=s=>sec.querySelector('.cover '+s);return {id:sec.dataset.ch,name:sec.dataset.name,color:sec.dataset.color,top:sec.dataset.rank==='top',
    nomore:!!sec.dataset.nomore,kicker:q('.kicker').textContent,title:q('h2').textContent,line:q('.line').textContent,proof:q('.proof')?.textContent,big:q('.proof')?.dataset.big,shot:q('.shot')?.textContent,shotKind:q('.shot')?.dataset.shot,flow:q('.shot')?.dataset.flow?.split('|'),pic:q('.pic')?.getAttribute('src'),cap:q('.pic')?.dataset.cap,link:q('.picfig a'),
    parts:$$('article',sec).map(a=>({list:a.dataset.list?.split('|'),name:a.dataset.part,shotKind:a.dataset.shot,flow:a.dataset.flow?.split('|'),pic:a.querySelector('.pic')?.getAttribute('src'),cap:a.querySelector('.pic')?.dataset.cap,link:a.querySelector('.picfig a'),line:a.querySelector('.line').textContent,more:a.querySelector('.more').innerHTML}))}});
  const full=Math.round(phone?clamp(vh-238,430,600):clamp(vh-232,440,640));
  chapters.forEach(c=>c.h=c.top?full:Math.round(Math.max(phone?390:360,full*.74)));H=full;
  HERO=phone?{len:Math.round(vh*.9),along:false}:{len:1240,along:true,h1:'',sub:''};
  HERO.lines=$('[data-hero] h1').textContent.split(/(?<=,)\s+/);HERO.facts=$('[data-hero] .facts').innerHTML.split(/<br\s*\/?>/);HERO.nosy=$('[data-hero] .nosy').textContent;HERO.sub=$('[data-hero] .sub').textContent;
  ops=[];if(phone){let k=1,h=heroItems(k,W-44,true);const sk=window.peek?peek.room(vh,h.tall):0;while(h.tall>vh-208-sk&&k>.6){k-=.04;h=heroItems(k,W-44,true)}
    const top=Math.max(HERO.len*.46-(vh/2-70)/.96,HERO.len*.46-26-(h.tall+sk)/2),ar=innerWidth>600?.8125:690/760;
    HERO.sk=sk?{w:sk*ar,h:sk,x:W-14-sk*ar,y:top}:null;ops.push({y0:top,y1:top+sk+h.tall,d:c=>heroPaint(c,h.list,22,top+sk)});HERO.textEnd=top+sk+h.tall}
  let y=HERO.len;
  chapters.forEach((ch,i)=>{
    const G=i?560:320;
    if(i){const bh=190,top=y+(G-bh)/2;ops.push({y0:top,y1:top+bh,d:c=>{box(c,0,top,W,bh,ch.color,0);c.textAlign='center';c.fillStyle=onCol(ch.color);const z=phone?36:52;c.font=F.disp(z);c.fillText(ch.name,W/2,top+bh/2+z*.34);c.textAlign='left'}})}
    y+=G;const h=ch.h;ch.start=y;ch.end=y+h;ch.mid=y+h/2;
    const y0=y;ops.push({y0,y1:y0+h,d:c=>{c.translate(0,y0);paintCover(c,ch)}});y+=h;
  });
  TOTAL=y+900;
}
function mkTex(cv){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,cv);gl.generateMipmap(gl.TEXTURE_2D);
  for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
  const a=gl.getExtension('EXT_texture_filter_anisotropic');if(a)gl.texParameterf(gl.TEXTURE_2D,a.TEXTURE_MAX_ANISOTROPY_EXT,8);return t}
function cvs(w,h){const c=document.createElement('canvas');c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);const x=c.getContext('2d');x.scale(dpr,dpr);x.fillStyle=PAPER;x.fillRect(0,0,w,h);x.textBaseline='alphabetic';return [c,x]}

/* hero: facts, headline, the handwritten aside, then the sentence. Words come from the page. */
function heroItems(k,max,ph){
  let fitW=44;const wide=n=>{meas.font=F.disp(n);return Math.max(...HERO.lines.map(l=>meas.measureText(l).width))};while(wide(fitW)>max&&fitW>24)fitW--;
  const ls=ph?12.5:Math.max(19,20*k),hs=ph?fitW*Math.min(1,k/.9):84*k,ns=(ph?Math.max(24,30*k):40*k)*1.4,bs=ph?Math.max(15.5,18*k):Math.max(26,28*k),g=ph?k*1.1:k;
  const facts={t:HERO.facts.map(l=>l.toUpperCase()),f:F.mono(ls),s:ls,lh:1.65,c:'#575145'};
  const h1={t:HERO.lines,f:F.disp(hs),s:hs,lh:1.08,c:INK,gap:24*g};
  const nosy={t:[HERO.nosy],f:`600 ${ns}px Caveat`,s:ns,lh:1,c:'#e92420',gap:30*g};
  const rest={t:[HERO.sub],f:F.body(bs),s:bs,lh:1.5,c:INK,gap:18*g,max:ph?max:640*Math.max(.72,k)};
  meas.font=nosy.f;const over=meas.measureText(HERO.nosy).width/max;if(over>1){nosy.s/=over*1.02;nosy.f=`600 ${nosy.s}px Caveat`}
  const list=[facts,h1,nosy,rest];let tall=0;
  for(const it of list){it.lines=it.t.flatMap(l=>wrap(l,it.f,Math.min(it.max||max,max)));it.h=it.lines.length*it.s*it.lh;tall+=(it.gap||0)+it.h}
  return {list,tall};
}
function heroPaint(x,list,L,y){for(const it of list){y+=it.gap||0;x.font=it.f;x.fillStyle=it.c;it.lines.forEach((l,i)=>x.fillText(l,L,y+i*it.s*it.lh+it.s*.9));y+=it.h}}
function buildTiles(){
  tiles.forEach(t=>gl.deleteTexture(t.tex));tiles=[];let s=0;
  if(HERO.along){const [c,x]=cvs(HERO.len,W);let k=1,h=heroItems(k,820);while(h.tall>W-50&&k>.55){k-=.04;h=heroItems(k,820)}heroPaint(x,h.list,70,(W-h.tall)/2);
    const t={s0:0,s1:HERO.len,along:true,tex:mkTex(c)};tiles.push(t);s=HERO.len;
    if(window.peek){const wide=Math.max(...h.list.flatMap(it=>it.lines.map(l=>{meas.font=it.f;return meas.measureText(l).width}))),sx=Math.max(690,70+wide+28),sw=Math.min(1085-sx,(W-30)*.8125),sh=sw/.8125;peek.mount(gl,t.tex,c,x,{x:sx,y:W-sh-4,w:sw,h:sh},PAPER)}}
  while(s<TOTAL){const s1=Math.min(TOTAL,s+900),[c,x]=cvs(W,s1-s);x.translate(0,-s);for(const o of ops)if(o.y1>s-80&&o.y0<s1+80){x.save();o.d(x);x.restore()}const t={s0:s,s1,along:false,tex:mkTex(c)};tiles.push(t);if(!s&&phone&&window.peek&&HERO.sk)peek.mount(gl,t.tex,c,x,HERO.sk,PAPER);s=s1}
}
/* ---------- WebGL ---------- */
const VS=`#version 300 es
in vec3 p;in vec2 uv;in vec3 n;in float s;in float bwA;out float vW;uniform vec2 view;out vec2 vUv;out vec3 vN;out float vZ;out float vS;
void main(){float D=1500.;float w=max(.12,(D-p.z)/D);gl_Position=vec4(p.x/(view.x*.5),-p.y/(view.y*.5),(-p.z/4000.)*w,w);vUv=uv;vN=n;vZ=p.z;vS=s;vW=bwA;}`;
const FS=`#version 300 es
precision highp float;in vec2 vUv;in vec3 vN;in float vZ;in float vS;in float vW;uniform sampler2D tex,back;uniform vec3 tint;uniform float bc,bl,useBack,fogK,mode,trim,trimH,dim,fade;out vec4 o;
float h(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec3 n=normalize(vN);bool front=gl_FrontFacing;vec3 c;
 if(mode>.5){c=front?texture(tex,vUv,-.4).rgb:texture(back,vec2(1.-vUv.x,vUv.y),-.4).rgb;}
 else if(front){c=texture(tex,vUv,-.4).rgb;}
 else{float v=(vS-bc)/bl+.5;if(useBack>.5&&v>0.&&v<1.){c=texture(back,vec2(vW,v),-.4).rgb;}else c=tint;}
 float facing=abs(n.z);vec3 L=normalize(vec3(-.35,-.5,.8));float d=abs(dot(n,L));
 float lit=mix(.46+.62*d,1.,smoothstep(.93,.999,facing));
 float sheen=pow(1.-facing,3.)*.16;
 c=c*lit+sheen+(h(gl_FragCoord.xy)-.5)*.028;
 float fog=clamp((-vZ-90.)/620.,0.,1.)*fogK;
 float gone=mode>.5?0.:trim*smoothstep(trimH-1.,trimH+40.,abs(vS-bc));if(gone>.995)discard;
 o=vec4(mix(c,vec3(.098),max(max(fog,gone),max(dim,fade))),1.);}`;
function sh(t,src){const s=gl.createShader(t);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s}
const prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,VS));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(prog);gl.useProgram(prog);
const U=Object.fromEntries(['view','tex','back','tint','bc','bl','useBack','fogK','mode','trim','trimH','dim','fade'].map(n=>[n,gl.getUniformLocation(prog,n)]));
const M=22, STEP=7;
const vbo=gl.createBuffer(),ibo=gl.createBuffer(),vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);
const stride=10*4;[['p',3,0],['uv',2,3],['n',3,5],['s',1,8],['bwA',1,9]].forEach(([n,sz,off])=>{const l=gl.getAttribLocation(prog,n);if(l>=0){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,sz,gl.FLOAT,false,stride,off*4)}});
gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibo);

/* ---------- the shape of the sheet for one moment ---------- */
const rot=(v,k,a)=>{const c=Math.cos(a),s=Math.sin(a),d=(k[0]*v[0]+k[1]*v[1]+k[2]*v[2])*(1-c);return[v[0]*c+(k[1]*v[2]-k[2]*v[1])*s+k[0]*d,v[1]*c+(k[2]*v[0]-k[0]*v[2])*s+k[1]*d,v[2]*c+(k[0]*v[1]-k[1]*v[0])*s+k[2]*d]};
function phi(s,P){
  const d=s-P.anchor, over=d>0?d-P.fa:-d-P.fb;
  let a=0;
  if(over>0){const q=over/P.R;a=-Math.sign(d)*Math.min(P.maxA,q*q/(1+q));}            /* curl away from the reader */
  if(over>0&&P.wave){a+=Math.sin(over/170-P.t*P.speed)*P.wave*Math.min(1,over/160)}
  if(P.sway)a+=Math.sin(s/230-P.t*P.speed*1.8)*P.sway;
  return a;
}
function shape(P){
  const lo=Math.max(0,P.anchor-P.reach), hi=Math.min(TOTAL,P.anchor+P.reach);
  const ss=new Set([lo,hi,clamp(P.anchor,lo,hi)]);for(let s=lo;s<hi;s+=P.step)ss.add(s);for(const t of tiles){if(t.s0>lo&&t.s0<hi)ss.add(t.s0)}
  const S=[...ss].sort((a,b)=>a-b);
  const pts=new Array(S.length);const i0=S.indexOf(clamp(P.anchor,lo,hi));
  const a0=S[i0]-P.anchor;pts[i0]=[a0,0];
  for(let i=i0+1;i<S.length;i++){const ds=S[i]-S[i-1],f=phi((S[i]+S[i-1])/2,P);pts[i]=[pts[i-1][0]+Math.cos(f)*ds,pts[i-1][1]+Math.sin(f)*ds]}
  for(let i=i0-1;i>=0;i--){const ds=S[i+1]-S[i],f=phi((S[i]+S[i+1])/2,P);pts[i]=[pts[i+1][0]-Math.cos(f)*ds,pts[i+1][1]-Math.sin(f)*ds]}
  return {S,pts};
}
function twistAt(s,P){
  const d=s-P.anchor, over=d>0?d-P.fa:-d-P.fb;let a=0;
  if(over>0)a+=Math.sign(d)*P.twist*ease(over/620);
  if(P.spin){const k=clamp(P.spin*1.7-.7*clamp((d+700)/1400));a+=Math.PI*2*ease(k)}
  return a;
}
function frame(s,a,z,tan,P){   /* turn a point on the centre line into world space: edges at c=-W/2 and +W/2 */
  const cross=rot([0,1,0],tan,twistAt(s,P));
  return {c:[a+P.shift,0,z],cross};
}
function world(v,P){
  let [x,y,z]=v;
  const cr=Math.cos(P.roll),sr=Math.sin(P.roll);[x,y]=[x*cr-y*sr,x*sr+y*cr];
  const cy=Math.cos(P.yaw),sy=Math.sin(P.yaw);[x,z]=[x*cy+z*sy,-x*sy+z*cy];
  const cp=Math.cos(P.pitch),sp=Math.sin(P.pitch);[y,z]=[y*cp-z*sp,y*sp+z*cp];
  return [x*P.zoom+P.ox,y*P.zoom+P.oy,z*P.zoom];
}
function draw(P){
  const {S,pts}=shape(P);const n=S.length;const V=new Float32Array(n*(M+1)*10);const grid=[];
  for(let i=0;i<n;i++){
    const a=pts[Math.max(0,i-1)],b=pts[Math.min(n-1,i+1)];let tx=b[0]-a[0],tz=b[1]-a[1];const L=Math.hypot(tx,tz)||1;const tan=[tx/L,0,tz/L];
    const {c,cross}=frame(S[i],pts[i][0],pts[i][1],tan,P);
    const nrm=[tan[1]*cross[2]-tan[2]*cross[1],tan[2]*cross[0]-tan[0]*cross[2],tan[0]*cross[1]-tan[1]*cross[0]];
    const o=world([c[0],c[1],c[2]],P),e=world([c[0]+nrm[0],c[1]+nrm[1],c[2]+nrm[2]],P);
    let nx=e[0]-o[0],ny=e[1]-o[1],nz=e[2]-o[2];const nl=Math.hypot(nx,ny,nz)||1;
    grid.push([]);
    for(let j=0;j<=M;j++){const k=(j/M-.5)*W;const q=world([c[0]+cross[0]*k,c[1]+cross[1]*k,c[2]+cross[2]*k],P);grid[i].push(q);
      V.set([q[0],q[1],q[2],0,0,nx/nl,ny/nl,nz/nl,S[i],j/M],(i*(M+1)+j)*10)}
  }
  lastShape={S,pts,grid};
  gl.uniform2f(U.view,vw,vh);gl.uniform1i(U.tex,0);gl.uniform1i(U.back,1);
  gl.uniform1f(U.bc,P.anchor);gl.uniform1f(U.bl,1);gl.uniform1f(U.useBack,0);gl.uniform1f(U.fogK,P.fog);gl.uniform1f(U.mode,0);gl.uniform1f(U.trim,P.trim||0);gl.uniform1f(U.trimH,H/2);gl.uniform1f(U.dim,0);gl.uniform1f(U.fade,0);
  gl.uniform3f(U.tint,...P.tint);
  gl.activeTexture(gl.TEXTURE0);
  for(const t of tiles){
    let i=S.findIndex(s=>s>=t.s0-.01);if(i<0||S[i]>=t.s1)continue;let j=i;while(j+1<n&&S[j+1]<=t.s1+.01)j++;if(j<=i)continue;
    const count=j-i+1,tv=new Float32Array(count*(M+1)*10);tv.set(V.subarray(i*(M+1)*10,(j+1)*(M+1)*10));
    const I=[];
    for(let r=0;r<count;r++)for(let c=0;c<=M;c++){const at=(r*(M+1)+c)*10,u=(S[i+r]-t.s0)/(t.s1-t.s0),w=c/M;
      if(t.along){tv[at+3]=u;tv[at+4]=w}else{tv[at+3]=1-w;tv[at+4]=u}}
    for(let r=0;r<count-1;r++)for(let c=0;c<M;c++){const a=r*(M+1)+c,b=a+M+1;I.push(a,a+1,b,b,a+1,b+1)}
    gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferData(gl.ARRAY_BUFFER,tv,gl.STREAM_DRAW);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(I),gl.STREAM_DRAW);
    gl.bindTexture(gl.TEXTURE_2D,t.tex);gl.drawElements(gl.TRIANGLES,I.length,gl.UNSIGNED_SHORT,0);
  }
}

let lastShape=null;
/* ---------- the gatefold (wide screens) and the stacked folds (phones) ---------- */
let gate=null;
function tex2d(w,h,paint){const [c,x]=cvs(w,h);paint(x);return mkTex(c)}
function buildGate(i){
  freeGate();const ch=chapters[i],H=ch.h;
  const cover=tex2d(W,H,x=>paintCover(x,ch));
  const half=(from)=>tex2d(W/2,H,x=>{x.translate(-from,0);paintCover(x,ch);x.setTransform(dpr,0,0,dpr,0,0);const g=x.createLinearGradient(from?0:W/2,0,from?26:W/2-26,0);g.addColorStop(0,'rgba(0,0,0,.14)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,W/2,H)});
  if(phone){PH=Math.round(clamp(vh*.48,350,390));gate={i,ch,cover,parts:ch.parts.map((p,k)=>tex2d(W,PH,x=>paintPart(x,ch,k,W,PH)))}}
  else{PW=W/2;gate={i,ch,cover,L:half(0),R:half(W/2),parts:ch.parts.map((p,k)=>tex2d(PW,H,x=>paintPart(x,ch,k,PW,H))),
    base:tex2d(W,H,x=>{paintPart(x,ch,1,PW,H);x.translate(PW,0);paintPart(x,ch,2,PW,H);x.setTransform(dpr,0,0,dpr,0,0);x.fillStyle='rgba(0,0,0,.18)';x.fillRect(W/2-1,0,2,H)})}}
}
function freeGate(){if(!gate)return;[gate.cover,gate.L,gate.R,gate.base,...gate.parts].forEach(t=>t&&gl.deleteTexture(t));gate=null}
/* draw one strip of paper: pt(a,b) gives the 3D point, a across 0..1, b down 0..1 */
function strip(pt,uv,tf,tb,dim,fade,na=26,nb=2){
  const V=new Float32Array((na+1)*(nb+1)*10),I=[];
  for(let r=0;r<=nb;r++)for(let c=0;c<=na;c++){const a=c/na,b=r/nb,p=pt(a,b),px=pt(Math.min(1,a+.01),b),mx_=pt(Math.max(0,a-.01),b),py=pt(a,Math.min(1,b+.01)),my_=pt(a,Math.max(0,b-.01));
    const u=[px[0]-mx_[0],px[1]-mx_[1],px[2]-mx_[2]],v=[py[0]-my_[0],py[1]-my_[1],py[2]-my_[2]];const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1,t=uv(a,b);
    V.set([p[0],p[1],p[2],t[0],t[1],n[0]/l,n[1]/l,n[2]/l,0,0],(r*(na+1)+c)*10)}
  for(let r=0;r<nb;r++)for(let c=0;c<na;c++){const a=r*(na+1)+c,d=a+na+1;I.push(a,d,a+1,d,d+1,a+1)}
  gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferData(gl.ARRAY_BUFFER,V,gl.STREAM_DRAW);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(I),gl.STREAM_DRAW);
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,tb);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tf);
  gl.uniform1f(U.dim,dim);gl.uniform1f(U.fade,fade);gl.drawElements(gl.TRIANGLES,I.length,gl.UNSIGNED_SHORT,0);
}
/* a bent strip of fixed length: walk along it, changing only the angle */
function arc(len,angle){const N=60,pts=[[0,0]];for(let i=1;i<=N;i++){const a=angle((i-.5)/N);pts.push([pts[i-1][0]+Math.cos(a)*len/N,pts[i-1][1]+Math.sin(a)*len/N])}return d=>{const f=clamp(d/len)*N,i=Math.min(N-1,Math.floor(f)),k=f-i;return[lerp(pts[i][0],pts[i+1][0],k),lerp(pts[i][1],pts[i+1][1],k)]}}
let cam={z:1,x:0,y:0},camTo={z:1,x:0,y:0};
const fitZoom=()=>Math.min(1,(vw-56)/(W*2));
const gateY=()=>phone?-14:-6;
function drawGate(g,scrollTop){
  const H=gate.ch.h;
  gl.useProgram(prog);gl.uniform2f(U.view,vw,vh);gl.uniform1i(U.tex,0);gl.uniform1i(U.back,1);gl.uniform1f(U.mode,1);gl.uniform1f(U.trim,0);gl.uniform1f(U.fogK,0);gl.uniform1f(U.useBack,0);
  const cy=gateY();
  if(!phone){
    const e=ease(g), zf=lerp(1,fitZoom(),ease(clamp(g*1.25)));
    const Z=zf*cam.z, tx=cam.x, ty=cy+cam.y;
    const T=(x,y,z)=>[x*Z+tx,y*Z+ty,z*Z];
    const dimOf=k=>focus<0?0:(focus===k?0:.62*focusK);
    /* base: parts 2 and 3, underneath the two flaps */
    strip((a,b)=>T((a-.5)*W,(b-.5)*H,0),(a,b)=>[a,b],gate.base,gate.base,0,0,2);
    if(focus>=0){for(const k of [1,2])if(k!==focus)strip((a,b)=>T((k-2)*PW+a*PW,(b-.5)*H,.6),(a,b)=>[a,b],gate.parts[k],gate.parts[k],dimOf(k),0,2)}
    for(const side of [-1,1]){
      const o=ease(clamp(side<0?g*1.22:(g-.18)*1.22)), ang=o*(Math.PI-.07), bend=Math.sin(Math.PI*o)*.62;
      const curve=arc(PW,t=>ang+bend*(t-.5));
      const part=side<0?0:3;
      strip((a,b)=>{const d=side<0?a*PW:(1-a)*PW;const [along,zz]=curve(d);const x=side<0?-W/2+along:W/2-along;return T(x,(b-.5)*H,zz+1.5*(1-o))},
        (a,b)=>[a,b], side<0?gate.L:gate.R, gate.parts[part], dimOf(part),0);
    }
  } else {
    const o=ease(g);
    const top=-H/2+lerp(0,(-vh/2+118)-(-H/2+cy),o);
    const T=(x,y,z)=>[x,y+cy-scrollTop*o,z];
    let y=top,z=-2;
    for(let k=0;k<4;k++){
      const th=(1-ease(clamp(o*1.5-k*.14)))*1.46*(k%2?1:-1)+(k%2?.035:-.035)*o;
      const y0=y,z0=z,c=Math.cos(th),s=Math.sin(th);
      strip((a,b)=>T((a-.5)*W,y0+c*b*PH,z0+s*b*PH-k*.4),(a,b)=>[a,b],gate.parts[k],gate.parts[k],focus<0||focus===k?0:.55*focusK,clamp(1-o*3),2,10);
      y=y0+c*PH;z=z0+s*PH;
    }
    /* the highlight lifts off the top like a calendar page */
    if(o<.62){const q=ease(o/.62),ang=Math.PI/2+q*.95,curve=arc(H,t=>ang+q*.35*t);
      strip((a,b)=>{const p=curve(b*H);return [(a-.5)*W*(1-.04*q),-H/2+cy+p[1]-q*70,p[0]+3]},(a,b)=>[a,b],gate.cover,gate.cover,0,clamp(q*1.35-.2),2,24)}
  }
}
/* ---------- scroll: each highlight rests, then the sheet travels to the next ---------- */
function buildPath(){
  intro=vh*1.15;segs=[];let y=intro;
  chapters.forEach((ch,i)=>{segs.push({type:'hold',i,y0:y,y1:y+vh*.5});y+=vh*.5;if(i<chapters.length-1){segs.push({type:'move',i,y0:y,y1:y+vh*1.25});y+=vh*1.25}});
  segs.push({type:'end',y0:y,y1:y+vh*.95});trackLen=y+vh*.95;
}
function where(y){
  if(y<intro){const k=y/intro;return {k:ease(k),anchor:lerp(phone?HERO.len*.46:470,chapters[0].mid,ease(k)),ci:k>.9?0:-1,gp:0,gi:0,end:0,rest:false}}
  for(const s of segs){ if(y<=s.y1||s.type==='end'){const p=clamp((y-s.y0)/(s.y1-s.y0));
    if(s.type==='hold')return {k:1,anchor:chapters[s.i].mid,ci:s.i,gp:0,gi:0,end:0,rest:true};
    if(s.type==='move')return {k:1,anchor:lerp(chapters[s.i].mid,chapters[s.i+1].mid,ease(p)),ci:p<.5?s.i:s.i+1,gp:p,gi:s.i+1,end:0,rest:false};
    return {k:1,anchor:chapters[chapters.length-1].mid,ci:chapters.length-1,gp:0,gi:0,end:p,rest:p<.02}}}
}
const restAt=i=>{const s=segs.find(s=>s.type==='hold'&&s.i===i);return Math.round((s.y0+s.y1)/2)};
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
let target=0,cur=0,born=null,mx=0,my=0,smx=0,smy=0,phase=0;
function pose(y,t){
  const w=where(y),k=w.k;
  H=w.gi?lerp(chapters[w.gi-1].h,chapters[w.gi].h,ease(w.gp)):chapters[Math.max(0,w.ci)].h;if(op.to||op.v>0)H=chapters[op.i].h;
  const read={fa:H/2+2,fb:H/2+2,R:105,maxA:2.0,twist:0,wave:0,speed:.5,sway:0,roll:Math.PI/2,yaw:phone?0:-.07,pitch:0,zoom:1,ox:0,oy:gateY(),shift:0,spin:0,pleat:0};
  const hero=phone?{...read,fa:HERO.len*.32,fb:HERO.len*.32,R:300,maxA:1.1,wave:.2,speed:1.1,twist:1.5,zoom:.96,oy:10}
    :{fa:405,fb:420,R:345,maxA:1.2,twist:2.9,wave:.42,speed:1.1,sway:0,roll:-.055,yaw:-.16,pitch:.05,zoom:Math.min(.84,vw/1680),ox:-vw*.07,oy:vh*.03,shift:0,spin:0,pleat:0};
  const P={};for(const key in read)P[key]=lerp(hero[key]??0,read[key],k);
  const swing=Math.sin(Math.PI*k);
  P.yaw+=-.42*swing;P.pitch+=.16*swing;P.zoom*=1-.26*swing;P.R=lerp(P.R,380,swing);P.maxA=lerp(P.maxA,1.1,swing);P.twist=lerp(P.twist,1.4,swing);
  const gap=w.gi?Math.pow(Math.sin(Math.PI*w.gp),1.2):0;
  if(gap){const s=w.gi===1?1:-1;P.zoom*=1-.31*gap;P.roll+=-s*(s>0?.42:.55)*gap;P.yaw+=s*.48*gap;P.pitch+=(s>0?.12:.2)*gap;P.R=lerp(P.R,400,gap);P.maxA=lerp(P.maxA,1.15,gap);P.twist=s*2.1*gap;P.wave=.1*gap;P.fa*=1-.3*gap;P.fb*=1-.3*gap}
  let anchor=w.anchor;const o=ease(w.end);
  if(o>0){const from=chapters[0].start-250,to=chapters[chapters.length-1].end+150,len=to-from;anchor=lerp(w.anchor,(from+to)/2,o);
    const z=phone?(vh*.7)/len:(vw*.86)/len;
    const big={fa:len/2,fb:len/2,R:260,maxA:1.4,twist:2.2,wave:.62,speed:.5,sway:phone?.48:.5,roll:phone?1.28:-.13,yaw:phone?-.46:-.42,pitch:phone?.1:.4,zoom:z,ox:phone?0:-vw*.025,oy:phone?vh*.14:vh*.1,shift:0,spin:0,pleat:0};
    const sp=P.speed,z0=P.zoom;for(const key in big)P[key]=lerp(P[key],big[key],o);P.speed=sp;P.zoom=Math.exp(lerp(Math.log(z0),Math.log(z),o))}
  /* opening a highlight: the long sheet lies flat and its tails roll away, leaving exactly the face of the gatefold */
  const flat=ease(clamp(op.v/.28));
  if(flat>0){P.yaw=lerp(P.yaw,0,flat);P.pitch*=1-flat;P.zoom=lerp(P.zoom,1,flat);P.ox*=1-flat;P.oy=lerp(P.oy,gateY(),flat);P.roll=lerp(P.roll,Math.PI/2,flat);P.maxA=lerp(P.maxA,2.5,flat);P.R=lerp(P.R,90,flat);P.fa=lerp(P.fa,H/2+2,flat);P.fb=lerp(P.fb,H/2+2,flat)}
  P.trim=flat;
  P.anchor=anchor;P.t=phase;P.reach=o>0?lerp(1500,TOTAL,Math.min(1,o*1.6)):1500;P.step=o>0?lerp(STEP,16,o):STEP;P.fog=(1-.75*o)*(1-flat);
  const e=ease(clamp((t-born)/1.9));
  if(e<1&&y<intro*.5){P.fa*=lerp(.8,1,e);P.fb*=lerp(.65,1,e);P.zoom*=lerp(.74,1,e);P.yaw+=-.5*(1-e);P.twist+=.6*(1-e);P.wave+=.14*(1-e)}
  const loose=Math.max(1-k,gap)*(1-o)*(1-flat);P.yaw+=smx*.11*loose;P.pitch+=smy*.08*loose;
  P.flip=0;P.tint=hex(chapters[Math.max(0,w.gi?(w.gp<.5?w.gi-1:w.gi):w.ci)].color);
  return {P,w,o,gap};
}
/* ---------- opening and closing ---------- */
const op={v:0,to:0,i:-1,then:null};let pendingPart=-1,closeScroll=0;let focus=-1,focusK=0,returnFocus=null;
const spread=$('#spread'),inner=$('#spreadInner'),foldBtn=$('#foldBtn'),unfoldBtn=$('#unfoldBtn'),slip=$('#slip'),tabs=$('#tabs'),labels=$('#labels'),hint=$('#hint'),endEl=$('#end');
function openCh(i,part=-1){if(op.to||op.v>0)return;window.nudge?.done('unfold');pendingPart=part;closeScroll=0;returnFocus=document.activeElement;const y=restAt(i);scrollTo(0,y);target=cur=y;buildGate(i);op.i=i;op.to=1;document.body.classList.add('open');}
function closeCh(then){if(!op.to){return}closeSlip();closeScroll=spread.scrollTop;op.then=typeof then==='function'?then:null;op.to=0;spread.hidden=true;foldBtn.hidden=true;inner.textContent=''}
function picLink(from,r,x,y,z){const a=document.createElement('a');a.className='picLink';a.href=from.href;a.target='_blank';a.rel='noopener';a.setAttribute('aria-label',from.dataset.name+', opens in a new tab');a.title=from.dataset.name;Object.assign(a.style,{left:x+r.x*z+'px',top:y+r.y*z+'px',width:r.w*z+'px',height:r.h*z+'px'});const g=!matchMedia('(prefers-reduced-motion: reduce)').matches&&window.ROLL&&ROLL[r.src];if(g){const im=new Image(),bx=document.createElement('span');im.src=g;im.alt='';Object.assign(bx.style,{position:'absolute',left:'0',top:'0',width:'100%',height:(r.h-r.bh)*z+'px',background:r.fill,borderRadius:`${10*z}px ${10*z}px 0 0`,boxSizing:'border-box',border:'1px solid #c4b9a1',borderBottom:'0'});Object.assign(im.style,{position:'absolute',left:((r.ix-r.x)*z-1)+'px',top:((r.iy-r.y)*z-1)+'px',width:r.iw*z+'px',height:r.ih*z+'px'});bx.appendChild(im);a.appendChild(bx)}return a}
function placeHits(){
  inner.textContent='';const ch=chapters[op.i],cy=gateY(),H=ch.h;spread.hidden=false;foldBtn.hidden=false;spread.setAttribute('aria-label',ch.name+', unfolded');spread.scrollTop=0;
  const need=phone?118+4*PH+120:vh;inner.style.height=need+'px';
  ch.parts.forEach((p,k)=>{const b=document.createElement(ch.nomore?'div':'button');if(ch.nomore){b.className='hit';b.tabIndex=0;b.setAttribute('role','group');b.setAttribute('aria-label',`Part ${k+1}, ${p.name}. ${p.line}`)}else{b.type='button';b.setAttribute('aria-label',`Part ${k+1}, ${p.name}. ${p.line} ${p.list?'Includes '+p.list.join(', ')+'. ':''}Read more`)}
    let x,y,w,h;if(phone){x=(vw-W)/2;y=118+k*PH;w=W;h=PH}else{const z=fitZoom();w=PW*z;h=H*z;x=vw/2+(k-2)*PW*z;y=vh/2+cy-h/2}
    Object.assign(b.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});if(!ch.nomore)b.onclick=()=>openSlip(k,b);inner.appendChild(b)});
  /* each link sits right after its own part, so Tab goes part, picture, next part */
  ch.parts.forEach((p,k)=>{if(!p.picRect||!p.link)return;const z=phone?1:fitZoom();inner.querySelectorAll(':scope>button,:scope>.hit')[k].after(picLink(p.link,p.picRect,phone?(vw-W)/2:vw/2+(k-2)*PW*z,phone?118+k*PH:vh/2+cy-H*z/2,z))});
  if(pendingPart>=0&&!ch.nomore){openSlip(pendingPart,inner.querySelectorAll(':scope>button,:scope>.hit')[pendingPart])}else (ch.nomore?foldBtn:inner.firstChild).focus({preventScroll:true});pendingPart=-1;
}
const KIND={why:'why',next:'next',changed:'changed'};
function closeNote(){const o=$('#slipBody .mk[aria-expanded="true"]');if(!o)return false;o.setAttribute('aria-expanded','false');document.getElementById(o.getAttribute('aria-controls')).hidden=true;o.focus({preventScroll:true});requestAnimationFrame(cue);return true}
function wireNotes(){let n=0;$$('#slipBody aside.note').forEach(a=>{const id='note'+(++n);const b=document.createElement('button');b.type='button';b.className='mk';b.dataset.kind=a.dataset.kind;b.setAttribute('aria-expanded','false');b.setAttribute('aria-controls',id);
  b.innerHTML='<span class="mkk" aria-hidden="true">'+(KIND[a.dataset.kind]||'note')+'</span><span class="mkt">'+a.dataset.label+'</span><span class="sr"> ('+a.dataset.kindname+')</span>';
  a.id=id;a.hidden=true;a.setAttribute('aria-label',a.dataset.kindname);a.before(b);
  b.onclick=()=>{window.nudge?.done('marks');const was=b.getAttribute('aria-expanded')==='true';const o=$('#slipBody .mk[aria-expanded="true"]');if(o){o.setAttribute('aria-expanded','false');document.getElementById(o.getAttribute('aria-controls')).hidden=true}
    if(!was){b.setAttribute('aria-expanded','true');a.hidden=false;a.style.animation='none';void a.offsetWidth;a.style.animation='';setTimeout(()=>slip.scrollTo({top:Math.max(0,b.offsetTop-80),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}),60)}requestAnimationFrame(cue)}})}
function openSlip(k,btn){window.nudge?.done('read');const ch=chapters[op.i],p=ch.parts[k];focus=k;slip.hidden=false;$('#slipBody').innerHTML=`<h3>${p.name}</h3><p><b>${p.line}</b></p>${p.more}`;slip.style.animation='none';void slip.offsetWidth;slip.style.animation='';
  if(!phone){const z=fitZoom(),centre=(k-1.5)*PW,s=Math.min(1.1,(vh-190)/(H*z));camTo={z:s,x:(vw*.3-vw/2)-centre*z*s,y:0};slip.style.right='6vw';spread.style.visibility='hidden'}
  slip.dataset.from=k;slip.scrollTop=0;spread.inert=true;
  const n=ch.parts.length,nav=document.createElement('div');nav.className='slipNav';
  for(const [d,label] of [[-1,'‹ '],[1,'']]){const j=k+d;if(j<0||j>=n)continue;const b=document.createElement('button');b.type='button';b.textContent=d<0?'‹ '+ch.parts[j].name:ch.parts[j].name+' ›';b.className=d<0?'prev':'next';b.onclick=()=>openSlip(j);nav.appendChild(b)}
  $('#slipBody').appendChild(nav);wireNotes();window.nudge?.slip();requestAnimationFrame(cue);$('#slipClose').focus({preventScroll:true})}
function closeSlip(){spread.inert=false;if(slip.hidden){focus=-1;return}const k=+slip.dataset.from;slip.hidden=true;focus=-1;camTo={z:1,x:0,y:0};spread.style.visibility='';spread.classList.add('moving');(function still(){if(Math.abs(cam.z-1)<.002&&Math.abs(cam.x)<.5&&Math.abs(cam.y)<.5)spread.classList.remove('moving');else requestAnimationFrame(still)})();inner.querySelectorAll(':scope>button,:scope>.hit')[k]?.focus({preventScroll:true})}
const cue=()=>slip.classList.toggle('more',slip.scrollHeight-slip.clientHeight-slip.scrollTop>6);slip.addEventListener('scroll',cue,{passive:true});
$('#slipClose').onclick=closeSlip;foldBtn.onclick=()=>closeCh();unfoldBtn.onclick=()=>openCh(+unfoldBtn.dataset.i);
const coverHits=$('#coverHits');
addEventListener('keydown',e=>{if(e.key==='Escape'){if(!slip.hidden){if(!closeNote())closeSlip()}else closeCh()}});
/* scrolling on past the end of an opened highlight folds it back; the button and Esc still work */
let wLast=0,wSum=0,wPush=0,wLive=false,openedAt=0,swallow=false,touch=null;
const isOpen=()=>!plain&&op.to===1&&op.v===1&&!spread.hidden&&slip.hidden;
const atEnd=()=>spread.scrollTop+spread.clientHeight>=spread.scrollHeight-4;
addEventListener('wheel',e=>{
  const now=performance.now(),fresh=now-wLast>220;wLast=now;
  if(op.to)swallow=false;   /* reopened */
  if(swallow){if(fresh&&!op.to&&op.v===0)swallow=false;else{e.preventDefault();return}}
  if(!isOpen()||e.ctrlKey){wLive=false;return}
  if(fresh){if(now-wPush>700)wSum=0;wLive=atEnd()&&now-openedAt>500}   /* the swipe that reaches the end does not also fold it */
  const dy=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?vh:1);
  if(!wLive||dy<=0||Math.abs(e.deltaX)>dy){if(dy<0)wSum=0;return}
  wSum+=dy;wPush=now;if(wSum>=120){e.preventDefault();wLive=false;swallow=true;closeCh()}
},{passive:false});
addEventListener('touchstart',e=>{touch=isOpen()&&e.touches.length===1&&atEnd()&&(window.visualViewport?.scale||1)<1.05?[e.touches[0].clientX,e.touches[0].clientY]:null},{passive:true});
addEventListener('touchend',e=>{if(!touch||!isOpen())return;const t=e.changedTouches[0],up=touch[1]-t.clientY;if(up>70&&up>Math.abs(touch[0]-t.clientX)*1.5)closeCh();touch=null},{passive:true});
function go(i){const jump=()=>{labels.textContent='';scrollTo({top:restAt(i),behavior:'instant'});target=restAt(i)};if(op.to)closeCh(jump);else jump()}
function buildTabs(){tabs.textContent='';chapters.forEach((c,i)=>{const b=document.createElement('button');b.type='button';b.textContent=c.name;b.style.setProperty('--c',c.color);if(c.top)b.className='top';b.onclick=()=>{window.nudge?.done('tabs');go(i)};tabs.appendChild(b)})}
function ui(st){
  const {w,o,gap}=st,shut=op.v<.02&&!op.to;
  const ci=op.to?op.i:w.ci;
  if(ci>=0)document.documentElement.style.setProperty('--tint',chapters[ci].color);
  [...tabs.children].forEach((b,i)=>b.setAttribute('aria-current',i===ci&&o<.5?'true':'false'));
  tabs.classList.toggle('row',!phone&&(!shut||w.k<.7||o>.2));
  const canOpen=shut&&w.k>.97&&gap<.12&&o<.05&&w.ci>=0;
  unfoldBtn.hidden=!canOpen;if(canOpen){unfoldBtn.dataset.i=w.ci;const t='Unfold '+chapters[w.ci].name.toLowerCase().replace('brainknot','Brainknot');if(unfoldBtn.textContent!==t)unfoldBtn.textContent=t}
  tabs.style.visibility=(!shut&&!slip.hidden&&phone)?'hidden':'';
  document.documentElement.style.setProperty('--ub',Math.max(24,Math.round(vh/2-gateY()-H/2+16))+'px');
  const to=where(target),parked=canOpen&&w.rest&&to.rest&&to.ci===w.ci;   /* a tiny scroll inside a hold does not move the sheet */
  const listAt=parked&&chapters[w.ci].top?w.ci:-1;
  if(listAt<0){if(coverHits.childElementCount)coverHits.textContent=''}else if(!coverHits.childElementCount){const ch=chapters[listAt];(ch.rows||[]).forEach((r,k)=>{const b=document.createElement('button');b.type='button';b.setAttribute('aria-label','Unfold and read '+ch.parts[k].name);Object.assign(b.style,{left:(vw/2-W/2+r.x-6)+'px',top:(vh/2+gateY()-ch.h/2+r.y)+'px',width:r.w+'px',height:Math.max(34,r.h)+'px'});b.onclick=()=>openCh(listAt,k);coverHits.appendChild(b)})}
  const picAt=parked&&chapters[w.ci].picRect&&chapters[w.ci].link?w.ci:-1,old=$('#coverLink');
  if(old&&+old.dataset.i!==picAt)old.remove();
  if(picAt>=0&&!$('#coverLink')){const ch=chapters[picAt],a=picLink(ch.link,ch.picRect,vw/2-W/2,vh/2+gateY()-ch.h/2,1);a.id='coverLink';a.className='picLink';a.dataset.i=picAt;document.body.insertBefore(a,unfoldBtn)}
  hint.style.opacity=w.k<.08&&shut?1:0;hint.style.visibility=shut?'':'hidden';
  endEl.style.opacity=shut?clamp((o-.7)/.3):0;
  const show=o>.82&&shut;
  if(show&&!labels.childElementCount){chapters.forEach((c,i)=>{const b=document.createElement('button');b.type='button';b.textContent=c.name;b.style.borderColor=c.color;b.style.boxShadow=`5px 5px 0 ${c.color}`;b.onclick=()=>go(i);labels.appendChild(b)})}
  if(!show&&labels.childElementCount)labels.textContent='';
  if(shut&&w.k>.3)window.nudge?.moved();
  const scene=shut&&w.k<.02&&to.k<.02&&prev-born>.35?'hero':parked?'cover':op.to===1&&op.v===1&&!spread.hidden&&slip.hidden&&spread.scrollTop<8?'open':null;
  const sc=scene==='cover'?chapters[w.ci]:null;
  window.doodles?.frame({scene,phone,vw,vh,canvas,age:prev-born});
  window.nudge?.frame({scene,ci,phone,vw,vh,W,canvas,rows:!!sc?.top,t:prev,textBottom:phone?vh/2+10+(HERO.textEnd-HERO.len*.46)*.96:0,h:sc?.h,gap:sc?.gap,top:sc?vh/2+gateY()-sc.h/2:0});
  window.margin?.frame({scene,ci,phone,vw,vh,W,t:prev,color:chapters[ci]?.color});
  if(show&&lastShape){[...labels.children].forEach((b,i)=>{const c=chapters[i];const {S,grid}=lastShape;let r=0;while(r<S.length-1&&S[r]<c.mid)r++;const q=grid[r][M>>1],ww=(1500-q[2])/1500;
    let x=vw/2+q[0]/ww+(phone?(i%2?-1:1)*vw*.17:0),yy=vh/2+q[1]/ww+(phone?0:(i%2?-1:1)*Math.min(130,vh*.16));x=clamp(x,90,vw-90);if(!phone)b.className=i%2?'up':'down';b.style.left=x+'px';b.style.top=clamp(yy,phone?190:130,vh-(phone?110:125))+'px';b.style.opacity=clamp((o-.82)/.15)})}
}
addEventListener('scroll',()=>{target=scrollY},{passive:true});
addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){mx=e.clientX/vw-.5;my=e.clientY/vh-.5}},{passive:true});
let plain=false,ticking=false;
const setInert=()=>{$('#plain').inert=document.body.classList.contains('three')};
const plainLabel=()=>$('#plainBtn').textContent=plain?'3D view':(innerWidth<=400?'Text':'Plain page');
$('#plainBtn').onclick=()=>{if(op.to||op.v){op.v=op.to=0;closeSlip();spread.hidden=foldBtn.hidden=true;freeGate();document.body.classList.remove('open')}plain=!plain;document.body.classList.toggle('three',!plain);setInert();plainLabel();scrollTo(0,0);if(!plain){resize(true);start()}};
$('.mark').onclick=e=>{e.preventDefault();const top=()=>scrollTo({top:0,behavior:'smooth'});if(op.to)closeCh(top);else top()};
function resize(force){
  const nw=document.documentElement.clientWidth,nh=innerHeight;
  if(!force&&nw===vw&&Math.abs(nh-vh)<130)return;
  if(op.to||op.v){op.v=op.to=0;closeSlip();spread.hidden=foldBtn.hidden=true;freeGate();document.body.classList.remove('open')}
  const was=chapters&&state?where(cur):null;
  vw=nw;vh=nh;phone=vw<=820;W=phone?Math.round(vw-30):Math.round(Math.min(640,Math.max(430,Math.min(vw*.44,vw-600))));
  dpr=Math.min(2,devicePixelRatio||1);canvas.width=vw*dpr;canvas.height=vh*dpr;canvas.style.height=vh+'px';gl.viewport(0,0,canvas.width,canvas.height);
  layout();buildTiles();buildPath();buildTabs();plainLabel();
  document.documentElement.style.setProperty('--tabx',Math.round(Math.min(vw/2+W/2-3,vw-232))+'px');
  document.documentElement.style.setProperty('--ub',Math.max(24,Math.round(vh/2-gateY()-H/2-62))+'px');
  $('#track').style.height=(trackLen+vh)+'px';coverHits.textContent='';$('#coverLink')?.remove();
  if(was){const y=was.end>.4?trackLen:was.ci<0?0:restAt(was.ci);scrollTo({top:y,behavior:'instant'});target=cur=y}
}
let prev=0,state=null;
function tick(ms){
  requestAnimationFrame(tick);if(plain)return;
  const t=ms/1000,dt=Math.min(.05,t-prev||.016);prev=t;if(born===null)born=t;
  window.peek?.tick(t-born,scrollY,mx);
  cur+=(target-cur)*(1-Math.exp(-dt*7));if(Math.abs(target-cur)<.4)cur=target;
  const was=op.v;op.v=clamp(op.v+Math.sign(op.to-op.v)*Math.min(Math.abs(op.to-op.v),dt/1.35));
  if(op.to===1&&op.v===1&&was<1){placeHits();openedAt=performance.now();wSum=0}
  if(op.to===0&&was>0&&op.v===0){freeGate();document.body.classList.remove('open');const f=op.then;op.then=null;if(f)f();else returnFocus?.focus?.({preventScroll:true})}
  for(const k of ['z','x','y'])cam[k]+=(camTo[k]-cam[k])*(1-Math.exp(-dt*8));focusK+=((focus>=0?1:0)-focusK)*(1-Math.exp(-dt*8));
  smx+=(mx-smx)*.05;smy+=(my-smy)*.05;
  phase+=dt*Math.pow(1-(state?state.o:0),2);
  state=pose(cur,t);
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);
  const g=clamp((op.v-.28)/.72);
  if(op.v<.28||!gate)draw(state.P);else drawGate(g,op.to?spread.scrollTop:closeScroll);
  ui(state);
}
function start(){if(!ticking){ticking=true;requestAnimationFrame(tick)}}
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
Promise.all(['900 40px Fraunces','800 30px Fraunces','400 18px "Source Serif 4"','600 20px "Source Serif 4"','600 13px "IBM Plex Mono"','600 24px Caveat'].map(f=>document.fonts.load(f)).concat(Object.entries(window.PICS||{}).map(([k,v])=>{const im=new Image();im.src=v;return im.decode().then(()=>{IMGS[k]=im})}))).catch(()=>{}).then(()=>{
  if(calm||(innerHeight<520&&innerWidth>innerHeight)){plain=true;plainLabel();return}
  document.body.classList.add('three');setInert();resize(true);target=cur=scrollY;start();
});
addEventListener('resize',()=>{if(!document.body.classList.contains('three'))return;if(innerHeight<520&&innerWidth>innerHeight){$('#plainBtn').click();return}resize(false)});
window.__sheet={jump:y=>{scrollTo(0,y);target=cur=y},info:()=>({intro,trackLen,vh,vw,W,H,segs}),restAt:i=>restAt(i),skip:()=>{born=-10},state:()=>({open:op.v,focus})};
})();
