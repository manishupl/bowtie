const $=id=>document.getElementById(id);
const icons={
 file:'M6 3h8l5 5v13H6z M14 3v6h5 M9 13h7 M9 17h5',
 print:'M6 9V3h12v6 M6 18H3V9h18v9h-3 M6 14h12v7H6z M17 11.5h1',
 code:'M8 6l-6 6 6 6 M16 6l6 6-6 6 M14 3l-4 18',
 download:'M12 3v12 M7 10l5 5 5-5 M3 16v5h18v-5',
 down:'M6 9l6 6 6-6', vector:'M5 5h14v14H5z M2 2h5v5H2z M17 17h5v5h-5z',
 diagram:'M2 3h5v5H2z M2 16h5v5H2z M17 3h5v5h-5z M17 16h5v5h-5z M7 6l4 5 M7 18l4-5 M17 6l-4 5 M17 18l-4-5 M10 10h4v4h-4z',
 list:'M3 5h2 M9 5h12 M3 12h2 M9 12h12 M3 19h2 M9 19h12',
 minus:'M5 12h14',plus:'M5 12h14 M12 5v14',fit:'M8 4H3v5 M16 4h5v5 M3 15v5h5 M21 15v5h-5 M7 9h10v6H7z',
 wide:'M3 4v16 M21 4v16 M6 12h12 M9 9l-3 3 3 3 M15 9l3 3-3 3',
 paper:'M2 5h20v14H2z M6 9h12 M6 12h12 M6 15h7',
 expand:'M9 3H3v6 M15 3h6v6 M3 15v6h6 M21 15v6h-6',
 collapse:'M3 9h6V3 M21 9h-6V3 M3 15h6v6 M21 15h-6v6',
 folder:'M3 8V4h7l3 3h8v3 M2 9h20l-3 11H5z',
 close:'M5 5l14 14 M19 5L5 19',lock:'M5 10h14v11H5z M8 10V7a4 4 0 018 0v3 M12 14v3'
};
const icon=name=>'<svg aria-hidden="true" class="ico" viewBox="0 0 24 24"><path d="'+icons[name]+'"/></svg>';
document.querySelectorAll('[data-ico]').forEach(t=>t.outerHTML=icon(t.dataset.ico));
const vp=$('viewport'),sh=$('sheet'),dlg=$('dialog'),edit=$('editor'),sel=$('size'),tie=$('tie');
let source=initial, title=firstTitle, sc, current, detailIndex=0, fitMode='legible', zoom=1, readMode=false,timer,oldZoom=1,filename='',fileText='';
Object.keys(paper).forEach(k=>sel.add(new Option(k+(k.startsWith('A')?' landscape':''),k)));
function notify(message){
 clearTimeout(timer);$('toast').textContent=message;$('toast').hidden=false;
 timer=setTimeout(()=>$('toast').hidden=true,4700);
}
function place(mode=fitMode,factor=zoom,x=vp.clientWidth/2,y=vp.clientHeight/2){
 if(!current||readMode)return;
 const border=parseInt(getComputedStyle($('mat')).paddingLeft)*2;
 const width=vp.clientWidth-border, height=vp.clientHeight-border;
 if(width<=0||height<=0)return;
 const ratio=current.H/current.W;
 const sx=(vp.scrollLeft+x-sh.offsetLeft)/Math.max(1,sh.clientWidth),sy=(vp.scrollTop+y-sh.offsetTop)/Math.max(1,sh.clientHeight);
 fitMode=mode;
 // In Large view use readable type, allowing scrolling even when a whole page would fit only at a small size.
 const fit=Math.min(1,height/ratio/width);
 const readingScale=fit*width/current.W>=15.5?fit:width/current.W>=14.5?1:Math.ceil(current.W*18)/width;
 zoom=mode==='legible'?readingScale:mode==='page'?fit:mode==='wide'?1:clamp(factor,.14,Math.max(10,40*current.W/width));
 const w=Math.floor(zoom*width);
 sh.style.width=w+'px';sh.style.height=w*ratio+'px';
 $('percent').textContent=Math.round(zoom*100)+'%';
 $('minus').disabled=zoom<=.14;$('plus').disabled=zoom>=Math.max(10,40*current.W/width);
 if(mode==='free'){vp.scrollLeft=sh.offsetLeft+w*sx-x;vp.scrollTop=sh.offsetTop+w*ratio*sy-y}
 else{vp.scrollTop=0;vp.scrollLeft=0}
}
function showScreen(idx){
 let drawn=sc;
 if(idx>=0){
  try{drawn=scene(detailLayout(sc.data,sc.regions[idx].p,idx,true))}
  catch(e){view(true,sc.regions[idx].p.id);notify(e.message);return}
 }
 current=drawn;
 if(idx>=0)detailIndex=idx;
 tie.value=String(idx);
 $('prev').disabled=idx<=0;
 $('next').disabled=idx>=sc.regions.length-1;
 sh.innerHTML=svgOf(current);
 if(idx<0){
  sc.regions.forEach((r,i)=>{
   const btn=document.createElement('button');
   btn.className=r.p.side?'red':'blue';
   btn.style.cssText='left:'+r.x/sc.W*100+'%;top:'+r.y/sc.H*100+'%;width:'+r.w/sc.W*100+'%;height:'+r.h/sc.H*100+'%';
   btn.setAttribute('aria-label','Enlarge '+r.p.name);
   btn.title='Open in large view · '+r.p.name;
   btn.onclick=e=>{if(!suppress||!e.detail)showScreen(i)};
   sh.append(btn);
  });
 }
 fitMode=idx<0?'page':'legible';
 view(false);
}
tie.onchange=()=>showScreen(+tie.value);
$('prev').onclick=()=>{if(+tie.value>0)showScreen(+tie.value-1)};
$('next').onclick=()=>{if(+tie.value<sc.regions.length-1)showScreen(+tie.value+1)};
function changeZoom(k,x,y){place('free',zoom*k,x,y)}
$('plus').onclick=()=>changeZoom(1.25);$('minus').onclick=()=>changeZoom(.8);
$('fit').onclick=()=>place('page');$('wide').onclick=()=>place('wide');
let scheduled;
new ResizeObserver(()=>{
 cancelAnimationFrame(scheduled);
 scheduled=requestAnimationFrame(()=>{if(!readMode&&fitMode!=='free')place()});
}).observe(vp);
vp.addEventListener('wheel',e=>{
 if(!e.ctrlKey&&!e.metaKey)return;
 e.preventDefault();const r=vp.getBoundingClientRect();
 changeZoom(Math.exp(-e.deltaY*.006),e.clientX-r.left,e.clientY-r.top)
},{passive:false});
let pan=null,suppress=false;
vp.addEventListener('pointerdown',e=>{
 suppress=false;
 if(e.pointerType==='touch'||e.button!==0)return;
 pan={x:e.clientX,y:e.clientY,left:vp.scrollLeft,top:vp.scrollTop}
});
window.addEventListener('pointermove',e=>{
 if(!pan)return;
 const dx=e.clientX-pan.x,dy=e.clientY-pan.y;
 if(!suppress&&Math.hypot(dx,dy)>5){suppress=true;vp.classList.add('pan')}
 if(suppress){vp.scrollLeft=pan.left-dx;vp.scrollTop=pan.top-dy}
});
function stopPan(){pan=null;vp.classList.remove('pan')}
window.addEventListener('pointerup',stopPan);window.addEventListener('pointercancel',stopPan);window.addEventListener('blur',stopPan);
function focusMode(){
 const on=document.body.classList.toggle('focus');
 $('focus').innerHTML=icon(on?'collapse':'expand');$('focus').setAttribute('aria-pressed',on);
 $('focus').title=on?'Exit focus mode':'Focus mode';
}
$('focus').onclick=focusMode;
function view(on,id){
 readMode=on;vp.hidden=on;$('reader').hidden=!on;$('zooms').hidden=on;
 $('stepper').hidden=on;
 $('read').setAttribute('aria-pressed',on);$('diagram').setAttribute('aria-pressed',!on&&current===sc);
 $('large').setAttribute('aria-pressed',!on&&current!==sc);
 if(on){
  const el=id&&$('path'+id);
  if(el){el.open=true;el.scrollIntoView({block:'start'});el.querySelector('summary').focus({preventScroll:true})}
  else $('reader').scrollTop=0;
 }else if(fitMode!=='free')place();
}
$('read').onclick=()=>view(true,current!==sc?sc.regions[detailIndex].p.id:null);
$('diagram').onclick=()=>showScreen(-1);
$('large').onclick=()=>showScreen(detailIndex);
function reader(data){
 const header='<div class="intro"><div><strong>Hazard</strong>'+xml(data.hazard)+'</div><div><strong>Top event</strong>'+xml(data.top)+'</div></div>';
 const status=(b,tag)=>'<b class="'+(b.status==='missing'?'no':'')+'">'+tag+' · '+(b.status==='missing'?'Missing':'Active')+'</b>'+xml(b.name);
 const paths=data.sides.flat().map((p,i)=>{
  const groups=p.bars.map((b,j)=>'<div class="group">'+status(b,(p.side?'Mitigating':'Preventive')+' barrier '+(j+1))+b.ef.map(e=>'<div class="ef"><b>Escalation factor</b>'+xml(e.name)+'</div>'+e.bars.map(c=>'<div class="control">'+status(c,'Escalation control')+'</div>').join('')).join('')+'</div>').join('');
  return '<details '+(i===0?'open ':'')+'id="path'+p.id+'" class="'+(p.side?'right':'left')+'"><summary><small>'+(p.side?'Consequence ':'Threat ')+p.id.slice(1)+'</small><span>'+xml(p.name)+'</span>'+icon('down')+'</summary>'+(groups||'<div class="group">No barriers listed.</div>')+'</details>';
 }).join('');
 $('readContent').innerHTML=header+paths;
}
function render(txt,name,keep=false){
 const oldIndex=keep?+tie.value:0, wasReading=readMode;
 const data=validate(txt),lay=design(data,sel.value),drawn=scene(lay);
 if(drawn.records.length!==data.all+data.factors+data.sides.flat().length)throw Error('Unmatched diagram elements. Check the connections in the JSON.');
 const svg=svgOf(drawn);
 sc=drawn;source=txt;title=name;
 $('printSheet').innerHTML=svg;
 if(!keep)detailIndex=0;
 tie.replaceChildren(new Option('All ties','-1'));
 $('filename').textContent=title;$('filename').title=title;
 sc.regions.forEach((r,i)=>{
  const opt=new Option((r.p.side?'Consequence ':'Threat ')+r.p.id.slice(1),String(i));opt.title=r.p.name;tie.add(opt);
 });
 reader(data);
 const [w,h]=sc.mm;
 $('paperCSS').textContent='@page{size:'+w+'mm '+h+'mm;margin:0} :root{--pw:'+w+'mm;--ph:'+(h-.3)+'mm}';
 const count=(n,word,color)=>'<span><i style="background:'+color+'"></i><strong>'+n+'</strong> '+word+(n===1?'':'s')+'</span>';
 $('counts').innerHTML=count(data.sides[0].length,'threat',blue)+count(data.sides[1].length,'consequence',red)+count(data.all,'barrier',green)+count(data.factors,'escalation factor','#d1941a')+'<span class="missing">'+data.missing+' missing</span>';
 $('printinfo').innerHTML='<span class="dim">'+w+' × '+h+' mm</span><b> / </b><span>'+sc.pt.toFixed(1)+' pt on poster</span>';
 $('a3menu').disabled=$('a3').disabled=$('pdf').disabled=!!data.unsupported.length;
 $('pdf').title=data.unsupported.length?'Use Print for additional characters':'Download a one-page vector PDF';
 if(data.unsupported.length)notify('This file contains characters outside the embedded font. Check the preview and use Print to save a PDF.');
 else if(sc.pt<12)notify('Small print at this size. Choose a larger sheet for the wall display.');
 showScreen(oldIndex);
 if(keep?wasReading:window.innerWidth<660)view(true);
}
// A reference is a relationship, not an instruction to rewrite visible labels.
// Only show real candidates from the selected parent. Never guess a link.
function reviewLink(issue){
 const panel=$('linkReview'),options=$('barrierOptions');
 const raw=edit.value;
 $('err').hidden=true;
 $('reviewTitle').textContent='Check escalation factor '+(issue.index+1);
 $('reviewFactor').textContent=issue.name;
 $('reviewParent').textContent=issue.parent;
 $('reviewMissing').textContent=issue.requested;
 $('reviewHint').textContent=issue.candidates.length===1
   ? 'This is the only barrier on this path. Confirm it to update the reference.'
   : 'Select the matching barrier on this path to update the reference.';
 options.replaceChildren();
 issue.candidates.forEach((b,k)=>{
  const label=document.createElement('label');
  const radio=document.createElement('input');
  radio.type='radio';radio.name='barrierChoice';radio.value=String(k);
  radio.checked=issue.candidates.length===1;
  radio.onchange=()=>{$('confirmLink').disabled=false};
  const span=document.createElement('span');
  span.textContent=b.name;
  const status=document.createElement('small');
  status.textContent=b.status==='active'?'Active':'Missing';
  status.className=b.status;
  label.append(radio,span,status);options.append(label);
 });
 $('confirmLink').disabled=issue.candidates.length!==1;
 $('confirmLink').onclick=()=>{
  const choice=options.querySelector('input:checked');
  if(!choice||edit.value!==raw){leaveReview();return}
  const patched=repairReference(raw,issue,Number(choice.value));
  const fileIsCurrent=edit.value===fileText;
  edit.value=patched;
  if(fileIsCurrent)fileText=edit.value;
  leaveReview();
  apply();
  if(!dlg.open)notify('Reference updated. Download JSON to keep the correction.');
 };
 panel.hidden=false;dlg.classList.add('reviewing');dlg.scrollTop=0;
 $('reviewTitle').focus({preventScroll:true});
}
function leaveReview(){
 dlg.classList.remove('reviewing');$('linkReview').hidden=true;
 $('barrierOptions').replaceChildren();$('confirmLink').onclick=null;
}
$('editLink').onclick=()=>{leaveReview();edit.focus()};
$('closeReview').onclick=()=>dlg.close();
dlg.addEventListener('close',leaveReview);

