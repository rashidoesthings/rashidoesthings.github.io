/* Original ink drawing of Rashi, drawn by hand in code. No photo pixels. Coordinates are her pose in a 760x960 view.
   SKETCH(style, {s: glasses slid 0..1, e: eyes open 0..1, x: glance -1..1}) -> svg string. style: 'ink' | 'line' | 'dots' */
(function(root){
const INK='#1a1a1a',PAPER='#f6f1e7',RED='#e92420',BLUE='#4c82b8',PLUM='#7a55c7';
const HAIR_BACK='M478 446 C380 448 314 520 292 612 C270 700 262 770 214 842 C170 905 190 950 132 1012 C108 1040 104 1072 118 1086 C128 1066 142 1052 160 1046 C140 1090 150 1140 182 1172 C168 1130 178 1112 192 1100 C180 1170 190 1240 158 1272 C214 1270 246 1210 252 1150 C268 1190 258 1230 244 1250 C300 1210 318 1130 330 1080 L420 1000 L640 960 C650 1030 640 1060 612 1082 C660 1086 686 1070 698 1050 C700 1110 722 1170 748 1198 C752 1175 750 1150 744 1136 C766 1160 786 1192 800 1204 C806 1150 780 1110 782 1062 C812 1040 822 990 806 944 C826 908 806 868 790 840 C780 760 786 690 752 616 C710 520 610 444 478 446 Z';
const FACE='M356 716 C340 786 340 852 358 906 C380 970 432 1030 498 1064 C528 1080 566 1080 596 1062 C652 1028 694 966 708 898 C718 842 712 790 690 742 C660 664 590 610 486 598 C426 612 372 656 356 716 Z';
const FRINGE_R='M474 462 C566 452 676 510 730 608 C772 690 770 780 790 846 C804 890 812 920 796 950 C814 990 800 1040 764 1058 C776 1020 770 994 750 978 C746 1040 706 1076 668 1082 C706 1034 716 978 714 920 C716 860 706 828 682 796 C640 770 586 740 552 688 C524 646 500 600 478 560 C472 530 470 492 474 462 Z';
const FRINGE_L='M478 462 C396 466 330 520 304 604 C282 680 286 740 262 806 C240 866 196 900 190 958 C184 1010 150 1044 130 1060 C176 1062 196 1040 210 1020 C204 1080 220 1130 252 1150 C236 1096 256 1060 282 1036 C282 1070 296 1094 316 1100 C306 1040 336 990 372 960 C350 900 340 830 356 766 C372 690 424 640 478 590 C486 546 486 500 478 462 Z';
const STRANDS=['M476 492 C420 520 364 576 340 650 C316 722 326 780 292 850','M474 530 C436 566 392 614 372 684 C352 748 360 800 346 852','M470 478 C390 500 332 574 316 668 C304 744 286 796 240 868','M300 800 C292 880 238 914 232 980 C228 1030 206 1060 182 1076','M338 870 C344 950 282 990 270 1048 C264 1080 266 1100 274 1118','M486 480 C560 484 640 540 678 612 C722 692 704 764 740 836','M488 520 C540 556 568 640 632 694 C690 742 740 780 758 872','M492 560 C522 636 584 724 660 764 C716 800 738 866 740 934','M520 470 C620 486 710 566 736 668 C752 740 760 800 784 862','M770 900 C790 960 760 1000 776 1042 C786 1070 784 1100 788 1130','M724 960 C732 1020 700 1060 702 1090','M214 900 C206 980 156 1000 146 1040','M250 1000 C226 1060 232 1100 214 1150'];
const SHOULDER='M444 1018 C410 998 366 1000 330 1018 C262 1052 226 1130 214 1220 C206 1290 212 1350 214 1400 L556 1400 C560 1300 556 1210 540 1128 C524 1074 490 1038 444 1018 Z';
const DRESS='M300 1052 C236 1130 206 1240 198 1320 L182 1400 L220 1400 C208 1290 224 1150 300 1052 Z M372 1010 C420 996 462 1012 492 1042 C540 1096 566 1170 578 1244 C630 1272 696 1276 746 1260 C738 1206 718 1140 690 1084 L716 1090 C744 1160 756 1220 766 1268 C800 1310 822 1350 832 1400 L554 1400 C560 1330 550 1250 536 1180 C516 1100 460 1032 372 1032 Z';
const FLOWER='M308 752 C322 750 330 760 328 770 C342 768 350 782 340 794 C348 806 336 820 322 814 C318 828 298 826 296 812 C282 818 270 804 280 792 C268 780 280 762 294 768 C292 756 298 752 308 752 Z';
function waves(){let d='';for(let x=190;x<840;x+=34){d+=`M${x} 1000`;for(let y=1000,k=0;y<1400;y+=36,k++)d+=` q${k%2?-13:13} 18 0 36`}return d}
function dots(seed){let a=seed;const r=()=>(a=(a*16807)%2147483647)/2147483647;let o='';
  for(let i=0;i<7000;i++){const x=100+r()*740,y=440+r()*820,q=r();o+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(2+q*3.4).toFixed(1)}"/>`}return o}
function SKETCH(style,st={}){
  const s=st.s||0,e=st.e||0,gx=st.x||0,line=style==='line',dot=style==='dots';
  const hairFill=line?PAPER:dot?PAPER:INK, strand=line?INK:dot?INK:PAPER;
  const P=(d,o)=>`<path d="${d}" ${o}/>`, ln=(d,w=5,c=INK,x='')=>P(d,`fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}`);
  let hair=P(HAIR_BACK,`fill="${hairFill}" stroke="${INK}" stroke-width="${dot?0:5}" stroke-linejoin="round"`);
  const front=P(FRINGE_L,`fill="${hairFill}" stroke="${INK}" stroke-width="${dot?0:5}" stroke-linejoin="round"`)+P(FRINGE_R,`fill="${hairFill}" stroke="${INK}" stroke-width="${dot?0:5}" stroke-linejoin="round"`);
  const dotted=(id,d)=>`<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})" fill="${INK}">${dots(7)}</g>`;
  const strands=STRANDS.map((d,i)=>ln(d,line?4:dot?3:i%3?2.5:4,strand,line||dot?'':'opacity=".75"')).join('');
  const body=P(SHOULDER,`fill="${PAPER}"`)+ln('M444 1018 C410 998 366 1000 330 1018 C262 1052 226 1130 214 1220 C206 1290 212 1350 214 1400')+ln('M444 1018 C506 1054 540 1150 550 1250 C556 1310 556 1360 554 1400')
    +(line?P(DRESS,`fill="none" stroke="${INK}" stroke-width="5" stroke-linejoin="round"`):P(DRESS,`fill="${BLUE}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"`))
    +`<clipPath id="dr"><path d="${DRESS}"/></clipPath><g clip-path="url(#dr)">${ln(waves(),dot?5:7,line?BLUE:PAPER,'stroke-dasharray="22 7"')}</g>`
    +ln('M262 1190 C280 1120 330 1074 386 1064',2.5)+ln('M486 1300 C478 1340 480 1372 488 1400',3)+ln('M610 1110 C640 1160 662 1200 668 1244',2.5)+P('M668 1238 c16 6 18 30 8 42 c-14 -6 -20 -28 -8 -42Z',`fill="${INK}"`);
  const neck=ln('M600 1062 C590 1090 596 1118 612 1142',4);
  const face=P(FACE,`fill="${PAPER}"`)+ln('M356 760 C344 820 342 862 358 906 C380 970 432 1030 498 1064 C528 1080 566 1080 596 1062 C640 1036 676 992 696 940',5.5);
  const brows=P('M376 794 C402 766 458 764 508 784 C506 790 500 794 494 792 C452 778 412 778 376 794Z',`fill="${INK}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"`)
    +P('M572 784 C590 762 616 752 642 756 C640 764 636 766 630 766 C610 766 592 772 572 784Z',`fill="${INK}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"`);
  const closed=ln('M398 822 C422 846 466 848 498 824',6.5)+['M404 828 l-12 8','M424 840 l-8 12','M448 845 l-2 13','M472 840 l5 11'].map(d=>ln(d,3.5)).join('')
    +ln('M586 808 C604 824 632 822 654 802',6.5)+['M596 816 l-5 10','M616 821 l1 12','M636 817 l7 9','M652 806 l11 5'].map(d=>ln(d,3.5)).join('')
    +ln('M408 806 C434 818 466 818 492 804',2.5)+ln('M590 794 C608 804 628 802 646 790',2.5);
  const eye=(cx,cy,w,h,id)=>{const d=`M${cx-w} ${cy+4} C${cx-w*.5} ${cy-h*1.25} ${cx+w*.5} ${cy-h*1.25} ${cx+w} ${cy-2} C${cx+w*.5} ${cy+h*.9} ${cx-w*.5} ${cy+h*.95} ${cx-w} ${cy+4}Z`;
    return `<clipPath id="${id}"><path d="${d}"/></clipPath>`+P(d,`fill="${PAPER}"`)+`<g clip-path="url(#${id})"><circle cx="${cx+gx*w*.56}" cy="${cy}" r="${h*.78}" fill="${INK}"/><circle cx="${cx+gx*w*.56+5}" cy="${cy-6}" r="5" fill="${PAPER}"/></g>`
      +ln(`M${cx-w-8} ${cy+2} C${cx-w*.5} ${cy-h*1.35} ${cx+w*.5} ${cy-h*1.35} ${cx+w+4} ${cy-4} l10 -8`,7)+ln(`M${cx-w*.7} ${cy+h*.6} C${cx-w*.2} ${cy+h*.95} ${cx+w*.3} ${cy+h*.9} ${cx+w*.7} ${cy+h*.45}`,2.5)};
  const eyes=e>.5?eye(449,823,42,19,'el')+eye(621,808,32,17,'er'):closed;
  const nose=ln('M546 858 C546 888 560 912 574 928 C586 948 566 962 546 954',4.5)+ln('M522 946 C530 954 538 954 546 954',4);
  const mouth=ln('M496 976 C524 996 580 990 622 958',6)+ln('M488 968 c2 8 6 12 14 13',3.5)+ln('M630 948 c0 8 -4 14 -12 17',3.5)+ln('M534 1008 C550 1013 566 1010 578 1003',3);
  const blush=line?'':`<g stroke="${RED}" stroke-width="3" opacity=".55" stroke-linecap="round"><path d="M396 944l-8 16M412 948l-8 16M428 950l-8 16M660 918l-8 15M674 912l-8 15"/></g>`;
  /* glasses: their own layer, so they can slide down the nose */
  const lens=(cx,cy,rx,ry,rot)=>{const at=`cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" transform="rotate(${rot} ${cx} ${cy})"`;
    return (line?'':`<ellipse ${at} fill="${PLUM}" fill-opacity=".45"/><ellipse ${at} fill="${INK}" fill-opacity=".38"/>`)+`<ellipse ${at} fill="${line?PLUM:'none'}" fill-opacity=".14" stroke="${INK}" stroke-width="5"/>`
    +ln(`M${cx-rx*.62} ${cy-ry*.1} C${cx-rx*.55} ${cy-ry*.5} ${cx-rx*.28} ${cy-ry*.7} ${cx-rx*.02} ${cy-ry*.72}`,4,PAPER,'opacity=".8"')};
  const glasses=`<g transform="translate(${s*2} ${s*24}) rotate(${s*-2} 545 880)">`+lens(442,894,72,58,-7)+lens(644,868,62,53,-9)+ln('M512 874 C532 854 562 850 584 862',4.5)+ln('M370 884 L346 876 L346 806',5)+ln('M706 858 L746 830',5)+`</g>`;
  const flower=st.noflower?'':`<g transform="translate(308 788) rotate(${-12+s*10}) scale(.92) translate(-308 -788)">`+P('M308 756 C326 748 342 762 338 776 C354 784 346 808 330 806 C330 824 306 830 298 814 C280 822 264 804 278 790 C266 774 282 756 296 764 C298 758 302 756 308 756 Z',`fill="${RED}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"`)+ln('M310 790 C300 778 296 772 290 770 M310 790 C318 776 324 772 330 770 M310 790 C324 792 330 798 336 802 M310 790 C308 802 304 808 300 812',2,INK,'opacity=".7"')+`<ellipse cx="310" cy="791" rx="7" ry="5" fill="${INK}"/></g>`;
  const loose=ln('M360 560 C300 640 330 720 268 780',1.8)+ln('M640 520 C720 560 740 640 790 700',1.8)+ln('M160 1100 C130 1150 150 1190 130 1220',1.8)+ln('M790 990 C830 1020 806 1060 828 1090',1.8)+ln('M470 448 C500 420 540 436 552 428',1.8);
  const fb=st.crop?1180:1370;const mask=`<linearGradient id="fg" x1="0" y1="0" x2="0" y2="1"><stop offset="${(fb-160-400)/980}" stop-color="#fff"/><stop offset="${(fb-400)/980}" stop-color="#000"/></linearGradient><mask id="fm" maskUnits="userSpaceOnUse" x="60" y="400" width="820" height="980"><rect x="60" y="400" width="820" height="980" fill="url(#fg)"/></mask>`;
  const tilt=g=>`<g transform="rotate(7 540 940)">${g}</g>`;
  const vb=st.crop?'170 420 690 760':'80 410 780 960',[vw,vh]=st.crop?[690,760]:[780,960];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${vw}" height="${vh}">${mask}<g mask="url(#fm)">`
    +tilt(hair+(dot?dotted('hb',HAIR_BACK):''))+neck+tilt(face+front+(dot?dotted('fl',FRINGE_L)+dotted('fr',FRINGE_R):'')+strands+loose+brows+eyes+nose+mouth)+body+tilt(glasses+flower)+`</g></svg>`;
}
root.SKETCH=SKETCH;
})(typeof window!=='undefined'?window:module.exports);
