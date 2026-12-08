/* Small drawings in the left margin of the three project covers. Decoration only: aria-hidden,
   takes no clicks, holds nothing a visitor must read. Wide screens only; shown only while the
   sheet is parked, and never within 50px of a handwritten nudge. sheet.js calls frame(). */
(()=>{
const NS='http://www.w3.org/2000/svg',OFF='#efefef';
let svg=null,key='',since=0,lastY=-1;
function layer(){if(svg)return svg;svg=document.createElementNS(NS,'svg');svg.id='margin';svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');document.body.appendChild(svg);return svg}
function el(t,a,into){const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);into.appendChild(e);return e}
const line=(g,d,c,w,extra)=>el('path',{d,stroke:c,'stroke-width':w,fill:'none','stroke-linecap':'round','stroke-linejoin':'round',...extra},g);

const art=[
  {cap:'many voices, three themes',drop:122,draw(g,col){
    let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
    const ends=[[-88,56],[6,84],[92,48]];
    for(let n=0;n<18;n++){const x=-135+rnd()*270,y=-125+rnd()*85,e=ends[Math.floor(rnd()*3)];
      line(g,`M${x} ${y} C${x+rnd()*60-30} ${y+70} ${e[0]+rnd()*50-25} ${e[1]-80} ${e[0]+rnd()*10-5} ${e[1]-22}`,'rgba(239,239,239,.3)',1.4);
      el('circle',{cx:x,cy:y,r:3+rnd()*2.2,fill:OFF,opacity:.75},g)}
    ends.forEach(([x,y],n)=>line(g,`M${x-4} ${y-20} C${x+28+n*3} ${y-24} ${x+30} ${y+22} ${x-2} ${y+22} C${x-30} ${y+23} ${x-27} ${y-16} ${x+9} ${y-23}`,col,3.2));
  }},
  {cap:'how a salon talks',drop:92,draw(g,col){
    for(const [w,x,y,size,r] of [['chairs',-76,-70,34,-6],['stylists',54,-34,40,4],['a full book',-26,30,44,-2]]){
      const t=el('text',{x,y,fill:OFF,'text-anchor':'middle',transform:`rotate(${r} ${x} ${y})`},g);t.style.font=`900 ${size}px Fraunces,serif`;t.textContent=w;
      if(w==='a full book'){const l=t.getComputedTextLength()/2+16;line(g,`M${x-l+8} ${y-40} C${x+l*.9} ${y-54} ${x+l*1.2} ${y+16} ${x} ${y+19} C${x-l*1.2} ${y+22} ${x-l*1.15} ${y-36} ${x-l*.3} ${y-45}`,col,3.4)}
    }
  }},
  {cap:'neither is out yet',drop:92,draw(g,col){
    line(g,'M-125 -60 C-80 -105 -40 -15 5 -58 S80 -95 112 -62',OFF,4.2,{'stroke-dasharray':'1 11'});
    line(g,'M-125 20 C-95 -8 -62 52 -28 18 S18 0 36 24',col,4.8,{'stroke-dasharray':'1 11'});
    el('circle',{cx:-125,cy:-60,r:9,fill:OFF},g);el('circle',{cx:-125,cy:20,r:9,fill:col},g);
  }}
];

function clear(){if(svg&&svg.childNodes.length){svg.textContent='';svg.classList.remove('on')}}
const near=(a,b,m)=>a.left-m<b.right&&a.right+m>b.left&&a.top-m<b.bottom&&a.bottom+m>b.top;

window.margin={
  frame(s){
    if(!s.scene||s.scene!=='cover'||s.phone||s.vw<1200||!art[s.ci]){key='';since=0;clear();return}
    const k=[s.ci,s.vw,s.vh,innerHeight,document.querySelector('#nudge')?.childElementCount||0].join('|');
    if(k!==key){key=k;since=s.t;clear();return}
    if(since!==null&&scrollY!==lastY){lastY=scrollY;since=s.t;return}   /* not while the visitor is still scrolling */
    if(since===null||s.t-since<.3||window.nudge?.waiting())return;   /* the nudge draws first */
    since=null;
    const a=art[s.ci],edge=(s.vw-s.W)/2,size=Math.min(.82,edge/480,innerHeight/1000),cx=edge/2,cy=82+128*size;
    layer();svg.setAttribute('viewBox',`0 0 ${s.vw} ${innerHeight}`);svg.style.width=s.vw+'px';svg.style.height=innerHeight+'px';
    const g=el('g',{transform:`translate(${cx} ${cy}) scale(${size})`},svg);
    a.draw(g,s.color);
    const t=el('text',{x:cx,y:cy+a.drop*size+14,fill:OFF,opacity:.68,'text-anchor':'middle'},svg);t.style.font='italic 400 17px "Source Serif 4",Georgia,serif';t.textContent=a.cap;
    const box=svg.getBoundingClientRect(),b=svg.getBBox(),mine={left:box.left+b.x,top:box.top+b.y,right:box.left+b.x+b.width,bottom:box.top+b.y+b.height};
    const crowded=[...document.querySelectorAll('#nudge text,#nudge path')].some(e=>near(mine,e.getBoundingClientRect(),50));
    if(crowded||mine.bottom>innerHeight||mine.right>edge-12){svg.textContent='';return}
    requestAnimationFrame(()=>svg.classList.add('on'));
  }
};
})();
