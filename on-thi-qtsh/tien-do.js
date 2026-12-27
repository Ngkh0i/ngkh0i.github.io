'use strict';
(()=>{
const el=id=>document.getElementById(id),format='QTSH-2-3.v1';
const fixed=new Set(['qtsh-reading-appearance','on-thi-qtsh:giao-dien','qtshFoundationPanel','qtsh-reading-inline-english-v1','qtsh-theory-v1','qtsh-mass-place-1','qtsh-reading-desk-01','qtsh2-vandap-btl-v1','qtsh3.nuocrut.2026.1','qtsh:reader:1']);
const allowed=k=>typeof k==='string'&&k.length<=196&&(fixed.has(k)||/^(?:qtsh-(?:on-lai-v1-|reader-v1-|thi-30-v1-|lesson-(?:place|finished)-v1-|open-1-|transfer-1\/|vung-hoc-1\/|v026-)|qtsh:draft:26:|on-thi-qtsh-v1-|ch2093\.45x70\.v004\.)[\w.:-]+$/u.test(k));
const has=(a,k)=>Object.prototype.hasOwnProperty.call(a,k);
const validValue=(k,v)=>{
 if(typeof v!=='string'||v.length>5300000)return false;
 if(['on-thi-qtsh:giao-dien','qtsh-reading-appearance'].includes(k))return ['system','dark','light','auto'].includes(v);
 if(k==='qtsh-reading-inline-english-v1')return v==='on'||v==='off';
 if(k.startsWith('qtsh:draft:26:')||k==='qtshFoundationPanel')return true;
 if(k.startsWith('qtsh-lesson-finished-v1-'))return v==='1';
 let obj;
 try{obj=JSON.parse(v,(name,value)=>{
 if(['__proto__','constructor','prototype'].includes(name))throw Error();
 if(typeof value==='string'&&(/<[/!]?[a-z][^>]*>/i.test(value)||/^\s*(?:javascript|vbscript):/i.test(value)))throw Error();
 return value})}catch{return false}
 if(/^ch2093\.45x70\.v004\.\d+$/.test(k))return obj&&Array.isArray(obj.a)&&obj.a.length===70&&Number.isInteger(obj.i)&&obj.i>=0&&obj.i<70;
 if(k==='ch2093.45x70.v004.last')return Number.isInteger(obj)&&obj>=1&&obj<=45;
 if(k==='ch2093.45x70.v004.theme')return ['auto','light','dark','system'].includes(obj);
 if(k==='qtsh-v026-grid')return typeof obj==='boolean';
 if(k.startsWith('qtsh-v026-lesson-'))return typeof obj==='string'&&/^[A-Za-z0-9_-]+$/.test(obj);
 if(k.startsWith('qtsh-v026-'))return obj!==undefined;
 if(k==='qtsh2-vandap-btl-v1')return Array.isArray(obj);
 return obj!==null&&typeof obj==='object'
};
function note(s){el('notice').textContent=s}
function collect(){
 const values=Object.create(null);
 for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(allowed(k))values[k]=localStorage.getItem(k)}
 return values
}
const n=a=>Object.keys(a).length;
function summarize(){
 const values=collect(),keys=Object.keys(values);
 const palette=values['qtsh-reading-appearance']||values['on-thi-qtsh:giao-dien'];
 if(['dark','light'].includes(palette))document.documentElement.dataset.mode=palette;
 const tests=keys.filter(k=>/^ch2093\.45x70\.v004\.\d+$/.test(k)).length;
 const main=keys.filter(k=>!['qtsh-reading-appearance','on-thi-qtsh:giao-dien','qtsh-reading-inline-english-v1','ch2093.45x70.v004.theme'].includes(k)).length;
 el('summary').textContent=main?'Có '+main+' mục dữ liệu học QTSH trên trình duyệt này. Trong bộ 45 đề, có '+tests+' đề đã lưu.':'Chưa tìm thấy dữ liệu học QTSH trong hồ sơ này. Bạn có thể nhập tệp đã lưu hoặc quay về sổ học.';
 el('download').disabled=!keys.length;el('select').disabled=false;
 return values
}
function backup(data,before=false){
 const text=JSON.stringify({format,exported:new Date().toISOString(),values:data},null,2);
 const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));
 link.download='QTSH-2-3-'+(before?'truoc-khi-nhap-':'tien-do-')+new Date().toISOString().slice(0,19).replace(/[:T]/g,'-')+'.json';
 document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
