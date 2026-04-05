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

  // 1. 에디터 기능 먼저 — 사용자 블로킹 없이 즉시 등록
  registerLivePreview(context);
  registerWikilinkProviders(context, vaultPath);
  registerBacklinksPanel(context, vaultPath);
  registerTagsPanel(context, vaultPath);

  // 2. 설정 이식 (await OK — UI 블로킹 없음)
  await applyVaultSettings(config);

  // 3. 플러그인 매핑 — fire-and-forget (알림 다이얼로그가 초기화 블로킹하지 않도록)
  const pluginCount = config.enabledPlugins.length;
  applyPluginMappings(config).then(mappedCount => {
    statusBarItem.text = `$(link) obsidian-bridge: ${mappedCount} plugins mapped`;
    statusBarItem.tooltip = `Vault: ${vaultPath}\n플러그인 ${pluginCount}개 중 ${mappedCount}개 매핑됨`;
  }).catch(() => { /* ignore */ });

  // 4. 단축키 이식 (설정으로 켜져 있을 때만, 역시 fire-and-forget)
  if (vscode.workspace.getConfiguration('obsidianBridge').get<boolean>('importHotkeys')) {
    applyHotkeys(config).catch(() => { /* ignore */ });
  }

  // status bar 즉시 업데이트 (플러그인 매핑 완료 전 임시 표시)
  statusBarItem.text = `$(link) obsidian-bridge: vault connected`;
  statusBarItem.tooltip = `Vault: ${vaultPath}`;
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
