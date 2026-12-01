// Firebase REST authentication UI. Tokens stay in memory; no server secrets are exposed here.
(()=>{
'use strict';
let session=null,config=null,inflightConfig=null,busy=false,mode='login';
const refreshStoreKey='cf-auth-refresh-token-v1',rememberStoreKey='cf-auth-remember-v1';
const $=id=>document.getElementById(id);
const box=document.createElement('section');box.className='auth-shell';box.id='cloudAccountPanel';
box.innerHTML=`<div class="auth-brand">Campus<span>Flow</span></div><h1 id="authTitle" style="font-size:25px;margin:12px 0 0">다시 만나서 반가워요</h1><p id="authIntro" class="auth-subtitle">로그인하고 나만의 시간표와 학습 계획을 관리하세요.</p><div class="field"><label for="cloudEmail">이메일</label><input id="cloudEmail" type="email" autocomplete="username" maxlength="254" placeholder="name@example.com"></div><div class="field" id="passwordField"><label for="cloudPassword">비밀번호</label><input id="cloudPassword" type="password" autocomplete="current-password" minlength="8" maxlength="128" placeholder="비밀번호를 입력하세요"></div><label class="auth-remember" id="authRememberWrap"><input id="authRemember" type="checkbox"> 로그인 상태 유지 (다음 방문 시 자동 로그인)</label><div class="field hide" id="confirmPasswordField"><label for="cloudPasswordConfirm">비밀번호 확인</label><input id="cloudPasswordConfirm" type="password" autocomplete="new-password" minlength="8" maxlength="128" placeholder="비밀번호를 다시 입력하세요"></div><div class="auth-actions"><button id="cloudLogin" class="primary" type="button">로그인</button><button id="cloudSignup" class="ghost" type="button">회원가입</button><button id="cloudReset" class="ghost hide" type="button">재설정 이메일 보내기</button><button id="cloudVerify" class="ghost hide" type="button">인증 메일 다시 보내기</button></div><div class="auth-links"><button id="authForgot" class="ghost" type="button">비밀번호를 잊으셨나요?</button><button id="authSignupLink" class="ghost" type="button">처음이신가요? 회원가입</button><button id="authBack" class="ghost hide" type="button">로그인으로 돌아가기</button></div><div id="cloudStatus" class="auth-status" role="status" aria-live="polite">이메일과 비밀번호를 입력해 주세요.</div><p class="disclaimer">회원가입 후 이메일 인증을 완료해야 로그인할 수 있습니다. <a href="privacy.html" target="_blank" rel="noopener noreferrer">개인정보 처리 안내</a></p>`;
document.body.append(box);document.body.classList.add('authLocked');
const status=t=>{$('cloudStatus').textContent=t;};
function setMode(next){mode=next;const signup=next==='signup',reset=next==='reset';$('authTitle').textContent=signup?'CampusFlow 시작하기':reset?'비밀번호 재설정':'다시 만나서 반가워요';$('authIntro').textContent=signup?'이메일로 가입하고 인증을 완료해 주세요.':reset?'가입한 이메일로 재설정 링크를 보내드립니다.':'로그인하고 나만의 시간표와 학습 계획을 관리하세요.';$('passwordField').classList.toggle('hide',reset);$('authRememberWrap').classList.toggle('hide',signup||reset);$('confirmPasswordField').classList.toggle('hide',!signup);$('cloudLogin').classList.toggle('hide',signup||reset);$('cloudSignup').classList.toggle('hide',!signup);$('cloudReset').classList.toggle('hide',!reset);$('authForgot').classList.toggle('hide',reset||signup);$('authSignupLink').classList.toggle('hide',reset||signup);$('authBack').classList.toggle('hide',!reset&&!signup);$('cloudVerify').classList.add('hide');status(reset?'가입한 이메일 주소를 입력해 주세요.':signup?'사용할 이메일과 8자 이상의 비밀번호를 입력해 주세요.':'이메일과 비밀번호를 입력해 주세요.');}
function lockApp(){document.body.classList.add('authLocked');if(!box.isConnected)document.body.append(box);box.classList.remove('hide');box.classList.add('auth-shell');$('accountSettingsSlot')?.replaceChildren();}
async function unlockApp(){
 if(!window.CampusCloud)throw new Error('클라우드 동기화 모듈을 불러오지 못했습니다. 새로고침해 주세요.');
 status('계정의 시간표와 학습 정보를 불러오는 중…');
 await window.CampusCloud.login(session.uid);
 document.body.classList.remove('authLocked');box.remove();const slot=$('accountSettingsSlot');if(slot){const card=document.createElement('div');card.className='auth-settings-card';card.innerHTML=`<strong>로그인 계정</strong><p id="authSignedEmail"></p><div class="row"><button id="cloudLogout" class="ghost" type="button">로그아웃</button><button id="cloudDelete" class="danger" type="button">계정 삭제</button></div>`;slot.replaceChildren(card);$('authSignedEmail').textContent=session?.email||'';$('cloudLogout').onclick=logout;$('cloudDelete').onclick=deleteAccount;}window.dispatchEvent(new CustomEvent('campusflow:authenticated',{detail:{email:session?.email,uid:session?.uid}}));}
function base(){const s=String(window.CAMPUSFLOW_CONFIG?.apiBase||'').replace(/\/+$/,'');let u;try{u=new URL(s);}catch{throw new Error('app-config.js의 HTTPS 서버 주소를 확인하세요.');}if(u.protocol!=='https:'||u.username||u.password||u.pathname!=='/'||u.search||u.hash||u.hostname.toLowerCase().includes('your-service'))throw new Error('app-config.js의 HTTPS 서버 주소를 확인하세요. 경로 없이 입력합니다.');return u.origin;}
const errors={EMAIL_EXISTS:'이미 가입된 이메일입니다.',INVALID_LOGIN_CREDENTIALS:'이메일 또는 비밀번호를 확인하세요.',EMAIL_NOT_FOUND:'이메일 또는 비밀번호를 확인하세요.',INVALID_PASSWORD:'이메일 또는 비밀번호를 확인하세요.',INVALID_EMAIL:'올바른 이메일을 입력하세요.',USER_DISABLED:'사용 중지된 계정입니다.',TOO_MANY_ATTEMPTS_TRY_LATER:'요청이 많습니다. 잠시 후 다시 시도하세요.',OPERATION_NOT_ALLOWED:'Firebase에서 이메일/비밀번호 로그인을 켜 주세요.',TOKEN_EXPIRED:'로그인이 만료되었습니다. 다시 로그인하세요.',INVALID_ID_TOKEN:'로그인이 만료되었습니다. 다시 로그인하세요.',CREDENTIAL_TOO_OLD_LOGIN_AGAIN:'다시 로그인한 직후 시도하세요.',PROJECT_NUMBER_MISMATCH:'Firebase 프로젝트 설정을 확인하세요.',CONFIGURATION_NOT_FOUND:'Firebase Authentication 설정을 확인하세요.',API_KEY_INVALID:'서버의 Firebase 웹 API 키를 확인하세요.'};
async function jsonFetch(url,options={}){let r;try{r=await fetch(url,{...options,signal:AbortSignal.timeout(140000)});}catch{throw new Error('서버에 연결할 수 없습니다. 인터넷과 서버 배포 상태를 확인하세요.');}let j;try{j=await r.json();}catch{throw new Error('서버 응답을 읽을 수 없습니다. 서버 주소와 배포 상태를 확인하세요.');}if(!r.ok){const raw=typeof j.error==='object'?j.error.message:j.error;const name=String(raw||'').split(' : ')[0];throw Object.assign(new Error(errors[name]||(name.startsWith('WEAK_PASSWORD')?'비밀번호는 8자 이상으로 설정하세요.':typeof j.error==='string'?j.error:'인증 요청에 실패했습니다. Firebase 설정을 확인하세요.')),{status:r.status,code:j.code});}return j;}
async function getConfig(){if(config)return config;if(!inflightConfig)inflightConfig=jsonFetch(base()+'/api/config').then(j=>{if(!j.firebaseApiKey||!j.projectId)throw new Error('서버의 Firebase 설정이 비어 있습니다.');config=j;return j;}).finally(()=>inflightConfig=null);return inflightConfig;}
async function firebase(action,data){const c=await getConfig();return jsonFetch('https://identitytoolkit.googleapis.com/v1/accounts:'+action+'?key='+encodeURIComponent(c.firebaseApiKey),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});}
function credentials(){const email=$('cloudEmail').value.trim(),password=$('cloudPassword').value;if(!email)throw new Error('이메일을 입력하세요.');if(!password)throw new Error('비밀번호를 입력하세요.');return{email,password,returnSecureToken:true};}
function saveSession(j){
 session={uid:j.localId,idToken:j.idToken,refreshToken:j.refreshToken,email:j.email,expires:Date.now()+Number(j.expiresIn||3600)*1000};
 try{if($('authRemember')?.checked){localStorage.setItem(rememberStoreKey,'true');localStorage.setItem(refreshStoreKey,j.refreshToken);}else{localStorage.setItem(rememberStoreKey,'false');localStorage.removeItem(refreshStoreKey);}}catch{}
 $('cloudPassword').value='';if($('cloudPasswordConfirm'))$('cloudPasswordConfirm').value='';
}
async function token(){if(!session)throw new Error('먼저 로그인해 주세요.');if(session.expires<Date.now()+60000){const c=await getConfig();const j=await jsonFetch('https://securetoken.googleapis.com/v1/token?key='+encodeURIComponent(c.firebaseApiKey),{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'refresh_token',refresh_token:session.refreshToken})});session.idToken=j.id_token;session.refreshToken=j.refresh_token;session.expires=Date.now()+Number(j.expires_in)*1000;try{if(localStorage.getItem(rememberStoreKey)==='true')localStorage.setItem(refreshStoreKey,j.refresh_token);}catch{}}return session.idToken;}
async function run(fn){if(busy)return;busy=true;box.querySelectorAll('button').forEach(b=>b.disabled=true);try{await fn();}catch(e){status(e.message);}finally{busy=false;box.querySelectorAll('button').forEach(b=>b.disabled=false);}}
try{$('authRemember').checked=localStorage.getItem(rememberStoreKey)==='true';}catch{$('authRemember').checked=false;}
$('authRemember').addEventListener('change',()=>{try{localStorage.setItem(rememberStoreKey,$('authRemember').checked?'true':'false');if(!$('authRemember').checked)localStorage.removeItem(refreshStoreKey);else if(session?.refreshToken)localStorage.setItem(refreshStoreKey,session.refreshToken);}catch{status('이 브라우저에서 로그인 상태를 저장할 수 없습니다.');}});
$('cloudSignup').onclick=()=>run(async()=>{const c=credentials();if(c.password.length<8)throw new Error('비밀번호는 8자 이상으로 입력하세요.');if(c.password!==$('cloudPasswordConfirm').value)throw new Error('비밀번호 확인이 일치하지 않습니다.');const j=await firebase('signUp',c);saveSession(j);await firebase('sendOobCode',{requestType:'VERIFY_EMAIL',idToken:session.idToken,continueUrl:location.origin+location.pathname});status('회원가입이 완료됐어요. 가입한 이메일로 인증 링크를 보냈습니다. 이메일을 확인한 뒤 로그인해 주세요. 스팸함도 확인해 주세요.');$('cloudVerify').classList.remove('hide');});
$('cloudLogin').onclick=()=>run(async()=>{const j=await firebase('signInWithPassword',credentials());saveSession(j);const info=await firebase('lookup',{idToken:session.idToken});if(!info.users?.[0]?.emailVerified){$('cloudVerify').classList.remove('hide');status('이메일 인증이 아직 완료되지 않았어요. 메일함에서 인증 링크를 누른 뒤 인증 메일 다시 보내기를 이용하거나 다시 로그인해 주세요.');return;}session.uid=info.users[0].localId;await unlockApp();});
$('cloudVerify').onclick=()=>run(async()=>{if(!session)throw new Error('인증 메일을 다시 보내려면 이메일과 비밀번호로 로그인해 주세요.');await firebase('sendOobCode',{requestType:'VERIFY_EMAIL',idToken:await token(),continueUrl:location.origin+location.pathname});status('인증 메일을 다시 보냈습니다. 이메일을 확인해 주세요.');});
$('cloudReset').onclick=()=>run(async()=>{const email=$('cloudEmail').value.trim();if(!email)throw new Error('가입한 이메일 주소를 입력하세요.');await firebase('sendOobCode',{requestType:'PASSWORD_RESET',email,continueUrl:location.origin+location.pathname});status('계정이 존재하는 경우 비밀번호 재설정 링크를 보냈습니다. 이메일의 링크를 열어 새 비밀번호를 설정해 주세요.');});
$('authForgot').onclick=()=>setMode('reset');$('authSignupLink').onclick=()=>setMode('signup');$('authBack').onclick=()=>setMode('login');$('cloudSignup').addEventListener('contextmenu',e=>e.preventDefault());
async function logout(){try{await window.CampusCloud?.logout();}catch(e){toast('저장하지 못해 로그아웃을 중단했습니다: '+e.message);return;}session=null;try{localStorage.removeItem(refreshStoreKey);}catch{}lockApp();setMode('login');status('로그아웃했습니다. 다시 로그인해 주세요.');}
async function deleteAccount(){if(!session)return;if(!confirm('Firebase 로그인 계정을 영구 삭제할까요? 이 작업은 되돌릴 수 없습니다. 기기에 저장된 시간표와 일정 데이터는 별도로 남을 수 있습니다.'))return;await run(async()=>{await window.CampusCloud?.logout();await firebase('delete',{idToken:await token()});session=null;try{localStorage.removeItem(refreshStoreKey);}catch{}lockApp();setMode('login');status('계정 삭제가 완료됐습니다. 기기에 저장된 일정 데이터는 데이터 관리에서 별도로 삭제할 수 있습니다.');});}
// Firebase's configured email action handler collects the new password securely.
async function savePreference(documentId,value){
 if(!/^[A-Za-z0-9_-]{1,80}$/.test(documentId))throw new Error('잘못된 학습 설정 문서 이름입니다.');
 const idToken=await token(),c=await getConfig();
 let claims;try{claims=JSON.parse(atob(idToken.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));}catch{throw new Error('로그인 정보를 확인할 수 없습니다.');}
 const uid=claims.user_id||claims.sub;
 const path=`users/${encodeURIComponent(uid)}/preferences/${encodeURIComponent(documentId)}`;
 const url=`https://firestore.googleapis.com/v1/projects/${encodeURIComponent(c.projectId)}/databases/(default)/documents/${path}`;
 const response=await fetch(url,{method:'PATCH',headers:{Authorization:'Bearer '+idToken,'Content-Type':'application/json'},body:JSON.stringify({fields:{payload:{stringValue:JSON.stringify(value)},updatedAt:{timestampValue:new Date().toISOString()}}}),signal:AbortSignal.timeout(15000)});
 let result={};try{result=await response.json();}catch{}
 if(!response.ok)throw new Error(result.error?.message||'Firebase 학습 설정 저장에 실패했습니다. Firestore 보안 규칙을 확인하세요.');
 return true;
}
async function loadPreference(documentId){
 if(!/^[A-Za-z0-9_-]{1,80}$/.test(documentId))throw new Error('잘못된 학습 설정 문서 이름입니다.');
 const idToken=await token(),c=await getConfig();
 let claims;try{claims=JSON.parse(atob(idToken.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));}catch{throw new Error('로그인 정보를 확인할 수 없습니다.');}
 const uid=claims.user_id||claims.sub;
 const path=`users/${encodeURIComponent(uid)}/preferences/${encodeURIComponent(documentId)}`;
 const url=`https://firestore.googleapis.com/v1/projects/${encodeURIComponent(c.projectId)}/databases/(default)/documents/${path}`;
 const response=await fetch(url,{headers:{Authorization:'Bearer '+idToken},signal:AbortSignal.timeout(15000)});
 if(response.status===404)return null;
 let result={};try{result=await response.json();}catch{}
 if(!response.ok)throw new Error(result.error?.message||'Firebase 학습 설정을 불러오지 못했습니다.');
 try{return JSON.parse(result.fields?.payload?.stringValue||'null');}catch{throw new Error('Firebase에 저장된 학습 설정 형식이 올바르지 않습니다.');}
}

