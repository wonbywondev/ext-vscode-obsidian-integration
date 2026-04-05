import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';

interface BacklinkItem {
  filePath: string;
  lineNumber: number;
  excerpt: string;
}

export class BacklinksProvider implements vscode.TreeDataProvider<BacklinkTreeItem> {
  private _onDidChangeTreeData = new vscode.EventEmitter<void>();
  readonly onDidChangeTreeData = this._onDidChangeTreeData.event;

  constructor(public vaultPath: string) {}

  refresh(): void {
    this._onDidChangeTreeData.fire();
  }

  getTreeItem(element: BacklinkTreeItem): vscode.TreeItem {
    return element;
  }

  async getChildren(element?: BacklinkTreeItem): Promise<BacklinkTreeItem[]> {
    if (element) return []; // leaf nodes have no children

    const activeUri = vscode.window.activeTextEditor?.document.uri;
    if (!activeUri || !activeUri.fsPath.endsWith('.md')) return [];

    const stem = path.basename(activeUri.fsPath, '.md');
    const backlinks = await findBacklinks(stem, this.vaultPath);

    if (backlinks.length === 0) {
      const empty = new BacklinkTreeItem('링크 없음', vscode.TreeItemCollapsibleState.None);
      empty.description = `[[${stem}]]을 참조하는 파일 없음`;
      return [empty];
    }

    return backlinks.map(bl => {
      const item = new BacklinkTreeItem(
        path.basename(bl.filePath, '.md'),
        vscode.TreeItemCollapsibleState.None
      );
      item.description = bl.excerpt;
      item.tooltip = bl.excerpt;
      item.resourceUri = vscode.Uri.file(bl.filePath);
      item.command = {
        command: 'vscode.open',
        title: '열기',
        arguments: [
          vscode.Uri.file(bl.filePath),
          { selection: new vscode.Range(bl.lineNumber, 0, bl.lineNumber, 0) },
        ],
      };
      item.iconPath = new vscode.ThemeIcon('file');
      return item;
    });
  }
}

class BacklinkTreeItem extends vscode.TreeItem {
  constructor(label: string, collapsibleState: vscode.TreeItemCollapsibleState) {
    super(label, collapsibleState);
  }
}

async function findBacklinks(stem: string, vaultPath: string): Promise<BacklinkItem[]> {
  const results: BacklinkItem[] = [];
  const pattern = `[[${stem}]]`;

  const walkDir = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.startsWith('.')) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walkDir(full);
      } else if (entry.name.endsWith('.md') && full !== path.join(vaultPath, stem + '.md')) {
        const content = fs.readFileSync(full, 'utf8');
        const lines = content.split('\n');
        for (let i = 0; i < lines.length; i++) {
          if (lines[i].includes(pattern)) {
            results.push({
              filePath: full,
              lineNumber: i,
              excerpt: lines[i].trim().slice(0, 80),
            });
            break; // 파일당 첫 번째 참조만
          }
        }
      }
    }
  };

  walkDir(vaultPath);
  return results;
}

let _provider: BacklinksProvider | undefined;

export function registerBacklinksPanel(
  context: vscode.ExtensionContext,
  vaultPath: string
): BacklinksProvider {
  if (_provider) {
    _provider.vaultPath = vaultPath;
    _provider.refresh();
    return _provider;
  }

  _provider = new BacklinksProvider(vaultPath);

  context.subscriptions.push(
    vscode.window.registerTreeDataProvider('obsidian.backlinks', _provider),
    vscode.window.onDidChangeActiveTextEditor(() => _provider!.refresh())
  );

  return _provider;
}
