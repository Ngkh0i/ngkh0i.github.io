'use strict';
(()=>{
 const obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
 const eq=(x,y)=>x===y||JSON.stringify(x)===JSON.stringify(y);
 const keys=(...objs)=>[...new Set(objs.flatMap(o=>Object.keys(o||{})))].sort();
 const BAD=Symbol('conflict');
 function reconcile(a,x,y,depth=0){
  if(depth>24)return BAD;
  if(eq(x,y))return x;
  if(eq(a,x))return y;
  if(eq(a,y))return x;
  if(x===undefined||y===undefined)return BAD;
  if((a===undefined||obj(a))&&obj(x)&&obj(y)){
   const z=Object.create(null);
   for(const k of keys(a,x,y)){
    if(['constructor','__proto__','prototype'].includes(k))return BAD;
    const read=o=>Object.hasOwn(o||{},k)?o[k]:undefined;
    const v=reconcile(read(a),read(x),read(y),depth+1);
    if(v===BAD)return BAD;if(v!==undefined)z[k]=v;
   }return z
  }
  return BAD
 }
 function combine(base,mine,cloud,resolutions={}){
  const values=Object.create(null),conflicts=[];
  for(const k of keys(base,mine,cloud)){
   const [a,x,y]=[base,mine,cloud].map(o=>o[k]);
   let v=x;
   if(x===y){v=x}
   else if(y===a){v=x}
   else if(x===a){v=y}
   else if(x!==undefined&&y!==undefined){
    v=BAD;
    if(!/^(?:ch2093\.45x70\.v004\.|hk262:round|qtsh-(?:open-1-|thi-30-)|shtb65:v1:|on-thi:cuoi-ky:)/.test(k)){
     try{
      const m=reconcile(a==null?undefined:JSON.parse(a),JSON.parse(x),JSON.parse(y));
      if(m!==BAD)v=JSON.stringify(m)
     }catch{}
    }
   }else v=BAD;
   if(v===BAD){
    const pick=resolutions[k];
    if(pick==='local')v=x;
    else if(pick==='cloud')v=y;
    else {conflicts.push(k);continue}
   }
   if(v!==undefined)values[k]=v;
  }
  return {values,conflicts}
 }
 const changed=(a,b)=>keys(a,b).filter(k=>a[k]!==b[k]);
 window.SoHocMerge={combine,changed};
})();
'use strict';
(()=>{
 if(location.origin!=='https://ngkh0i.github.io'||window.top!==window.self||!window.SoHocMerge)return;
 const gateway=location.pathname.startsWith('/so-hoc/'),area=location.pathname.startsWith('/hoc-hk262/')?'hk':location.pathname.startsWith('/on-thi-qtsh/')?'qt':location.pathname.startsWith('/on-thi-sinh-hoc/')?'bio':'';
 if(!gateway&&!area)return;
 const endpoint='http://127.0.0.1:43262',rootURL='/so-hoc/',storeKey='sohoc-gateway-1',modeKey='sohoc-last-1',allow=new RegExp('^(?:'+"hk262:|qtsh-|qtsh2-vandap-btl-v1$|qtsh3\\.nuocrut\\.2026\\.1$|qtshFoundationPanel$|qtsh:(reader:|draft:)|on-thi-qtsh[-:]|ch2093\\.45x70\\.v004\\.|on-thi-21-ngay:|on-thi-sinh-hoc:|on-thi:(?:vi-tri|cau-hieu-dinh|kiem-tra|bo-tro|cuoi-ky|hoc-hinh|qua-trinh|lich-ca-nhan|lich-2026|shtb|tap-trung|tu-vung|vi-sinh-vat):|shtb65:v1:|shtb-on-chuong-r6-v1$|shtb-nen-r2-01$|bio-map-(?:theme|plain|linked-02|local-demo-01)$|vsv\\.261\\.practice\\.151226\\.1$|ch3439-luyen-v43-private$"+')');
 const {combine,changed}=window.SoHocMerge;
 let challenge=gateway?/^#g=([0-9a-f]{64})$/.exec(location.hash)?.[1]:'';
 if(challenge)history.replaceState(null,'',location.pathname);
 let host,base,dock,modal,session='',deadline=0,busy=false,stop=false,pending=null,stale=false,alive='',lastSync=0,lastCheck=0;
 let table,visible,privateBooks=[],urlset=new Set(),remote;
 function get(k){try{return localStorage.getItem(k)}catch{return null}}
 const show=(node,t='')=>{node.textContent=t};
 const el=id=>base.querySelector('#'+id);
 const snap=()=>{
  const v=Object.create(null);
  for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&allow.test(k)&&k.length<=500){const val=localStorage.getItem(k);if(val!==null)v[k]=val}}
  return v
 };
 function mark(text,warn=false){
  if(!el('result'))return;show(el('result'),text);el('result').toggleAttribute('data-warn',warn);
  if(dock){dock.dataset.mode=warn?'warn':session?'ok':'off';dock.title=text||'Mở sổ cá nhân'}
 }
 function hint(s,warn=false){if(el('helpState')){show(el('helpState'),s);el('helpState').toggleAttribute('data-warn',warn)}}
 const fileInfo=[
 ['qtsh2.pdf','QTSH 2 · Truyền nhiệt','2.087 tr.','qt'],['qtsh3.pdf','QTSH 3 · Truyền khối','2.307 tr.','qt'],
 ['shtb.pdf','Sinh học tế bào','1.400 tr.','bio'],['shpt.pdf','Sinh học phân tử và di truyền','1.390 tr.','bio'],['vsv.pdf','Vi sinh vật','1.490 tr.','bio'],['bai-hoc.pdf','21 ngày · Bài học và câu hỏi','4.126 tr.','bio'],['loi-giai.pdf','21 ngày · Lời giải','2.264 tr.','bio']];
 const dl='https://github.com/Ngkh0i/so-hoc-ca-nhan/releases/download/windows-v1/SoHoc-Windows.zip';
 function setup(){
  if(gateway){base=document.querySelector('#personal')}
  else{
   host=document.createElement('div');host.id='ngk-shelf';document.body.append(host);const root=host.attachShadow({mode:'open'});
   root.innerHTML='<link rel="stylesheet" href="/so-hoc/so.css?v=web2a"><button id="dock" type="button" aria-label="Mở sổ riêng" hidden><i></i>Sổ riêng</button><dialog aria-labelledby="panel-title"><div class="bar"><strong id="panel-title">Sổ học cá nhân</strong><button id="close" type="button" aria-label="Đóng sổ riêng">Đóng ×</button></div><div id="panel"></div></dialog>';
   dock=root.getElementById('dock');modal=root.querySelector('dialog');base=root.getElementById('panel');
   root.querySelector('link').onload=()=>dock.hidden=false;
   if(root.querySelector('link').sheet)dock.hidden=false;
   dock.onclick=()=>{if(!host.isConnected)document.body.append(host);modal.showModal();if(session&&!pending&&!busy&&Date.now()-lastCheck>20000)sync()};
   root.getElementById('close').onclick=()=>modal.close();
   modal.addEventListener('click',e=>{if(e.target===modal&&e.clientX<modal.getBoundingClientRect().left)modal.close()});
  }
 }
 function heading(t){return gateway?'<h1>'+t+'</h1>':'<h2>'+t+'</h2>'}
 function welcome(s=''){
  base.innerHTML='<div class="hero">'+heading(challenge?'Kết nối máy này':'Một sổ cho ba bộ học')+
   '<p class="lead">'+(challenge?'GitHub đã xác nhận tài khoản trên máy. Khi kết nối, sổ sẽ đối chiếu tiến độ của cả ba bộ học với kho riêng của bạn.':'Đăng nhập để xem học liệu riêng và học tiếp từ máy khác. Các bài học công khai luôn mở được bằng đường dẫn cũ.')+'</p></div><section class="box">'+
   (challenge?'<button class="primary" id="pair">Kết nối máy này</button><p class="note">Nếu trình duyệt hỏi về mạng cục bộ, chọn Cho phép để liên lạc với SoHoc.exe trên chính máy này. Chỉ kết nối trên máy cá nhân. Giữ cửa sổ ứng dụng mở trong lúc học.</p>':
   '<div class="actions"><button class="primary" id="github">Đăng nhập bằng GitHub</button><span class="note">Chỉ dành cho tài khoản Ngkh0i</span></div><p class="note">Trên máy đã dùng để học, hãy đăng nhập trước và chờ sổ báo đã đồng bộ. Sau đó mở cùng đường dẫn trên máy mới.</p><details class="old"><summary>Dùng ứng dụng Windows đã có</summary><p class="note">Nếu muốn tiếp tục dùng cách cũ, mở SoHoc.exe rồi chọn Kết nối máy này trong thẻ mới. Giữ ứng dụng mở khi học theo cách này. <a target="_blank" rel="noopener noreferrer" href="'+dl+'">Tải bản Windows</a></p></details>' )+
   '<p id="result" role="status"></p></section>';
  if(challenge)el('pair').onclick=pair;else el('github').onclick=loginGitHub;
  mark(s,!!s)
 }
 const onlineURL='https://so-hoc-ngkh0i.ngockhoinguyenpy.workers.dev', oauthKey='sohoc-oauth2',returnKey='sohoc-return2';
 const web=k=>typeof k==='string'&&/^w\.[0-9a-f]{64}$/.test(k);
 const hex=bytes=>Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
 const rnd=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
 async function loginGitHub(){
  const b=el('github');b.disabled=true;
  try{
   if(!('DecompressionStream'in window)||!navigator.locks||!window.indexedDB||!crypto.subtle)throw Error();
   localStorage.setItem('sohoc-probe','1');localStorage.removeItem('sohoc-probe');
   const state=rnd(),verifier=rnd(),id='w.'+rnd();
   const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier));
   const proof=btoa(String.fromCharCode(...new Uint8Array(hash))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
   const next=gateway?'':location.pathname+location.search+location.hash;
   sessionStorage.removeItem(returnKey);
   sessionStorage.setItem(oauthKey,JSON.stringify({state,verifier,id,at:Date.now(),next}));
   const x=new URL('https://github.com/login/oauth/authorize');
   x.search=new URLSearchParams({client_id:'Iv23liGhvfIkpjsUUZRY',redirect_uri:location.origin+'/so-hoc/dang-nhap/',state,code_challenge:proof,code_challenge_method:'S256',login:'Ngkh0i'});
   mark('Đang chuyển sang GitHub…');
   location.assign(x.href)
  }catch{mark('Cần cửa sổ thông thường của Chrome hoặc Edge mới và quyền lưu dữ liệu trên máy.',true);b.disabled=false}
 }
 function returnToStudy(){
  if(!gateway||!web(session))return;
  let arg;try{arg=JSON.parse(sessionStorage.getItem(returnKey));sessionStorage.removeItem(returnKey)}catch{return}
  if(arg?.id!==session||!arg.next||Date.now()-arg.at>15*60*1000)return;
  const u=new URL(arg.next,location.origin);
  if(u.origin===location.origin&&/^\/(?:hoc-hk262|on-thi-sinh-hoc|on-thi-qtsh)\//.test(u.pathname))location.replace(u.href)
 }
 async function limited(stream,limit){
  const out=[],reader=stream.getReader();let len=0;
  for(;;){const {done,value}=await reader.read();if(done)break;
   len+=value.length;if(len>limit){await reader.cancel();throw Error('format')}out.push(value)
  }
  return new Blob(out)
 }
 async function webRequest(path,data,opts,ticket){
  const resp=await fetch(onlineURL+'/'+path,{method:'POST',headers:{'Content-Type':'application/json','X-SoHoc':ticket},body:JSON.stringify(data),cache:'no-store',credentials:'include',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(opts.wait||65000)});
  if(!resp.ok)throw Error(String(resp.status));
  if(!opts.key&&ticket!==session)throw Error('expired');
  if(path==='read'){
   try{
    const rev=resp.headers.get('X-Book-Revision');
    if(!/^[a-f0-9]{40}$/.test(rev))throw Error('format');
    const raw=await limited(resp.body.pipeThrough(new DecompressionStream('gzip')),24*1024*1024);
    return {...JSON.parse(await raw.text()),rev}
   }catch{throw Error('format')}
  }
  if(path!=='file')return resp.json();
  const mime=resp.headers.get('X-File-Mime'),sha=resp.headers.get('X-File-SHA'),len=Number(resp.headers.get('X-File-Size'));
  const pdf=data.name.endsWith('.pdf'),json=data.name.endsWith('.json');
  if(!(len>0&&len<=(pdf?200:10)*1024*1024)||!(pdf?mime==='application/pdf':json?mime==='application/json':/^image\/(png|jpeg|webp)$/.test(mime)))throw Error('format');
  const file=pdf?await resp.blob():await limited(resp.body.pipeThrough(new DecompressionStream('deflate-raw')),len);
  if(file.size!==len||hex(await crypto.subtle.digest('SHA-256',await file.arrayBuffer()))!==sha)throw Error('format');
  if(ticket!==session)throw Error('expired');
  return json?JSON.parse(await file.text()):file.slice(0,file.size,mime)
 }

 async function api(path,data={},opts={}){
  const ticket=opts.key||session;
  if(!ticket)throw Error('401');
  if(web(ticket))return webRequest(path,data,opts,ticket);
  const resp=await fetch(endpoint+'/'+path,{method:'POST',headers:{'Content-Type':'application/json','X-SoHoc':ticket},body:JSON.stringify(data),cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(opts.wait||65000)});
  if(!resp.ok)throw Error(String(resp.status));
  if(!opts.key&&ticket!==session)throw Error('expired');
  return opts.blob?resp.blob():resp.json()
 }
 function shared(){
  let v;try{v=JSON.parse(get(storeKey))}catch{}
  if(!v||!(web(v.session)||/^[a-f0-9]{64}$/.test(v.session))||!Number.isFinite(v.expires)||v.expires<=Date.now())return null;
  return v
 }
 async function pair(){
  if(!challenge||busy)return;
  el('pair').disabled=true;
  mark('Đang xác nhận kết nối với SoHoc.exe…');
  try{
   localStorage.setItem('sohoc-probe','1');localStorage.removeItem('sohoc-probe');
   const v=await api('pair',{},{key:challenge,wait:60000});
   localStorage.setItem(storeKey,JSON.stringify(v));challenge=null;
   enter(v)
  }catch(e){
   if(e.message==='401'){challenge=null;welcome('Liên kết một lần đã hết hạn. Nhấn Enter trong SoHoc.exe để mở lại.')}
   else{mark('Chưa kết nối. Giữ SoHoc.exe đang chạy và cho phép trang truy cập mạng cục bộ trong cài đặt trình duyệt. Thử lại trong vòng 5 phút.',true);if(el('pair'))el('pair').disabled=false}
  }
 }
 function mount(){
  const items=fileInfo.slice().sort((x,y)=>Number(y[3]===area)-Number(x[3]===area));
  base.innerHTML='<div class="hero"><div class="row">'+heading('Sổ học của Khôi')+'<span class="count">GitHub · Ngkh0i · '+(web(session)?'Web':'Windows')+'</span></div></div>'+
  '<section class="box"><div class="row"><div><strong>Tiến độ trên ba bộ học</strong><p id="result" role="status"></p></div><button id="sync" class="primary">Đồng bộ ngay</button></div><div id="answer" hidden></div><p class="note" id="fine">Sổ tự lưu sau khi bạn học và kiểm tra cập nhật khi quay lại. Trước khi đổi máy, bấm Đồng bộ ngay rồi đợi xác nhận.</p><button hidden id="refresh">Tải lại để xem bản mới</button></section>'+
  '<section class="box"><h2>Học liệu riêng</h2><p class="note">194 hình gốc xuất hiện cùng hình vẽ lại trong các bài HK262. Chọn tài liệu để mở bản cá nhân.</p>'+
  '<div class="actions"><button id="calendar">Lịch HK262</button><button id="viewPic">Tra hình gốc</button></div><div id="calendarList"></div><div id="picList"></div>'+
  '<div class="files">'+items.map(([n,t,count])=>'<button data-pdf="'+n+'">'+t+'<span>'+count+'</span></button>').join('')+'</div><p id="helpState" role="status"></p></section>'+
  '<div class="actions">'+(gateway?'':'<a href="/so-hoc/" target="_blank" rel="noopener">Mở ba bộ học ↗</a>')+'<button id="exit">'+(web(session)?'Đăng xuất Sổ học':'Ngắt kết nối')+'</button><span class="note">Giữ lại tiến độ trong trình duyệt này.</span></div>';
  el('sync').onclick=()=>sync(true);el('exit').onclick=()=>leave(true);
  el('calendar').onclick=calendar;el('viewPic').onclick=allPictures;
  base.querySelectorAll('[data-pdf]').forEach(b=>b.onclick=()=>pdf(b));
  el('refresh').onclick=()=>location.reload();
 }

 let db;
 async function localBase(data){
  if(!db)db=await new Promise((ok,no)=>{
   const r=indexedDB.open('so-hoc-ca-nhan',1);r.onupgradeneeded=()=>r.result.createObjectStore('private');
   r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)
  });
  return new Promise((ok,no)=>{
   const t=db.transaction('private',data?'readwrite':'readonly'),s=t.objectStore('private');
   let v;const q=data?s.put(data,'last'):s.get('last');q.onsuccess=()=>v=q.result;
   t.oncomplete=()=>ok(v||{});t.onabort=()=>no(Error('memory'));t.onerror=()=>no(Error('memory'))
  })
 }
 function apply(before,changes){
  const keys=changed(before,changes);if(!keys.length)return;
  if(changed(before,snap()).length)throw Error('moved');
  const done=[];
  try{for(const k of keys){
   if(changes[k]===undefined)localStorage.removeItem(k);else localStorage.setItem(k,changes[k]);done.push(k)
  }}catch(e){
   for(const k of done.reverse()){if(before[k]===undefined)localStorage.removeItem(k);else localStorage.setItem(k,before[k])}
   throw Error('memory')
  }
  if(!gateway)notifyNew()
 }
 function notifyNew(){
  if(!session||!el('refresh'))return;
  stale=true;el('refresh').hidden=false;show(el('fine'),'Có dữ liệu mới từ máy khác. Lưu phần đang sửa và tải lại trước khi tiếp tục.');
  if(dock){dock.dataset.mode='warn';dock.lastChild.textContent='Có cập nhật'}
 }
 function describe(k){
  if(k==='hk262:study-v1')return 'HK262 · bài đã học và ghi chú';
  if(k==='hk262:round')return 'HK262 · bài đang làm';
  if(k==='hk262:lich-rieng-v1')return 'HK262 · lịch cá nhân';
  if(k.startsWith('ch2093.45x70.v004.'))return 'QTSH 3 · đề '+k.split('.').pop();
  if(k==='qtsh3.nuocrut.2026.1')return 'QTSH 3 · nước rút';
  return k.slice(0,90)
 }
 function ask(p){
  pending=p;const box=el('answer');box.hidden=false;
  box.innerHTML='<strong>Cả hai máy đã sửa cùng một mục</strong><p class="note">Chưa bản nào bị thay thế. Chọn bản muốn dùng cho từng mục bên dưới. Bạn có thể tải cả hai về máy trước.</p><div class="conflicts"></div><div class="actions"><button id="copies">Tải hai bản</button><button class="primary" id="resolve">Áp dụng lựa chọn</button></div>';
  p.conflicts.forEach((key,i)=>{
   const row=document.createElement('label');row.textContent=describe(key);
   const sel=document.createElement('select');sel.dataset.idx=i;sel.innerHTML='<option value="">Chọn bản giữ</option><option value="local">Máy này</option><option value="cloud">GitHub</option>';
   row.append(sel);box.querySelector('.conflicts').append(row)
  });
  el('copies').onclick=()=>download(new Blob([JSON.stringify({may:p.mine,github:p.cloud},null,2)],{type:'application/json'}),'SoHoc-hai-ban-'+Date.now()+'.json');
  el('resolve').onclick=()=>{
   const picks=Object.create(null);
   for(const s of box.querySelectorAll('select')){if(!s.value){s.focus();return}picks[p.conflicts[s.dataset.idx]]=s.value}
   sync(true,{...p,picks})
  };
  mark('Cần chọn bản giữ cho '+p.conflicts.length+' mục.',true)
 }
 const timeLabel=()=>new Date().toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit',second:'2-digit'});
 async function round(options){
  const key=session,checkpoint=await localBase(),before=snap();
  const data=await api('read');lastCheck=Date.now();
  if(!session||session!==key)throw Error('expired');
  if(!data||data.v!==1||!data.rev||!(/^[a-f0-9]{40}$/).test(data.rev)||!data.values||typeof data.values!=='object'||Array.isArray(data.values)||Object.entries(data.values).some(([k,v])=>!allow.test(k)||typeof v!=='string'))throw Error('format');
  if(changed(before,snap()).length)throw Error('moved');
  const prior=checkpoint.values||{},cloud=data.values;
  const picks=options&&options.rev===data.rev&&!changed(before,options.mine).length?options.picks:{};
  // A missing item on a new or cleared device is not a request to erase history.
  const baseline=Object.fromEntries(Object.entries(prior).filter(([k])=>Object.hasOwn(before,k)&&Object.hasOwn(cloud,k)));
  const {values,conflicts}=combine(baseline,before,cloud,picks);
  if(conflicts.length){ask({rev:data.rev,mine:before,cloud,conflicts});return}
  const upload=changed(cloud,values),pull=changed(before,values);
  if(!session||session!==key)throw Error('expired');
  let rev=data.rev;
  if(upload.length){
   if(!Object.keys(values).length)throw Error('empty');
   const sent=await api('save',{v:1,values,rev:data.rev});if(!/^[a-f0-9]{40}$/.test(sent.rev))throw Error('format');rev=sent.rev
  }
  if(session!==key)throw Error('expired');
  if(pull.length)apply(before,values);
  if(rev!==checkpoint.rev)await localBase({rev,values});
  lastSync=Date.now();localStorage.setItem(modeKey,String(lastSync));
  pending=null;el('answer').hidden=true;el('answer').replaceChildren();
  alive=JSON.stringify(values);
  if(changed(values,snap()).length){dirtyAt=Date.now();mark('Bài đang thay đổi, sẽ lưu tiếp.',true);return}
  dirtyAt=0;
  mark((upload.length?'Đã lưu lên GitHub':pull.length?'Đã nhận từ GitHub':'Đã đồng bộ')+' · '+timeLabel()+' · '+Object.keys(values).length+' mục',stale);
  if(stale&&dock)dock.lastChild.textContent='Có cập nhật';
  returnToStudy()
 }
 let dirtyAt=0,previous='',lastTry=0;
 function signature(){const x=snap();return JSON.stringify(x,Object.keys(x).sort())}
 async function sync(manual=false,options){
  if(!session||busy||stop||(!manual&&(pending||stale)))return;
  if(stale&&!gateway){notifyNew();mark('Tải lại trang này để nhận phần học mới.',true);return}
  busy=true;lastTry=Date.now();const act=el('sync');
  if(act)act.disabled=true;
  if(manual||!lastSync)mark('Đang đối chiếu với GitHub…');
  try{
   if(!navigator.locks||!window.indexedDB)throw Error('memory');
   await navigator.locks.request('sohoc-v1',async()=>{
    if(!session||stop)return;
    const atStart=signature();
    try{await round(options)}catch(e){if(e.message==='409')await round();else throw e}
    if(!pending&&session&&!dirtyAt)previous=signature();
    if(atStart!==signature()&&dirtyAt)previous=atStart
   })
  }catch(e){
   if(e.message==='401'){leave(false,web(session)?again:'Phiên đã hết. Mở lại SoHoc.exe để kết nối.');return}
   if(e.message==='expired')return;
   const msg={moved:'Đang có thay đổi. Sổ sẽ thử lại sau ít giây.',memory:'Chưa ghi được dữ liệu. Kiểm tra dung lượng lưu trữ của trình duyệt.',format:'Tệp trên GitHub khác định dạng. Đã dừng để giữ bản máy.',empty:'Giữ bản trên GitHub vì trình duyệt đang trống.','422':'Bộ lưu quá lớn hoặc có mục chưa được hỗ trợ. Hãy xuất bản dự phòng.'};
   mark(msg[e.message]||(web(session)?({'403':'GitHub từ chối truy cập kho riêng. Kiểm tra quyền ứng dụng.','409':'Tệp đã đổi trên GitHub. Hãy thử đồng bộ lại.','413':'Dữ liệu quá lớn. Hãy xuất bản dự phòng.','429':'GitHub tạm giới hạn lượt truy cập. Thử lại sau.'}[e.message]||'Chưa đồng bộ. Hãy kiểm tra mạng rồi thử lại. Tiến độ trên máy vẫn còn.'):'Chưa đồng bộ. Kiểm tra mạng và cửa sổ SoHoc.exe. Tiến độ cũ trên máy vẫn còn.'),true);
   if(e.message==='moved')dirtyAt=Date.now();
  }finally{busy=false;if(act)act.disabled=false}
 }

 function url(blob){const u=URL.createObjectURL(blob);urlset.add(u);return u}
 function download(blob,name){
  const link=document.createElement('a');link.href=url(blob);link.download=name;
  document.body.append(link);link.click();link.remove()
 }
 const file=(name,blob=false)=>api('file',{name},{blob,wait:240000});
 async function pdf(b){
  const f=b.dataset.pdf,sessionAtOpen=session;let page;
  try{
   b.disabled=true;hint('Đang tải bản PDF riêng từ GitHub. Tập lớn có thể cần vài phút.');
   page=window.open('about:blank','_blank');
   if(page){page.opener=null;page.document.title='Đang tải tài liệu riêng';page.document.body.textContent='Đang tải tài liệu từ kho GitHub riêng. Vui lòng chờ…'}
   const blob=await file(f,true);
   if(session!==sessionAtOpen||!session||blob.type!=='application/pdf')throw Error();
   const path=url(blob);
   if(page&&!page.closed)page.location.replace(path);
   hint('Tài liệu đã sẵn sàng. Đóng thẻ PDF sau khi học xong. ');
   let a=document.createElement('a');a.textContent='Mở PDF';a.href=path;a.rel='noopener';a.target='_blank';el('helpState').append(a)
  }catch{if(page&&!page.closed)page.close();hint(web(session)?'Chưa mở được tệp PDF. Kiểm tra kết nối và thử lại.':'Chưa tải được PDF. Kiểm tra SoHoc.exe và thử lại.',true)}
  finally{b.disabled=false}
 }
 async function calendar(){
  const view=el('calendarList');
  if(view.hasChildNodes()){view.replaceChildren();return}
  try{
   hint('Đang đọc lịch…');const cal=await file('lich.json');if(!session)return;
   const x=document.createElement('ol');
   for(const row of [...cal.slots].sort((a,b)=>a.d-b.d||a.a-b.a)){
    const i=document.createElement('li');i.textContent='Thứ '+row.d+' · tiết '+row.a+'–'+row.b+' · '+row.c+' · '+row.group+' · '+row.room+' · tuần '+row.weeks.join(', ');x.append(i)
   }
   const b=document.createElement('button');b.textContent='Tải lịch JSON';
   b.onclick=()=>download(new Blob([JSON.stringify(cal)],{type:'application/json'}),'Lich-HK262.json');
   view.append(x,b);hint('Lịch gốc HK262. Vào Lịch học → Nhập lịch nếu bạn muốn lưu bản này trong trình duyệt.')
  }catch{hint('Không thể mở lịch cá nhân.',true)}
 }
 async function figures(){
  if(!table)table=file('hinh.json').catch(e=>{table=null;throw e});
  return table
 }
 function imageCard(row){
  const d=document.createElement('div');d.setAttribute('data-khoi-private','');
  const cap=document.createElement('p');cap.textContent=row[3]+' · '+row[4];d.append(cap);
  const image=new Image();image.alt=cap.textContent;image.style.cssText='display:block;margin:10px auto;max-height:68vh;max-width:100%;width:auto;object-fit:contain';
  d.append(image);const btn=document.createElement('button');btn.textContent='Mở hình lớn ↗';btn.disabled=true;btn.type='button';
  btn.onclick=e=>{e.preventDefault();e.stopPropagation();if(session&&image.src)window.open(image.src,'_blank','noopener')};d.append(btn);
  const ticket=session;
  file(row[0],true).then(blob=>{if(session===ticket&&session&&d.isConnected){image.src=url(blob);btn.disabled=false}}).catch(()=>{cap.textContent='Chưa mở được hình gốc. Hãy kiểm tra kết nối.'});
  return d
 }
 async function allPictures(){
  const div=el('picList');if(div.hasChildNodes()){div.replaceChildren();return}
  try{
   hint('Đang đọc danh mục hình…');const pics=await figures();if(!session)return;
   const sel=document.createElement('select');sel.setAttribute('aria-label','Chọn hình gốc');sel.style.maxWidth='100%';
   for(const [k,row] of Object.entries(pics))sel.append(new Option(k+' · '+row[4],k));
   const preview=document.createElement('div');sel.onchange=()=>preview.replaceChildren(imageCard(pics[sel.value]));
   div.append(sel,preview);sel.onchange();hint('Đã tìm thấy '+sel.options.length+' hình riêng.')
  }catch{hint('Chưa mở được danh mục hình.',true)}
 }
 let observer,watcher,staged=false;
 function scan(){
  if(!session||staged)return;staged=true;
  requestAnimationFrame(async()=>{
   staged=false;
   const cards=[...document.querySelectorAll('figure.artwork[data-sheet]')].filter(x=>!x.querySelector('[data-original-262]'));
   if(!cards.length||!session)return;
   let pics;try{pics=await figures()}catch{return}
   if(!session)return;
   for(const item of cards){
    const row=pics[item.dataset.sheet];
    if(!row||!item.isConnected||item.querySelector('[data-original-262]'))continue;
    const group=document.createElement('details');group.setAttribute('data-original-262','1');group.className='noprint';group.open=true;
    const tag=document.createElement('summary');tag.textContent='Hình gốc · Sổ riêng';tag.style.cssText='font-weight:650;cursor:pointer';
    group.style.cssText='border-top:1px solid #99795475;margin-top:14px;padding:12px 4px 6px;color:inherit;font-size:.92em';
    group.append(tag);(item.querySelector('figcaption')||item).append(group);
    group.addEventListener('click',e=>e.stopPropagation());
    const load=()=>{if(session&&group.open&&group.isConnected&&!group.querySelector('div'))group.append(imageCard(row))};
    group.ontoggle=()=>{if(group.open&&(!watcher||!group.__load))load()};
    if(watcher){group.__load=load;watcher.observe(group)}else load()
   }
  })
 }
 function mountImages(){
  if(area!=='hk')return;
  observer?.disconnect();watcher?.disconnect();
  watcher=new IntersectionObserver(entries=>entries.forEach(e=>{if(!e.isIntersecting)return;watcher?.unobserve(e.target);e.target.__load?.();e.target.__load=null}),{rootMargin:'350px'});
  observer=new MutationObserver(items=>{if(items.some(i=>i.addedNodes.length>0))scan()});
  observer.observe(document.body,{subtree:true,childList:true});scan()
 }
 function clean(){
  observer?.disconnect();watcher?.disconnect();table=null;
  for(const k of document.querySelectorAll('[data-original-262]'))k.remove();
  urlset.forEach(u=>URL.revokeObjectURL(u));urlset.clear();
  if(dock)dock.lastChild.textContent='Sổ riêng'
 }
 function leave(all=false,s=''){
  stop=true;const k=session;session='';pending=null;stale=false;clean();
  if(k&&JSON.parse(get(storeKey)||'{}')?.session===k){localStorage.removeItem(storeKey);if(all)api('out',{},{key:k}).catch(()=>{})}
  welcome(s||(web(k)?'Đã đăng xuất Sổ học. Đóng các thẻ tài liệu đã mở. Tiến độ trên máy vẫn được giữ.':'Đã ngắt kết nối. Tiến độ vẫn được giữ trên máy.'));
 }
 function enter(v){
  stop=false;clean();session=v.session;deadline=v.expires;lastSync=0;lastCheck=0;pending=null;stale=false;dirtyAt=0;previous=signature();
  mount();mark('Đang kiểm tra GitHub…');sync(true);mountImages()
 }
 const again='Phiên đã hết. Đăng nhập lại bằng GitHub để tiếp tục. Tiến độ vẫn ở trên máy.';
 let faults=0,pinging=false;
 async function heartbeat(){
  if(!session||stop||pinging)return;
  if(deadline<=Date.now()){leave(false,web(session)?again:'Phiên đã hết. Nhấn Enter trong cửa sổ SoHoc.exe để mở lại.');return}
  if(web(session))return;
  pinging=true;
  try{await api('ping',{},{wait:4500});faults=0}
  catch(e){
   if(e.message==='401'||++faults>=2){leave(false,'Đã dừng kết nối. Mở lại SoHoc.exe để dùng sổ riêng.')}
  }finally{pinging=false}
 }
 function tick(force=false){
  if(!session||busy||stop||pending||stale||document.hidden&&!force)return;
  if(deadline<=Date.now()){heartbeat();return}
  const now=Date.now(),v=signature();
  if(previous!==v){
   previous=v;dirtyAt=now;mark('Có thay đổi trên máy · chờ đồng bộ',true)
  }
  if((dirtyAt&&(force||now-dirtyAt>6500&&now-lastTry>12500))||!dirtyAt&&now-lastTry>120000||!lastSync&&now-lastTry>30000)sync()
 }
 setup();
 const saved=shared();if(!challenge&&saved)enter(saved);else welcome();
 if(gateway)window.addEventListener('hashchange',()=>{const c=/^#g=([0-9a-f]{64})$/.exec(location.hash);if(!c)return;history.replaceState(null,'',location.pathname);location.replace(location.pathname+'?connect='+Date.now()+'#g='+c[1])});
 window.addEventListener('storage',e=>{
  if(e.key===storeKey){const v=shared();if(!v&&session)leave();else if(v&&v.session!==session&&!challenge)enter(v)}
  if(session&&e.key&&allow.test(e.key)&&e.newValue!==e.oldValue&&e.url&&!gateway){
   // A change from a different open tab is already on disk. Prevent an old view from overwriting a newer revision.
   if(e.url.includes('/so-hoc/'))notifyNew()
  }
 });
 window.addEventListener('pageshow',e=>{if(e.persisted){const v=shared();if(!v&&session)leave();else if(v&&!challenge)enter(v)}});
 document.addEventListener('visibilitychange',()=>{
  if(!session)return;
  if(document.hidden)tick(true);else{heartbeat();if(!busy&&!pending&&Date.now()-lastTry>30000)sync()}
 });
 window.addEventListener('online',()=>{if(session)sync()});
 window.addEventListener('focus',()=>{if(session)heartbeat()});
 setInterval(()=>{if(session)tick()},3000);
 setInterval(()=>{if(session&&!document.hidden)heartbeat()},12000);
})();