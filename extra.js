// Batch factory, SmartCheck, My Codes tools and offline support
let jobs=[],stop=false;
const el=(t,text,fn)=>{const e=document.createElement(t);if(text)e.textContent=text;if(fn)e.onclick=fn;return e};

const baseDraw=draw;
draw=function(){
 baseDraw();const out=[];const add=(s,t)=>out.push(s+': '+t);
 if(!svg)add('Needs attention','the content is empty or invalid for this type');
 else{
  add('Passed','content accepted for this format');
  add(risky($('fg').value)||(mode=='qr'&&$('grad').checked&&risky($('fg2').value))?'Warning':'Passed','colour contrast');
  if(mode=='qr'){add(+$('quiet').value<4?'Warning':'Passed','quiet zone (4 modules recommended)');if(logo)add('Warning','logo covers part of the code')}
  else add(+$('pad').value<10?'Warning':'Passed','side margin');
  add(+$('size').value<1024?'Warning':'Passed','PNG width for printing');
  if(/^https?:/.test(content))add('Check','destination is '+content);
  add('Check','scan a printed copy with a real phone before use')}
 $('smart').replaceChildren(...out.map(t=>el('li',t)))};

function parseCsv(s){const rows=[[]];let c='',q=false;s=s.replace(/^\uFEFF/,'');
 for(let i=0;i<s.length;i++){const ch=s[i];
  if(q){if(ch!='"')c+=ch;else if(s[i+1]=='"'){c+='"';i++}else q=false}
  else if(ch=='"')q=true;else if(ch==','){rows.at(-1).push(c);c=''}
  else if(ch=='\n'){rows.at(-1).push(c);c='';rows.push([])}else if(ch!='\r')c+=ch}
 rows.at(-1).push(c);return rows.filter(r=>r.some(v=>v.trim()))}

function make(value){const t=$('btype').value;if(!value.trim())throw Error('Empty value');
 if(t=='qr')return qrSvg(value);
 const o={bcid:t,text:value,scale:3,padding:10,includetext:true,textxalign:'center',backgroundcolor:'ffffff'};
 if(!['pdf417','datamatrix','azteccode'].includes(t))o.height=15;return bwipjs.toSVG(o)}
const fileName=(j,i)=>String(i+1).padStart(3,'0')+'-'+(j.name||j.value).replace(/[^\w-]+/g,'_').slice(0,40);

