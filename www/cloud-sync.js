// Account-scoped Firestore snapshots; never overwrite a remote revision silently.
(()=>{
'use strict';
const api=()=>window.CampusAuth, app=()=>window.CampusFlowState, key='campusflow-demo-v2', ownerKey='campusflow-last-uid';
let user=null, revision=null, baseline='', working=null, blocked=false, timer=null, generation=0;
const snapshot=()=>JSON.stringify(app().get());
const accountKey=id=>'campusflow-account-v3-'+id;
const syncedKey=id=>'campusflow-synced-v3-'+id;
const status=document.createElement('p');status.id='cloudSyncStatus';status.setAttribute('role','status');status.className='muted';
function note(message){status.textContent='클라우드 · '+message;const host=document.getElementById('accountSettingsSlot');if(host&&!document.body.classList.contains('authLocked'))host.append(status);else document.getElementById('cloudAccountPanel')?.append(status);}
function cache(id,value){localStorage.setItem(accountKey(id),value);}
function backup(value,id){if(!value)return;localStorage.setItem('campusflow-backup-'+(id||'unassigned')+'-'+Date.now(),value);}
function parse(value){const v=JSON.parse(value);if(!v||!Array.isArray(v.courses)||!Array.isArray(v.tasks))throw new Error('계정 데이터의 형식이 올바르지 않습니다.');return v;}
function populated(v){return !!v&&['courses','tasks','plans','changes','syllabusLibrary','syllabusAI','chat'].some(k=>Array.isArray(v[k])&&v[k].length);}
async function request(id,method,body,rev){const project=await api().projectId(), token=await api().idToken();if(api().userId()!==id)throw new Error('로그인 계정이 바뀌었습니다.');const url=new URL(`https://firestore.googleapis.com/v1/projects/${encodeURIComponent(project)}/databases/(default)/documents/campusflowUsers/${encodeURIComponent(id)}`);if(method==='PATCH'){if(rev)url.searchParams.set('currentDocument.updateTime',rev);else url.searchParams.set('currentDocument.exists','false');}const r=await fetch(url,{method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(15000)});const j=await r.json().catch(()=>({}));if(method==='GET'&&r.status===404)return null;if(!r.ok)throw Object.assign(new Error(j.error?.message||'Firestore 연결 오류 '+r.status),{status:r.status,code:j.error?.status});return j;}
const remoteState=doc=>parse(doc.fields?.payload?.stringValue||'');
function adopt(value,id){app().set(value);baseline=snapshot();cache(id,baseline);localStorage.setItem(syncedKey(id),baseline);localStorage.setItem(ownerKey,id);}
async function write(id,value,rev){if(new TextEncoder().encode(value).length>850000)throw new Error('저장 데이터가 너무 큽니다. JSON으로 백업해 주세요.');return request(id,'PATCH',{fields:{payload:{stringValue:value},updatedAt:{timestampValue:new Date().toISOString()}}},rev);}
async function login(id){if(!app()||typeof app().set!=='function'||typeof app().get!=='function'||typeof app().empty!=='function')throw new Error('시간표 초기화에 실패했습니다. Ctrl+Shift+R로 새로고침해 주세요. 기존 데이터는 변경하지 않았습니다.');if(!id||api().userId()!==id)throw new Error('계정 식별자를 확인할 수 없습니다.');stop();const epoch=generation;note('계정 데이터 확인 중…');const raw=localStorage.getItem(key),previous=localStorage.getItem(ownerKey);if(raw)backup(raw,previous);let cached=localStorage.getItem(accountKey(id));let local=null;if(previous===id&&raw)local=parse(raw);else if(cached)local=parse(cached);else if(!previous&&raw&&populated(parse(raw))&&confirm('이 기기에 남은 이전 시간표를 현재 계정에 연결할까요? 확인을 누르면 기존 클라우드 자료와 비교합니다. 취소하면 로컬 백업만 유지합니다.'))local=parse(raw);
let doc;try{doc=await request(id,'GET');}catch(e){if(epoch!==generation)throw e;if(!local)throw new Error('클라우드 자료를 확인할 수 없습니다. 이 계정의 기기 백업이 없어 안전을 위해 로그인을 중단합니다: '+e.message);app().set(local);baseline=snapshot();cache(id,baseline);localStorage.setItem(ownerKey,id);user=id;blocked=true;note('클라우드 조회 실패 · 기기 자료 사용 중, 자동 저장 일시 중지: '+e.message);return;}if(epoch!==generation)throw new Error('로그인 작업이 변경되었습니다.');let chosen=doc?remoteState(doc):local||app().empty();let changed=!doc;
// Preserve legacy preference documents once if the snapshot does not yet contain their content.
if(!doc||!chosen.cloudMigrationV3){const [profile,library]=await Promise.all([api().loadPreference('learningProfile').catch(()=>null),api().loadPreference('syllabusLibrary').catch(()=>null)]);if(profile&&typeof profile==='object'&&!Array.isArray(profile)){chosen.settings={...(chosen.settings||{}),profile:{...(chosen.settings?.profile||{}),...profile}};}if(Array.isArray(library)){const map=new Map();for(const item of [...(chosen.syllabusLibrary||[]),...library])if(item?.id)map.set(item.id,item);chosen.syllabusLibrary=[...map.values()].slice(0,50);}chosen.cloudMigrationV3=true;changed=true;}
let keepLocal=false;
if(doc&&populated(local)&&JSON.stringify(local)!==localStorage.getItem(syncedKey(id))&&JSON.stringify(local)!==JSON.stringify(remoteState(doc))){backup(JSON.stringify(local),id);keepLocal=!confirm('이 기기의 기존 자료와 클라우드 자료가 다릅니다.\n확인: 클라우드 자료 사용 (기기 자료는 백업)\n취소: 기기 자료로 로그인 (클라우드 자동 저장 일시 중지)');if(keepLocal){chosen=local;changed=false;}}

if(epoch!==generation)throw new Error('로그인 작업이 변경되었습니다.');revision=doc?.updateTime||null;
if(keepLocal){app().set(chosen);baseline=snapshot();cache(id,baseline);localStorage.setItem(ownerKey,id);user=id;blocked=true;note('기기 자료 사용 중 · 클라우드 저장 일시 중지. 기존 자료는 백업했습니다.');return;}
adopt(chosen,id);user=id;blocked=false;
try{if(changed){const saved=await write(id,baseline,revision);revision=saved.updateTime;}}catch(e){blocked=true;note('초기 클라우드 저장 실패 · 기기 자료 유지, 자동 저장 중지: '+e.message);return;}
note('동기화 완료');timer=setInterval(()=>tick().catch(e=>note('동기화 실패: '+e.message)),15000);}
async function tick(){if(!user||blocked||working)return working;const id=user,epoch=generation;working=(async()=>{const local=snapshot();const dirty=local!==baseline;try{if(dirty){cache(id,local);const saved=await write(id,local,revision);if(epoch!==generation)return;revision=saved.updateTime;baseline=local;localStorage.setItem(syncedKey(id),local);note('저장 완료');}else{const doc=await request(id,'GET');if(epoch!==generation)return;if(!doc&&revision){blocked=true;backup(local,id);throw new Error('클라우드 문서가 삭제되어 자동 저장을 중단했습니다. 기존 기기 자료는 유지됩니다.');}if(doc&&doc.updateTime!==revision){if(snapshot()!==baseline)return;backup(baseline,id);adopt(remoteState(doc),id);revision=doc.updateTime;note('다른 기기의 변경사항 반영 완료');}}}catch(e){if(e.status===409||e.status===412||e.code==='FAILED_PRECONDITION'||e.code==='ALREADY_EXISTS'){backup(local,id);blocked=true;note('다른 기기에서 먼저 수정했습니다. 현재 자료를 백업했습니다. JSON 내보내기 후 다시 로그인하여 클라우드 자료를 확인하세요.');}throw e;}})();try{return await working;}finally{working=null;}}
let debounce=null;function queueSave(){if(!user||blocked)return;clearTimeout(debounce);debounce=setTimeout(()=>tick().catch(e=>note('저장 실패: '+e.message)),700);}
async function flushNow(){if(!user)throw new Error('계정 동기화가 시작되지 않았습니다.');if(blocked)throw new Error('다른 기기의 변경과 충돌했습니다. 데이터를 백업한 뒤 다시 로그인하세요.');if(working)await working;await tick();if(snapshot()!==baseline){await tick();}if(snapshot()!==baseline)throw new Error('저장이 아직 완료되지 않았습니다.');}
function stop(){generation++;clearInterval(timer);clearTimeout(debounce);timer=null;user=null;revision=null;baseline='';blocked=false;}
async function logout(){if(user&&!blocked)await flushNow();if(user&&blocked)backup(snapshot(),user);stop();}
window.addEventListener('campusflow:authenticated',()=>{if(!blocked)note('계정 동기화 완료');else document.getElementById('accountSettingsSlot')?.append(status);});
window.addEventListener('focus',()=>tick().catch(e=>note('동기화 실패: '+e.message)));document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick().catch(e=>note('동기화 실패: '+e.message));});
window.CampusCloud=Object.freeze({login,logout,stop,queueSave,flushNow});
})();
