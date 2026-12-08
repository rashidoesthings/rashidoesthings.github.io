/* The drawing is printed on the hero paper. Eyes shut at first; the glasses slip, she peeks, then gives the
   headline a side-eye. She looks back at you when the pointer comes to her side. sheet.js calls room(), mount(), tick(). */
(()=>{
const STEPS=[0,.2,.45,.7,.9,1.06,1],frames={};let m=null,last='';
function img(s,e,x){const crop=matchMedia('(max-width:600px)').matches,k=[s,e,x,crop].join('|');if(!frames[k]){const i=new Image();
  i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(SKETCH('ink',{s,e,x,crop}));frames[k]=i}return [k,frames[k]]}
const preload=()=>{STEPS.forEach(s=>{img(s,0,0);img(s,1,0)});[-1,0].forEach(x=>img(1,1,x));img(1,0,-1)};
function draw(s,e,x){if(!m)return;const [k,i]=img(s,e,x);if(k===last||!i.complete||!i.naturalWidth)return;last=k;
  const {gl,tex,c,cx,r,paper}=m;cx.save();cx.fillStyle=paper;cx.fillRect(r.x,r.y,r.w,r.h);cx.drawImage(i,r.x,r.y,r.w,r.h);cx.restore();
  gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D)}
window.peek={
  room:(vh,tall)=>Math.round(Math.max(112,Math.min(innerWidth>600?290:210,vh-292-tall))),
  mount(gl,tex,c,cx,r,paper){m={gl,tex,c,cx,r,paper};last='';preload()},
  tick(age,y,mx){const p=age-1.5;
    if(y>60){const on=p>0?1:0;draw(on,on,on?-1:0);return}
    let s=0,e=0,x=0;
    if(p>0){const n=Math.min(STEPS.length-1,Math.floor(p/.07));s=STEPS[n];e=n>=2?1:0;
      if(p>.8)x=-1;if(p>2.1&&p<2.23)e=0;if(p>2.8&&mx>.15)x=0}
    draw(s,e,x)}
};
})();
