# Implementation Plan

## 프로젝트명

`obsidian-bridge` (VSCode Extension ID: `obsidian-bridge`)

## 폴더 구조

```
ext-vscode-obsidian/
├── compass/                  ← 이 문서들
├── src/
│   ├── extension.ts          ← 진입점: vault 감지, 전체 활성화
│   ├── vault/
│   │   ├── reader.ts         ← .obsidian/ 파싱
│   │   ├── watcher.ts        ← config 변경 감지 (fs.watch)
│   │   └── types.ts          ← ObsidianConfig 인터페이스
│   ├── apply/
│   │   ├── settings.ts       ← 폰트, 첨부파일 경로 → workspace settings
│   │   ├── hotkeys.ts        ← hotkeys.json → keybindings 변환
│   │   └── plugins.ts        ← 플러그인 매핑 + VSCode 확장 설치 권장
│   ├── editor/
│   │   ├── live-preview.ts   ← TextEditorDecoration 기반 Live Preview
│   │   └── wikilink.ts       ← [[link]] hover / navigate / autocomplete
│   ├── panels/
│   │   ├── backlinks.ts      ← TreeDataProvider: Backlinks
│   │   ├── tags.ts           ← TreeDataProvider: Tags
│   │   └── graph.ts          ← WebviewPanel: Local Graph (D3)
│   └── engines/
│       ├── dataview.ts       ← Dataview 쿼리 엔진 (기본 구현)
│       └── tasks.ts          ← Tasks 플러그인 호환 파서
├── package.json
├── tsconfig.json
└── README.md
```

---

## Phase 1 — Vault 감지 & 설정 이식

**목표**: vault 폴더를 열면 extension이 활성화되고 기본 설정이 적용됨

### 1-1. Vault 감지

```typescript
// extension.ts
export async function activate(context: vscode.ExtensionContext) {
  const vaultPath = await detectVault()   // .obsidian/ 폴더 존재 여부 확인
  if (!vaultPath) return

  await vscode.commands.executeCommand('setContext', 'obsidianBridge.vaultOpen', true)
  // 이후 단계 초기화...
}
```

- workspace 루트에 `.obsidian/` 폴더 존재 시 자동 활성화
- `obsidianBridge.vaultOpen` context 변수 → package.json `when` 절에서 사용

### 1-2. 설정 이식

- `app.json` → `editor.fontFamily`, `files.defaultLanguage` 등
- `appearance.json` → 폰트 적용, 테마 추천 알림
- `hotkeys.json` → `keybindings.json` 자동 변환 (확인 후 적용)

### 1-3. 플러그인 매핑

```typescript
const PLUGIN_MAP = {
  'obsidian-excalidraw-plugin': { vscodeExt: 'pomdtr.excalidraw-editor' },
  'obsidian-git':               { builtin: 'git', mapSettings: mapGitSettings },
  'dataview':                   { impl: 'built-in' },
  'obsidian-tasks-plugin':      { impl: 'built-in' },
  'templater-obsidian':         { notify: 'VSCode Snippets로 부분 대체 가능' },
}
```

활성화된 플러그인 목록 읽어서:
- 동등 확장이 있으면 설치 권장 알림
- 자체 구현 항목은 내장 엔진 활성화

---

## Phase 2 — Live Preview (에디터 핵심 경험)

**목표**: 커서가 벗어난 줄은 자동으로 렌더링되어 보임

### 구현 방식: TextEditorDecoration (Layer 1)

커서 위치(`selection.active`)를 감지해 해당 줄 밖의 markdown 문법 기호를 숨기거나 스타일링.

```typescript
// live-preview.ts

// 숨길 장식 (** 기호 등)
const hiddenDeco = vscode.window.createTextEditorDecorationType({
  opacity: '0',
  letterSpacing: '-1em',
})

// 스타일 장식
const boldDeco    = vscode.window.createTextEditorDecorationType({ fontWeight: 'bold' })
const italicDeco  = vscode.window.createTextEditorDecorationType({ fontStyle: 'italic' })
const h1Deco      = vscode.window.createTextEditorDecorationType({ fontSize: '1.5em', fontWeight: 'bold' })
const h2Deco      = vscode.window.createTextEditorDecorationType({ fontSize: '1.2em', fontWeight: 'bold' })
const codeDeco    = vscode.window.createTextEditorDecorationType({
  fontFamily: 'monospace',
  backgroundColor: new vscode.ThemeColor('textCodeBlock.background'),
})

vscode.window.onDidChangeTextEditorSelection(({ textEditor }) => {
  if (textEditor.document.languageId !== 'markdown') return
  updateDecorations(textEditor)
})
```

