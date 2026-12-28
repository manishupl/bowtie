// Bowtie Print Studio | All layout lengths are in units of one body text em.
const paper={'8 × 5 ft':[2438.4,1524],'6 × 4 ft':[1828.8,1219.2],'10 × 6 ft':[3048,1828.8],A0:[1189,841],A1:[841,594],A2:[594,420],A3:[420,297],A4:[297,210],'48 × 36 in':[1219.2,914.4],'60 × 42 in':[1524,1066.8]};
function repairReference(raw,issue,choice){
 const doc=JSON.parse(raw.replace(/^\uFEFF/,'').trim());
 const item=doc.escalation_factors[issue.index];
 if(!item||item.target_barrier!==issue.requested||!issue.candidates[choice]){
  throw Error('The input has changed. Check this link again.');
 }
 item.target_barrier=issue.candidates[choice].name;
 return JSON.stringify(doc,null,2);
}
function validate(raw){
 const d=JSON.parse(raw.replace(/^\uFEFF/,'').trim());
 const fail=s=>{throw Error(s)}, required=(s,p)=>typeof s==='string' && s.trim()?s:fail('Enter text for '+p+'.');
 function list(a,p,optional=false){
  if(optional&&a===undefined)return [];
  if(!Array.isArray(a))fail(p+' must be an array.');return a;
 }
 const label=(x,p)=>required(x?.name,p+' name');
 function blocks(n,p){
  return list(n?.barriers,p+' barriers',true).map((b,i)=>{
   const key=p+' / barrier '+(i+1), name=label(b,key);
   const status=required(b?.status,key+' status').trim().toLowerCase();
   if(!['active','missing'].includes(status))fail(key+' requires status “active” or “missing”.');
   return {name,status,ef:[]};
  });
 }
 const hazard=required(d?.hazard,'hazard'),top=required(d?.top_event,'top_event');
 const sides=['threats','consequences'].map((key,side)=>list(d[key],key).map((p,i)=>{
  const id=(side?'C':'T')+(i+1);
  return {id,side,name:label(p,id),bars:blocks(p,id)};
 }));
 if(!sides[0].length&&!sides[1].length)fail('Add at least one threat or consequence.');
 const factors=list(d.escalation_factors,'escalation_factors',true);
 const normalize=s=>s.trim().replace(/\s+/g,' ');
 factors.forEach((e,i)=>{
  const key='Escalation factor '+(i+1),name=label(e,key),side=['left','right'].indexOf(required(e.side,key+' side').toLowerCase().trim());
  if(side===-1)fail(key+' needs side “left” or “right”.');
  const parent=required(e[side?'target_consequence':'target_threat'],key+' target '+(side?'consequence':'threat'));
  const target=required(e.target_barrier,key+' target_barrier');
  const match=fn=>sides[side].filter(p=>fn(p.name)===fn(parent)).flatMap(p=>p.bars.filter(b=>fn(b.name)===fn(target)));
  let matches=match(s=>s);if(!matches.length)matches=match(normalize);
  if(!matches.length){
   const parents=sides[side].filter(p=>normalize(p.name)===normalize(parent));
   if(parents.length===1&&parents[0].bars.length){
    const bars=parents[0].bars;
    const candidates=bars.filter(b=>bars.filter(x=>x.name===b.name).length===1)
                         .map(({name,status})=>({name,status}));
    if(candidates.length){
     const err=new Error(key+' has no matching barrier on “'+parent+'”.');
     err.repair={index:i,name,parent,requested:target,candidates};
     throw err;
    }
   }
  }
  if(matches.length!==1)fail(key+' (“'+name+'”) '+(matches.length?'matches several barriers. Make the target unique.':'has no matching barrier. Check the side, path name and target_barrier.'));
  matches[0].ef.push({name,bars:blocks(e,key)});
 });
 const main=sides.flat().flatMap(p=>p.bars),all=main.concat(main.flatMap(b=>b.ef.flatMap(e=>e.bars)));
 const unsupported=[...new Set(Array.from([hazard,top,...sides.flat().map(p=>p.name),...all.flatMap(b=>[b.name,...b.ef.map(e=>e.name)])].join('')).filter(c=>!/[\r\n\t]/.test(c)&&!fonts[0].metrics[c.codePointAt(0)]))];
 return {hazard,top,sides,main:main.length,factors:factors.length,all:all.length,missing:all.filter(b=>b.status==='missing').length,unsupported};
}
const ink='#14263a',muted='#42546a',line='#455b70',blue='#164f9c',red='#a22732',green='#046752',gold='#935300',amber='#d89925',hair='#c2ced8',black='#142339',white='#ffffff',sx=.945;
const round=n=>Math.round(n*1000)/1000,clamp=(a,l,h)=>Math.max(l,Math.min(h,a)),total=(a,f=x=>x)=>a.reduce((v,k)=>v+f(k),0),max=(a,f=x=>x)=>Math.max(0,...a.map(f));
const widths=[new Map(),new Map()];
function measure(str,b=0){
 const cache=widths[+b]; if(cache.has(str))return cache.get(str);
 let w=0;for(const c of str)w+=fonts[+b].metrics[c.codePointAt(0)]?.[1]||1050;
 w=w*sx/1000;if(cache.size<16000)cache.set(str,w);return w;
}
function wrap(str,w,b=0,fs=1){
 let lines=[]; w=w/fs-.025;
 for(const para of str.replace(/\t/g,'    ').split(/\r\n?|\n/)){
  let part='',length=0;
  const tokens=para.match(/[^ ]+| +/gu)||[];
  for(let i=0;i<tokens.length;i++){
   let space=tokens[i][0]===' '?tokens[i++]:'',word=tokens[i]||'';
   if(!word)break;
   if(!part)space='';
   let gap=measure(space,b),size=measure(word,b);
   if(part && length+gap+size>w){lines.push(part);part='';length=0;space='';gap=0}
   if(size>w){
    for(const c of word){
     const cw=measure(c,b);
     if(part&&length+cw>w){lines.push(part);part='';length=0}
     part+=c;length+=cw;
    }
   }else{part+=space+word;length+=size+gap}
  }
  lines.push(part);
 }
 return lines;
}
function balanced(str,w,b=0,fs=1){
 let best=wrap(str,w,b,fs), score=1e10;
 for(let r=1;r>.68;r-=.035){
  const a=wrap(str,w*r,b,fs);if(a.length>best.length)break;
  if(a.join(' ').replace(/\s/g,'').length!==best.join(' ').replace(/\s/g,'').length)continue;
  if(a.join(' ').trim().replace(/\s+/g,' ')!==str.trim().replace(/\s+/g,' '))continue;
  const s=total(a,t=>Math.pow(w-measure(t,b)*fs,2));
  if(s<score){best=a;score=s}
 }
 return best;
}
// The coordinate on each wing starts at its outside edge and increases
// towards the event. Reverse it on the right to mirror the factor branches.
const margin=1.23,lh=1.153,steel='#334354',fine='#49525c',
      ochre='#b47714',threatBlue='#194ba8',effectRed='#bc2c38',missingRed='#cc2333';
