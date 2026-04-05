import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';

const TAG_RE = /#([\w/\-]+)/g;

interface TagEntry {
  tag: string;
  files: string[];
}

export class TagsProvider implements vscode.TreeDataProvider<TagTreeItem> {
  private _onDidChangeTreeData = new vscode.EventEmitter<void>();
  readonly onDidChangeTreeData = this._onDidChangeTreeData.event;

  private tagMap: Map<string, string[]> = new Map();

  constructor(public vaultPath: string) {
    this.buildTagIndex();
  }

  refresh(): void {
    this.buildTagIndex();
    this._onDidChangeTreeData.fire();
  }

  private buildTagIndex(): void {
    this.tagMap = new Map();
    this.walkDir(this.vaultPath);
  }

  private walkDir(dir: string): void {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.startsWith('.')) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        this.walkDir(full);
      } else if (entry.name.endsWith('.md')) {
        const content = fs.readFileSync(full, 'utf8');
        for (const m of content.matchAll(TAG_RE)) {
          const tag = m[1];
          if (!this.tagMap.has(tag)) this.tagMap.set(tag, []);
          if (!this.tagMap.get(tag)!.includes(full)) {
            this.tagMap.get(tag)!.push(full);
          }
        }
      }
    }
  }

  getTreeItem(element: TagTreeItem): vscode.TreeItem {
    return element;
  }

  getChildren(element?: TagTreeItem): TagTreeItem[] {
    if (!element) {
      // 최상위: 태그 목록
      return Array.from(this.tagMap.entries())
        .sort((a, b) => b[1].length - a[1].length)
        .map(([tag, files]) => {
          const item = new TagTreeItem(
            `#${tag}`,
            vscode.TreeItemCollapsibleState.Collapsed
          );
          item.description = `${files.length}`;
          item.iconPath = new vscode.ThemeIcon('tag');
          item.contextValue = 'tag';
          item.tag = tag;
          return item;
        });
    }

    // 하위: 해당 태그를 가진 파일 목록
    const files = this.tagMap.get(element.tag ?? '') ?? [];
    return files.map(filePath => {
      const item = new TagTreeItem(
        path.basename(filePath, '.md'),
        vscode.TreeItemCollapsibleState.None
      );
      item.resourceUri = vscode.Uri.file(filePath);
      item.command = {
        command: 'vscode.open',
        title: '열기',
        arguments: [vscode.Uri.file(filePath)],
      };
      item.iconPath = new vscode.ThemeIcon('file');
      return item;
    });
  }
}

class TagTreeItem extends vscode.TreeItem {
  tag?: string;
  constructor(label: string, collapsibleState: vscode.TreeItemCollapsibleState) {
    super(label, collapsibleState);
  }
}

let _provider: TagsProvider | undefined;

export function registerTagsPanel(
  context: vscode.ExtensionContext,
  vaultPath: string
): TagsProvider {
  if (_provider) {
    _provider.vaultPath = vaultPath;
    _provider.refresh();
    return _provider;
  }

  _provider = new TagsProvider(vaultPath);

  context.subscriptions.push(
    vscode.window.registerTreeDataProvider('obsidian.tags', _provider)
  );

  return _provider;
}
