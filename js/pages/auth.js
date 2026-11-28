import { runPageInit } from '../core/page-safety.js';
import ZigvinStore, { getStorageItem, removeStorageItem, setStorageItem } from '../core/store.js';
import { showToast } from '../components/toast.js';
import { hashPassword } from '../core/utils.js';

const DEMO_PW_HASH = '0af238433c16806369098390a5d8a89befed02c9476fa5c2ee5b2f5c8204d856';

const $=(selector)=>document.querySelector(selector);
const readUsers=()=>{try{const users=JSON.parse(getStorageItem('zigvin_users')||'[]');return Array.isArray(users)?users:[];}catch{return[];}};

async function migratePasswords() {
  if (getStorageItem('zigvin_pw_migrated')) return;
  const users = readUsers();
  const needsMigration = users.some(u => u.password && u.password.length !== 64);
  if (!needsMigration) {
    setStorageItem('zigvin_pw_migrated', 'true');
    return;
  }
  const migrated = await Promise.all(
    users.map(async (user) => {
      if (user.password && user.password.length !== 64) {
        return {
          ...user,
          password: await hashPassword(user.password)
        };
      }
      return user;
    })
  );
  setStorageItem('zigvin_users', JSON.stringify(migrated));
  setStorageItem('zigvin_pw_migrated', 'true');
  console.log('ZIGVIN: Password migration complete');
}