function labelBox(name,limit,kind,fs=1,b=1,final=false){
 const dx=kind==='end'?.74:kind==='factor'?.54:.49;
 const dy=kind==='end'?.75:kind==='factor'?.46:.44;
 const lines=(final?balanced:wrap)(name,limit-2*dx,b,fs);
 const w=Math.min(limit,Math.max(5.5,2*dx+max(lines,s=>measure(s,b))*fs+.09));
 // Retain empty paragraph separators with a smaller vertical gap.
 const rows=lines.map(t=>t||kind==='event'?1:.32);
 return {w,h:total(rows)*fs*lh+dy*2,name,lines,rows,fs,b,kind}
}
// Reserve room for equipment IDs and long words before wrapping paragraphs.
function wordFloor(value,weight,extra,cap=19){
 return Math.min(cap,extra+max(value.split(/\s+/),t=>measure(t,1)*weight));
}
function pathPlan(path,width,outer,final){
 outer=Math.max(outer,wordFloor(path.name,1.078,1.59,17.5),
  max(path.bars,b=>max(b.ef,e=>wordFloor(e.name,1.025,1.15,17.5))));
 const endpoint=labelBox(path.name,outer,'end',1.078,1,final);
 const list=path.side?[...path.bars].reverse():path.bars;
 const n=list.length, rail=width-outer;
 const minSep=.86;
 const wt=list.map(b=>{
  const paragraphs=b.name.split(/\n+/).length;
  return clamp(Math.sqrt((b.name.length+25)/110)+(paragraphs>3?.35:0),.78,paragraphs>3?2.08:1.37);
 });
 const factorSlots=list.map(b=>max(b.ef,e=>e.bars.length));
 let remaining=rail-.30;
 if(remaining<Math.max(2,n*6.9))return;
 // Leave room for a suspended control between each outer factor and its target.
 const frac=wt.map(w=>w/total(wt));
 let start=Math.max(1.2,Math.min(8,rail*.060));
 for(let i=0;i<n;i++){
  if(!factorSlots[i])continue;
  const at=total(frac.slice(0,i))+frac[i]/2;
  const min=Math.min(30,Math.max(10.1,rail*.185)+(factorSlots[i]-1)*9.55);
  start=Math.max(start,(min-remaining*at)/(1-at));
 }
 if(start>remaining-6.9*n)return;
 const free=remaining-start;
 // Distribute spare width among barriers after satisfying the minimum
 // width for every word. A crowded row can request a larger drawing.
 const floors=list.map(b=>Math.max(6.9,wordFloor(b.name,1,1.09)+minSep));
 if(total(floors)>free)return;
 const spans=frac.map((f,j)=>Math.max(floors[j],f*free));
 const spare=free-total(floors);
 const movable=total(spans,(v)=>v)-total(floors);
 if(movable>0)spans.forEach((v,j)=>spans[j]=floors[j]+(v-floors[j])*spare/movable);
 let x=outer+start;
 const bins=list.map((b,j)=>{
  const span=spans[j],mid=x+span/2;
  x+=span;
  return {mid,b,width:Math.min(span-minSep,22.7)};
 });
 if(bins.some(a=>a.width<5.9))return;
 if(n===1)bins[0].mid=outer+Math.max(rail*.54,Math.min(rail*.67,bins[0].mid-outer));
 const mains=bins.map(({b,mid,width})=>({...labelBox(b.name,width,'barrier',1,1,final),u:mid,bNode:b}));
 const mHeight=max(mains,v=>v.h);
 const above=Math.max(mHeight+1.05,endpoint.h/2+.15);
 const factors=[];
 let drop=0,priorH=endpoint.h;
 for(const a of mains){
  for(const ef of a.bNode.ef){
   const f=labelBox(ef.name,outer+.06,'factor',1.025,1,final);
   const num=ef.bars.length;
   const left=outer/2+Math.max(f.w,(factors.at(-1)||endpoint).w)/2;
   const sub=path.side?[...ef.bars].reverse():ef.bars;
   const slot=(a.u-left)/Math.max(1,num);
   if(num&&slot<6.81)return;
   const controls=sub.map((c,j)=>({...labelBox(c.name,Math.min(22.3,slot-1.42),'control',1,1,final),u:left+(j+.5)*slot,bNode:c}));
   const controlHeight=max(controls,c=>c.h);
   drop+=Math.max((f.h+priorH)/2+.82,controlHeight+1.94,4.20);
   priorH=f.h;
   factors.push({...f,ef,anchor:a,controls,drop,controlHeight});
  }
 }
 const below=drop+priorH/2;
 return {path,endpoint,outer,width,mains,mHeight,above,below,factors,height:above+below};
}
function centerPlan(data,width,final){
 const d=clamp(width*.106,14.45,18.6);
 const hazard=labelBox(data.hazard,d+.9,'hazard',1.11,1,final);
 const hazardH=hazard.h+1.04;
 let fs=1.28,top;
 for(;fs>.52;fs-=.018){
  top=labelBox(data.top,d*.82,'event',fs,1,final);
  const safe=top.lines.every((v,i)=>{
   const dx=measure(v,1)*fs/2;
   const dy=Math.abs(i-(top.lines.length-1)/2)*fs*lh+fs*.54;
   return Math.hypot(dx,dy)<d/2-1.14;
  });
  if(safe && top.h<=d*.73)break;
 }
 if(top.h>d*.76){
  const k=(d*.76)/top.h;
  top.fs*=k;top.h*=k;
 }
 return {d,hazard,hazardH,top,cw:d+4.28,legendH:10.3};
}
function design(data,size='8 × 5 ft'){
 const mm=paper[size],ratio=mm[1]/mm[0];
 const [l,r]=data.sides;
 const complexity=paths=>max(paths,p=>p.bars.length);
 const weight=clamp(.5+(complexity(l)-complexity(r))*.021,.405,.595);
 const variations=[0,.018,-.018,.041,-.041,.076,-.076,.115,-.115];
 function trial(W,cut,final=false){
  const H=W*ratio,mid=centerPlan(data,W,final);
  const avail=W-2*margin-mid.cw;
  if(H<mid.hazardH+mid.d+mid.legendH+8 || avail<32)return;
  const outer=clamp(W*.093,10.5,15.6);
  const sides=data.sides.map((paths,i)=>{
   const width=avail*(i?1-cut:cut);
   const rows=paths.map(p=>pathPlan(p,width,outer,final));
   if(rows.some(a=>!a))return null;
   const span=total(rows,a=>a.height)+Math.max(0,rows.length-1)*1.85;
   const extra=H-2*margin-span;
   return {rows,width,extra,span,side:i};
  });
  if(sides.some(s=>!s||s.extra<-.001))return;
  return {W,H,mm,size,pt:mm[0]*72/25.4/W,mid,data,sides,cut,outer};
 }
 function find(W,final=false){
  for(const v of variations){
   const cut=!l.length?.10:!r.length?.90:weight+v;
   const check=trial(W,cut,final);
   if(check)return check;
   if(!l.length||!r.length)break;
  }
 }
 let lo=53,hi=120;
 while(!find(hi)){
  hi*=1.24;if(hi>1900)throw Error('Too many entries for a single page. Divide the diagram into smaller sections.');
 }
 for(let j=0;j<12;j++){
  const m=(lo+hi)/2;
  if(find(m))hi=m;else lo=m;
 }
 const layout=find(hi*1.015,true)||find(hi,true);
 for(const s of layout.sides){
  const n=s.rows.length;
  if(!n)continue;
  const portion=s.extra/(n-.35);
  let y=margin+.245*portion;
  s.rows.forEach((a,i)=>{
   a.y=y+a.above;
   const bonus=Math.min(portion*.38,1.60*a.factors.length);
   a.factors.forEach((f,k)=>f.drop+=(k+1)*bonus/a.factors.length);
   a.start=y;a.end=y+a.height+bonus;
   y+=a.height+1.85+portion;

  });
 }
 return layout;
}
// One complete branch per page. Keep the top event, source hazard, legend
// and all of that branch's escalation connections on the same sheet.
function detailLayout(data,p,index=0,screen=false) {
 const mm=screen?[530,297]:paper.A3,ratio=mm[1]/mm[0];
 const right=p.side,mid=centerPlan(data,121,true);
 const list=data.sides.flat();
 for(let W=52;W<=1450;W+=W<96?.5:3){
  const H=W*ratio;
  const width=W-2*margin-mid.d-1.32;
  const r=pathPlan(p,width,clamp(width*.202,10,13.3),true);
  if(!r)continue;
  const hazard=labelBox(data.hazard,W-2*margin-8.15,'hazard',1.055,1,true);
  const blockH=Math.max(hazard.h+.30,3.45);
  const start=margin+blockH+1.36,stop=H-margin-2.97;
  const remain=stop-start-r.height;
  if(remain<1.65||stop-start<mid.d+1.6)continue;
  const extra=Math.min(remain*.49,2.50*r.factors.length);
  const y=start+(remain-extra)/2;
  r.start=y;r.end=y+r.height+extra;
  r.y=y+r.above;
  r.factors.forEach((f,k)=>f.drop+=(k+1)*extra/r.factors.length);
  const cx=right?margin+mid.d/2:W-margin-mid.d/2;
  const cy=clamp(r.y,start+mid.d*.5,stop-mid.d*.5-1.02);
  const sides=[0,1].map(side=>({side,width:side===right?width:0,rows:side===right?[r]:[]}));
  const detail={p,index,count:list.length,blockH,hazard,cx,cy};
  return {W,H,size:'A3',mm,pt:mm[0]*72/25.4/W,mid,data,sides,detail};
 }
 throw Error('This path is too long for a detail page.');
}
function detailScenes(data){
 return data.sides.flat().map((p,i)=>scene(detailLayout(data,p,i)));
}

