(()=>{
const $=s=>document.querySelector(s), dlg=$('#dlg'), box=$('#box');
const F=DATA.fields, DATE=F.map(f=>/^تاريخ|التاريخ|تاريخها|المتدرب منذ/.test(f));
const TRAINEE='الأستاذ(ة) المتربص(ة)';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
let rows=SEED;try{rows=JSON.parse(localStorage.getItem('tarsim-db3'))||SEED}catch(e){}
const store=()=>{try{localStorage.setItem('tarsim-db3',JSON.stringify(rows));return true}catch(e){return false}};
let dl=null;if(window.claude&&claude.use)claude.use('downloads').then(d=>dl=d);
/* which workbook sheet each card prints, and the cells that choose what it shows */
const DOCS={
'واجهة التقرير':['واجهة التقرير',['AC11']],'تقرير الترسيم':['تقرير الترسيم',['AD13']],
'تبليغ المديرية بالترسيم':['تبليغ المديرية بالترسيم',['O15','P15','Q15','R15','S15','T15']],
'المساءلة الشفوية':['المساءلة الشفوية',['L1'],['F6','G6','H6']],
'نموذج تقييم الأستاذ(ة)':['نموذج تقييم الأستاذ(ة)',['A3']],
'مراسلة المدير(1)':['مراسلة المدير(1)',['A14']],'مراسلة المدير(2)':['مراسلة المدير(2)',['A14','B17']],'مراسلة المدير(3)':['مراسلة المدير(3)',['A14','B17','A25']],
[TRAINEE]:[TRAINEE,['A17']],'عضو اللّجنة(1)':['عضو اللّجنة(1)',['A16']],'عضو اللّجنة(2)':['عضو اللّجنة(2)',['A16']]};
let current=rows.some(r=>r[0]==73)?73:(rows[0]?rows[0][0]:'');
const chosen={};
const value=(doc,c,i)=>i===0?current:(chosen[doc+c]??'');
const pair=()=>'<span class="pair"><button type="button" class="y">معاينة (طباعة)</button><button type="button" class="w">تنزيل PDF</button></span>';

/* sheet rendering */
function envFor(doc){const [sheet,keys,extra]=DOCS[doc],env={...DATA.docs[sheet].env};
 keys.forEach((c,i)=>env[c]=value(doc,c,i));(extra||[]).forEach(c=>{if(doc+c in chosen)env[c]=chosen[doc+c]});return env}
function render(doc){const d=DATA.docs[DOCS[doc][0]],x=XL.make(envFor(doc),rows);
 return d.pages.map(p=>{const W=p.land?1122:794,H=p.land?793:1122,k=Math.min((W-30)/p.W,(H-30)/p.H,1.25),off=(W-p.W*k)/2,side=p.rtl?'right':'left';
  const pos=o=>side+':'+(off+o.x*k).toFixed(1)+'px;top:'+(15+o.y*k).toFixed(1)+'px;width:'+(o.w*k).toFixed(1)+'px;height:'+(o.h*k).toFixed(1)+'px';
  let h='';
  const texts=p.cells.map(c=>{if(!('f'in c||'v'in c))return'';let t=XL.show('f'in c?x.run(c.f,0):c.v,c.st.date);
    if(c.f&&/ROW\(\)/.test(c.f)&&t!=='')t=String(1+p.cells.filter(o=>o.f===undefined?false:/ROW\(\)/.test(o.f)&&o.y<c.y&&x.run(o.f,0)!=='').length);return t});
  const full=p.cells.filter((c,i)=>texts[i]!=='');
  for(const [i,c] of p.cells.entries()){const s=c.st;let css=pos(c),text=texts[i];
   for(const [key,prop] of [['bt','border-top'],['bb','border-bottom'],['bl','border-left'],['br','border-right'],['bg','background']])if(s[key])css+=';'+prop+':'+s[key];
   if(text!==''){const n=typeof c.v==='number';
    const just=s.a==='center'?'center':s.a==='left'?(p.rtl?'flex-end':'flex-start'):s.a==='right'?(p.rtl?'flex-start':'flex-end'):n?'flex-end':'flex-start';
    css+=';font-size:'+(s.s*1.333*k).toFixed(1)+'px;font-family:\''+s.ff.replace(/['"<>]/g,'')+'\',Cairo,\'Times New Roman\',serif;justify-content:'+just+';align-items:'+(s.va==='center'?'center':s.va==='top'?'flex-start':'flex-end');
    if(s.b)css+=';font-weight:700';if(s.u)css+=';text-decoration:underline';if(s.c)css+=';color:'+s.c;
    let lo=0,hi=p.W;for(const o of full){if(o===c||o.y>=c.y+c.h-1||o.y+o.h<=c.y+1)continue;if(o.x+o.w<=c.x+1)lo=Math.max(lo,o.x+o.w);else if(o.x>=c.x+c.w-1)hi=Math.min(hi,o.x)}
    const mid=c.x+c.w/2,max=s.wr||s.rot?0:(just==='center'?2*Math.min(mid-lo,hi-mid):(just==='flex-start')?hi-c.x:c.x+c.w-lo)*k-4;
    text='<span data-m="'+max.toFixed(0)+'" style="'+(s.wr?'white-space:pre-wrap;width:100%;text-align:'+(s.a==='center'?'center':'start'):'white-space:pre')+(s.rot?';writing-mode:vertical-rl'+(s.rot===90?';transform:rotate(180deg)':''):'')+'">'+esc(text)+'</span>'}
   h+='<div class="c" style="'+esc(css)+'">'+text+'</div>'}
  for(const m of p.imgs)h+='<img alt="" src="'+m.src+'" style="position:absolute;'+pos(m)+'">';
  return '<div class="sheet'+(p.land?' land':'')+'" dir="'+(p.rtl?'rtl':'ltr')+'">'+h+'</div>'}).join('')}

/* shrink text that would run into its neighbour or out of its box */
function fit(el){el.querySelectorAll('.c span').forEach(s=>{const box=s.parentNode,max=+s.dataset.m;let size=parseFloat(box.style.fontSize);
 if(max>0&&s.offsetWidth>max){s.style.whiteSpace='pre-wrap';s.style.overflowWrap='anywhere';s.style.width='100%';s.style.maxWidth=max+'px';box.style.alignItems='flex-start'}
 if(s.style.writingMode==='')for(let i=0;i<8&&s.offsetHeight>box.clientHeight+2;i++)box.style.fontSize=(size*=.96).toFixed(2)+'px'})}
function fitted(build){const stage=$('#stage');stage.innerHTML=build();fit(stage);const h=stage.innerHTML;stage.innerHTML='';return h}

/* dialogs, preview, download */
function open(title,html){box.innerHTML='<div class="bar"><h2>'+esc(title)+'</h2><button type="button" class="x">إغلاق</button></div>'+html;box.querySelector('.x').onclick=()=>dlg.close();if(!dlg.open)dlg.showModal()}
const options=v=>'<option value="">—</option>'+rows.map(r=>'<option value="'+esc(r[0])+'"'+(String(r[0])===String(v)?' selected':'')+'>'+esc(r[0]+' - '+r[4])+'</option>').join('');
function controls(docs){let h='',first=true;
 for(const doc of docs){const [,keys,extra]=DOCS[doc];
  keys.forEach((c,i)=>{if(i===0&&!first)return;h+='<label>'+(keys.length>1?'الأستاذ(ة) '+(i+1):'الأستاذ(ة)')+'<select data-d="'+esc(doc)+'" data-c="'+c+'" data-i="'+i+'">'+options(value(doc,c,i))+'</select></label>'});
  (extra||[]).forEach((c,i)=>h+='<label>رقم سؤال '+['علوم التربية','علم النفس','التشريع'][i]+'<input type="number" min="1" data-d="'+esc(doc)+'" data-c="'+c+'" data-i="x" value="'+esc(chosen[doc+c]??DATA.docs[DOCS[doc][0]].env[c])+'"></label>');first=false}
 return '<div class="ctl">'+h+'</div>'}
function preview(title,docs){
 const build=()=>docs.map(render).join(''),land=DATA.docs[DOCS[docs[0]][0]].pages[0].land;
 open(title,controls(docs)+pair()+'<p class="note">يمكنك تعديل أي نص بالضغط عليه قبل الطباعة أو التنزيل.'+(rows.length?'':' لا توجد بيانات بعد: استورد ملف Excel من «قاعدة بيانات».')+'</p><div class="pages"></div>');
 const pages=box.querySelector('.pages'),note=box.querySelector('.note'),baseNote='يمكنك تعديل أي نص بالضغط عليه قبل الطباعة أو التنزيل.'+(rows.length?'':' لا توجد بيانات بعد: استورد ملف Excel من «قاعدة بيانات».' );
 const missingDirectorate=()=>{const doc='تبليغ المديرية بالترسيم';if(!docs.includes(doc))return'';const keys=DOCS[doc][1],seen=new Set(),gaps=[];
  keys.forEach((c,i)=>{const id=value(doc,c,i);if(id===''||id==null||seen.has(String(id)))return;seen.add(String(id));const r=rows.find(x=>String(x[0])===String(id));
   if(!r){gaps.push('الرقم '+id+' غير موجود في قاعدة البيانات');return}
   const missing=[1,2,3,5,6].filter(j=>String(r[j]??'').trim()==='').map(j=>F[j]);if(missing.length)gaps.push('الأستاذ(ة) رقم '+id+' ('+r[4]+'): '+missing.join('، '))});
  return gaps.length?'تنبيه: توجد معلومات ناقصة في قاعدة البيانات — '+gaps.join('؛ ')+'. أكمل سجل الأستاذ(ة) قبل تنزيل المراسلة.':''};
 const draw=()=>{pages.innerHTML=build();fit(pages);pages.querySelectorAll('.c span').forEach(s=>s.contentEditable='true');note.textContent=baseNote;const warn=missingDirectorate();if(warn){note.textContent=warn;note.classList.add('warning')}else note.classList.remove('warning')};draw();
 box.querySelectorAll('[data-c]').forEach(el=>el.onchange=()=>{if(el.dataset.i==='0'){current=el.value;syncPick()}else chosen[el.dataset.d+el.dataset.c]=el.value;draw()});
 const y=box.querySelector('.y');y.textContent='طباعة';y.onclick=()=>print(()=>pages.innerHTML,land,title);
 box.querySelector('.w').onclick=e=>download(title,()=>pages.innerHTML,land,e.target)}
function print(build,land){
 if(window.claude){box.querySelector('.note').textContent='الطباعة المباشرة لا تعمل داخل هذه الصفحة المنشورة. نزّل ملف PDF ثم اطبعه، أو افتح ملف المنصة على حاسوبك.';return}
 $('#print').innerHTML=fitted(build);$('#pagesize').textContent='@page{size:A4 '+(land?'landscape':'portrait')+';margin:0}';window.print()}
async function download(title,build,land,btn){
 const label=btn.textContent;btn.disabled=true;btn.textContent='جارٍ التحضير…';const stage=$('#stage');
 try{await document.fonts.ready;stage.innerHTML=build();fit(stage);
  const pdf=new jspdf.jsPDF({orientation:land?'l':'p',unit:'mm',format:'a4'}),W=land?297:210,H=land?210:297;
  const pages=[...stage.children];
  for(let i=0;i<pages.length;i++){const c=await html2canvas(pages[i],{scale:2,backgroundColor:"#ffffff"});if(i)pdf.addPage();pdf.addImage(c.toDataURL('image/jpeg',.92),'JPEG',0,0,W,H)}
  const filename=title.replace(/\(ة\)/g,'').replace(/[^\p{L}\p{M}\p{N} ]+/gu,' ').trim().replace(/ +/g,' ')+'.pdf';
  if(window.claude){if(!dl)throw 0;await dl.save({filename,data:pdf.output('blob')})}else pdf.save(filename);
  btn.textContent=label}
 catch(e){btn.textContent='تعذّر التنزيل، أعد المحاولة'}
 finally{stage.innerHTML='';btn.disabled=false}}
function bind(el,title,docs){el.querySelector('.y').onclick=()=>preview(title,docs);el.querySelector('.w').onclick=e=>download(title,()=>docs.map(render).join(''),DATA.docs[DOCS[docs[0]][0]].pages[0].land,e.target)}

/* database */
const CORE_SHOW=[0,4,2,3,1,5,6],DB_PER_PAGE=10;
function tableSheets(){
 const groups=[CORE_SHOW];for(let i=7;i<F.length;i+=7)groups.push(Array.from({length:Math.min(7,F.length-i)},(_,j)=>i+j));
 const pageCount=Math.max(1,Math.ceil(rows.length/DB_PER_PAGE));let h='';
 for(let g=0;g<groups.length;g++)for(let p=0;p<pageCount;p++){
  const start=p*DB_PER_PAGE,part=rows.slice(start,start+DB_PER_PAGE),cols=groups[g];
  const range=rows.length?(start+1)+'–'+Math.min(start+DB_PER_PAGE,rows.length):'لا توجد سجلات';
  h+='<div class="sheet land flow database-sheet"><h4>قاعدة بيانات الأساتذة</h4><div class="db-subtitle">المجموعة '+(g+1)+' من '+groups.length+' · السجلات '+range+'</div><table class="list"><thead><tr>'+cols.map(i=>'<th>'+F[i]+'</th>').join('')+'</tr></thead><tbody>'+part.map(r=>'<tr>'+cols.map(i=>'<td>'+esc(XL.show(r[i]))+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
 }
 return h
}
function importer(){return '<label class="imp">استيراد من ملف Excel (ورقة «قاعدة بيانات»)<input type="file" id="xl" accept=".xlsx,.xlsm,.xls"></label>'}
function bindImport(){$('#xl').onchange=async e=>{try{
  const wb=XLSX.read(await e.target.files[0].arrayBuffer(),{cellDates:true}),ws=wb.Sheets['قاعدة بيانات'];if(!ws)throw 0;
  const day=v=>v instanceof Date?new Date(v.getTime()+432e5).toISOString().slice(0,10):v;
  const got=XLSX.utils.sheet_to_json(ws,{header:1,defval:'',range:'A6:AG255',blankrows:false}).map(r=>F.map((_,i)=>{const v=day(r[i+1]??'');return String(v).startsWith('#')?'':v})).filter(r=>r[0]!==''&&r[4]!=='');
  if(!got.length)throw 0;rows=got;current=rows[0][0];const ok=store();syncPick();table(ok?'تم استيراد '+got.length+' سجلاً.':'تم الاستيراد، لكن تعذّر الحفظ بعد إغلاق الصفحة.')}
 catch(err){$('.imp').insertAdjacentHTML('afterend','<p class="note">تعذّرت قراءة الملف. تأكد من وجود ورقة «قاعدة بيانات».</p>')}}}
function entry(idx,msg){const r=rows[idx]||F.map((_,i)=>i?'':Math.max(0,...rows.map(r=>+r[0]||0))+1);
 open('حجز البيانات','<form id="f">'+F.map((f,i)=>'<label>'+f+'<input id="i-'+i+'" type="'+(DATE[i]&&/^(\d{4}-\d\d-\d\d)?$/.test(r[i])?'date':'text')+'" value="'+esc(r[i])+'"'+(i===0||i===4?' required':'')+'></label>').join('')+'<button type="submit">حفظ</button></form><p class="note">'+(msg||'')+'</p><button type="button" id="go">إظهار جدول قاعدة البيانات</button>');
 $('#go').onclick=()=>table();
 $('#f').onsubmit=e=>{e.preventDefault();const n=F.map((_,i)=>$('#i-'+i).value.trim());if(!isNaN(n[0]))n[0]=+n[0];
  const at=idx??rows.length;if(rows.some((o,j)=>j!==at&&String(o[0])===String(n[0]))){box.querySelector('.note').textContent='هذا الرقم مستعمل لأستاذ(ة) آخر.';return}
  rows=rows.slice();rows[at]=n;current=n[0];const ok=store();syncPick();entry(undefined,ok?'تم الحفظ. يمكنك حجز أستاذ(ة) آخر.':'أضيف السجل، لكن تعذّر حفظه بعد إغلاق الصفحة.')}}
function table(msg){
 open('جدول قاعدة البيانات',pair()+'<p class="note">'+(msg||rows.length+' سجلاً')+'</p><div class="scroll"><table class="list"><tr>'+F.map(f=>'<th>'+f+'</th>').join('')+'<th></th></tr>'+rows.map((r,i)=>'<tr>'+F.map((_,j)=>'<td>'+esc(XL.show(r[j]))+'</td>').join('')+'<td><button type="button" class="del ed" data-i="'+i+'">تعديل</button> <button type="button" class="del rm" data-i="'+i+'">حذف</button></td></tr>').join('')+'</table></div><button type="button" id="add">حجز البيانات</button>'+importer());
 const y=box.querySelector('.y');y.onclick=()=>{open('معاينة قاعدة البيانات',pair()+'<p class="note"></p><div class="pages">'+tableSheets()+'</div>');const p=box.querySelector('.y');p.textContent='طباعة';p.onclick=()=>print(tableSheets,true);box.querySelector('.w').onclick=e=>download('قاعدة بيانات الأساتذة',tableSheets,true,e.target)};
 box.querySelector('.w').onclick=e=>download('قاعدة بيانات الأساتذة',tableSheets,true,e.target);
 $('#add').onclick=()=>entry();bindImport();
 box.querySelectorAll('.ed').forEach(b=>b.onclick=()=>entry(+b.dataset.i));
 box.querySelectorAll('.rm').forEach(b=>b.onclick=()=>{if(b.dataset.sure){rows=rows.filter((_,i)=>i!==+b.dataset.i);store();syncPick();table()}else{b.dataset.sure=1;b.textContent='تأكيد'}})}

function multi(list){
 open('المعاينة والتنزيل المتعدد',list.map(n=>'<div class="combo"><b>مراسلة المدير('+n+') + '+TRAINEE+'</b>'+pair()+'</div>').join(''));
 box.querySelectorAll('.combo').forEach((el,k)=>{const n=list[k];bind(el,'مراسلة المدير('+n+') + '+TRAINEE,['مراسلة المدير('+n+')',TRAINEE])})}

function syncPick(){const p=$('#pick');p.innerHTML=options(current);p.value=String(current)}
$('#pick').onchange=e=>current=e.target.value;syncPick();
document.querySelectorAll('article').forEach(a=>{const name=a.dataset.name;
 if(name==='HOME')a.querySelector('.home').onclick=()=>scrollTo(0,0);
 else if(name==='قاعدة بيانات'){a.querySelector('.in').onclick=()=>entry();a.querySelector('.tb').onclick=()=>table()}
 else{const doc=a.dataset.doc;bind(a,doc,[doc]);const m=a.querySelector('.multi');if(m)m.onclick=()=>multi(m.dataset.n.split(',').map(Number))}});
const links=[...document.querySelectorAll('nav a')],secs=[...document.querySelectorAll('section')];
function spy(){let i=0;secs.forEach((s,k)=>{if(s.getBoundingClientRect().top<innerHeight*.4)i=k});if(scrollY>0&&innerHeight+scrollY>=document.documentElement.scrollHeight-4)i=secs.length-1;links.forEach((a,k)=>a.classList.toggle('on',k===i))}
addEventListener('scroll',spy,{passive:true});spy();
links.forEach((a,k)=>a.onclick=e=>{e.preventDefault();secs[k].scrollIntoView()});
})();