async function build(){
 stop=false;const seen=new Set();$('jobs').replaceChildren();$('sheet').replaceChildren();
 for(let i=0;i<jobs.length&&!stop;i++){const j=jobs[i];
  try{j.svg=make(j.value);j.status=seen.has(j.value)?'Duplicate':'OK'}catch(e){j.svg='';j.status='Invalid: '+String(e.message||e).replace(/^.*bwipp\.\w+#?\d*:\s*/,'')}
  seen.add(j.value);
  const row=el('div'),input=el('input'),box=el('div');row.className='job';input.value=j.value;input.setAttribute('aria-label','Value '+(i+1));box.innerHTML=j.svg;
  input.onchange=()=>{j.value=input.value;build()};
  const get=el('button','Download SVG',()=>dl(new Blob([j.svg],{type:'image/svg+xml'}),fileName(j,i)+'.svg'));get.disabled=!j.svg;
  row.append(box,input,el('span',j.status),get,el('button','Remove',()=>{jobs.splice(i,1);build()}));$('jobs').append(row);
  $('bmsg').textContent=`Processed ${i+1} of ${jobs.length}`;
  if(i%10==9)await new Promise(r=>setTimeout(r))}
 if(stop)$('bmsg').textContent='Cancelled.'}

$('btype').append(...Object.entries({qr:'QR code',...BAR}).map(([k,v])=>new Option(v,k)));
$('btype').onchange=build;
$('csv').onchange=async e=>{const f=e.target.files[0];if(!f)return;if(f.size>5e5)return $('bmsg').textContent='Use a CSV under 500 KB.';
 let rows=parseCsv(await f.text());if(rows[0]?.[0].trim().toLowerCase()=='value')rows.shift();
 if(rows.length>200)return $('bmsg').textContent='The limit is 200 rows. Split the file.';
 jobs=rows.map(r=>({value:r[0],name:r[1]||''}));build()};
$('cancel').onclick=()=>stop=true;
$('sample').onclick=()=>dl(new Blob(['value,name\nhttps://goddygene.netlify.app,Website\nITEM-001,Blue shirt\n'],{type:'text/csv'}),'sample.csv');

const cell=v=>'"'+(/^[=+\-@]/.test(v)?"'":'')+v.replace(/"/g,'""')+'"';
const report=()=>'value,name,status\n'+jobs.map(j=>[j.value,j.name,j.status||''].map(cell).join(',')).join('\n');
$('report').onclick=()=>dl(new Blob([report()],{type:'text/csv'}),'qrgen-status.csv');
$('zip').onclick=async()=>{const good=jobs.filter(j=>j.svg);if(!good.length)return $('bmsg').textContent='Nothing to download yet.';
 try{const z=new JSZip();jobs.forEach((j,i)=>j.svg&&z.file(fileName(j,i)+'.svg',j.svg));z.file('status.csv',report());
 dl(await z.generateAsync({type:'blob'}),'qrgen-batch.zip');$('bmsg').textContent='ZIP download started.'}catch{$('bmsg').textContent='Could not create the ZIP.'}};

function sheet(){const cols=Math.min(8,Math.max(1,+$('cols').value||3)),rows=Math.min(20,Math.max(1,+$('rows').value||4)),m=Math.min(30,Math.max(5,+$('margin').value||10));
 const[w,h]=$('paper').value=='A4'?[210,297]:[216,279],good=jobs.filter(j=>j.svg);
 $('pageStyle').textContent=`@page{size:${w}mm ${h}mm;margin:${m}mm}`;$('sheet').replaceChildren();
 for(let i=0;i<good.length;i+=cols*rows){const p=el('div');p.className='page';p.style.cssText=`grid-template-columns:repeat(${cols},1fr);grid-template-rows:repeat(${rows},${Math.floor((h-2*m-4)/rows)}mm)`;
  good.slice(i,i+cols*rows).forEach(j=>{const c=el('div');c.innerHTML=j.svg;if(j.name)c.append(el('small',j.name));p.append(c)});$('sheet').append(p)}
 return good.length}
$('layout').onclick=()=>{if(!sheet())$('bmsg').textContent='Import a CSV first.'};
$('printSheet').onclick=()=>{if(!sheet())return $('bmsg').textContent='Import a CSV first.';document.body.classList.add('printing');print()};
addEventListener('afterprint',()=>document.body.classList.remove('printing'));

// My Codes
const load=()=>store.get('designs',[]);
const keep=a=>{if(!store.set('designs',a))alert('Could not save. Storage is blocked or full.');list()};
function list(){
 const q=$('find').value.toLowerCase(),all=load().sort((a,b)=>!!b.fav-!!a.fav),shown=all.filter(d=>(d.name+' '+d.mode+' '+d.type).toLowerCase().includes(q));
 $('list').replaceChildren(...(shown.length?shown.map(d=>{const row=el('div'),edit=fn=>()=>{fn();keep(all)};row.className='row';
  row.append(el('strong',d.name),el('button','Open',()=>open1(d)),
  el('button',d.fav?'★ Favourite':'☆ Favourite',edit(()=>d.fav=!d.fav)),
  el('button','Rename',edit(()=>d.name=prompt('New name',d.name)||d.name)),
  el('button','Duplicate',edit(()=>all.push({...d,id:Date.now(),name:d.name+' copy'}))),
  el('button','Delete',()=>keep(all.filter(x=>x.id!=d.id))));return row}):[el('p','No matching saved codes.')]))}
function open1(d){location.hash=d.mode;setTimeout(()=>{editing=d;$('type').value=d.type;
 for(const k in d.look){const e=$(k);if(e?.closest('details'))e[e.type=='checkbox'?'checked':'value']=d.look[k]}setType(d.vals)})}
$('find').oninput=list;
$('export').onclick=()=>dl(new Blob([JSON.stringify(load())],{type:'application/json'}),'qrgen-my-codes.json');
$('import').onchange=async e=>{try{const f=e.target.files[0];if(f.size>1e6)throw 0;const a=JSON.parse(await f.text());
 const ok=a.filter(d=>(d.mode=='qr'?QR:d.mode=='barcode'?BAR:{})[d.type]&&typeof d.name=='string'&&Array.isArray(d.vals)&&d.vals.every(v=>typeof v=='string'));
 keep([...load(),...ok.map((d,i)=>({...d,id:Date.now()+i,look:d.look||{}}))]);alert(ok.length+' codes imported')}catch{alert('That is not a valid QRGen Pro backup.')}e.target.value=''};
if(location.hash=='#designs')list();if(svg||!$('make').hidden)draw();

// Offline and updates
const net=()=>$('net').textContent=navigator.onLine?'Online':'Offline';addEventListener('online',net);addEventListener('offline',net);net();
if('serviceWorker'in navigator){const had=!!navigator.serviceWorker.controller;
 navigator.serviceWorker.register('sw.js').then(r=>{const offer=w=>{$('update').hidden=false;$('update').onclick=()=>w.postMessage('update')};
  if(r.waiting)offer(r.waiting);r.onupdatefound=()=>{const w=r.installing;w.onstatechange=()=>{if(w.state=='installed'&&had)offer(w)}}});
 navigator.serviceWorker.oncontrollerchange=()=>{if(had)location.reload()}}
