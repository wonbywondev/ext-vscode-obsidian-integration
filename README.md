# Obsidian Bridge

Obsidian vault 폴더를 VSCode로 열면 Obsidian과 동일한 경험을 제공하는 extension.

## Features

- **Live Preview** — 커서가 벗어난 줄은 마크다운 기호가 사라지고 렌더링된 형태로 표시
- **Wikilink** — `[[link]]` hover 팝업, Cmd+클릭 이동, 자동완성
- **Backlinks** — Secondary Sidebar에서 현재 파일을 참조하는 노트 목록
- **Tags** — vault 전체 태그 인덱스 및 파일 목록
- **Local Graph** — 현재 파일 기준 연결 노드 시각화
- **Vault 설정 이식** — 폰트, 플러그인 매핑 자동 적용

## Requirements

- VSCode 1.97 이상
- `.obsidian/` 폴더가 있는 Obsidian vault

## Getting Started

1. VSCode에서 Obsidian vault 폴더 열기 (`File > Open Folder`)
2. 하단 status bar에 `$(link) obsidian-bridge: N plugins mapped` 표시 확인
3. Secondary Sidebar(우측)에 Obsidian 패널 자동 표시

## Extension Settings

| 설정 | 기본값 | 설명 |
|------|--------|------|
| `obsidianBridge.panelLocation` | `secondarySidebar` | 패널 위치 (secondary/primary sidebar) |
| `obsidianBridge.livePreview.enabled` | `true` | Live Preview 활성화 |
| `obsidianBridge.livePreview.hideMarkdownSyntax` | `true` | 커서 밖 마크다운 기호 숨김 |
| `obsidianBridge.importFont` | `true` | Obsidian 폰트 자동 적용 |
| `obsidianBridge.importHotkeys` | `false` | Obsidian 단축키 이식 |
| `obsidianBridge.wikilink.hover` | `true` | Wikilink hover 팝업 |

## License

MIT
