// Personal study preferences, weighted planner and contextual encouragement.
(()=>{
'use strict';
const $=s=>document.querySelector(s);
const defaults={preferredStart:'09:00',preferredEnd:'19:00',preferredAny:false,sessionMinutes:60,breakMinutes:10,weekends:false,maxHoursPerDay:12,prioritizeDifficulty:true,deadlinePriority:true,includeReview:false,style:'balanced'};
const legacyWindows={dawn:['00:00','05:00'],earlyMorning:['05:00','09:00'],morning:['09:00','12:00'],afternoon:['12:00','17:00'],evening:['17:00','21:00'],lateNight:['21:00','23:59']};
state.settings??={start:9,end:19};
state.settings.profile={...defaults,...(state.settings.profile||{})};
function profile(){
 const p=state.settings.profile;
 if(p.preferredTime&&(!p.preferredStart||!p.preferredEnd)){
  const range=legacyWindows[p.preferredTime]||['09:00','19:00'];
  p.preferredStart=range[0];p.preferredEnd=range[1];p.preferredAny=p.preferredTime==='any';
  delete p.preferredTime;
 }
 return p;
}
const escText=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function renderProfile(){
 const host=$('#personalStudySettings');if(!host)return;const p=profile();
 host.innerHTML=`<div class="profile-grid">
 <div class="profile-field profile-time-range"><label for="prefTimeStart">선호 공부 시간대</label>
 <div class="row"><input id="prefTimeStart" type="time" value="${p.preferredStart}" aria-label="선호 시작 시간"><span>부터</span><input id="prefTimeEnd" type="time" value="${p.preferredEnd}" aria-label="선호 종료 시간"></div>
 <label class="profile-check"><input id="prefAnyTime" type="checkbox"> 시간대 제한 없이 공부 가능</label>
 <small>종료 시간이 시작 시간보다 빠르면 자정을 넘어가는 시간대로 적용합니다.</small></div>
 <div class="profile-field"><label for="prefSession">한 번에 공부할 시간 (분)</label><input id="prefSession" type="number" min="15" max="240" step="5" value="${p.sessionMinutes}"><small>15~240분, 5분 단위</small></div>
 <div class="profile-field"><label for="prefBreak">공부 사이 휴식 시간 (분)</label><input id="prefBreak" type="number" min="0" max="180" step="5" value="${p.breakMinutes}"><small>0~180분, 5분 단위</small></div>
 <div class="profile-field"><label for="prefMaxHours">하루 최대 공부량 (시간)</label><input id="prefMaxHours" type="number" min="1" max="12" step="0.5" value="${p.maxHoursPerDay}"><small>1~12시간, 30분 단위</small></div>
 <div class="profile-field"><label for="prefStyle">전체 학습 스타일</label><select id="prefStyle"><option value="balanced">균형형 · 과목을 골고루</option><option value="focused">집중형 · 중요 과목 우선</option><option value="deadline">마감 우선형 · 급한 일정 우선</option></select></div>
 <div class="profile-field"><label>공부 가능한 요일</label><label class="profile-check"><input id="prefWeekend" type="checkbox"> 토요일·일요일에도 공부 가능</label></div></div>
 <h3 class="profile-section-title">나의 학습 성향</h3><div class="profile-checks">
 <label class="profile-check"><input id="prefDifficulty" type="checkbox"> 어려운 과목을 집중이 잘 될 때 먼저 공부하고 싶어요.</label>
 <label class="profile-check"><input id="prefDeadline" type="checkbox"> 마감일이 가까운 시험을 우선하고 싶어요.</label>
 <label class="profile-check"><input id="prefReview" type="checkbox"> 짧은 단위로 나누어 자주 복습하고 싶어요.</label>
 </div><div class="profile-summary" id="profileSummary"></div>`;
 $('#prefAnyTime').checked=!!p.preferredAny;
 $('#prefSession').value=String(p.sessionMinutes);$('#prefBreak').value=String(p.breakMinutes);$('#prefMaxHours').value=String(p.maxHoursPerDay);$('#prefStyle').value=p.style;$('#prefWeekend').checked=!!p.weekends;$('#prefDifficulty').checked=!!p.prioritizeDifficulty;$('#prefDeadline').checked=!!p.deadlinePriority;$('#prefReview').checked=!!p.includeReview;summary();
}
function readProfile(){
 const start=$('#prefTimeStart').value||'09:00',end=$('#prefTimeEnd').value||'19:00';
 const session=Math.max(15,Math.min(240,Number($('#prefSession').value)||60));
 const rest=Math.max(0,Math.min(180,Number($('#prefBreak').value)||0));
 const cap=Math.max(1,Math.min(12,Number($('#prefMaxHours').value)||12));
 return {preferredStart:start,preferredEnd:end,preferredAny:$('#prefAnyTime').checked,sessionMinutes:session,breakMinutes:rest,maxHoursPerDay:cap,style:$('#prefStyle').value,weekends:$('#prefWeekend').checked,prioritizeDifficulty:$('#prefDifficulty').checked,deadlinePriority:$('#prefDeadline').checked,includeReview:$('#prefReview').checked};
}
function summary(){
 const p=readProfile(),range=p.preferredAny?'시간대 제한 없음':`${p.preferredStart}~${p.preferredEnd}`;
 $('#profileSummary').textContent=`현재 설정: ${range} · 1회 ${p.sessionMinutes}분 · 휴식 ${p.breakMinutes}분 · 하루 최대 ${p.maxHoursPerDay}시간 · ${p.weekends?'주말 포함':'평일 중심'} · ${{balanced:'균형형',focused:'집중형',deadline:'마감 우선형'}[p.style]}`;
}
async function saveProfile(){
 state.settings.profile=readProfile();
 try{localStorage.setItem('campusflow-demo-v2',JSON.stringify(state));}catch(e){toast('맞춤 설정을 브라우저에 저장하지 못했습니다.');return;}
 $('#priorityResult').innerHTML='';summary();
 if(window.CampusAuth?.savePreference){
  try{await window.CampusAuth.savePreference('learningProfile',state.settings.profile);toast('학습 설정을 이 기기와 Firebase에 저장했습니다.');}
  catch(e){toast('기기에는 저장했지만 Firebase 동기화에 실패했습니다: '+e.message);return;}
 }else toast('학습 설정을 저장했습니다. 로그인 후 Firebase에 동기화됩니다.');
}
window.addEventListener('load',()=>{
 if(!document.body.classList.contains('authLocked'))window.dispatchEvent(new CustomEvent('campusflow:authenticated'));
},{once:true});
window.addEventListener('campusflow:authenticated',async()=>{
 if(!window.CampusAuth?.loadPreference)return;
 try{
  const cloud=await window.CampusAuth.loadPreference('learningProfile');
  if(cloud&&typeof cloud==='object'){
   state.settings.profile={...defaults,...cloud};
   localStorage.setItem('campusflow-demo-v2',JSON.stringify(state));
   renderProfile();summary();toast('Firebase에서 학습 설정을 불러왔습니다.');
  }else{
   await window.CampusAuth.savePreference('learningProfile',profile());
  }
 }catch(e){toast('학습 설정 클라우드 동기화에 실패했습니다: '+e.message);}
});
$('#savePersonalProfile')?.addEventListener('click',saveProfile);
$('#resetPersonalProfile')?.addEventListener('click',()=>{state.settings.profile={...defaults};renderProfile();saveProfile();});
$('#personalStudySettings')?.addEventListener('input',summary);$('#personalStudySettings')?.addEventListener('change',summary);
renderProfile();
// Keep manual task/event entry available alongside the assistant.
const addTaskButton=$('#addTask');if(addTaskButton){addTaskButton.textContent='＋ 직접 일정 등록';addTaskButton.onclick=()=>taskForm();const aiButton=document.createElement('button');aiButton.type='button';aiButton.className='ghost';aiButton.textContent='AI 도우미에게 요청';aiButton.onclick=()=>{tab('llm');$('#chatInput').focus();};addTaskButton.insertAdjacentElement('afterend',aiButton);}

// Encouragement banner reacts to task creation/completion and deadlines.
function renderMotivation(){const banner=$('#motivationBanner');if(!banner)return;const dismissed=localStorage.getItem('cf-motivation-dismissed')===new Date().toISOString().slice(0,10);banner.classList.toggle('hide',dismissed);if(dismissed)return;
 const tasks=Array.isArray(state.tasks)?state.tasks:[],open=tasks.filter(t=>!t.done),done=tasks.filter(t=>t.done),today=new Date();today.setHours(0,0,0,0);const dayString=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;const soon=open.filter(t=>t.due).sort((a,b)=>a.due.localeCompare(b.due))[0];let title='오늘의 작은 목표부터 시작해요.',text='작은 실천이 모여 큰 결과를 만들어요.';
 const added=state.lastAddedSchedule,completedAt=Number(state.lastCompletedAt||0);if(added&&Date.now()-Number(added.at||0)<20000){title='새 일정을 등록했어요!';text=`${added.title} · ${added.type}. 계획한 일을 하나씩 해내도록 응원할게요.`;}
 else if(completedAt&&Date.now()-completedAt<20000){title='한 가지 일을 해냈어요!';text='작은 완료가 쌓여 큰 진전이 됩니다. 정말 잘했어요.';}
 else if(tasks.length&&done.length===tasks.length){title='오늘의 할 일을 모두 마쳤어요!';text='충분히 수고했어요. 잠깐 쉬면서 성취감을 누려 보세요.';}
 else if(soon){const days=Math.ceil((new Date(soon.due+'T00:00:00')-today)/86400000);if(soon.type==='개인 일정'){title='예정된 개인 일정이 있어요.';text=`${soon.title} · ${soon.due}. 오늘의 일정도 여유 있게 준비해 봐요.`;}else if(days<=0){title='오늘 마감 일정이 있어요.';text=`${soon.title}을(를) 조금씩 마무리해 볼까요? 끝까지 응원할게요.`;}else if(days<=2){title='마감일이 가까워지고 있어요.';text=`${soon.title} · ${soon.due} 마감. 지금 시작하면 더 여유롭게 준비할 수 있어요.`;}else if(done.length){title='하나씩 해내고 있어요!';text=`완료한 일정 ${done.length}개. 지금의 꾸준함이 좋은 결과로 이어질 거예요.`;}}
 else if(done.length){title='오늘도 한 걸음 나아갔어요.';text=`완료한 일정 ${done.length}개. 자신만의 속도로 계속해 봐요.`;}
 $('#motivationTitle').textContent=title;$('#motivationText').textContent=text;
}
$('#dismissMotivation')?.addEventListener('click',()=>{localStorage.setItem('cf-motivation-dismissed',new Date().toISOString().slice(0,10));$('#motivationBanner').classList.add('hide');});
const baseSave=save;save=function(){state.settings??={start:9,end:19};state.settings.profile={...defaults,...(state.settings.profile||{})};baseSave();renderProfile();renderMotivation();if(typeof updatePlanControls==='function')updatePlanControls();};
renderMotivation();

// Weighted planner: respects existing classes/plans, user-allowed days and daily study cap.
function durationMinutes(item){const [sh,sm]=String(item.start||'00:00').split(':').map(Number),[eh,em]=String(item.end||'00:00').split(':').map(Number);return Math.max(0,(eh*60+em)-(sh*60+sm));}
function urgencyScore(due,start){const delta=Math.ceil((date(due)-date(start))/86400000);return delta<=1?100:delta<=3?85:delta<=7?65:delta<=14?45:25;}
function taskPriority(task,start,p){const c=course(task.course)||{},importance=((Number(c.importance)||3)/5)*100,credits=((Number(c.credits)||3)/6)*100,urgency=urgencyScore(task.due,start);let w=p.style==='focused'?[.55,.25,.20]:p.style==='deadline'?[.25,.15,.60]:[.40,.20,.40];if(!p.deadlinePriority){w[0]+=w[2]*.65;w[1]+=w[2]*.35;w[2]=0;}if(!p.prioritizeDifficulty){w[0]*=.75;w[1]+=.10;}const total=w.reduce((a,b)=>a+b,0);w=w.map(x=>x/total);return importance*w[0]+credits*w[1]+urgency*w[2];}
function timePreferenceScore(minute,p){
 if(p.preferredAny)return 70;
 const toMin=v=>{const [h,m]=String(v||'09:00').split(':').map(Number);return h*60+m;};
 const start=toMin(p.preferredStart),end=toMin(p.preferredEnd);
 if(start===end)return 25;
 const inside=start<end?(minute>=start&&minute<end):(minute>=start||minute<end);
 return inside?100:25;
}
function allowedDay(d){const day=d.getDay();return day!==0&&day!==6||profile().weekends;}
function planner(){
 const ds=$('#startDate').value||$('#priorityStart').value,p=profile(),mode=$('#planTask').value;
 if(!validDate(ds)||ds<iso(today))return toast('오늘 이후 시작 날짜를 선택하세요.');
 const openExams=plannerUniqueTasks().filter(t=>t.type==='시험'&&!t.done&&t.due>ds);
 let targets=[];
 if(mode==='__personal__'){
  const title=$('#personalStudyTitle').value.trim();if(!title)return toast('개인 공부 주제를 입력하세요.');
  const courseId=$('#planCourse').value||'';const hours=Number($('#hours').value);if(!Number.isInteger(hours)||hours<1||hours>40)return toast('개인 공부 시간은 1~40시간으로 입력하세요.');
  targets=[{id:null,title,course:courseId,due:iso(plus(date(ds),14)),hours,kind:'personal'}];
 }else{
  targets=(mode==='__all_exams__'?openExams:openExams.filter(t=>t.id===mode)).map(t=>({...t,kind:'exam'}));
  if(!targets.length)return toast('시작일 이후의 미완료 시험이 없습니다. 시험을 직접 등록해 주세요.');
  if(mode!=='__all_exams__'){const override=Number($('#hours').value);if(Number.isInteger(override)&&override>=1&&override<=40)targets[0].hours=override;}
  targets=targets.map(t=>({...t,score:taskPriority(t,ds,p)})).sort((a,b)=>b.score-a.score||a.due.localeCompare(b.due));
 }
 const proposal=[],summary=[],dailyUsed={};
 (state.plans||[]).forEach(x=>{dailyUsed[x.date]=(dailyUsed[x.date]||0)+durationMinutes(x)/60;});
 const step=30,block=Math.min(Number(p.sessionMinutes)||60,240);
 function overlaps(a,b,c,d){return a<d&&b>c;}
 function canUse(day,start,end){if((dailyUsed[day]||0)+(end-start)/60>p.maxHoursPerDay)return false;if(busy(day,clock(start),clock(end)))return false;for(const x of proposal.filter(x=>x.date===day)){if(overlaps(start,end,mins(x.start),mins(x.end)))return false;if(p.breakMinutes&&overlaps(start,end,mins(x.start)-p.breakMinutes,mins(x.end)+p.breakMinutes))return false;}for(const x of state.plans.filter(x=>x.date===day)){if(p.breakMinutes&&overlaps(start,end,mins(x.start)-p.breakMinutes,mins(x.end)+p.breakMinutes))return false;}return true;}
 for(const task of targets){let remaining=task.kind==='personal'?task.hours*60:Math.max(0,Number(task.hours||4)*60-(state.plans||[]).filter(x=>x.task===task.id).reduce((n,x)=>n+durationMinutes(x),0));const total=remaining;let allocated=0;const score=task.score??(task.course?((Number(course(task.course)?.importance)||3)*15+(Number(course(task.course)?.credits)||3)*5):50);let cursor=date(ds),days=0;
  while(remaining>0&&iso(cursor)<task.due&&days<180){if(allowedDay(cursor)){const day=iso(cursor),nowMin=day===iso(today)?new Date().getHours()*60+new Date().getMinutes():0;const slots=[];for(let m=0;m<1440;m+=step){if(m<nowMin)continue;const fit=timePreferenceScore(m,p);slots.push({start:m,fit});}slots.sort((a,b)=>b.fit-a.fit||a.start-b.start);
   let placed=false;for(const slot of slots){const durationOptions=[Math.min(block,remaining),Math.min(90,remaining),Math.min(60,remaining),Math.min(30,remaining)].filter((v,i,a)=>v>0&&a.indexOf(v)===i).sort((a,b)=>b-a);for(const duration of durationOptions){const end=slot.start+duration;if(end>1440||!canUse(day,slot.start,end))continue;const item={id:uid(),task:task.id||null,course:task.course||'',title:task.kind==='exam'?`${task.title} 대비`:task.title,date:day,start:clock(slot.start),end:clock(end),priorityScore:Math.round(score),personalized:true,planKind:task.kind};proposal.push(item);dailyUsed[day]=(dailyUsed[day]||0)+duration/60;remaining-=duration;allocated+=duration;placed=true;break;}if(placed)break;}
  }cursor=plus(cursor,1);days++;}
  summary.push({task,allocated,remaining,total,score:Math.round(score)});
 }
 if(!proposal.length){$('#priorityResult').innerHTML='<div class="result"><b>배치할 수 있는 시간이 없어요.</b><p>수업·개인 일정·기존 공부 계획과 겹치지 않는 빈 시간이 부족합니다. 시작일, 주말 허용, 선호 시간대 또는 1회 공부 시간을 조정해 보세요.</p></div>';return;}
 const styleName={balanced:'균형형',focused:'집중형',deadline:'마감 우선형'}[p.style],timeName=p.preferredAny?'시간대 제한 없음':`${p.preferredStart}~${p.preferredEnd}`;
 $('#priorityResult').innerHTML=`<div class="result"><h3>맞춤 학습 계획 제안</h3><p>학습 스타일: ${styleName} · 선호 시간대: ${timeName} · 1회 ${p.sessionMinutes}분 · 휴식 ${p.breakMinutes}분 · 하루 최대 ${p.maxHoursPerDay}시간 · ${p.weekends?'주말 포함':'평일 중심'}</p>${summary.map((x,i)=>`<div class="planitem"><b>${i+1}. ${escText(x.task.title)}${x.task.kind==='exam'?' 대비':''}</b><span>${escText(course(x.task.course)?.name||'개인 공부')} · 우선순위 점수 ${x.score}점${x.task.kind==='exam'?' · 시험 '+x.task.due:''}</span><br>${Math.round(x.allocated/60*10)/10}시간 배치${x.remaining?` · ${Math.ceil(x.remaining/60*10)/10}시간 미배치`:''}</div>`).join('')}<h3 style="margin-top:18px">시간표에 추가될 일정</h3>${proposal.map(x=>`<div class="planitem"><b>${escText(x.date)} · ${x.start}–${x.end}</b><span>${escText(x.title)}${course(x.course)?' · '+escText(course(x.course).name):''}</span></div>`).join('')}<button id="priorityApply" class="primary">계획 확정 · 시간표에 반영</button></div>`;
 $('#priorityApply').onclick=()=>{if(proposal.some(x=>busy(x.date,x.start,x.end)||proposal.some(y=>y!==x&&y.date===x.date&&overlaps(mins(x.start),mins(x.end),mins(y.start),mins(y.end)))||(x.task&&!state.tasks.some(t=>t.id===x.task&&!t.done&&x.date<t.due))))return toast('일정이 변경되었거나 시간이 겹칩니다. 계획을 다시 생성해 주세요.');state.plans.push(...proposal);week=monday(date(proposal[0].date));save();$('#priorityResult').innerHTML='';toast('시험·개인 공부 계획을 저장했습니다.');};
}
function updatePlanControls(){const mode=$('#planTask').value,personal=mode==='__personal__';$('#personalPlanFields').classList.toggle('hide',!personal);$('#planHoursField').classList.toggle('hide',mode==='__all_exams__');const select=$('#planCourse'),old=select.value;select.innerHTML='<option value="">과목 선택 안 함</option>'+uniqueCourseRecords().map(c=>`<option value="${escText(c.id)}">${escText(c.name)}</option>`).join('');if([...select.options].some(o=>o.value===old))select.value=old;}
$('#planTask').addEventListener('change',updatePlanControls);$('#startDate').value=iso(today);$('#priorityStart').value=iso(today);updatePlanControls();
$('#priorityMake').onclick=planner;
})();
