// Compact, dependency-free PDF writer. Embed both fonts, a Unicode map and selectable text.
function makePDF(input){
 const sheets=Array.isArray(input)?input:[input],sc=sheets[0];
 if(sc.data.unsupported.length)throw Error('Use browser print for these characters: '+sc.data.unsupported.slice(0,14).join(' '));
 const bytes=t=>Uint8Array.from(t,c=>c.charCodeAt(0)), objects=[null], kids=[];
 const obj=x=>(objects.push(x),objects.length-1);
 const stream=(s,head='')=>obj('<< /Length '+s.length+' '+head+' >>\nstream\n'+s+'\nendstream');
 const hex=n=>n.toString(16).padStart(4,'0');
 const cat=obj(''),pages=obj('');
 const typefaces=fonts.map((f,i)=>{
  const chars=[...new Set(sheets.flatMap(s=>s.items).filter(o=>o.type==='t'&&o.b===i).flatMap(o=>[...o.value].map(c=>c.codePointAt(0))))].sort((a,b)=>a-b);
  const bin=atob(f.file),ff=stream(bin,'/Length1 '+bin.length),family=i?'BowtieSans-Bold':'BowtieSans-Regular';
  const desc=obj('<< /Type /FontDescriptor /FontName /'+family+' /Flags 32 /FontBBox [-780 -302 1320 1120] /ItalicAngle 0 /Ascent 928 /Descent -245 /CapHeight 711 /StemV '+(i?130:80)+' /FontFile2 '+ff+' 0 R >>');
  let map='',width='',charsMap=new Map(),uni='/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /BowtieSansUnicode def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n';
  let table=[];
  chars.forEach((code,j)=>{
   const cid=j+1;
   const [gid,adv]=f.metrics[code]||f.metrics[32];
   charsMap.set(code,hex(cid));map+=String.fromCharCode(gid>>8,gid&255);width+=adv+' ';
   table.push('<'+hex(cid)+'> <'+hex(code)+'>');
  });
  for(let i=0;i<table.length;i+=80){const a=table.slice(i,i+80);uni+=a.length+' beginbfchar\n'+a.join('\n')+'\nendbfchar\n'}
  uni+='endcmap\nCMapName currentdict /CMap defineresource pop\nend\nend';
  const cmap=stream(uni),cids=stream('\0\0'+map);
  const cidFont=obj('<< /Type /Font /Subtype /CIDFontType2 /BaseFont /'+family+' /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor '+desc+' 0 R /W [1 ['+width+']] /CIDToGIDMap '+cids+' 0 R >>');
  const ref=obj('<< /Type /Font /Subtype /Type0 /BaseFont /'+family+' /Encoding /Identity-H /DescendantFonts ['+cidFont+' 0 R] /ToUnicode '+cmap+' 0 R >>');
  return {ref,charsMap};
 });
 for(const sc of sheets){
 const out=[];
 const W=sc.mm[0]*72/25.4,H=sc.mm[1]*72/25.4;
 const q=round,rgb=c=>[1,3,5].map(p=>q(parseInt(c.slice(p,p+2),16)/255)).join(' ');
 out.push('q '+sc.pt.toFixed(7)+' 0 0 -'+sc.pt.toFixed(7)+' 0 '+q(H)+' cm 1 J 1 j');
 for(const o of sc.items){
  let {type,x,y,w,h,r,fill,stroke,sw,dash}=o;
  if(type==='t'){
   const encoded=Array.from(o.value,c=>typefaces[o.b].charsMap.get(c.codePointAt(0))).join('');
   out.push(rgb(o.col)+' rg BT /F'+o.b+' '+q(o.fs)+' Tf '+sx+' 0 0 -1 '+q(o.x)+' '+q(o.y)+' Tm <'+encoded+'> Tj ET');
   continue;
  }
  let d='';
  if(fill)d+=rgb(fill)+' rg ';
  if(stroke)d+=rgb(stroke)+' RG '+q(sw)+' w '+(dash?'[.42 .28] 0 d ':'[] 0 d ');
  const coords=(...vv)=>vv.map(q).join(' ')+' ';
  if(type==='p'){
   d+=o.coords.map(([x,y],j)=>coords(x,y)+(j?'l ':'m ')).join('')+(fill?'h ':'');
  }else{
   if(type==='c'){x-=r;y-=r;w=h=r*2}
   const x1=x+w,y1=y+h,k=.55228475*r;
   d+=coords(x+r,y)+'m '+coords(x1-r,y)+'l '+coords(x1-r+k,y,x1,y+r-k,x1,y+r)+'c '+coords(x1,y1-r)+'l '+coords(x1,y1-r+k,x1-r+k,y1,x1-r,y1)+'c '+coords(x+r,y1)+'l '+coords(x+r-k,y1,x,y1-r+k,x,y1-r)+'c '+coords(x,y+r)+'l '+coords(x,y+r-k,x+r-k,y,x+r,y)+'c h ';
  }
  out.push(d+(fill?(stroke?'B':'f'):'S'));
 }
 out.push('Q');
 const content=stream(out.join('\n')),page=obj('<< /Type /Page /Parent '+pages+' 0 R /MediaBox [0 0 '+q(W)+' '+q(H)+'] /Resources << /Font << /F0 '+typefaces[0].ref+' 0 R /F1 '+typefaces[1].ref+' 0 R >> >> /Contents '+content+' 0 R >>');
 kids.push(page+' 0 R');
 }
 objects[pages]='<< /Type /Pages /Kids ['+kids.join(' ')+'] /Count '+kids.length+' >>';objects[cat]='<< /Type /Catalog /Pages '+pages+' 0 R >>';
 const info=obj('<< /Title (Bowtie diagram - '+sc.size.replaceAll('×','x')+') /Creator (Bowtie Print Studio) >>');
 let result='%PDF-1.7\n%\xe2\xe3\xcf\xd3\n',xref='xref\n0 '+objects.length+'\n0000000000 65535 f \n';
 for(let j=1;j<objects.length;j++){
  xref+=String(result.length).padStart(10,'0')+' 00000 n \n';result+=j+' 0 obj\n'+objects[j]+'\nendobj\n';
 }
 return bytes(result+xref+'trailer\n<< /Size '+objects.length+' /Root 1 0 R /Info '+info+' 0 R >>\nstartxref\n'+result.length+'\n%%EOF\n');
}
