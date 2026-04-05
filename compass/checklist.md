# Checklist

## Phase 1 — Vault 감지 & 설정 이식

### 1-1. 프로젝트 scaffold ✅
- [x] `package.json` 기본 설정 (name, displayName, activationEvents)
- [x] `contributes.viewsContainers` — activitybar 기반 (secondarySideBar 미인식 이슈로 변경)
- [x] `contributes.views.obsidian-bridge` 선언 (backlinks, tags, graph)
- [x] `contributes.configuration` 설정 항목 선언
- [x] `.vscode/launch.json` — vault 경로 직접 지정, F5로 바로 테스트
- [x] `.vscode/tasks.json` — compile task 연결

### 1-2. Vault 감지 ✅
- [x] `detectVault()`: workspace 루트에 `.obsidian/` 존재 여부 확인
- [x] `setContext('obsidianBridge.vaultOpen', true)` 호출
- [x] status bar item 표시
- [x] `vault/reader.ts`: `.obsidian/` 전체 파싱
- [x] `vault/watcher.ts`: config 파일 변경 감지

### 1-3. 설정 이식 ✅ (부분)
- [x] `apply/settings.ts`: `appearance.json` → `editor.fontFamily` 적용
- [ ] `apply/settings.ts`: 첨부파일 경로 — 미등록 설정키 쓰기 에러로 제거, 추후 재구현
- [x] `apply/hotkeys.ts`: `hotkeys.json` → VSCode keybinding 형식 변환 (importHotkeys 기본값 false)

### 1-4. 플러그인 매핑 ✅
- [x] `apply/plugins.ts`: PLUGIN_MAP 테이블 구현
- [x] excalidraw → `pomdtr.excalidraw-editor` 설치 권장 알림 (작동 확인)
- [x] 매핑 결과 status bar에 카운트 표시

---

## Phase 2 — Live Preview

### 2-1. Decoration 구현 ✅ (코드 완료, 테스트 필요)
- [x] `editor/live-preview.ts` 파일 생성
- [x] `onDidChangeTextEditorSelection` 이벤트 구독
- [x] `hiddenDeco` (opacity: 0) decoration type 생성
- [x] `boldDeco`, `italicDeco`, `codeDeco` decoration type 생성
- [x] `h1Deco`, `h2Deco`, `h3Deco` decoration type 생성

### 2-2. 문법별 구현 ✅ (코드 완료, 테스트 필요)
- [x] `**bold**` — 기호 숨기기 + bold 스타일
- [x] `*italic*` — 기호 숨기기 + italic 스타일
- [x] `# H1`, `## H2`, `### H3` — `#` 숨기기 + bold
- [x] `` `code` `` — 백틱 숨기기 + 코드 배경
- [x] `~~strikethrough~~` — 기호 숨기기 + line-through
- [x] `- [ ]` / `- [x]` — 체크박스 스타일
- [x] `[[wikilink]]` — 링크 스타일 적용

### 2-3. Wikilink ✅ (코드 완료, 테스트 필요)
- [x] vault 파일 인덱스 빌드
- [x] `HoverProvider`: [[link]] hover → 파일 미리보기 팝업
- [x] `DefinitionProvider`: Cmd+클릭 → 해당 파일 열기
- [x] `CompletionProvider`: `[[` 입력 시 vault 파일 자동완성

---

## Phase 3 — 패널

### 3-1. Backlinks ✅ (코드 완료, 테스트 필요)
- [x] `BacklinksProvider` TreeDataProvider 구현
- [x] 활성 파일 기준 wikilink 역참조 검색
- [x] `onDidChangeActiveTextEditor` → 패널 자동 갱신
- [ ] "no data provider registered" 버그 수정 필요 — initVault 초기화 순서 문제

### 3-2. Tags ✅ (코드 완료, 테스트 필요)
- [x] `TagsProvider` TreeDataProvider 구현
- [x] vault 전체 태그 인덱스 빌드
- [ ] 테스트 필요

### 3-3. Local Graph
- [ ] WebviewPanel 미구현

---

## 알려진 버그 (수정 예정)

- [ ] **[중요]** `initVault` 초기화 순서 문제: `applyPluginMappings`의 알림 다이얼로그가 TreeDataProvider/LivePreview 등록을 블로킹함 → Provider를 먼저 등록하고 다이얼로그는 비동기로 처리하도록 수정 필요
- [ ] `secondarySideBar` viewContainer 미인식 — activitybar로 우회 중, 우클릭으로 secondary sidebar 이동 가능
- [ ] status bar "로딩 중..." 상태로 멈추는 경우 있음 (위 버그와 동일 원인)

---

## Phase 4 — 내장 엔진 (미시작)

### 4-1. Dataview
- [ ] 코드블록 `dataview` 감지
- [ ] TABLE / LIST / TASK 쿼리 파싱 + 렌더링

### 4-2. Tasks
- [ ] Tasks 플러그인 문법 파서
- [ ] due date, priority, recurrence 파싱

---

## 마무리 (미시작)

- [ ] `vsce package`로 `.vsix` 빌드 테스트
- [ ] VSCode Marketplace 게시 준비
- [ ] `README.md` 스크린샷 추가
