/* Handwritten nudges (option A). Decoration only: aria-hidden, never takes a click, and each one
   goes for the rest of the visit once the visitor has done the thing it points at.
   sheet.js calls frame() once per drawn frame, done() on an action and slip() when a part opens. */
(()=>{
const NS='http://www.w3.org/2000/svg', OFF='#efefef', INK='#1a1a1a', KEY='nudges-done';
let done;try{done=new Set(JSON.parse(sessionStorage.getItem(KEY)||'[]'))}catch(e){done=new Set()}
let svg=null, key='', since=0, n=0, input=-1e9, touchY=null;
const forward=()=>input=performance.now();
addEventListener('wheel',e=>{if(e.deltaY>0)forward()},{passive:true});
addEventListener('touchstart',e=>{touchY=e.touches[0]?.clientY??null},{passive:true});
addEventListener('touchmove',e=>{if(touchY!==null&&e.touches[0].clientY<touchY-8)forward()},{passive:true});
addEventListener('keydown',e=>{if(['ArrowDown','PageDown','End'].includes(e.key)||(e.key===' '&&!e.target.closest?.('button,a')))forward()});
const R=e=>e.getBoundingClientRect();

function layer(){if(svg)return svg;svg=document.createElementNS(NS,'svg');svg.id='nudge';svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');document.body.appendChild(svg);return svg}
function el(t,a,into=svg){const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);into.appendChild(e);return e}
function arrow(x1,y1,x2,y2,bend,color,into=svg){
  const dx=x2-x1,dy=y2-y1,L=Math.hypot(dx,dy)||1,cx=(x1+x2)/2-dy/L*bend,cy=(y1+y2)/2+dx/L*bend,a=Math.atan2(y2-cy,x2-cx);
  let d=`M${x1} ${y1} Q${cx} ${cy} ${x2} ${y2}`;
  for(const [s,len] of [[.5,13],[-.46,11]])d+=` M${x2} ${y2} L${x2-Math.cos(a+s)*len} ${y2-Math.sin(a+s)*len}`;
  el('path',{d,stroke:color,'stroke-width':2.3,fill:'none','stroke-linecap':'round','stroke-linejoin':'round'},into);
}
/* an arrow that starts on the dark ground and ends on the paper: light outside the sheet, ink on it */
function across(x1,y1,x2,y2,bend,edge,vw,vh){
  for(const [x,w,color] of [[0,edge,OFF],[edge,vw-edge,INK]]){const id='nclip'+(++n),c=el('clipPath',{id});el('rect',{x,y:0,width:Math.max(0,w),height:vh},c);const g=el('g',{'clip-path':`url(#${id})`});arrow(x1,y1,x2,y2,bend,color,g)}
}
/* returns the box of the words so arrows can start from them */
function words(x,y,lines,color,size,anchor='start',tilt=-2){
  const g=el('g',{transform:`rotate(${tilt} ${x} ${y})`});let w=0;
  lines.forEach((l,i)=>{const t=el('text',{x,y:y+i*size*.95,fill:color,'text-anchor':anchor},g);t.style.font=`600 ${size}px Caveat, cursive`;t.textContent=l;w=Math.max(w,t.getComputedTextLength())});
  const left=anchor==='end'?x-w:anchor==='middle'?x-w/2:x;
  return {g,w,left,right:left+w,top:y-size*.75,bottom:y+(lines.length-1)*size*.95+size*.25};
}

const probe=document.createElement('canvas');probe.width=24;probe.height=6;const px=probe.getContext('2d',{willReadFrequently:true});
/* phones and tablets: the paper can end above a note, so choose the ink from what is really behind it */
function suit(t,parts,canvas,from=svg.children.length-parts.length){
  let light=0,total=0;
  const scale=canvas.width/document.documentElement.clientWidth;
  px.clearRect(0,0,24,6);px.drawImage(canvas,t.left*scale,t.top*scale,Math.max(1,t.w*scale),Math.max(1,(t.bottom-t.top)*scale),0,0,24,6);
  const d=px.getImageData(0,0,24,6).data;for(let i=0;i<d.length;i+=4){total++;if(d[i+3]>128&&(d[i]+d[i+1]+d[i+2])/3>140)light++}
  const share=light/total;
  if(share>.96)return;
  if(share<.04){for(const g of parts)for(const e of [g,...g.querySelectorAll('*')]){if(e.tagName==='text')e.setAttribute('fill',OFF);if(e.tagName==='path')e.setAttribute('stroke',OFF)}return}
  halo(from,'#f6f1e7');
}
/* a note plus its arrow, inked to suit the ground */
function note(s,x,y,line,size,anchor,tilt,arrowFrom){
  const t=words(x,y,[line],INK,size,anchor,tilt),before=svg.childElementCount;
  if(arrowFrom)arrow(...arrowFrom(t),INK);
  if(s)suit(t,[t.g,...[...svg.children].slice(before)],s.canvas);return t;
}

/* give words and arrows an outline, so they read on paper and on the dark ground alike */
function halo(from,rim){
  for(const g of [...svg.children].slice(from)){
    for(const e of [g,...g.querySelectorAll('*')]){
      if(e.tagName==='text')Object.assign(e.style,{paintOrder:'stroke',stroke:rim,strokeWidth:'6px',strokeLinejoin:'round'});
      if(e.tagName==='path'){const u=e.cloneNode();u.setAttribute('stroke',rim);u.setAttribute('stroke-width',7);e.before(u)}
    }
  }
}

const draw={
  hero(s){
    const tabs=[...document.querySelectorAll('#tabs button')];if(!tabs.length)return;
    const first=R(tabs[0]),last=R(tabs[tabs.length-1]),{vw,vh}=s,from=svg.childElementCount;
    if(s.phone){
      const top=Math.min(...tabs.map(t=>R(t).top));
      const room=top-s.textBottom,sc=!done.has('scroll'),tb=!done.has('tabs');
      if(room>=122){
        if(sc)note(null,56,top-84,'swipe up, it unrolls',26,'start',-2,()=>[40,top-66,42,top-116,6]);
        if(tb)note(null,Math.min(vw-56,last.right+170),top-34,'or pick a tab',24,'end',-2,   /* beside the tabs, also when they sit mid-screen */
          t=>[t.left-6,top-32,Math.min(t.left-36,last.right-18),top-6,-10]);
      }else if(room>=26&&(sc||tb)){                    /* short screens: one line, clear of the text */
        note(null,vw/2+8,top-9,sc&&tb?'swipe up, or pick a tab':sc?'swipe up, it unrolls':'or pick a tab',20,'middle',0,sc?t=>[t.left-12,top-6,t.left-11,top-26,3]:null);
      }
      halo(from,'#f6f1e7');
      return;
    }
    if(!done.has('scroll')){const room=first.left-48,two=room<175,size=room<175?24:29;
      words(first.left-40,vh-(two?42:22),two?['scroll,','it unrolls']:['scroll, it unrolls'],OFF,size,'end');arrow(first.left-24,vh-46,first.left-20,vh-12,-7,OFF)}
    if(!done.has('tabs')){const room=vw-last.right,size=room<190?23:28,x=last.right+Math.max(26,Math.min(76,room-150));
      const t=words(x,last.top-14,['or jump','straight there'],OFF,size),over=t.right-(vw-10);if(over>0)t.g.setAttribute('transform',`translate(${-over} 0) rotate(-2 ${x} ${last.top-14})`);arrow(x-6,last.top-4,last.right+8,last.top+24,14,OFF)}
    halo(from,'#1a1a1a');
  },
  cover(s){
    if(done.has('unfold'))return;
    const rows=[...document.querySelectorAll('#coverHits button')],btn=document.querySelector('#unfoldBtn');if(btn.hidden)return;
    if(s.rows&&!rows.length)return false;          /* the part buttons are not back yet: try again */
    const u=R(btn),{vw,vh,W}=s,sheetTop=s.top,sheetBottom=sheetTop+s.h;
    if(s.phone){
      if(rows.length){const r=R(rows[0]),below=R(rows[rows.length-1]).bottom;
        if(s.gap>=12){const t=words(r.left+112,r.top-7,['four parts, start anywhere'],INK,21,'start',-1);
          if(t.right>vw-20)t.g.setAttribute('transform',`translate(${vw-20-t.right} 0)`);
          arrow(r.left+104,r.top-13,r.left+82,r.top+4,-7,INK)}
        else if(u.top-below>=44){words(vw/2+14,below+30,['four parts, start anywhere'],INK,22,'middle');arrow(r.left+66,below+22,r.left+44,below+2,-7,INK)}
        return}
      if(u.top-(sheetBottom-82)<46)return;          /* no clear space above the button: say nothing */
      note(s,vw/2-10,u.top-30,'all four parts are inside',23,'middle',-2,t=>[t.right+10,u.top-34,t.right-6,u.top-5,-9]);return;
    }
    const edge=(vw-W)/2,size=edge<230?23:29;
    if(rows.length){const r=R(rows[0]),x=Math.max(14,edge-215),t=words(x,r.top-34,['four parts,','start anywhere'],OFF,size);
      across(Math.min(t.right+8,edge-24),r.top+2,r.left-4,r.top+18,-14,edge,vw,vh)}
    else{const x=Math.max(14,edge-240),t=words(x,u.top-6,['all four parts','are inside'],OFF,size);
      across(Math.min(t.right+10,edge-24),u.top+8,u.left-12,u.top+u.height/2,-18,edge,vw,vh)}
  },
  open(s){
    if(done.has('read'))return;
    const part=document.querySelector('#spreadInner button');if(!part)return;
    if(s.phone){words(14,86,['tap “read more”','on any part'],OFF,19,'start',0);return}
    const p=R(part);if(p.bottom+56>s.vh)return;
    const tab=document.querySelector('#tabs button'),hits=t=>tab&&t.right+34>R(tab).left&&t.bottom>R(tab).top;
    let t=words(p.left+4,Math.min(p.bottom+60,s.vh-14),['open any one'],OFF,28);
    if(hits(t)){t.g.remove();t=words(p.left,s.vh-34,['open','any one'],OFF,23);if(hits(t)||t.top<p.bottom+4){t.g.remove();return}}
    arrow(t.right+12,t.top+6,Math.min(t.right+60,p.right-20),p.bottom+6,12,OFF);
  }
};

function clear(){if(svg&&svg.childNodes.length){svg.textContent='';svg.classList.remove('on')}}
window.nudge={
  waiting(){return since!==null&&since!==0},
  /* the sheet has unrolled: only counts if the visitor scrolled it, not if a tab flew them there */
  moved(){if(performance.now()-input<2500)this.done('scroll')},
  done(k){if(done.has(k))return;done.add(k);try{sessionStorage.setItem(KEY,JSON.stringify([...done]))}catch(e){}
    if(k==='marks'){const l=document.querySelector('.nline');if(l)l.style.visibility='hidden';document.querySelector('.narrow')?.remove()}},
  frame(s){
    if(!s.scene){key='';since=0;clear();return}
    const at=q=>{const e=document.querySelector(q);return e&&!e.hidden?Math.round(R(e).top):0};
    const k=[s.scene,s.ci,s.vw,s.vh,innerHeight,at('#unfoldBtn'),at('#tabs button'),
      ({hero:['scroll','tabs'],cover:['unfold'],open:['read']})[s.scene].map(d=>done.has(d)).join()].join('|');
    if(k!==key){key=k;since=s.t;clear();return}
    if(since===null||s.t-since<.08)return;          /* wait until the sheet has settled */
    const vh=innerHeight;layer();svg.setAttribute('viewBox',`0 0 ${s.vw} ${vh}`);svg.style.width=s.vw+'px';svg.style.height=vh+'px';
    if(draw[s.scene]({...s,vh:s.scene==='cover'?s.vh:vh})===false)return;
    since=null;requestAnimationFrame(()=>svg.classList.add('on'));
  },
  /* inside a part: a line above the first mark, or, if that would push the part past its window,
     a small arrow in the margin that takes no room at all */
  slip(){
    if(done.has('marks'))return;const mk=document.querySelector('#slipBody .mk'),box=document.querySelector('#slip');if(!mk)return;
    const fitted=box.scrollHeight<=box.clientHeight+1;
    const l=document.createElement('div');l.className='nline';l.setAttribute('aria-hidden','true');
    l.innerHTML='<svg width="22" height="20" viewBox="0 0 26 24"><path d="M24 6 C12 3 6 9 8 21 M3 15 L8 21 L13 16"/></svg><span>the wavy lines open notes</span>';
    mk.before(l);
    if(fitted&&box.scrollHeight>box.clientHeight+1){l.remove();
      mk.insertAdjacentHTML('beforeend','<span class="narrow" aria-hidden="true"><svg width="20" height="18" viewBox="0 0 20 18"><path d="M2 4 C6 11 11 11 17 9 M12 4 L18 9 L12 14"/></svg></span>')}
  }
};
})();
