import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';

const WIKILINK_RE = /\[\[([^\]|#]+)(?:[|#][^\]]*)?\]\]/;

// ─── Vault file index ────────────────────────────────────────────────────────

/** 파일명(확장자 없음) → 절대 경로 */
let fileIndex: Map<string, string> = new Map();

export function buildFileIndex(vaultPath: string): void {
  fileIndex = new Map();
  walkDir(vaultPath, vaultPath);
}

function walkDir(dir: string, vaultPath: string): void {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkDir(full, vaultPath);
    } else if (entry.name.endsWith('.md')) {
      const stem = entry.name.slice(0, -3);
      fileIndex.set(stem.toLowerCase(), full);
    }
  }
}

function resolveWikilink(linkText: string, vaultPath: string): string | undefined {
  const key = linkText.trim().toLowerCase();
  if (fileIndex.has(key)) return fileIndex.get(key);
  // fallback: 직접 경로 시도
  const direct = path.join(vaultPath, linkText + '.md');
  return fs.existsSync(direct) ? direct : undefined;
}

function getWikilinkAtPosition(
  doc: vscode.TextDocument,
  pos: vscode.Position
): { linkText: string; range: vscode.Range } | undefined {
  const line = doc.lineAt(pos.line).text;
  let match: RegExpExecArray | null;
  const re = /\[\[([^\]|#]+)(?:[|#][^\]]*)?\]\]/g;
  while ((match = re.exec(line)) !== null) {
    const start = match.index;
    const end = start + match[0].length;
    if (pos.character >= start && pos.character <= end) {
      return {
        linkText: match[1],
        range: new vscode.Range(pos.line, start, pos.line, end),
      };
    }
  }
  return undefined;
}

// ─── Hover Provider ──────────────────────────────────────────────────────────

export class WikilinkHoverProvider implements vscode.HoverProvider {
  constructor(private vaultPath: string) {}

  provideHover(doc: vscode.TextDocument, pos: vscode.Position): vscode.Hover | undefined {
    if (!vscode.workspace.getConfiguration('obsidianBridge').get<boolean>('wikilink.hover')) return;

    const link = getWikilinkAtPosition(doc, pos);
    if (!link) return;

    const resolvedPath = resolveWikilink(link.linkText, this.vaultPath);
    if (!resolvedPath) {
      return new vscode.Hover(
        new vscode.MarkdownString(`⚠️ **${link.linkText}** — 파일을 찾을 수 없습니다.`),
        link.range
      );
    }

    // 파일 첫 3줄 미리보기
    let preview = '';
    try {
      const lines = fs.readFileSync(resolvedPath, 'utf8').split('\n').slice(0, 3).join('\n');
      preview = lines;
    } catch { /* ignore */ }

    const md = new vscode.MarkdownString();
    md.isTrusted = true;
    md.appendMarkdown(`**${link.linkText}**\n\n`);
    if (preview) md.appendMarkdown(`${preview}\n\n`);
    md.appendMarkdown(`[파일 열기](${vscode.Uri.file(resolvedPath).toString()})`);

    return new vscode.Hover(md, link.range);
  }
}

// ─── Definition Provider ─────────────────────────────────────────────────────

export class WikilinkDefinitionProvider implements vscode.DefinitionProvider {
  constructor(private vaultPath: string) {}

  provideDefinition(
    doc: vscode.TextDocument,
    pos: vscode.Position
  ): vscode.Definition | undefined {
    const link = getWikilinkAtPosition(doc, pos);
    if (!link) return;

    const resolvedPath = resolveWikilink(link.linkText, this.vaultPath);
    if (!resolvedPath) return;

    return new vscode.Location(vscode.Uri.file(resolvedPath), new vscode.Position(0, 0));
  }
}

// ─── Completion Provider ─────────────────────────────────────────────────────

export class WikilinkCompletionProvider implements vscode.CompletionItemProvider {
  provideCompletionItems(
    doc: vscode.TextDocument,
    pos: vscode.Position
  ): vscode.CompletionItem[] {
    const linePrefix = doc.lineAt(pos.line).text.slice(0, pos.character);
    if (!linePrefix.endsWith('[[') && !linePrefix.match(/\[\[[^\]]*$/)) return [];

    return Array.from(fileIndex.entries()).map(([stem, fullPath]) => {
      const item = new vscode.CompletionItem(stem, vscode.CompletionItemKind.File);
      item.detail = path.relative(
        vscode.workspace.workspaceFolders?.[0]?.uri.fsPath ?? '',
        fullPath
      );
      item.insertText = stem;
      return item;
    });
  }
}

// ─── Registration ─────────────────────────────────────────────────────────────

let _registered = false;

export function registerWikilinkProviders(
  context: vscode.ExtensionContext,
  vaultPath: string
): void {
  // vault config 재로드 시 파일 인덱스만 갱신
  buildFileIndex(vaultPath);
  if (_registered) return;
  _registered = true;

  const MD = { language: 'markdown' };

  context.subscriptions.push(
    vscode.languages.registerHoverProvider(MD, new WikilinkHoverProvider(vaultPath)),
    vscode.languages.registerDefinitionProvider(MD, new WikilinkDefinitionProvider(vaultPath)),
    vscode.languages.registerCompletionItemProvider(MD, new WikilinkCompletionProvider(), '[')
  );

  // vault 파일 변경 시 인덱스 갱신
  const watcher = vscode.workspace.createFileSystemWatcher(
    new vscode.RelativePattern(vaultPath, '**/*.md')
  );
  watcher.onDidCreate(() => buildFileIndex(vaultPath));
  watcher.onDidDelete(() => buildFileIndex(vaultPath));
  context.subscriptions.push(watcher);
}