지원 문법 목록:
- `**bold**`, `*italic*`, `~~strikethrough~~`
- `# H1`, `## H2`, `### H3`
- `` `inline code` ``
- `- [ ]` / `- [x]` 체크박스
- `[[wikilink]]`
- `> blockquote`
- `---` 수평선

### Wikilink 처리

```typescript
// wikilink.ts
// 1. HoverProvider: [[link]] 위에 올리면 backlinks + 미리보기 팝업
// 2. DefinitionProvider: Cmd+클릭으로 해당 파일 열기
// 3. CompletionProvider: [[ 입력 시 vault 파일 자동완성
```

---

## Phase 3 — Secondary Sidebar 패널

**목표**: 우측 패널에 Backlinks, Tags, Local Graph 표시

### package.json 선언

```jsonc
{
  "contributes": {
    "viewsContainers": {
      "secondarySideBar": [
        { "id": "obsidian-bridge", "title": "Obsidian", "icon": "$(link)" }
      ]
    },
    "views": {
      "obsidian-bridge": [
        { "id": "obsidian.backlinks", "name": "Backlinks", "when": "obsidianBridge.vaultOpen" },
        { "id": "obsidian.tags",      "name": "Tags",      "when": "obsidianBridge.vaultOpen" },
        { "id": "obsidian.graph",     "name": "Local Graph","when": "obsidianBridge.vaultOpen" }
      ]
    }
  }
}
```

### Backlinks TreeDataProvider

활성 파일 변경 시 해당 파일을 `[[링크]]`로 참조하는 모든 파일 검색.

```typescript
class BacklinksProvider implements vscode.TreeDataProvider<BacklinkItem> {
  private _onDidChangeTreeData = new vscode.EventEmitter<void>()
  onDidChangeTreeData = this._onDidChangeTreeData.event

  // 활성 파일 바뀔 때마다 refresh
  refresh() { this._onDidChangeTreeData.fire() }

  async getChildren(): Promise<BacklinkItem[]> {
    const activeFile = vscode.window.activeTextEditor?.document.uri.fsPath
    if (!activeFile) return []
    return await findBacklinks(activeFile, this.vaultPath)
  }
}
```

### Local Graph (WebviewPanel)

D3.js force simulation으로 현재 파일 기준 연결 노드 시각화.
패널 내 WebView로 구현 (tree view로는 불가).

---

## Phase 4 — 내장 엔진

### Dataview 기본 구현

````markdown
```dataview
TABLE file.mtime AS "수정일"
FROM #project
SORT file.mtime DESC
```
````

- markdown code block의 `dataview` 언어를 감지
- 기본 쿼리(TABLE, LIST, TASK) 파싱 후 결과를 WebView로 렌더링
- 전체 Dataview 호환은 목표 아님 — 80% 케이스 커버

### Tasks 파서

`- [ ]` / `- [x]` 형식의 태스크를 파싱해 Tasks 패널에 집계.
due date(`📅 2025-01-01`), priority(`⏫`) 등 Tasks 플러그인 이모지 문법 지원.

---

## 설정 항목

```jsonc
{
  "obsidianBridge.panelLocation": {
    "type": "string",
    "enum": ["secondarySidebar", "primarySidebar"],
    "default": "secondarySidebar"
  },
  "obsidianBridge.livePreview.enabled": {
    "type": "boolean",
    "default": true
  },
  "obsidianBridge.livePreview.hideMarkdownSyntax": {
    "type": "boolean",
    "default": true,
    "description": "커서 밖 줄의 **, ## 등 기호를 숨김"
  },
  "obsidianBridge.importHotkeys": {
    "type": "boolean",
    "default": false,
    "description": "Obsidian 단축키를 VSCode에 자동 이식 (확인 후 적용)"
  },
  "obsidianBridge.importFont": {
    "type": "boolean",
    "default": true,
    "description": "Obsidian의 폰트 설정을 에디터에 적용"
  }
}
```

---

## 구현 순서 (권장)

```
Phase 1-1: Vault 감지 (extension.ts 뼈대)
Phase 1-2: 설정 이식 (settings.ts, hotkeys.ts)
Phase 2-1: Live Preview decoration (bold/italic/heading)
Phase 2-2: Wikilink hover + navigate
Phase 3-1: Backlinks TreeDataProvider
Phase 3-2: Tags TreeDataProvider
Phase 3-3: Local Graph WebView
Phase 1-3: 플러그인 매핑 (알림 + 설치 권장)
Phase 4-1: Dataview 기본 엔진
Phase 4-2: Tasks 파서
```
