import * as vscode from 'vscode';
import * as path from 'path';

/**
 * .obsidian/ 디렉토리의 config 파일 변경을 감지해 콜백 호출.
 */
export function watchVaultConfig(
  vaultPath: string,
  onChange: () => void
): vscode.Disposable {
  const pattern = new vscode.RelativePattern(
    path.join(vaultPath, '.obsidian'),
    '*.json'
  );
  const watcher = vscode.workspace.createFileSystemWatcher(pattern);

  watcher.onDidChange(onChange);
  watcher.onDidCreate(onChange);
  watcher.onDidDelete(onChange);

  return watcher;
}