function diff(before,after){
 const fresh=[],conflicts=[];let same=0;
 for(const k of Object.keys(after)){
  if(!has(before,k))fresh.push(k);else if(before[k]!==after[k])conflicts.push(k);else same++
 }
 return {fresh,conflicts,same}
}
let input=null,baseline=null;
function reset(){
 input=baseline=null;el('file').value='';el('previewArea').hidden=true;el('overwrite').checked=false;el('apply').disabled=true
}
function update(){
 const d=diff(baseline,input),replace=el('overwrite').checked;
 el('preview').textContent=n(input)+' mục trong tệp. Có '+d.fresh.length+' mục mới, '+d.same+' mục giống nhau và '+d.conflicts.length+' mục khác dữ liệu đang lưu.\n'+(replace?'Chỉ các mục khác nhau sẽ được thay thế, các mục còn thiếu sẽ được thêm.':'Giữ nguyên mọi mục đã lưu trên trình duyệt này.');
 el('overwriteRow').hidden=!d.conflicts.length;
 el('apply').textContent=replace?'Sao lưu và nhập':'Nhập phần còn thiếu';
 el('apply').disabled=!(d.fresh.length||replace&&d.conflicts.length)
}
el('download').onclick=()=>{
 try{const data=summarize();if(n(data)){backup(data);note('Hãy kiểm tra tệp JSON trong thư mục tải xuống. Tệp chỉ chứa dữ liệu QTSH.')}}catch{note('Chưa thể xuất tệp. Hãy kiểm tra quyền lưu và tải xuống của trình duyệt.')}
};
el('select').onclick=()=>{reset();note('');el('file').click()};
el('file').onchange=async()=>{
 const f=el('file').files[0];if(!f)return;
 try{
  if(f.size>33554432)throw Error();
  const o=JSON.parse(await f.text());
  if(!o||o.format!==format||!o.values||typeof o.values!=='object'||Array.isArray(o.values)||!n(o.values)||!Object.entries(o.values).every(([k,v])=>allowed(k)&&validValue(k,v)))throw Error();
  baseline=collect();input=o.values;
  el('previewArea').hidden=false;update();el('previewArea').scrollIntoView({block:'nearest'})
 }catch{reset();note('Không thể nhập tệp này. Hãy dùng tệp JSON tiến độ do trang QTSH 2 & 3 xuất. Dữ liệu trên máy vẫn được giữ nguyên.')}
};
el('overwrite').onchange=update;el('cancel').onclick=()=>{reset();note('Đã hủy. Dữ liệu trên máy vẫn được giữ nguyên.')};
el('apply').onclick=()=>{
 if(!input||!baseline)return;
 const written=[];
 try{
  const current=collect();
  if(n(current)!==n(baseline)||Object.keys(baseline).some(k=>baseline[k]!==current[k])){
   baseline=current;el('overwrite').checked=false;update();note('Dữ liệu đã thay đổi ở thẻ khác. Hãy kiểm tra lại rồi bấm nhập.');return
  }
  const d=diff(current,input),replace=el('overwrite').checked;
  const batch=replace?[...d.fresh,...d.conflicts]:d.fresh;
  if(replace&&d.conflicts.length)backup(current,true);
  for(const k of batch){
   if(localStorage.getItem(k)!==(current[k]??null))throw Error();
   localStorage.setItem(k,input[k]);written.push(k)
  }
  summarize();reset();note('Đã nhập '+written.length+' mục. Mở lại sổ hoặc tải lại thẻ bài học để xem tiến độ.')
 }catch{
  let restored=true;
  for(const k of written.reverse())try{
   if(localStorage.getItem(k)===input[k]){
    if(has(baseline,k))localStorage.setItem(k,baseline[k]);else localStorage.removeItem(k)
   }
  }catch{restored=false}
  reset();note(restored?'Không thể lưu đủ dữ liệu. Đã hoàn tác lần nhập. Hãy kiểm tra dung lượng hoặc quyền lưu của trình duyệt.':'Không thể hoàn tất lần nhập. Hãy kiểm tra bản dự phòng trước khi tiếp tục.')
 }
};
try{summarize()}catch{el('summary').textContent='Trình duyệt đang chặn bộ nhớ của trang. Hãy kiểm tra quyền lưu dữ liệu hoặc mở lại bằng hồ sơ thường.'}
})();