const XL=(()=>{
const col=s=>[...s].reduce((n,c)=>n*26+c.charCodeAt(0)-64,0), colName=n=>{let s='';while(n){n--;s=String.fromCharCode(65+n%26)+s;n=Math.floor(n/26)}return s};
const RE=/\s*(?:("(?:[^"]|"")*")|((?:'[^']*'!)?\$?[A-Z]{1,2}(?:\$?\d+)?(?::\$?[A-Z]{1,2}(?:\$?\d+)?)?(?![A-Za-z_.\d(]))|([A-Za-z_][A-Za-z_.\d]*)|(\d+(?:\.\d+)?)|(<>|<=|>=|[-+*\/&=<>(),]))/y;
function lex(f){const t=[];RE.lastIndex=0;let m;while(RE.lastIndex<f.length&&(m=RE.exec(f))){
 if(m[1]!=null)t.push(['s',m[1].slice(1,-1).replace(/""/g,'"')]);else if(m[2])t.push(['r',m[2]]);else if(m[3])t.push(['n',m[3].replace(/_xlfn\.|_xlpm\./g,'')]);else if(m[4])t.push(['s',+m[4]]);else t.push(['o',m[5]])}return t}
function parse(f){const t=lex(f);let i=0;const is=v=>t[i]&&t[i][0]==='o'&&t[i][1]===v;
 const bin=(next,ops)=>()=>{let a=next();while(t[i]&&t[i][0]==='o'&&ops.includes(t[i][1])){const o=t[i++][1];a=['b',o,a,next()]}return a};
 function atom(){const k=t[i++]||['s',''];
  if(k[0]==='s')return['v',k[1]];if(k[0]==='r')return['r',k[1]];
  if(k[0]==='o'){if(k[1]==='('){const e=expr();i++;return e}if(k[1]==='-')return['b','-',['v',0],atom()];if(k[1]==='+')return atom();return['v','']}
  if(is('(')){i++;const a=[];while(i<t.length&&!is(')')){a.push(expr());if(is(','))i++}i++;return['f',k[1].toUpperCase(),a]}
  return['x',k[1]]}
 const mul=bin(atom,['*','/']),add=bin(mul,['+','-']),cat=bin(add,['&']),expr=bin(cat,['=','<>','<','>','<=','>=']);
 return expr()}
const cache={};
function make(env,db){
 const memo={},byNo=new Map(db.map(r=>[String(r[0]),r]));
 const cell=a=>{if(a in memo)return memo[a];memo[a]='';let v=env[a]??'';
  if(typeof v==='string'&&v[0]==='=')v=run(v.slice(1),+a.replace(/\D/g,''));
  return memo[a]=v};
 function range(ref){let sheet='';const m=ref.match(/^'([^']*)'!(.*)$/);if(m){sheet=m[1];ref=m[2]}
  const [a,b]=ref.replace(/\$/g,'').split(':'),ca=col(a.replace(/\d/g,'')),ra=+a.replace(/\D/g,''),cb=col((b||a).replace(/\d/g,'')),rb=+(b||a).replace(/\D/g,'');
  if(sheet==='قاعدة بيانات'){if(ca===cb)return{v:db.map(r=>r[ca-2]??'')};return{rows:db}}
  if(!ra){const v=[];for(let r=1;r<=130;r++)v.push(cell(colName(ca)+r));return{v}}
  if(ca!==cb&&ra!==rb){const rows=[];for(let r=ra;r<=rb;r++){const row=[];for(let c=ca;c<=cb;c++)row.push(cell(colName(c)+r));rows.push(row)}return{rows}}
  const v=[];for(let r=ra;r<=rb;r++)for(let c=ca;c<=cb;c++)v.push(cell(colName(c)+r));return{v}}
 const num=v=>v&&v.d?v.d:(v===''?0:+v), same=(a,b)=>String(a)===String(b);
 function ev(n,row,vars){
  switch(n[0]){
   case'v':return n[1];
   case'r':if(n[1].includes(':'))return range(n[1]);if(n[1].includes('!'))return'';return cell(n[1].replace(/\$/g,''));
   case'x':return n[1]in vars?vars[n[1]]:(n[1].endsWith('Database')?{rows:db}:'');
   case'b':{const o=n[1],a=ev(n[2],row,vars),b=ev(n[3],row,vars);
    if(o==='&')return String(a)+String(b);if(o==='=')return same(a,b);if(o==='<>')return!same(a,b);
    if(o==='+'||o==='-'){const d=a&&a.d||b&&b.d,r=o==='+'?+num(a)+ +num(b):num(a)-num(b);return d?{d:new Date(r)}:r}
    return o==='*'?num(a)*num(b):o==='/'?num(a)/num(b):o==='<'?a<b:o==='>'?a>b:o==='<='?a<=b:a>=b}
   case'f':{const[,name,a]=n,E=x=>ev(x,row,vars);
    if(name==='IF')return E(a[0])?E(a[1]):(a[2]?E(a[2]):false);
    if(name==='OR')return a.some(E);if(name==='AND')return a.every(E);
    if(name==='NOW'||name==='TODAY')return{d:new Date()};
    if(name==='ROW')return row;
    if(name==='LET'){const v={...vars};for(let i=0;i+1<a.length;i+=2)v[a[i][1].replace(/_xlpm\./,'')]=ev(a[i+1],row,v);return ev(a[a.length-1],row,v)}
    if(name==='VLOOKUP'){const k=E(a[0]),t=E(a[1]),i=E(a[2])-1;if(k==='')return'';const r=(t.rows||[]).find(r=>same(r[0],k));return r?r[i]??'':''}
    if(name==='XLOOKUP'){const k=E(a[0]),l=E(a[1]).v||[],r=E(a[2]).v||[];const j=k===''?-1:l.findIndex(x=>same(x,k));return j<0?(a[3]?E(a[3]):''):r[j]??''}
    return''}}
  return''}
 function run(f,row){try{return ev(cache[f]||(cache[f]=parse(f)),row,{})}catch(e){return''}}
 return{run,cell}}
const MONTHS=['جانفي','فيفري','مارس','أفريل','ماي','جوان','جويلية','أوت','سبتمبر','أكتوبر','نوفمبر','ديسمبر'],DAYS=['الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
function show(v,fmt){
 if(v===false||v===true)return'';
 let d=v&&v.d;if(!d&&typeof v==='string'){const m=v.match(/^(\d{4})-(\d\d)-(\d\d)$/);if(m)d=new Date(+m[1],m[2]-1,+m[3])}
 if(!d)return String(v??'');
 const p=n=>String(n).padStart(2,'0');fmt=(fmt||'').replace(/\[[^\]]*\]|\\|;@/g,'');
 if(/^B2/.test(fmt))return new Intl.DateTimeFormat('ar-DZ-u-ca-islamic-umalqura-nu-latn',{day:'2-digit',month:'long',year:'numeric'}).format(d);
 if(/^dddd:?$/.test(fmt))return DAYS[d.getDay()]+fmt.slice(4);
 if(/dddd/.test(fmt))return DAYS[d.getDay()]+' '+p(d.getDate())+' '+MONTHS[d.getMonth()]+' '+d.getFullYear();
 return d.getFullYear()+'/'+p(d.getMonth()+1)+'/'+p(d.getDate())}
return{make,show}})();
