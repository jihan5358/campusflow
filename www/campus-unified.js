// Unified CampusFlow assistant: GPT syllabus uploads, saved analyses, and natural-language schedule proposals.
(()=>{
'use strict';
const $=id=>document.getElementById(String(id).replace(/^#/,''));
const dayNames=['월','화','수','목','금','토','일'];
let pendingSchedule=null,uploadBusy=false;
const norm=s=>String(s||'').replace(/\s+/g,'').toLowerCase();
function parseDate(text){
 let m=String(text).match(/(20\d{2})\s*년\s*(\d{1,2})\s*월\s*(\d{1,2})\s*일?/);
 if(!m)m=String(text).match(/(20\d{2})[-/.](\d{1,2})[-/.](\d{1,2})/);
 if(!m)m=String(text).match(/(?<!\d)(\d{1,2})\s*월\s*(\d{1,2})\s*일/);
 if(!m)m=String(text).match(/(?<!\d)(\d{1,2})[-/.](\d{1,2})(?!\d)/);
 if(!m){if(/모레/.test(text))return iso(plus(today,2));if(/내일/.test(text))return iso(plus(today,1));if(/오늘/.test(text))return iso(today);return null;}
 const year=m.length===4?Number(m[1]):today.getFullYear(),month=Number(m.length===4?m[2]:m[1]),day=Number(m.length===4?m[3]:m[2]);
 const ds=`${year}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`;return validDate(ds)?ds:'invalid';
}
function courses(){return typeof uniqueCourseRecords==='function'?uniqueCourseRecords():state.courses||[];}
function courseIn(text){const t=norm(text);return courses().find(c=>t.includes(norm(c.name))||norm(c.name).includes(t)&&t.length>3)||null;}
function timeRange(text){const m=String(text).match(/([01]?\d|2[0-3]):([0-5]\d)\s*[~～–-]\s*([01]?\d|2[0-3]):([0-5]\d)/);if(!m)return null;return {start:`${String(m[1]).padStart(2,'0')}:${m[2]}`,end:`${String(m[3]).padStart(2,'0')}:${m[4]}`};}
function titleFrom(text,course){const quoted=String(text).match(/[“「『"]([^”」』"]+)[”」』"]/);if(quoted)return quoted[1].trim();let t=String(text);t=t.replace(/(20\d{2}\s*년\s*)?\d{1,2}\s*월\s*\d{1,2}\s*일/g,' ').replace(/20\d{2}[-/.]\d{1,2}[-/.]\d{1,2}/g,' ').replace(/\d{1,2}[-/.]\d{1,2}/g,' ');if(course)t=t.replace(new RegExp(course.name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'gi'),' ');t=t.replace(/\d{1,2}:\d{2}\s*[~～–-]\s*\d{1,2}:\d{2}/g,' ').replace(/(일정에|일정으로|일정|시간표에|수업으로|수업|과제에|시험에|추가해\s*줘|추가해줘|추가해|등록해\s*줘|등록해줘|등록해|넣어\s*줘|넣어줘|넣어|만들어줘|만들어|해주세요|해줘|해\s*줘)/g,' ').replace(/\b(20\d{2})\b/g,' ').replace(/\s+/g,' ').trim();return t;}
function scheduleIntent(q){return /(추가|등록|넣어|일정.*만들)/.test(q)&&!/(휴강|보강|강의명\s*:)/.test(q)&&!!parseDate(q);}
function showScheduleChoice(draft){pendingSchedule=draft;say('assistant',`${draft.date}에 “${draft.title}” 일정을 추가할게요. 이 항목을 수업 시간표에 시간까지 표시할까요? 아니면 시간 없는 일정으로 등록할까요?`);chatAction(`<div class="result"><b>${esc(draft.title)}</b><p>${esc(draft.date)} · ${esc(draft.type==='과제'?'과제':draft.type==='시험'?'시험':'개인 일정')}</p><div class="row"><button id="scheduleAsClass" class="primary">수업 시간표에 추가</button><button id="scheduleAsPersonal" class="ghost">시간 없는 일정으로 추가</button><button id="scheduleCancel" class="ghost">취소</button></div></div>`,()=>{
 $('#scheduleAsClass').onclick=()=>{pendingSchedule.stage='class';hideChatAction();const c=pendingSchedule.course;if(c&&pendingSchedule.time){commitClass(c,pendingSchedule.time);return;}say('assistant','수업으로 등록할 과목명과 시작·종료 시간을 알려 주세요. 예: 선형대수 10:00~11:00');};
 $('#scheduleAsPersonal').onclick=()=>{hideChatAction();confirmPersonal();};
 $('#scheduleCancel').onclick=()=>{follow=null;pendingSchedule=null;hideChatAction();say('assistant','일정 추가를 취소했어요.');};
 });}
function confirmPersonal(){const d=pendingSchedule;if(!d)return;const c=d.course;chatAction(`<div class="result"><h3>일정 등록 확인</h3><p><b>${esc(d.title)}</b></p><p>${esc(d.date)} · ${esc(d.type)}${c?' · '+esc(c.name):''}${d.time?' · '+d.time.start+'–'+d.time.end:' · 시간 미정'}</p><button id="confirmPersonalSchedule" class="primary">확인하고 등록</button><button id="cancelPersonalSchedule" class="ghost">취소</button></div>`,()=>{
 $('#confirmPersonalSchedule').onclick=()=>{if(state.tasks.some(t=>t.title===d.title&&t.due===d.date&&t.type===d.type)){say('assistant','같은 제목과 날짜의 일정이 이미 등록되어 있어요.');pendingSchedule=null;hideChatAction();return;}state.tasks.push({id:uid(),title:d.title,course:c?.id||'',type:d.type,due:d.date,hours:0,start:d.time?.start||'',end:d.time?.end||'',done:false});state.lastAddedSchedule={title:d.title,type:d.type,at:Date.now()};pendingSchedule=null;hideChatAction();save();say('assistant',`${d.date}에 “${d.title}”을(를) 등록했어요. 과제·시험 목록에서 확인할 수 있습니다.`);};
 $('#cancelPersonalSchedule').onclick=()=>{follow=null;pendingSchedule=null;hideChatAction();say('assistant','등록을 취소했어요.');};
 });}
function commitClass(c,time){const d=pendingSchedule;if(!d)return;const day=(date(d.date).getDay()+6)%7;if(!time||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time.start)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(time.end)||time.start>=time.end){say('assistant','시작·종료 시간을 확인해 주세요. 예: 10:00~11:00');return;}if(busy(d.date,time.start,time.end)){say('assistant','선택한 시간에 기존 강의·개인 일정·공부 계획이 겹쳐요. 다른 시간을 알려 주세요.');return;}const duplicate=state.changes.some(x=>x.course===c.id&&x.date===d.date&&x.type==='보강'&&x.start===time.start&&x.end===time.end);if(duplicate){say('assistant','같은 날짜와 시간의 수업이 이미 등록되어 있어요.');pendingSchedule=null;return;}state.changes.push({id:uid(),course:c.id,date:d.date,type:'보강',start:time.start,end:time.end,source:'CampusFlow 도우미 · 사용자 확인'});state.assistantLog??=[];state.assistantLog.unshift({date:new Date().toLocaleString('ko-KR'),text:`${c.name} ${d.date} ${time.start}–${time.end} 일회성 수업 등록`});pendingSchedule=null;save();say('assistant',`${c.name} 수업을 ${d.date} ${dayNames[day]}요일 ${time.start}–${time.end}에 시간표에 추가했어요.`);}
function continuePending(q){const d=pendingSchedule;if(!d)return false;if(/취소/.test(q)){pendingSchedule=null;hideChatAction();say('assistant','일정 추가를 취소했어요.');return true;}if(d.stage==='class'){
 const c=courseIn(q)||d.course;const tm=timeRange(q)||d.time;if(!c){say('assistant','등록된 과목명 중 하나를 알려 주세요.\n'+courses().map(x=>'• '+x.name).join('\n'));return true;}if(!tm){d.course=c;say('assistant',`${c.name}으로 등록할게요. 시작 시간과 종료 시간을 알려 주세요. 예: 10:00~11:00`);return true;}commitClass(c,tm);return true;}return false;}
function beginSchedule(q){const ds=parseDate(q);if(!ds){say('assistant','일정을 추가할 날짜를 알려 주세요. 연도가 없으면 올해 날짜로 처리합니다. 예: 12월 16일');return true;}if(ds==='invalid'){say('assistant','실제 달력에 있는 날짜인지 확인해 주세요.');return true;}const c=courseIn(q);let title=titleFrom(q,c);if((!title||/^(일정|수업|과제|시험)$/.test(title))&&c)title=c.name+' 수업';if(!title||/^(일정|수업|과제|시험)$/.test(title)){say('assistant','추가할 일정의 이름을 알려 주세요. 예: 12월 16일에 “컴프 과제” 추가해줘');return true;}const type=/시험|중간고사|기말고사/.test(title)?'시험':/과제|레포트|보고서/.test(title)?'과제':'개인 일정';pendingSchedule={title,date:ds,type,course:c,time:timeRange(q),stage:'choice'};showScheduleChoice(pendingSchedule);return true;}
function summary(data){
 const c=data.course,m=data.meetings||[],books=data.books||[];
 const bookText=books.length?'\n\n교재·참고도서:\n'+books.map(b=>{
  const citation=[b.author,b.title,b.publisher,b.year].filter(Boolean).join(', ');
  return `${b.kind}: ${citation||b.title}${b.page?` · PDF ${b.page}페이지`:''}`;
 }).join('\n'):'';
 return `강의계획서 분석 결과를 저장했어요.\n\n강의명: ${c.name||'미기재'}\n이수 구분: ${c.category||'미지정'}\n교수님: ${c.prof||'미기재'}\n이메일: ${c.email||'미기재'}\n강의실: ${c.room||'미기재'}\n학점: ${c.credits||'미기재'}\n\n수업 시간:\n${m.length?m.map(x=>`${dayNames[x.day]} ${x.start}–${x.end}`).join('\n'):'문서에서 확인하지 못했어요. 강의 등록 시 직접 입력할 수 있어요.'}${bookText}\n\n분석 기록은 저장했어요. 과제와 시험은 자동 추출·등록하지 않으니 직접 일정에 추가해 주세요.`;
}
function showAnalysis(data){
 const host=$('syllabusResult');if(!host)return;
 const c=data.course||{},m=data.meetings||[],books=data.books||[];
 host.classList.remove('hide');
 host.innerHTML=`<div class="syllabus-result-head"><div><span class="pill">ANALYSIS COMPLETE</span><h3>${esc(c.name||'강의명 미기재')}</h3><p class="muted">분석 결과를 확인한 뒤 시간표에 반영할 수 있습니다.</p></div><span class="syllabus-saved-mark">저장됨</span></div>
 <div class="syllabus-facts">
  <div><small>이수 구분</small><strong>${esc(c.category||'미지정')}</strong></div><div><small>교수님</small><strong>${esc(c.prof||'미기재')}</strong></div><div><small>이메일</small><strong>${esc(c.email||'미기재')}</strong></div><div><small>강의실</small><strong>${esc(c.room||'미기재')}</strong></div><div><small>학점</small><strong>${esc(c.credits||'미기재')}</strong></div>
 </div>
 <h4>수업 시간</h4><div class="syllabus-meetings">${m.length?m.map(x=>`<div>${dayNames[x.day]}요일 <strong>${esc(x.start)}–${esc(x.end)}</strong></div>`).join(''):'<p class="muted">요일과 시간이 확인되지 않았습니다. 강의 등록 시 직접 입력할 수 있습니다.</p>'}</div>
 ${books.length?`<h4>교재 · 참고 문헌</h4><div class="syllabus-books">${books.map(b=>`<p><strong>${esc(b.kind)}</strong> · ${esc([b.author,b.title,b.publisher,b.year].filter(Boolean).join(', '))}${b.page?` · PDF ${b.page}페이지`:''}</p>`).join('')}</div>`:''}
 <p class="disclaimer">과제와 시험은 자동 등록하지 않습니다. 과제·시험 메뉴에서 직접 추가해 주세요.</p>
 <div class="row syllabus-result-actions"><button type="button" id="syllabusRegisterCourse" class="primary" ${m.length?'':'disabled'}>수업 시간을 시간표에 등록</button><button type="button" id="syllabusManualCourseTime" class="ghost" ${m.length?'':' '}>요일·시간 직접 입력</button></div>`;
 $('syllabusRegisterCourse').onclick=()=>{try{const added=CampusAI.importCourse(data);toast(`${added.name} 강의 정보를 시간표에 반영했어요.`);tab('home');}catch(e){toast('등록하지 못했어요: '+e.message);}};
 $('syllabusManualCourseTime').onclick=()=>{courseForm(null,{...c,days:[],start:'09:00',end:'10:00',category:c.category||'미지정',color:c.category==='전공'?'#0155BF':c.category==='교양'?'#0B7A5C':'#676767'});};
}
async function analyzeSelectedFile(){
 if(uploadBusy)return;
 const file=$('syllabusFile')?.files?.[0];
 if(!file)return toast('먼저 강의계획서 PDF 또는 TXT 파일을 선택하세요.');
 if(!$('syllabusAIConsent')?.checked){$('syllabusUploadStatus').textContent='GPT 전송 동의에 체크한 뒤 분석해 주세요.';return;}
 uploadBusy=true;const btn=$('syllabusAnalyzeBtn');btn.disabled=true;$('syllabusUploadStatus').textContent=`${file.name} · GPT 분석 중…`;
 try{const r=await CampusAI.analyzeFile(file,'syllabusAIConsent');showAnalysis(r.data);$('syllabusUploadStatus').textContent=r.record.cloudSaved?`${file.name} · 계정과 이 기기에 저장 완료`:`${file.name} · 이 기기에 저장 완료 (클라우드 동기화 확인 필요)`;CampusAI.refreshLibrary();}
 catch(e){$('syllabusUploadStatus').textContent='분석 오류: '+e.message;toast('강의계획서 분석에 실패했어요: '+e.message);}
 finally{uploadBusy=false;btn.disabled=!($('syllabusFile').files?.length&&$('syllabusAIConsent').checked);}
}
function setAssistantMode(mode){
 const chat=mode==='chat';
 $('assistantChatPanel').classList.toggle('hide',!chat);$('assistantChatPanel').hidden=!chat;
 $('assistantSyllabusPanel').classList.toggle('hide',chat);$('assistantSyllabusPanel').hidden=chat;
 $('assistantModeChat').classList.toggle('active',chat);$('assistantModeSyllabus').classList.toggle('active',!chat);
 $('assistantModeChat').setAttribute('aria-selected',String(chat));$('assistantModeSyllabus').setAttribute('aria-selected',String(!chat));
 try{localStorage.setItem('campusflow-assistant-mode',mode);}catch{}
 if(!chat)CampusAI.refreshLibrary();
}
function setupModeSwitcher(){
 $('assistantModeChat').onclick=()=>setAssistantMode('chat');$('assistantModeSyllabus').onclick=()=>setAssistantMode('syllabus');
 $('chatSampleSyllabus').onclick=()=>setAssistantMode('syllabus');$('syllabusBackToChat').onclick=()=>setAssistantMode('chat');
 let mode='chat';try{mode=localStorage.getItem('campusflow-assistant-mode')||'chat';}catch{}setAssistantMode(mode==='syllabus'?'syllabus':'chat');
}
function setupUpload(){
 const input=$('syllabusFile'),status=$('syllabusSelectedFile'),btn=$('syllabusAnalyzeBtn'),consent=$('syllabusAIConsent');if(!input||!status||!btn||!consent)return;
 const update=()=>{const f=input.files?.[0];status.textContent=f?`선택한 파일: ${f.name} · ${(f.size/1024/1024).toFixed(2)}MB`:'선택된 파일이 없습니다.';btn.disabled=!(f&&consent.checked);};
 input.onchange=update;consent.onchange=update;btn.onclick=analyzeSelectedFile;update();
}
function setupSaved(){CampusAI.refreshLibrary();$('syllabusLoadAnalysis').onclick=()=>{try{const d=CampusAI.loadAnalysis($('syllabusSavedAnalysis').value);showAnalysis(d);$('syllabusUploadStatus').textContent='저장된 강의 분석을 불러왔어요.';}catch(e){$('syllabusUploadStatus').textContent=e.message;}};}
// All ordinary assistant messages are handled locally; no model/API fallback.
let follow=null;
const answer=t=>say('assistant',t);
function choices(title,items){answer(title);chatAction('<div class="row" id="localChoices"></div>',()=>{for(const [label,fn] of items){const b=document.createElement('button');b.type='button';b.className='ghost';b.textContent=label;b.onclick=()=>{hideChatAction();fn();};$('localChoices').append(b);}});}
function openTask(type,q='',c=null){const ds=parseDate(q);if(ds==='invalid'){answer('유효한 날짜를 입력해 주세요.');return;}const title=titleFrom(q,c).replace(/(하고 싶어|하고싶어|할래|해 줘|해 주세요|^개인$)/g,'').trim();tab('tasks');taskForm(null,{type,course:c?.id||'',due:ds||iso(new Date()),title:/^(과제|시험|개인 일정|약속|등록|추가)$/.test(title)?'':title||'',...timeRange(q)});answer('등록 창을 열었어요. 내용을 확인하고 저장해 주세요.');}
function liveMatches(q){const t=norm(q);const aliases={'컴프':'컴퓨터프로그래밍','어벤':'어드벤처디자인','논비':'논리와비판적사고','선대':'선형대수','물개':'물리학개론'};const hits=courses().filter(c=>t.includes(norm(c.name))||(c.prof&&t.includes(norm(c.prof)))||Object.entries(aliases).some(([k,v])=>t.includes(k)&&norm(c.name).includes(v)));return hits;}
function selectCourse(q,fn){const hits=liveMatches(q);if(hits.length===1)return fn(hits[0]);if(!courses().length)return answer('등록된 강의가 없어요. 먼저 강의를 추가해 주세요.');follow={kind:'course',fn};choices('어느 과목인가요?',(hits.length?hits:courses()).map(c=>[c.name,()=>{follow=null;fn(c);} ]));}
function changeRequest(q,c,type){const now=new Date();now.setHours(0,0,0,0);let ds=parseDate(q);const ids=state.courses.filter(x=>norm(x.name)===norm(c.name)).map(x=>x.id);if(!ds&&/다음\s*(수업|강의)/.test(q)){for(let n=1;n<=7;n++){const d=plus(now,n);if(sessions(d).some(s=>ids.includes(s.course.id)&&!s.cancelled&&s.type==='수업')){ds=iso(d);break;}}}if(ds==='invalid'){answer('유효한 날짜를 알려 주세요.');return;}if(!ds){follow={kind:'detail',fn:r=>changeRequest(q+' '+r,c,type)};answer('몇 월 며칠인가요? 연도를 생략하면 올해로 처리해요.');return;}const weekday=q.match(/([월화수목금토일])요일/);if(weekday&&dayNames[(date(ds).getDay()+6)%7]!==weekday[1]){answer('입력한 날짜와 요일이 일치하지 않아요. 다시 요청해 주세요.');return;}const tm=timeRange(q);if(type==='보강'&&(!tm||tm.start>=tm.end)){follow={kind:'detail',fn:r=>changeRequest(q+' '+r,c,type)};answer('보강 시작·종료 시간을 알려 주세요. 예: 13:00~15:00');return;}const candidates=type==='휴강'?sessions(date(ds)).filter(s=>ids.includes(s.course.id)&&!s.cancelled&&s.type==='수업'):[];if(type==='휴강'&&!candidates.length)return answer('해당 날짜에 휴강 처리할 정규 수업이 없어요.');const affected=type==='휴강'?[...new Set(candidates.map(s=>s.course.id))]:[c.id];choices(`${c.name} · ${ds} · ${type}${tm?' '+tm.start+'~'+tm.end:''}을 반영할까요?`,[['확인하고 등록',()=>{if(type==='보강'&&busy(ds,tm.start,tm.end))return answer('기존 일정과 겹쳐 등록하지 않았어요.');if(type==='휴강'&&!sessions(date(ds)).some(s=>affected.includes(s.course.id)&&!s.cancelled&&s.type==='수업'))return answer('이미 휴강되었거나 수업이 변경되었어요.');for(const id of affected){if(state.changes.some(x=>x.course===id&&x.date===ds&&x.type===type&&(type==='휴강'||x.start===tm.start&&x.end===tm.end)))continue;state.changes.push({id:uid(),course:id,date:ds,type,...(type==='보강'?tm:{}),source:'CampusFlow 도우미'});}save();answer('시간표에 반영했어요.');}],['취소',()=>answer('취소했어요.')]]);}
function taskChange(q,kind){const hits=liveMatches(q);const all=state.tasks.filter(t=>kind==='done'?!t.done:true);let rows=all.filter(t=>norm(q).includes(norm(t.title))||(hits.length&&hits.some(c=>norm(course(t.course)?.name)===norm(c.name))));if(!rows.length)rows=all.filter(t=>/과제/.test(q)?t.type==='과제':/시험/.test(q)?t.type==='시험':true);if(!rows.length)return answer('해당 일정이 없어요.');choices('어떤 일정을 처리할까요?',rows.slice(0,30).map(t=>[t.title+' · '+t.due,()=>{if(kind==='edit'){tab('tasks');taskForm(t);return;}choices(t.title+(kind==='done'?'을 완료할까요?':'을 삭제할까요?'),[['확인',()=>{const current=state.tasks.find(x=>x.id===t.id);if(!current)return answer('이미 변경된 일정이에요.');if(kind==='done'){current.done=true;current.completedAt=Date.now();state.lastCompletedAt=Date.now();}else{state.tasks=state.tasks.filter(x=>x.id!==t.id);state.plans=state.plans.filter(x=>x.task!==t.id);}save();answer(kind==='done'?'완료 처리했어요.':'삭제했어요.');}],['취소',()=>answer('취소했어요.')]]);} ]));}
function scheduleList(q){const now=new Date();now.setHours(0,0,0,0);let start=now,end=now;const ds=parseDate(q);if(ds==='invalid')return answer('유효한 날짜를 입력해 주세요.');if(/다음\s*주/.test(q)){start=plus(monday(now),7);end=plus(start,6);}else if(/이번\s*주/.test(q)){start=monday(now);end=plus(start,6);}else if(/이번\s*달|이번\s*월|다음\s*달/.test(q)){const offset=/다음/.test(q)?1:0;start=new Date(now.getFullYear(),now.getMonth()+offset,1);end=new Date(now.getFullYear(),now.getMonth()+offset+1,0);}else if(ds){start=date(ds);end=start;}const out=[];for(let d=start;d<=end;d=plus(d,1)){const day=iso(d);let entries=[...sessions(d).map(s=>({title:s.course.name,time:s.start+'~'+s.end,kind:s.cancelled?'휴강':s.type})),...state.tasks.filter(t=>t.due===day&&!t.done).map(t=>({title:t.title,time:t.start&&t.end?t.start+'~'+t.end:'',kind:t.type})),...state.plans.filter(p=>p.date===day).map(p=>({title:p.title,time:p.start+'~'+p.end,kind:'공부'}))];if(/휴강/.test(q))entries=entries.filter(e=>e.kind==='휴강');else if(/수업|강의/.test(q)&&!/일정/.test(q))entries=entries.filter(e=>['수업','보강','휴강'].includes(e.kind));if(entries.length)out.push(day+'\n'+entries.map(e=>`• ${e.time} ${e.title} (${e.kind})`).join('\n'));}answer(`${iso(start)}${+start!==+end?' ~ '+iso(end):''}\n`+(out.join('\n\n')||'등록된 일정이 없어요.'));}
function unifiedSend(raw){const q=String(raw||'').trim();if(!q)return;say('user',q);$('chatInput').value='';hideChatAction();if(/^(취소|그만|아니요)$/.test(q)){follow=null;pendingSchedule=null;return answer('취소했어요.');}if(follow){const f=follow;follow=null;if(f.kind==='course'){const hits=liveMatches(q);if(hits.length===1)return f.fn(hits[0]);return selectCourse(q,f.fn);}return f.fn(q);}
 const add=/(등록|추가|넣어|잡아|만들|생겼|있대)/.test(q);const lookup=/(알려|보여|조회|뭐|무슨|있어|언제|어디|몇|확인)/.test(q);const c=liveMatches(q)[0];
 if(/강의계획서|PDF/i.test(q)&&!/교재|이메일|교수님.*알려/.test(q)){tab('llm');setAssistantMode('syllabus');return answer('AI 강의계획서 분석 탭을 열었어요.');}
 if(/휴강|보강/.test(q)){if(lookup&&!add&&!/휴강이래|보강이래|휴강한대|보강한대/.test(q))return scheduleList(q);return selectCourse(q,x=>changeRequest(q,x,/휴강/.test(q)?'휴강':'보강'));}
 if(/(과제|시험|일정|끝냈|다 했|완료)/.test(q)&&/완료했|끝냈|다 했|완료 처리|완료해/.test(q))return taskChange(q,'done');
 if(/삭제|지워|없애/.test(q)&&/과제|시험|일정/.test(q))return taskChange(q,'delete');
 if(/수정|변경|미뤄|연기|바꿔/.test(q)&&/과제|시험|일정|마감/.test(q))return taskChange(q,'edit');
 if(/공부 계획|학습 계획|플래너|공부계획/.test(q)&&!/학습 스타일|설정/.test(q)){tab('ai');return answer('AI 학습 플래너를 열었어요. 시험 또는 개인 공부를 선택해 주세요.');}
 if(/학습 스타일|학습 성향|맞춤|휴식 시간|선호 시간|공부량|알림.*설정|설정.*알림/.test(q)){tab('settings');return answer('설정·자료를 열었어요.');}
 if(/순공|공부한 시간|공부 시간 측정|타이머/.test(q)){if(lookup){const seconds=(state.focusRecords||[]).filter(r=>r.date===iso(new Date())).reduce((a,r)=>a+Number(r.seconds||0),0);return answer('오늘 기록된 순공 시간: '+duration(seconds));}tab('focus');return answer('순공 시간 화면을 열었어요.');}
 if(add&&/과제|레포트|리포트|보고서|시험|고사|개인 일정|약속/.test(q))return openTask(/시험|고사/.test(q)?'시험':/과제|레포트|리포트|보고서/.test(q)?'과제':'개인 일정',q,c);
 if(add&&/정규 강의|강의|수업/.test(q)&&!parseDate(q)){tab('home');courseForm();return answer('강의 등록 창을 열었어요.');}
 if(add&&/시간표|일정|수업|등록|추가/.test(q)){if(parseDate(q)&&!/시간표|수업/.test(q))return openTask('개인 일정',q,c);return choices('어떤 일정을 등록할까요?',[['정규 강의',()=>{tab('home');courseForm();}],['개인 일정',()=>openTask('개인 일정',q,c)],['과제',()=>openTask('과제',q,c)],['시험',()=>openTask('시험',q,c)],['강의계획서 분석',()=>{tab('llm');setAssistantMode('syllabus');}]]);}
 if(/과제|시험|고사|마감/.test(q)&&lookup){let list=state.tasks.filter(t=>/시험|고사/.test(q)?t.type==='시험':/과제/.test(q)?t.type==='과제':t.type!=='개인 일정');if(c)list=list.filter(t=>norm(course(t.course)?.name)===norm(c.name));if(/지났|초과|지난/.test(q))list=list.filter(t=>!t.done&&t.due<iso(new Date()));else if(/완료한|끝낸/.test(q))list=list.filter(t=>t.done);else list=list.filter(t=>!t.done);return answer(list.sort((a,b)=>a.due.localeCompare(b.due)).map(t=>`• ${t.title} · ${t.due}${t.done?' (완료)':''}`).join('\n')||'해당 일정이 없어요.');}
 if(/오늘|내일|모레|이번\s*주|다음\s*주|이번\s*달|다음\s*달/.test(q)&&/일정|수업|강의|할 일|시간표/.test(q)||parseDate(q)&&lookup&&/일정|수업/.test(q))return scheduleList(q);
 if(/시간표/.test(q)&&!c){tab('home');return answer('시간표를 열었어요.');}
 const field=window.CampusLookup?.fieldOf(q);if(field){const rows=window.CampusLookup.allCourses();let selected=rows.filter(r=>norm(q).includes(norm(r.name))||liveMatches(q).some(x=>norm(x.name)===norm(r.name))||(r.course.prof&&norm(q).includes(norm(r.course.prof))));if(/전체|모든|각 과목/.test(q))selected=rows;if(!selected.length&&rows.length===1)selected=rows;if(selected.length)return answer(selected.map(r=>window.CampusLookup.directAnswer(q,r,field)).join('\n\n'));if(rows.length)return choices('어느 강의의 정보인가요?',rows.map(r=>[r.name,()=>answer(window.CampusLookup.directAnswer(q,r,field))]));return answer('저장된 강의 정보가 없어요.');}
 if(/안녕|반가워|고마워|감사/.test(q))return answer('안녕하세요! 강의와 일정을 관리해 드릴게요.');
 return choices('지원하는 기능을 선택하거나 날짜와 과목을 포함해 다시 말해 주세요.',[['강의 등록',()=>{tab('home');courseForm();}],['오늘 일정',()=>scheduleList('오늘 일정')],['과제·시험',()=>tab('tasks')],['학습 플래너',()=>tab('ai')],['강의계획서 분석',()=>setAssistantMode('syllabus')]]);
}
chatSend=unifiedSend;
$('#chatForm').onsubmit=e=>{e.preventDefault();unifiedSend($('#chatInput').value);};$('#chatInput').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();unifiedSend(e.target.value);}};
$('chatSampleSchedule').onclick=()=>unifiedSend('오늘 일정 알려줘');$('chatSampleNotice').onclick=()=>unifiedSend((courses()[0]?.name||'선형대수')+' 다음 수업 휴강이래');
setupModeSwitcher();setupUpload();setupSaved();
const oldClear=$('clearChat').onclick;$('clearChat').onclick=()=>{oldClear();follow=null;pendingSchedule=null;};
window.addEventListener('campusflow:authenticated',()=>{follow=null;pendingSchedule=null;hideChatAction();$('syllabusResult').innerHTML='';$('syllabusResult').classList.add('hide');$('syllabusFile').value='';$('syllabusAIConsent').checked=false;setupModeSwitcher();setupUpload();setupSaved();});
})();