window.CampusAuth=Object.freeze({savePreference,loadPreference,idToken:token,projectId:async()=> (await getConfig()).projectId,userId:()=>session?.uid,request:async(endpoint,body)=>{if(!['models','analyze','ask'].includes(endpoint))throw new Error('지원하지 않는 요청입니다.');const idToken=await token();try{return await jsonFetch(base()+'/api/'+endpoint,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+idToken,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});}catch(e){if(e.status===401){window.CampusCloud?.stop();session=null;lockApp();setMode('login');status('로그인이 만료됐습니다. 다시 로그인해 주세요.');}throw e;}}});
// No account/login button is injected into the LLM chat header. Account controls live in Settings.
setMode('login');
function enterAction(e){if(e.key!=='Enter')return;e.preventDefault();if(mode==='login')$('cloudLogin').click();else if(mode==='signup')$('cloudSignup').click();else if(mode==='reset')$('cloudReset').click();}
$('cloudEmail').addEventListener('keydown',enterAction);
$('cloudPassword').addEventListener('keydown',enterAction);
$('cloudPasswordConfirm').addEventListener('keydown',enterAction);
async function restoreRememberedSession(){
 let refresh='';try{if(localStorage.getItem(rememberStoreKey)==='true')refresh=localStorage.getItem(refreshStoreKey)||'';}catch{}
 if(!refresh)return;
 status('저장된 로그인 상태를 확인하고 있어요…');
 try{
  const c=await getConfig();
  const j=await jsonFetch('https://securetoken.googleapis.com/v1/token?key='+encodeURIComponent(c.firebaseApiKey),{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'refresh_token',refresh_token:refresh})});
  const info=await firebase('lookup',{idToken:j.id_token});
  const user=info.users?.[0];
  if(!user?.emailVerified)throw new Error('이메일 인증이 필요합니다.');
  session={uid:user.localId,idToken:j.id_token,refreshToken:j.refresh_token,email:user.email,expires:Date.now()+Number(j.expires_in||3600)*1000};
  localStorage.setItem(refreshStoreKey,j.refresh_token);
  await unlockApp();
 }catch(e){
  session=null;try{localStorage.removeItem(refreshStoreKey);}catch{}
  status('자동 로그인할 수 없어 다시 로그인해 주세요. '+(e.message||''));
 }
}
window.addEventListener('load',()=>run(restoreRememberedSession),{once:true});
})();
