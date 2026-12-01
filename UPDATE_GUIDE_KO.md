# CampusFlow 추가 개선판 적용 안내

## 이번 수정
- 강의계획서 분석 저장 결과를 핵심 정보만 보관: 강의명, 이수구분, 교수명, 이메일, 강의실, 학점, 요일별 수업시간, 사용 교재·참고 문헌
- 과제·시험·주차별 내용·긴 근거 목록은 분석 결과에 저장하지 않음. 과제·시험은 사용자가 직접 등록
- 교재/참고 문헌은 저자, 제목, 출판사, 연도, PDF 페이지(확인 가능한 경우)만 저장·표시
- 학습 플래너 설정을 숫자 입력/시간 입력으로 변경
  - 1회 공부: 15~240분, 5분 단위
  - 휴식: 0~180분, 5분 단위
  - 하루 최대: 1~12시간, 0.5시간 단위
  - 선호 시간대: 직접 시작/종료 시각 지정, 자정을 넘는 시간대 지원, 시간대 제한 없음 선택
- 학습 설정은 브라우저와 Firestore `users/{uid}/preferences/learningProfile`에 저장·불러오기
- 저장된 강의계획서 분석 기록도 핵심 정보만 Firestore `users/{uid}/preferences/syllabusLibrary`에 동기화
- 로그인 화면에 '로그인 상태 유지' 선택 추가. 선택 시 Firebase refresh token을 브라우저 localStorage에 저장해 다음 방문에 자동 로그인
- 이메일/비밀번호 입력란에서 Enter를 누르면 현재 로그인/회원가입/재설정 동작 실행

## 적용할 폴더
저장소 루트에서 아래 두 위치를 덮어씁니다.
1. `www/`
2. `CampusFlow_Server_Deploy_v1_8_beta/server/`

`.git` 폴더, 서버 `.env`, Render 환경 변수는 덮어쓰거나 삭제하지 마세요.

## GitHub 업로드
저장소 루트에서:
```powershell
git add www CampusFlow_Server_Deploy_v1_8_beta/server
git commit -m "Refine syllabus summary and study preferences"
git push origin main
```

## Render 배포
- Static Site Root Directory: `www`
- Web Service Root Directory: `CampusFlow_Server_Deploy_v1_8_beta/server`
- 두 서비스 모두 최신 커밋으로 배포합니다.
- 이번 수정으로 새 npm 패키지나 새 서버 환경 변수는 추가되지 않았습니다.

## Firebase
기존 Firestore 규칙에 다음 경로가 허용되어 있어야 합니다.
`users/{userId}/preferences/{documentId}`
로그인 사용자 본인 UID와 일치하고 이메일 인증된 사용자만 읽고 쓸 수 있어야 합니다.

## 자동 로그인 주의
'로그인 상태 유지'를 선택하면 refresh token이 해당 브라우저의 localStorage에 저장됩니다. 개인 기기에서만 선택하고, 공용 PC에서는 선택하지 마세요. 공용 PC에서 사용했다면 로그아웃하고 브라우저를 닫으세요.

## 검사
- 수정된 JavaScript 파일 `node --check` 통과
- 서버 테스트 `npm test`: 36개 통과
- 실제 Firebase 프로젝트와 Render 운영 도메인에서의 브라우저 통합 테스트는 배포 후 확인해야 합니다.


## AI 도우미 화면 전환 개선
- AI 도우미 화면을 `CampusFlow 도우미`와 `AI 강의계획서` 두 탭으로 분리했습니다.
- 상단 전환 탭으로 모드를 바꾸며, 마지막 선택 모드는 브라우저에 기억합니다.
- 일반 도우미 화면에서는 PDF 업로드 UI를 제거하고 일정·공지 대화에 집중합니다.
- 강의계획서 탭에서만 PDF/TXT 첨부, GPT 동의, 분석 실행, 저장 기록 불러오기, 시간표 등록을 제공합니다.
- 이번 변경은 화면과 동작 분리이며 PDF 텍스트 추출 엔진 자체를 변경한 것은 아닙니다. 스캔 PDF나 글꼴 인코딩 문제가 계속되면 서버의 PDF 분석 방식을 별도로 개선해야 합니다.
