# Checklist

## Phase 1 — Vault 감지 & 설정 이식 ✅

### 1-1. 프로젝트 scaffold ✅
- [x] `package.json` 기본 설정 (name, displayName, activationEvents)
- [x] `contributes.viewsContainers` — activitybar 기반
- [x] `contributes.views.obsidian-bridge` 선언 (backlinks, tags, graph)
- [x] `contributes.configuration` 설정 항목 선언
- [x] `.vscode/launch.json` — vault 경로 직접 지정, F5로 바로 테스트
- [x] `.vscode/tasks.json` — compile task 연결

### 1-2. Vault 감지 ✅
- [x] `detectVault()`: workspace 루트에 `.obsidian/` 존재 여부 확인
- [x] `setContext('obsidianBridge.vaultOpen', true)` 호출
- [x] status bar: "vault connected · N plugins mapped" 표시 확인
- [x] `vault/reader.ts`: `.obsidian/` 전체 파싱
- [x] `vault/watcher.ts`: config 파일 변경 감지

### 1-3. 설정 이식 ✅ (부분)
- [x] `apply/settings.ts`: `appearance.json` → `editor.fontFamily` 적용
- [ ] 첨부파일 경로 — 미등록 설정키 이슈로 제거, 추후 재구현
- [x] `apply/hotkeys.ts`: `hotkeys.json` → VSCode keybinding 변환 구현 (기본값 off)

### 1-4. 플러그인 매핑 ✅
- [x] `apply/plugins.ts`: PLUGIN_MAP 구현
- [x] excalidraw → `pomdtr.excalidraw-editor` 설치 알림 (작동 확인, 5 plugins mapped)
- [x] 매핑 결과 status bar 표시

---

## Phase 2 — Live Preview ✅

### 2-1. Decoration 구현 ✅
- [x] `editor/live-preview.ts`
- [x] `onDidChangeTextEditorSelection` 이벤트 구독
- [x] `hiddenDeco` (opacity: 0) — `**`, `#`, `` ` `` 기호 숨김
- [x] `boldDeco`, `italicDeco`, `codeDeco`, `strikethrough` 스타일
- [x] `h1Deco`, `h2Deco`, `h3Deco` — heading 스타일
- [x] 중복 등록 guard (`_registered` flag)
- [x] `visibleTextEditors` 전체 즉시 적용 (열려있던 파일도 decoration)

### 2-2. 문법별 작동 확인 ✅
- [x] `**bold**` — 기호 숨김 + bold
- [x] `*italic*` — 기호 숨김 + italic
- [x] `# H1`, `## H2`, `### H3` — `#` 숨김 + heading 스타일
- [x] `` `code` `` — 백틱 숨김 + 코드 배경
- [x] `~~strikethrough~~` — 기호 숨김 + line-through
- [x] `- [ ]` / `- [x]` — 체크박스 스타일
- [x] `[[wikilink]]` — 링크 스타일

### 2-3. Wikilink ✅
- [x] vault 파일 인덱스 빌드
- [x] `HoverProvider` 구현
- [x] `DefinitionProvider` (Cmd+클릭)
- [x] `CompletionProvider` (`[[` 자동완성)
- [x] 중복 등록 guard

---

## Phase 3 — 패널 ✅

### 3-1. Backlinks ✅
- [x] `BacklinksProvider` TreeDataProvider
- [x] 활성 파일 기준 역참조 검색
- [x] `onDidChangeActiveTextEditor` 자동 갱신
- [x] 싱글턴 패턴 (중복 등록 방지)
- [x] **작동 확인**

### 3-2. Tags ✅
- [x] `TagsProvider` TreeDataProvider
- [x] vault 전체 태그 인덱스 빌드
- [x] 싱글턴 패턴
- [x] **작동 확인**

### 3-3. Local Graph
- [ ] WebviewPanel 미구현

---

## 알려진 이슈 / 개선 필요

- [ ] `**bold**` 기호 숨김 시 공간이 남는 문제 (`opacity:0` + `letterSpacing:-1em` 한계)
- [ ] `[[wikilink]]` hover/Cmd+클릭 실제 테스트 필요
- [ ] `secondarySideBar` viewContainer 미인식 — activitybar 우회 중
- [ ] 첨부파일 경로 설정 미등록 이슈

---

## Phase 4 — 내장 엔진 (미시작)

### 4-1. Dataview
- [ ] 코드블록 `dataview` 감지
- [ ] TABLE / LIST / TASK 쿼리 파싱 + 렌더링

### 4-2. Tasks
- [ ] Tasks 플러그인 문법 파서
- [ ] due date, priority, recurrence 파싱

---

## 마무리

- [ ] `vsce package`로 `.vsix` 빌드 테스트
- [ ] VSCode Marketplace 게시 준비
- [ ] `README.md` 스크린샷 추가
- [ ] Local Graph WebviewPanel 구현