function scene(layout){
 const detail=layout.detail;
 const {W,H,mid,data,sides}=layout;
 const items=[],boxes=[],records=[],links=[],regions=[];
 const rect=(x,y,w,h,fill,stroke=null,sw=.1,r=.12,dash=false)=>items.push({type:'r',x,y,w,h,fill,stroke,sw,r,dash});
 const circle=(x,y,r,fill,stroke=null,sw=.08)=>items.push({type:'c',x,y,r,fill,stroke,sw});
 const path=(coords,stroke,sw=.095,fill=null,dash=false)=>items.push({type:'p',coords,stroke,sw,fill,dash});
 const seg=(x,y,X,Y,c=steel,sw=.095)=>path([[x,y],[X,Y]],c,sw);
 function text(value,x,y,fs=1,b=1,col='#142133',anchor='middle'){
  const tw=measure(value,b)*fs;
  items.push({type:'t',value,x:anchor==='middle'?x-tw/2:x,y:y+.343*fs,fs,b,col,tw});
 }
 function lines(m,x,y,color){
  let offset=-total(m.rows)/2;
  m.lines.forEach((v,i)=>{
   if(v)text(v,x,y+(offset+m.rows[i]/2)*m.fs*lh,m.fs,m.b,color);
   offset+=m.rows[i];
  });
 }
 function mark(x,y){
  rect(x-.255,y-.385,.18,.77,'#1b232a',null,0,.014);
  rect(x+.075,y-.385,.18,.77,'#1b232a',null,0,.014);
 }
 function node(m,x,y,p){
  const left=x-m.w/2,top=y-m.h/2,end=m.kind==='end',fac=m.kind==='factor';
  const col=end?(p.side?effectRed:threatBlue):fac?ochre:m.bNode.status==='missing'?missingRed:fine;
  if(end){
   rect(left,top,m.w,m.h,p.side?'#fff1ef':'#eef5ff',col,.30,.24);
   rect(left+.26,top+.26,m.w-.52,m.h-.52,null,p.side?'#f7b1b6':'#adc6ef',.15,.065);
  }else rect(left,top,m.w,m.h,fac?'#fff6dc':col===missingRed?'#fff4f3':white,col,fac?.146:col===missingRed?.155:.092,.14);
  lines(m,x,y,end?'#102039':'#111c2a');
  boxes.push([left,top,m.w,m.h,m.name]);
  records.push(end?[p.id,m.name]:[p.id,m.kind,m.name,m.bNode?.status||'']);
 }
 // Alternating safety stripes along the hazard frame. Each stripe is clipped to its edge.
 function stripe(x,y,L,t,vertical){
  const N=Math.max(1,Math.floor(L/(2.5*t))),period=L/N;
  const xy=(u,v)=>vertical?[x+v,y+u]:[x+u,y+v];
  rect(x,y,vertical?t:L,vertical?L:t,'#ffcd31',null,0,0);
  for(let k=0;k<N;k++){
   const u=k*period;
   path([xy(u, t),xy(u+period*.40,0),xy(u+period*.94,0),xy(u+period*.54,t)],null,0,'#202730');
  }
 }
 rect(0,0,W,H,white,null,0,0);
 const cx=detail?detail.cx:margin+sides[0].width+mid.cw/2,rad=mid.d/2;
 const midLeft=sides[0].rows;
 const proposed=midLeft.length%2?midLeft[Math.floor(midLeft.length/2)].y:H*.5;
 const cy=detail?detail.cy:clamp(clamp(proposed,H*.438,H*.562),margin+mid.hazardH+rad+1.8,H-margin-mid.legendH-rad-1.8);
 const hx=cx-(mid.d+.90)/2,hw=mid.d+.9,hy=margin,hh=mid.hazardH;
 if(!detail)seg(cx,hy+hh,cx,cy,steel,.115);
 for(const s of sides){
  const dir=s.side?-1:1,x=u=>s.side?W-margin-u:margin+u;
  for(const [j,a] of s.rows.entries()){
   const y=a.y,p=a.path, start=x(a.outer/2);
   const near=x(a.width),rise=y-cy;
   // Separate attachment points even on wings with many parallel ties.
   let join=cy+rad*.828*Math.tanh(rise/(rad*1.75));
   if(s.rows.length>4 && Math.abs(rise)>rad*.11){
    const above=rise<0;
    const group=s.rows.filter(row=>above?row.y<cy-rad*.11:row.y>cy+rad*.11);
    const position=(above?group.length-group.indexOf(a):group.indexOf(a)+1)/group.length;
    join=cy+(above?-1:1)*rad*Math.sin(position*1.12);
   }
   const portX=cx-dir*Math.sqrt(rad*rad-(join-cy)**2);
   // Horizontal tie and a short diagonal connection into the top event.
   path([[start,y],[near,y],[portX,join]],steel,.108);
   node(a.endpoint,start,y,p);
   const labelY=y-1.05-a.mHeight/2;
   const order=(list)=>s.side?[...list].reverse():list;
   for(const m of order(a.mains)){
    const bx=x(m.u);
    seg(bx,labelY+m.h/2,bx,y,fine,.084);
    const fs=a.factors.filter(f=>f.anchor===m);
    if(fs.length)seg(bx,y,bx,y+fs.at(-1).drop,'#987733',.085);
    mark(bx,y);
    node(m,bx,labelY,p);
    for(const f of fs){
     const fy=y+f.drop,controlY=fy-.94-f.controlHeight/2;
     seg(start,fy,bx,fy,fine,.090);
     mark(bx,fy);
     node(f,start,fy,p);
     links.push({path:p.id,factor:f.ef.name,target:m.name,controls:f.ef.bars.map(c=>c.name),root:[bx,y],bend:[bx,fy],outer:[start,fy]});
     for(const c of order(f.controls)){
      const ax=x(c.u);
      seg(ax,controlY+c.h/2,ax,fy,fine,.076);
      mark(ax,fy);
      node(c,ax,controlY,p);
     }
    }
   }
   regions.push({x:Math.min(x(0),near),y:a.start-.42,w:s.width,h:a.end-a.start+.84,p});
  }
 }
 if(detail){
  const {blockH,hazard,index,count,p}=detail;
  const x=margin, w=W-2*margin, y=margin;
  rect(x,y,w,blockH,'#fffaf0','#b8871d',.085,.18);
  rect(x,y,7.64,blockH,'#ffda67',null,0,.15);
  stripe(x,y,7.64,.32,false);stripe(x,y+blockH-.32,7.64,.32,false);
  text('HAZARD',x+3.82,y+blockH/2,1.03,1,black);
  lines(hazard,x+(w+7.64)/2,y+blockH/2,black);
  const yy=H-margin-1;
  seg(x,yy-1.38,x+w,yy-1.38,'#a8b6c1',.075);
  const leftText=(p.side?'Consequence ':'Threat ')+p.id.slice(1);
  text(leftText,x,yy,1.035,1,p.side?effectRed:threatBlue,'start');
  text((index+1)+' / '+count,W-margin-1.45,yy,.95,1,ink);
  const keys=[['Escalation factor',ochre,'#fff6dc'],['Active barrier',fine,white],['Missing barrier',missingRed,'#fff4f3']];
  const scale=Math.min(1,(w-14)/30);
  let pos=x+measure(leftText,1)*1.035+Math.max(1,(w-39.2)/3);
  for(const [name,c,fill] of keys){
   rect(pos,yy-.42,1.20,.84,fill,c,.12,.1);
   text(name,pos+1.60,yy,.945*scale,1,ink,'start');
   pos+=measure(name,1)*.945*scale+2.55+Math.max(.45,(w-42)/11);
  }
  text('TOP EVENT',cx,cy+rad+.78,.88,1,'#983512');
 }else{
  rect(hx,hy,hw,hh,white,'#7c5a19',.07,.08);
  const t=.365;
  stripe(hx,hy,hw,t,false);stripe(hx,hy+hh-t,hw,t,false);
  stripe(hx,hy+t,hh-t*2,t,true);stripe(hx+hw-t,hy+t,hh-t*2,t,true);
  lines(mid.hazard,cx,hy+hh/2,black);
 }
 circle(cx,cy,rad,'#ff802c','#bb480f',.15);
 circle(cx,cy,rad-.81,white,'#cf5f1c',.083);
 lines(mid.top,cx,cy,'#162134');
 // A single key preserves status information without repeating labels inside the diagram.
 if(!detail){
 const kw=14.45,kh=mid.legendH,kx=cx-kw/2,ky=H-margin-kh;
 rect(kx,ky,kw,kh,white,'#b9c2ca',.076,.20);
 text('LEGEND',cx,ky+1.12,1.01,1,ink);
 seg(kx+.7,ky+2.03,kx+kw-.7,ky+2.03,'#ccd2da',.068);
 [['Threat',threatBlue],['Consequence',effectRed],['Escalation factor',ochre],['Active barrier',fine],['Missing barrier',missingRed]].forEach(([name,c],j)=>{
  const yy=ky+3.02+j*1.54;
  rect(kx+1.04,yy-.402,1.49,.804,j===2?'#fff6dc':j===4?'#fff4f3':white,c,j<2?.235:j===3?.088:.15,.083);
  text(name,kx+3.48,yy,.982,1,black,'start');
 });
 }
 return {...layout,items,regions,boxes,records,links,cx,cy};
}
const xml=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const fontCSS=()=>fonts.map((f,i)=>'@font-face{font-family:PosterSans;src:url(data:font/ttf;base64,'+f.file+') format("truetype");font-weight:'+(i?700:400)+';}').join('');
function svgOf(s,embed=false){
 const {W,H,items,mm}=s,fmt=round;
 const pieces=items.map(o=>{
  const {type,x,y,w,h,r,fill,stroke,sw,dash}=o;
  const look=' fill="'+(fill||'none')+'"'+(stroke?' stroke="'+stroke+'" stroke-width="'+fmt(sw)+'"':'')+(dash?' stroke-dasharray=".42 .28"':'');
  if(type==='r')return '<rect x="'+fmt(x)+'" y="'+fmt(y)+'" width="'+fmt(w)+'" height="'+fmt(h)+'" rx="'+r+'"'+look+'/>';
  if(type==='c')return '<circle cx="'+fmt(x)+'" cy="'+fmt(y)+'" r="'+fmt(r)+'"'+look+'/>';
  if(type==='p')return '<path d="M'+o.coords.map(([x,y])=>fmt(x)+' '+fmt(y)).join(' L')+(fill?' Z':'')+'"'+look+'/>';
  return '<text transform="translate('+fmt(x)+' '+fmt(y)+') scale('+(o.fs*sx/20).toFixed(7)+' '+(o.fs/20).toFixed(7)+')" font-size="20" font-weight="'+(o.b?700:400)+'" fill="'+o.col+'" xml:space="preserve">'+xml(o.value)+'</text>';
 });
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+fmt(W)+' '+fmt(H)+'" width="'+mm[0]+'mm" height="'+mm[1]+'mm" role="img" aria-label="Bowtie diagram" font-family="PosterSans, Arial, sans-serif" stroke-linejoin="round" stroke-linecap="round"><title>'+xml(s.data.hazard)+'</title><style>'+(embed?fontCSS():'')+'text{font-kerning:none;font-variant-ligatures:none;white-space:pre}</style>'+pieces.join('')+'</svg>';
}
