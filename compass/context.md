# Context

## 프로젝트 개요

Obsidian vault 폴더를 VSCode로 열었을 때 Obsidian과 동일한 경험을 제공하는 VSCode extension.
"VSCode 안에서 Obsidian을 열고 있는 듯한 느낌"이 핵심 목표.

## 배경

- Obsidian은 비공개 소스(closed source). 공식 소스코드 없음.
- 에디터 엔진: **CodeMirror 6 (CM6)**
- Live Preview 원리: CM6의 `Decoration.replace()` + `ViewPlugin`으로 커서 위치 감지 → raw markdown ↔ rendered 전환
- Obsidian 설정은 vault 내 `.obsidian/` 폴더에 JSON으로 저장됨

## 사용자 vault 정보

- 경로: `~/Library/Mobile Documents/iCloud~md~obsidian/Documents/ObsidianVault`
- 활성 플러그인 (21개):
  - obsidian-git, obsidian-excalidraw-plugin, dataview, obsidian-tasks-plugin
  - templater-obsidian, obsidian-outliner, editing-toolbar, cmdr
  - settings-search, recent-files-obsidian, remember-cursor-position
  - file-cleaner-redux, slash-commander, pinned-notes, obsidian42-brat
  - social-archiver, pdf-plus, obsidian-markmind, obsidian-plugin-update-tracker
  - terminal, obsidian-advanced-uri
- 폰트: ComicShannsMono Nerd Font
- 테마: obsidian (기본 다크)

## 현재 상태 (2026-04-05)

- Phase 1~3 완료, 실제 vault 테스트 통과
- Extension 활성화, status bar "vault connected · 5 plugins mapped" 표시
- Backlinks / Tags 패널 작동 확인
- Live Preview (heading, bold, italic, inline code 등) 작동 확인
- 잔여: Local Graph WebviewPanel, Dataview/Tasks 엔진, wikilink hover 테스트

## 핵심 설계 결정

### 렌더링 전략: Hybrid (속도 최우선)

| Layer | 방식 | 담당 |
|---|---|---|
| Layer 1 | TextEditorDecoration (native) | 인라인 bold/italic/code/heading/checkbox |
| Layer 2 | WebView Panel | Graph view, Backlinks 패널 |
| Layer 3 | CustomTextEditorProvider + CM6 | 완전한 Live Preview (opt-in) |

기본값은 Layer 1. 빠르고 Monaco 에디터를 그대로 사용.

### 패널 위치: Plan A → activitybar로 우회

- `secondarySideBar` contribution point가 실제 테스트에서 미인식 (VSCode 1.114.0)
- **현재**: `activitybar`에 등록 → 사용자가 우클릭으로 Secondary Sidebar 이동 가능
- Plan B (Primary Sidebar 섹션) 전환 설정은 추후 구현

### 플러그인 전략

Obsidian 플러그인 main.js를 VSCode에서 직접 실행하지 않음.
대신 `community-plugins.json`을 읽어 3가지 방식으로 처리:

1. **VSCode 동등 확장 자동 설치**: excalidraw → `pomdtr.excalidraw-editor`
2. **내장 엔진 구현**: dataview, tasks (핵심 기능만)
3. **설정값 보존**: 각 플러그인의 `data.json`을 읽어 동등한 설정에 매핑

### 단축키/설정 자동 이식

- `hotkeys.json` → VSCode `keybindings.json` 자동 변환
- `app.json` (폰트, 첨부파일 경로 등) → workspace settings 반영
- `appearance.json` (테마) → VSCode 테마 추천

## 기술 스택

- VSCode Extension API (TypeScript)
- Tree View API (`vscode.window.createTreeView`)
- TextEditorDecoration API
- WebView API (graph, complex panels)
- Node.js fs (vault config 파일 읽기)

## 참고 레포

- `obsidian-releases` repo: `~/dev/100_watchlist/obsidian-releases`
  - `community-plugins.json`: 플러그인 목록 (2,749개)
  - `community-plugin-stats.json`: 다운로드 통계
- Obsidian API 타입 정의: `obsidianmd/obsidian-api` (GitHub)
