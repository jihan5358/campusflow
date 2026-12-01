// GPT-only syllabus analysis API for the unified CampusFlow assistant.
(()=>{
'use strict';
const $=id=>document.getElementById(id);
let gptModel=null,modelsPromise=null,lastResult=null,lastAnalysisId=null;
const clone=x=>JSON.parse(JSON.stringify(x));
const key='campusflow-demo-v2';
async function request(endpoint,body){if(!window.CampusAuth)throw new Error('로그인 모듈을 확인하세요.');return window.CampusAuth.request(endpoint,body);}
async function ensureModel(){if(gptModel)return gptModel;if(!modelsPromise)modelsPromise=request('models').then(j=>{const m=(j.models||[]).filter(x=>x.startsWith('openai:'));if(!m.length)throw new Error('서버에 사용할 수 있는 GPT 모델이 없습니다. OPENAI_API_KEY와 OPENAI_MODELS 설정을 확인하세요.');gptModel=m[0];return gptModel;}).finally(()=>modelsPromise=null);return modelsPromise;}
async function model(){return ensureModel();}
function normalize(raw){
 const c=raw?.course||{};
 const meetings=(Array.isArray(raw?.meetings)?raw.meetings:[])
  .filter(m=>Number.isInteger(Number(m.day))&&Number(m.day)>=0&&Number(m.day)<=6&&/^([01]\d|2[0-3]):[0-5]\d$/.test(String(m.start))&&/^([01]\d|2[0-3]):[0-5]\d$/.test(String(m.end))&&m.start<m.end)
  .map(m=>({day:Number(m.day),start:String(m.start),end:String(m.end)}));
 const books=(Array.isArray(raw?.books)?raw.books:[]).filter(b=>b&&String(b.title||'').trim()).slice(0,12).map(b=>({
  kind:/참고/.test(String(b.kind||''))?'참고 문헌':'사용 교재',
  title:String(b.title||'').trim(),author:String(b.author||'').trim(),
  publisher:String(b.publisher||'').trim(),year:String(b.year||'').trim(),
  page:Number.isInteger(Number(b.page))&&Number(b.page)>0?Number(b.page):null
 }));
 return {course:{name:String(c.name||'').trim(),prof:String(c.prof||'').trim(),email:String(c.email||'').trim(),room:String(c.room||'').trim(),credits:Number(c.credits)||null,category:/전공/.test(c.category||'')?'전공':/교양/.test(c.category||'')?'교양':'미지정'},meetings,books};
}
async function remember(data){
 state.syllabusLibrary=Array.isArray(state.syllabusLibrary)?state.syllabusLibrary:[];
 const record={id:uid(),data:clone(data),created:new Date().toISOString()};
 state.syllabusLibrary.unshift(record);state.syllabusLibrary=state.syllabusLibrary.slice(0,50);
 try{localStorage.setItem(key,JSON.stringify(state));}catch{throw new Error('저장 공간이 부족해 분석 기록을 저장하지 못했습니다.');}
 record.cloudSaved=false;
 if(window.CampusAuth?.savePreference){try{await window.CampusAuth.savePreference('syllabusLibrary',state.syllabusLibrary);record.cloudSaved=true;}catch(e){record.cloudError=e.message;}}
 lastAnalysisId=record.id;refreshLibrary();return record;
}
function refreshLibrary(){const selects=[$('syllabusSavedAnalysis'),$('chatSavedAnalysis')].filter(Boolean);for(const select of selects){const old=select.value;select.innerHTML='<option value="">저장된 분석 선택</option>'+(state.syllabusLibrary||[]).map(x=>`<option value="${esc(x.id)}">${esc(x.data?.course?.name||'과목 미상')} · ${esc(String(x.created||'').slice(0,10))}</option>`).join('');if((state.syllabusLibrary||[]).some(x=>x.id===old))select.value=old;}}
async function fileDocument(file){if(!file)throw new Error('강의계획서 PDF 또는 TXT 파일을 선택하세요.');if(file.size>20*1024*1024)throw new Error('파일은 20MB 이하로 선택하세요.');if(file.name.toLowerCase().endsWith('.pdf')){const data=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result).split(',')[1]);r.onerror=reject;r.readAsDataURL(file);});return {mime:'application/pdf',data};}if(file.name.toLowerCase().endsWith('.txt'))return {text:await file.text()};throw new Error('PDF 또는 TXT 파일만 지원합니다.');}
async function analyzeFile(file,consentId='syllabusAIConsent'){if(!$(consentId)?.checked)throw new Error('GPT 분석 전송 동의에 체크해 주세요.');if(!window.CampusAuth)throw new Error('로그인 후 이용할 수 있습니다.');const document=await fileDocument(file);const selected=await ensureModel();const result=normalize((await request('analyze',{model:selected,document})).data);if(!result.course.name)throw new Error('강의명을 추출하지 못했습니다. 텍스트가 포함된 PDF 또는 TXT인지 확인해 주세요.');const record=await remember(result);lastResult=clone(result);return {data:clone(result),record};}
function loadAnalysis(id){const item=(state.syllabusLibrary||[]).find(x=>x.id===id);if(!item)throw new Error('저장된 분석을 찾을 수 없습니다.');lastResult=normalize(clone(item.data));lastAnalysisId=item.id;return clone(lastResult);}
function importCourse(data){const d=normalize(data),c=d.course;if(!c.name)throw new Error('강의명이 없습니다.');if(!d.meetings.length)throw new Error('수업 요일과 시간이 분석되지 않았습니다. 강의 추가에서 직접 입력해 주세요.');const keyName=c.name.replace(/\s/g,'').toLowerCase();let existing=uniqueCourseRecords().find(x=>x.name.replace(/\s/g,'').toLowerCase()===keyName);const groups=d.meetings;const merged=existing?[...(existing.meetings||((existing.days||[]).map(day=>({day,start:existing.start,end:existing.end})))),...groups]:groups;const unique=merged.filter((m,i,a)=>a.findIndex(x=>x.day===m.day&&x.start===m.start&&x.end===m.end)===i);if(existing){existing.prof=c.prof||existing.prof;existing.email=c.email||existing.email;existing.room=c.room||existing.room;existing.credits=c.credits||existing.credits;existing.category=c.category||existing.category;existing.days=[...new Set(unique.map(m=>m.day))];existing.meetings=unique;existing.start=unique[0].start;existing.end=unique[0].end;if(c.category==='전공'&&(!existing.color||existing.color==='#676767'))existing.color='#0155BF';if(c.category==='교양'&&(!existing.color||existing.color==='#676767'))existing.color='#0B7A5C';}else{const first=unique[0];existing={id:uid(),name:c.name,prof:c.prof,email:c.email,room:c.room,credits:c.credits||3,category:c.category,color:c.category==='전공'?'#0155BF':c.category==='교양'?'#0B7A5C':'#676767',days:[...new Set(unique.map(m=>m.day))],meetings:unique,start:first.start,end:first.end,importance:3,source:'GPT 강의계획서 분석 · 사용자 확인'};state.courses.push(existing);}save();return existing;}
window.CampusAI=Object.freeze({request,model,analyzeFile,loadAnalysis,refreshLibrary,importCourse,getLastResult:()=>lastResult,getLastAnalysisId:()=>lastAnalysisId});
async function syncSavedLibrary(){
 if(!window.CampusAuth?.loadPreference)return;
 try{
  const cloud=await window.CampusAuth.loadPreference('syllabusLibrary');
  const local=Array.isArray(state.syllabusLibrary)?state.syllabusLibrary:[];
  if(Array.isArray(cloud)){
   const merged=new Map();
   for(const item of [...local,...cloud])if(item?.id&&item?.data?.course?.name)merged.set(item.id,item);
   state.syllabusLibrary=[...merged.values()].sort((a,b)=>String(b.created||'').localeCompare(String(a.created||''))).slice(0,50);
   localStorage.setItem(key,JSON.stringify(state));
  }else if(local.length){await window.CampusAuth.savePreference('syllabusLibrary',local);}
  refreshLibrary();
 }catch(e){console.warn('Saved syllabus cloud sync failed:',e.message);}
}
window.addEventListener('campusflow:authenticated',()=>{syncSavedLibrary();refreshLibrary();ensureModel().catch(()=>{});});
window.addEventListener('load',()=>{if(!document.body.classList.contains('authLocked'))syncSavedLibrary();},{once:true});
refreshLibrary();
})();
