import {readFileSync} from 'node:fs';
export function testSecurityPrivacy(html){
 let n=0;const check=(x,m)=>{if(!x)throw Error(m);n++;};
 const match=html.match(/function validateWorkbookRanges129\(book,xlsx\)\{[\s\S]*?\n    return total;\n  \}/);if(!match)throw Error('Validatore Excel non trovato');
 const source=match[0];
 const validate=new Function(source+';return validateWorkbookRanges129;')();
 function cell(s){const m=s.replace(/\$/g,'').match(/^([A-Z]+)(\d+)$/i);return {r:+m[2]-1,c:[...m[1].toUpperCase()].reduce((a,c)=>a*26+c.charCodeAt(0)-64,0)-1};}
 const xlsx={utils:{decode_range:s=>{const [a,b=a]=s.split(':');return {s:cell(a),e:cell(b)};}}};
 const book=refs=>({SheetNames:refs.map((_,i)=>'s'+i),Sheets:Object.fromEntries(refs.map((ref,i)=>['s'+i,ref?{'!ref':ref}:{}]))});
 check(validate(book(['A1:D1000','B5:E8',null]),xlsx)===4016,'normal workbook');
 check(validate(book(['$A$1:$B$10']),xlsx)===20,'absolute range');
 check(validate(book(['A1:A100000']),xlsx)===100000,'row boundary');
 check(validate(book(['A1:SR1']),xlsx)===512,'column boundary');
 check(validate(book([]),xlsx)===0,'empty workbook');
 for(const refs of [['A1:A100001'],['A1:SS1'],['A1:XFD1048576'],['B2:A1'],['A0'],['A1:A9999999'],['AAAA1'],['A1:1'],['A1:Z100000'],Array(21).fill('A1:J10000'),Array(101).fill('A1')]){
  let rejected=false;try{validate(book(refs),xlsx)}catch{rejected=true;}check(rejected,'oversized or invalid workbook rejected');
 }
 let rejected=false;try{validate({SheetNames:['missing'],Sheets:{}},xlsx)}catch{rejected=true;}check(rejected,'missing worksheet rejected');
 const esc=html.match(/function escapeHtml\(s\) \{[\s\S]*?\n  \}/)[0];
 const escape=new Function(esc+';return escapeHtml;')();
 check(escape('&<>"\'')==='&amp;&lt;&gt;&quot;&#39;','all five HTML metacharacters escaped');
 check(escape("D'Angelo") === 'D&#39;Angelo','apostrophe preserved as text');
 check((html.match(/validateWorkbookRanges129\((?:book|wb),(?:xlsx|XLSX)\);/g)||[]).length===3,'three SheetJS paths guarded');
 check(html.includes('<meta name="referrer" content="no-referrer">'),'referrer policy installed');
 const pdf=[...html.matchAll(/pdfjs\.getDocument\(\{[^}]+\}\)/g)].map(m=>m[0]);check(pdf.length===3&&pdf.every(x=>/isEvalSupported:\s*false/.test(x)),'all PDF paths disable dynamic evaluation');
 return n;
}
console.log('Sicurezza e privacy: '+testSecurityPrivacy(readFileSync(new URL('../index.html',import.meta.url),'utf8'))+' controlli superati.');
