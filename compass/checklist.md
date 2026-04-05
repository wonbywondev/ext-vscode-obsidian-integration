# Checklist

## Phase 1 — Vault 감지 & 설정 이식

### 1-1. 프로젝트 scaffold
- [ ] `yo code`로 TypeScript extension 초기화
- [ ] `package.json` 기본 설정 (name, displayName, activationEvents)
- [ ] `contributes.viewsContainers.secondarySideBar` 선언
- [ ] `contributes.views.obsidian-bridge` 선언 (backlinks, tags, graph)
- [ ] `contributes.configuration` 설정 항목 선언

### 1-2. Vault 감지
- [ ] `detectVault()`: workspace 루트에 `.obsidian/` 존재 여부 확인
- [ ] `setContext('obsidianBridge.vaultOpen', true)` 호출
- [ ] status bar item: "✓ vault connected · N plugins mapped" 표시
- [ ] `vault/reader.ts`: `.obsidian/` 전체 파싱 (app, appearance, hotkeys, community-plugins, plugins/*/data.json)
- [ ] `vault/watcher.ts`: config 파일 변경 감지 → 자동 재적용

### 1-3. 설정 이식
- [ ] `apply/settings.ts`: `appearance.json` → `editor.fontFamily` 적용
- [ ] `apply/settings.ts`: `app.json` → `files.defaultLanguage`, 첨부파일 경로 등
- [ ] `apply/hotkeys.ts`: `hotkeys.json` → VSCode keybinding 형식 변환
- [ ] 단축키 이식 전 확인 다이얼로그 표시

### 1-4. 플러그인 매핑
- [ ] `apply/plugins.ts`: PLUGIN_MAP 테이블 구현
- [ ] excalidraw → `pomdtr.excalidraw-editor` 설치 권장 알림
- [ ] obsidian-git → Git 내장 설정 자동 매핑
- [ ] 매핑 결과 status bar에 카운트 표시

---

## Phase 2 — Live Preview

### 2-1. Decoration 기본
- [ ] `editor/live-preview.ts` 파일 생성
- [ ] `onDidChangeTextEditorSelection` 이벤트 구독
- [ ] `hiddenDeco` (opacity: 0) decoration type 생성
- [ ] `boldDeco`, `italicDeco`, `codeDeco` decoration type 생성
- [ ] `h1Deco`, `h2Deco`, `h3Deco` decoration type 생성

### 2-2. 문법별 구현
- [ ] `**bold**` — 기호 숨기기 + bold 스타일
- [ ] `*italic*` — 기호 숨기기 + italic 스타일
- [ ] `# H1`, `## H2`, `### H3` — `#` 숨기기 + 폰트 크기
- [ ] `` `code` `` — 백틱 숨기기 + 코드 배경
- [ ] `~~strikethrough~~` — 기호 숨기기 + line-through
- [ ] `- [ ]` / `- [x]` — 체크박스 아이콘으로 대체 (decoration)
- [ ] `[[wikilink]]` — 링크 스타일 적용
- [ ] `> blockquote` — 들여쓰기 + border 스타일
- [ ] `---` 수평선 — 숨기기 + border decoration

### 2-3. Wikilink
- [ ] `editor/wikilink.ts`: vault 파일 인덱스 빌드 (파일명 → 경로 맵)
- [ ] `HoverProvider`: [[link]] hover → backlinks + 첫 줄 미리보기 팝업
- [ ] `DefinitionProvider`: Cmd+클릭 → 해당 파일 열기
- [ ] `CompletionProvider`: `[[` 입력 시 vault 파일 목록 자동완성
- [ ] 존재하지 않는 링크 → 미생성 파일 표시 (다른 색상)

---

## Phase 3 — Secondary Sidebar 패널

### 3-1. Backlinks
- [ ] `panels/backlinks.ts`: `BacklinksProvider` 클래스 구현
- [ ] 활성 파일 기준 wikilink 역참조 검색 (`[[현재파일명]]` grep)
- [ ] `vscode.window.onDidChangeActiveTextEditor` → 패널 자동 갱신
- [ ] TreeItem: 파일명 + 참조 문맥(excerpt) 표시
- [ ] 클릭 시 해당 줄로 이동

### 3-2. Tags
- [ ] `panels/tags.ts`: `TagsProvider` 클래스 구현
- [ ] vault 전체 파일에서 `#tag` 수집 + 카운트
- [ ] 계층형 태그 지원 (`#project/active`)
- [ ] 태그 클릭 → 해당 태그 포함 파일 목록 표시

### 3-3. Local Graph
- [ ] `panels/graph.ts`: WebviewPanel 생성
- [ ] D3.js force simulation 번들링
- [ ] 현재 파일 기준 1-depth 연결 노드 시각화
- [ ] 노드 클릭 → 해당 파일 열기
- [ ] 활성 파일 변경 시 그래프 자동 갱신

---

## Phase 4 — 내장 엔진

### 4-1. Dataview 기본
- [ ] `engines/dataview.ts`: 코드블록 언어 `dataview` 감지
- [ ] `TABLE` 쿼리 파싱 + 렌더링
- [ ] `LIST` 쿼리 파싱 + 렌더링
- [ ] `TASK` 쿼리 파싱 + 렌더링
- [ ] `FROM #tag`, `FROM "folder"` 소스 지원
- [ ] `WHERE`, `SORT`, `LIMIT` 기본 연산자 지원
- [ ] CodeLens로 "Dataview 결과 보기" 버튼 표시

### 4-2. Tasks
- [ ] `engines/tasks.ts`: Tasks 플러그인 문법 파서
- [ ] due date (`📅 YYYY-MM-DD`) 파싱
- [ ] priority 이모지 (`⏫ 🔼 🔽`) 파싱
- [ ] recurrence (`🔁 every day`) 파싱
- [ ] Tasks 패널: 마감 임박 / 오늘 태스크 집계

---

## 마무리

- [ ] `.vscodeignore` 설정
- [ ] `README.md` 작성 (스크린샷 포함)
- [ ] `CHANGELOG.md` 작성
- [ ] `vsce package`로 `.vsix` 빌드 테스트
- [ ] VSCode Marketplace 게시 준비

---

## 언젠가 (optional)

- [ ] Plan B 전환 설정 구현 (`obsidianBridge.panelLocation: primarySidebar`)
- [ ] Obsidian 테마 CSS → VSCode 컬러 테마 자동 변환
- [ ] Full Graph View (vault 전체 노드)
- [ ] Canvas (`.canvas`) 파일 지원
- [ ] Mobile vault sync 감지
