import * as vscode from 'vscode';
import { isObsidianVault, readVaultConfig } from './vault/reader.js';
import { watchVaultConfig } from './vault/watcher.js';
import { applyVaultSettings } from './apply/settings.js';
import { applyHotkeys } from './apply/hotkeys.js';
import { applyPluginMappings } from './apply/plugins.js';
import { registerLivePreview } from './editor/live-preview.js';
import { registerWikilinkProviders } from './editor/wikilink.js';
import { registerBacklinksPanel } from './panels/backlinks.js';
import { registerTagsPanel } from './panels/tags.js';

let statusBarItem: vscode.StatusBarItem;

export async function activate(context: vscode.ExtensionContext): Promise<void> {
  const vaultPath = detectVaultPath();
  if (!vaultPath) return;

  // vault 감지됨 — context 변수 설정
  await vscode.commands.executeCommand('setContext', 'obsidianBridge.vaultOpen', true);

  // panelLocation context 변수 설정
  const location = vscode.workspace
    .getConfiguration('obsidianBridge')
    .get<string>('panelLocation', 'secondarySidebar');
  await vscode.commands.executeCommand('setContext', 'obsidianBridge.panelLocation', location);

  // status bar
  statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
  statusBarItem.command = 'obsidianBridge.showVaultInfo';
  statusBarItem.text = '$(link) obsidian-bridge: 로딩 중...';
  statusBarItem.show();
  context.subscriptions.push(statusBarItem);

  // vault config 초기 로드 및 적용
  await initVault(context, vaultPath);

  // config 변경 감지 → 재적용
  const configWatcher = watchVaultConfig(vaultPath, () => initVault(context, vaultPath));
  context.subscriptions.push(configWatcher);

  // panelLocation 설정 변경 감지
  context.subscriptions.push(
    vscode.workspace.onDidChangeConfiguration(async e => {
      if (e.affectsConfiguration('obsidianBridge.panelLocation')) {
        const newLocation = vscode.workspace
          .getConfiguration('obsidianBridge')
          .get<string>('panelLocation', 'secondarySidebar');
        await vscode.commands.executeCommand(
          'setContext',
          'obsidianBridge.panelLocation',
          newLocation
        );
      }
    })
  );

  // 커맨드 등록
  context.subscriptions.push(
    vscode.commands.registerCommand('obsidianBridge.showVaultInfo', () => {
      vscode.window.showInformationMessage(
        `Obsidian Bridge\n\nVault: ${vaultPath}`,
        { modal: false }
      );
    }),
    vscode.commands.registerCommand('obsidianBridge.reloadConfig', () =>
      initVault(context, vaultPath)
    )
  );
}

async function initVault(context: vscode.ExtensionContext, vaultPath: string): Promise<void> {
  const config = readVaultConfig(vaultPath);

  // 설정 이식
  await applyVaultSettings(config);

  // 플러그인 매핑
  const mappedCount = await applyPluginMappings(config);

  // 단축키 이식 (설정으로 켜져 있을 때만)
  if (vscode.workspace.getConfiguration('obsidianBridge').get<boolean>('importHotkeys')) {
    await applyHotkeys(config);
  }

  // Live Preview
  registerLivePreview(context);

  // Wikilink 기능
  registerWikilinkProviders(context, vaultPath);

  // 패널
  registerBacklinksPanel(context, vaultPath);
  registerTagsPanel(context, vaultPath);

  // status bar 업데이트
  statusBarItem.text = `$(link) obsidian-bridge: ${mappedCount} plugins mapped`;
  statusBarItem.tooltip = `Vault: ${vaultPath}\n플러그인 ${config.enabledPlugins.length}개 중 ${mappedCount}개 매핑됨`;
}

function detectVaultPath(): string | undefined {
  const folders = vscode.workspace.workspaceFolders;
  if (!folders) return undefined;

  for (const folder of folders) {
    if (isObsidianVault(folder.uri.fsPath)) {
      return folder.uri.fsPath;
    }
  }
  return undefined;
}

export function deactivate(): void {
  statusBarItem?.dispose();
}
