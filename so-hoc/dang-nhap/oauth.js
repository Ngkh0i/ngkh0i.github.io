'use strict';
(async()=>{
 const url=new URL(location.href);
 history.replaceState(null,'',location.pathname);
 const label=document.getElementById('status'),back=document.getElementById('back');
 const reject=s=>{label.textContent=s;back.hidden=false};
 if(window!==top||location.origin!=='https://ngkh0i.github.io'||location.pathname!=='/so-hoc/dang-nhap/')return reject('Mở Sổ học trong một thẻ riêng để đăng nhập.');
 try{
  const k='sohoc-oauth2',v=JSON.parse(sessionStorage.getItem(k));
  if(!v||!v.state||url.searchParams.get('state')!==v.state||Date.now()-v.at>600000||Date.now()<v.at||!/^w\.[a-f0-9]{64}$/.test(v.id))return reject('Phiên xác nhận không khớp hoặc đã quá 10 phút. Hãy đăng nhập lại trên cùng một thẻ.');
  sessionStorage.removeItem(k);
  const code=url.searchParams.get('code');
  if(!code||url.searchParams.has('error'))return reject('Bạn đã dừng đăng nhập. Bài học và tiến độ trên máy được giữ nguyên.');
  const request=(path,data,h={})=>fetch('https://so-hoc-ngkh0i.ngockhoinguyenpy.workers.dev/'+path,{method:'POST',body:JSON.stringify(data),headers:{'Content-Type':'application/json',...h},cache:'no-store',credentials:'include',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(55000)});
  const auth=await request('exchange',{code,verifier:v.verifier,id:v.id});
  if(auth.status===403)return reject('Sổ riêng chỉ dành cho Ngkh0i. Hãy kiểm tra tài khoản GitHub và quyền của ứng dụng trên duy nhất kho so-hoc-ca-nhan.');
  if(auth.status===401)return reject('Mã một lần đã hết hạn hoặc đã dùng. Hãy đăng nhập lại.');
  if(!auth.ok)return reject('Dịch vụ đăng nhập đang bận. Vui lòng thử lại sau. Mã lỗi '+auth.status+'.');
  const {expires}=await auth.json();
  const ping=await request('ping',{}, {'X-SoHoc':v.id});
  if(!ping.ok||!Number.isFinite(expires)||expires<=Date.now())return reject('Trình duyệt chưa lưu được phiên. Hãy dùng cửa sổ thông thường của Chrome hoặc Edge mới và cho phép lưu dữ liệu trang web.');
  if(v.next)sessionStorage.setItem('sohoc-return2',JSON.stringify({id:v.id,next:v.next,at:Date.now()}));
  localStorage.setItem('sohoc-gateway-1',JSON.stringify({session:v.id,expires}));
  location.replace('/so-hoc/')
 }catch{reject('Chưa kết nối được với Sổ học. Kiểm tra mạng và quyền lưu dữ liệu trên trình duyệt rồi thử lại.')}
})();