function openEditor(){
 leaveReview();
 $('err').hidden=true;$('fileName').textContent='Paste JSON or choose a .json or .txt file';
 fileText=filename='';edit.value=source;dlg.showModal();edit.focus();edit.select();edit.scrollTop=0;
}
function error(msg){$('err').textContent=msg;$('err').hidden=false}
function apply(){
 try{
  if(!edit.value.trim())throw Error('Paste JSON or open a file first.');
  render(edit.value,edit.value===fileText?filename:edit.value===source?title:'Imported diagram');
  dlg.close();
 }catch(e){if(e.repair)reviewLink(e.repair);else error(e.message)}
}
$('inputBtn').onclick=openEditor;
$('browse').onclick=()=>$('file').click();
$('apply').onclick=apply;$('cancel').onclick=$('dismiss').onclick=()=>dlg.close();
$('clear').onclick=()=>{edit.value='';$('err').hidden=true;edit.focus();$('fileName').textContent='Paste JSON or choose a .json or .txt file'};
edit.addEventListener('input',()=>{$('err').hidden=true;$('fileName').textContent='JSON input'});
edit.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();apply()}});
async function loadFile(f){
 if(!f)return;if(!dlg.open)openEditor();else leaveReview();
 try{
  const content=await f.text();edit.value=content;fileText=edit.value;filename=f.name;$('fileName').textContent=filename;$('err').hidden=true;edit.scrollTop=0;
 }catch{error('Unable to read this file. Choose a text file or paste its contents.')}
}
$('file').onchange=e=>{loadFile(e.target.files[0]);e.target.value=''};
for(const action of ['dragover','drop','dragleave'])window.addEventListener(action,e=>{
 if(!e.dataTransfer?.types.includes('Files'))return;
 e.preventDefault();$('drop').hidden=action!=='dragover'||dlg.open;
 if(action==='drop')loadFile(e.dataTransfer.files[0]);
});
window.addEventListener('paste',e=>{
 if(dlg.open)return;
 const val=e.clipboardData?.getData('text')?.trim();
 if(val?.startsWith('{')){e.preventDefault();openEditor();edit.value=val;edit.scrollTop=0}
});
sel.onchange=()=>{
 const prior=sc.size;
 try{render(source,title,true)}catch(e){sel.value=prior;notify(e.message)}
};
function menu(on){
 $('exports').hidden=!on;$('more').setAttribute('aria-expanded',on)
}
$('more').onclick=()=>menu($('exports').hidden);
document.addEventListener('click',e=>{if(!e.target.closest('.split'))menu(false)});
function download(content,extension,mime,base){
 menu(false);
 const link=document.createElement('a');
 const url=URL.createObjectURL(new Blob([content],{type:mime}));
 link.href=url;link.download=(base||'Bowtie_Poster_'+sc.size.replaceAll(' × ','x').replaceAll(' ','_'))+'.'+extension;
 document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
$('a3').onclick=$('a3menu').onclick=()=>{try{download(makePDF(detailScenes(sc.data)),'pdf','application/pdf','Bowtie_Ties_A3')}catch(e){notify(e.message)}};
$('pdf').onclick=()=>{try{download(makePDF(sc),'pdf','application/pdf')}catch(e){notify(e.message)}};
$('json').onclick=()=>download(source,'json','application/json');
$('svg').onclick=()=>download(svgOf(sc,true),'svg','image/svg+xml');
$('print').onclick=async()=>{await document.fonts.ready;window.print()};
document.addEventListener('keydown',e=>{
 if(dlg.open||e.target.tagName==='SELECT')return;
 if(e.key==='Escape'){
  if(!$('exports').hidden)menu(false);
  else if(readMode)view(false);
  else if(document.body.classList.contains('focus'))focusMode();
 }
 if(e.ctrlKey||e.metaKey||readMode)return;
 if(e.key==='+'||e.key==='=')changeZoom(1.25);
 if(e.key==='-')changeZoom(.8);
 if(e.key==='0')place('page');
 if(e.key==='ArrowRight'&&!$('next').disabled){e.preventDefault();$('next').click()}
 if(e.key==='ArrowLeft'&&!$('prev').disabled){e.preventDefault();$('prev').click()}
});
render(initial,firstTitle);
