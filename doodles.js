/* Faint line doodles in the dark around the hero: coffee, books, travel, writing. Decoration only: aria-hidden,
   takes no clicks. Each tries a few spots and shows only where it clears the paper, header, tabs and hints. */
(()=>{
const NS='http://www.w3.org/2000/svg';let svg=null,key='',done=false;
const art=[
 {w:96,h:100,at:[[.045,.33],[.03,.18],[.06,.5]],d:['M14 46 H66 V68 C66 84 56 92 40 92 C24 92 14 84 14 68 Z','M66 54 C84 52 86 74 64 76','M4 96 H78','M30 34 C22 24 38 18 30 6','M48 36 C42 28 54 22 48 12']},
 {w:116,h:84,at:[[.05,.66],[.03,.74],[.06,.83],[.02,.56]],d:['M8 62 H100 V78 H8 Z','M16 44 H106 V62 H16 Z','M10 28 H92 V44 H10 Z','M24 62 V78 M34 44 V62 M24 28 V44','M20 26 C40 16 52 14 58 18 C66 12 80 14 94 22 L92 28','M58 18 V28']},
 {w:150,h:70,at:[[.34,.1],[.26,.09],[.5,.09],[.4,.86],[.16,.1]],d:['M98 30 L146 8 L126 54 L116 38 Z','M116 38 L146 8','M116 38 L112 52 L120 44'],dash:'M4 58 C28 70 56 62 54 44 C52 28 32 36 44 48 C58 62 80 48 94 36'},
 {w:110,h:78,at:[[.9,.84],[.885,.13],[.74,.1],[.915,.5],[.72,.88],[.84,.9]],d:['M40 52 L84 8 C90 2 104 16 98 22 L54 66 L34 72 Z','M40 52 L54 66','M34 72 L46 60','M76 16 L90 30','M4 68 C12 56 18 78 24 68 C27 62 30 66 33 71']}
];
const hit=(a,b,m)=>a.left-m<b.right&&a.right+m>b.left&&a.top-m<b.bottom&&a.bottom+m>b.top;
function paper(canvas,r){const k=canvas.width/canvas.clientWidth,c=document.createElement('canvas');c.width=24;c.height=18;const x=c.getContext('2d');
  x.drawImage(canvas,(r.left-18)*k,(r.top-18)*k,(r.right-r.left+36)*k,(r.bottom-r.top+36)*k,0,0,24,18);
  const d=x.getImageData(0,0,24,18).data;for(let i=3;i<d.length;i+=4)if(d[i]>40)return true;return false}
function clear(){key='';done=false;if(svg)svg.classList.remove('on')}
window.doodles={frame(s){
  if(s.scene!=='hero'||s.phone||s.vw<760){if(key||done)clear();return}
  const k=innerWidth+'|'+innerHeight;if(k!==key){clear();key=k;return}
  if(done||s.age<2.4)return;done=true;
  if(!svg){svg=document.createElementNS(NS,'svg');svg.id='doodles';svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');document.body.appendChild(svg)}
  const vw=innerWidth,vh=innerHeight,z=Math.max(.72,Math.min(1.15,Math.min(vw/1440,vh/820)));
  svg.textContent='';svg.setAttribute('viewBox',`0 0 ${vw} ${vh}`);svg.style.width=vw+'px';svg.style.height=vh+'px';
  const busy=[...document.querySelectorAll('#bar a,#bar button,#tabs button,#nudge text,#nudge path')].map(e=>e.getBoundingClientRect());
  for(const a of art)for(const [fx,fy] of a.at){
    const r={left:fx*vw,top:fy*vh,right:fx*vw+a.w*z,bottom:fy*vh+a.h*z};
    if(r.right>vw-8||r.bottom>vh-8||busy.some(b=>hit(r,b,22))||paper(s.canvas,r))continue;
    const g=document.createElementNS(NS,'g');g.setAttribute('transform',`translate(${r.left} ${r.top}) scale(${z})`);svg.appendChild(g);
    for(const [d,dash] of [...a.d.map(d=>[d]),...(a.dash?[[a.dash,'2 7']]:[])]){const p=document.createElementNS(NS,'path');p.setAttribute('d',d);if(dash)p.setAttribute('stroke-dasharray',dash);g.appendChild(p)}
    busy.push(r);break}
  requestAnimationFrame(()=>svg.classList.add('on'));
}};
})();
