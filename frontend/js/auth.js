async function requireAdmin(){
  try{return await api('/api/auth/me')}
  catch{location.href='/login.html';return new Promise(()=>{})}
}
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-logout]');if(!b)return;
  b.disabled=true;
  try{await api('/api/auth/logout',{method:'POST'})}catch{}
  location.href='/login.html';
});
const loginForm=document.getElementById('login-form');
if(loginForm)loginForm.addEventListener('submit',async e=>{
  e.preventDefault();
  const msg=$('#msg',loginForm),btn=$('button[type="submit"]',loginForm);
  msg.className='msg';msg.textContent='Signing in…';btn.disabled=true;
  try{
    await api('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:loginForm.email.value,password:loginForm.password.value})});
    location.href='/admin/dashboard.html';
  }catch(err){msg.className='msg err';msg.textContent=err.message;btn.disabled=false}
});