function seedDemoUser(){let users=readUsers();if(!users.length){users=[{id:'usr-demo',firstName:'ZIGVIN',lastName:'Member',email:'demo@zigvin.com',password:DEMO_PW_HASH,newsletter:false,createdAt:'2026-01-15T00:00:00.000Z',orders:[],addresses:[],wishlist:[]}];setStorageItem('zigvin_users',JSON.stringify(users));}return users;}
function addError(input,message){if(!input)return;input.setAttribute('aria-invalid','true');let error=input.parentElement.querySelector('.form-error');if(!error){error=document.createElement('p');error.className='form-error';input.parentElement.append(error);}error.textContent=message;}
function clearError(input){input?.removeAttribute('aria-invalid');input?.parentElement.querySelector('.form-error')?.remove();}
function shake(form){const card=form.closest('.auth-form-wrap');card?.classList.remove('is-shaking');void card?.offsetWidth;card?.classList.add('is-shaking');window.setTimeout(()=>card?.classList.remove('is-shaking'),420);}
function validEmail(value){return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());}
function setCurrentUser(user){const sessionUser={id:user.id,firstName:user.firstName,lastName:user.lastName,email:user.email,createdAt:user.createdAt,phone:user.phone||'',dob:user.dob||'',gender:user.gender||''};ZigvinStore.setUser(sessionUser);window.dispatchEvent(new CustomEvent('user:login',{detail:sessionUser}));}
function destination(){const requested=new URLSearchParams(location.search).get('redirect');return requested&&/^[a-z0-9-]+\.html(?:#[a-z0-9_-]+)?$/i.test(requested)?requested:'account.html';}

function initLogin(){
  const form=$('#login-form');if(!form)return;
  const users=seedDemoUser();
  const email=$('#login-email');
  const password=$('#login-password');
  const savedEmail=getStorageItem('zigvin_remember_email');
  if(savedEmail){email.value=savedEmail;$('#remember-me').checked=true;}
  form.addEventListener('submit',async (event)=>{
    event.preventDefault();
    clearError(email);clearError(password);
    const address=email.value.trim().toLowerCase();
    let invalid=false;
    if(!validEmail(address)){addError(email,'Enter a valid email address.');invalid=true;}
    if(!password.value){addError(password,'Enter your password.');invalid=true;}
    if(invalid){shake(form);return;}
    const user=users.find((entry)=>String(entry.email).toLowerCase()===address);
    if(!user){addError(email,'No account found with this email.');shake(form);return;}
    const hashedInput=await hashPassword(password.value);
    if(user.password!==hashedInput && user.password!==password.value){
      addError(password,'Incorrect password.');shake(form);return;
    }
    if($('#remember-me').checked)setStorageItem('zigvin_remember_email',address);
    else removeStorageItem('zigvin_remember_email');
    setCurrentUser(user);
    location.href=destination();
  });
  [email,password].forEach((input)=>input.addEventListener('input',()=>clearError(input)));
  document.querySelectorAll('[data-social-login]').forEach((button)=>button.addEventListener('click',()=>showToast('Social login is currently unavailable','info')));
}

function passwordStrength(password){if(password.length<6)return{label:password?'Weak':'Enter a password',level:password?1:0,color:'weak'};if(password.length>=8&&/\d/.test(password)&&/[^a-zA-Z0-9]/.test(password))return{label:'Strong',level:4,color:'strong'};if(password.length>=8&&/\d/.test(password))return{label:'Good',level:3,color:'good'};return{label:'Fair',level:2,color:'fair'};}

function initRegister(){
  const form=$('#register-form');if(!form)return;
  seedDemoUser();
  const first=$('#register-first'),last=$('#register-last'),email=$('#register-email'),password=$('#register-password'),confirm=$('#register-confirm');
  const updateStrength=()=>{const result=passwordStrength(password.value);const fill=$('#strength-fill');fill.style.width=`${result.level*25}%`;fill.dataset.level=result.color;const label=$('#strength-label span');label.textContent=result.label;label.dataset.level=result.color;};
  const updateMatch=()=>{const message=$('#match-feedback');if(!confirm.value){message.textContent='';message.dataset.state='';return;}const matches=confirm.value===password.value;message.textContent=matches?' Passwords match':' Passwords do not match';message.dataset.state=matches?'valid':'invalid';};
  password.addEventListener('input',()=>{updateStrength();updateMatch();clearError(password);});
  confirm.addEventListener('input',()=>{updateMatch();clearError(confirm);});
  form.addEventListener('submit',async (event)=>{
    event.preventDefault();
    [first,last,email,password,confirm].forEach(clearError);
    const address=email.value.trim().toLowerCase();
    let invalid=false;
    [[first,'Enter your first name.'],[last,'Enter your last name.']].forEach(([input,message])=>{if(!input.value.trim()){addError(input,message);invalid=true;}});
    if(!validEmail(address)){addError(email,'Enter a valid email address.');invalid=true;}
    if(password.value.length<6){addError(password,'Use at least 6 characters.');invalid=true;}
    if(confirm.value!==password.value){addError(confirm,'Your passwords do not match.');invalid=true;}
    if(!$('#accept-terms').checked){addError($('#accept-terms'),'Please agree to the terms to continue.');invalid=true;}
    if(invalid){shake(form);return;}
    const users=readUsers();
    if(users.some((user)=>String(user.email).toLowerCase()===address)){addError(email,'An account with this email already exists.');shake(form);return;}
    const hashedPassword=await hashPassword(password.value);
    const user={id:`usr-${Date.now()}`,firstName:first.value.trim(),lastName:last.value.trim(),email:address,password:hashedPassword,newsletter:$('#newsletter-optin').checked,createdAt:new Date().toISOString(),orders:[],addresses:[],wishlist:[]};
    users.push(user);
    setStorageItem('zigvin_users',JSON.stringify(users));
    if(user.newsletter)setStorageItem('zigvin_newsletter',address);
    setCurrentUser(user);
    showToast('Account created successfully','success');
    window.setTimeout(()=>location.href=destination(),1500);
  });
  updateStrength();
}

function initPasswordToggles(){document.querySelectorAll('[data-password-toggle]').forEach((button)=>button.addEventListener('click',()=>{const input=$(`#${CSS.escape(button.dataset.passwordToggle)}`);if(!input)return;const reveal=input.type==='password';input.type=reveal?'text':'password';button.setAttribute('aria-label',reveal?'Hide password':'Show password');button.classList.toggle('is-visible',reveal);}));}

function initForgotPassword(){
  const link=$('#forgot-password-link');const panel=$('#forgot-panel');const form=$('#forgot-form');const cancelBtn=$('#forgot-cancel');const feedback=$('#forgot-feedback');
  if(!link||!panel||!form)return;
  link.addEventListener('click',(event)=>{event.preventDefault();panel.hidden=!panel.hidden;if(!panel.hidden)$('#forgot-email')?.focus();});
  cancelBtn?.addEventListener('click',()=>{panel.hidden=true;form.reset();if(feedback)feedback.textContent='';});
  form.addEventListener('submit',async (event)=>{
    event.preventDefault();
    if(feedback)feedback.textContent='';
    const address=$('#forgot-email').value.trim().toLowerCase();
    const newPassword=$('#forgot-new-password').value;
    if(!validEmail(address)){if(feedback)feedback.textContent='Enter a valid email address.';return;}
    if(newPassword.length<6){if(feedback)feedback.textContent='Password must be at least 6 characters.';return;}
    const users=readUsers();
    const idx=users.findIndex(u=>String(u.email).toLowerCase()===address);
    if(idx<0){if(feedback)feedback.textContent='No account found with that email address.';return;}
    const hashedPassword=await hashPassword(newPassword);
    users[idx]={...users[idx],password:hashedPassword};
    setStorageItem('zigvin_users',JSON.stringify(users));
    panel.hidden=true;form.reset();
    showToast('Password reset! You can now sign in with your new password.','success');
  });
}

async function init(){
  await migratePasswords();
  seedDemoUser();
  initLogin();
  initRegister();
  initPasswordToggles();
  initForgotPassword();
}
runPageInit('auth', init);
