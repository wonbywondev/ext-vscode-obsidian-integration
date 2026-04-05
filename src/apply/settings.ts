import * as vscode from 'vscode';
import type { ObsidianVaultConfig } from '../vault/types.js';

export async function applyVaultSettings(config: ObsidianVaultConfig): Promise<void> {
  const extensionConfig = vscode.workspace.getConfiguration('obsidianBridge');
  const workspaceConfig = vscode.workspace.getConfiguration();

  // 폰트 적용
  if (extensionConfig.get<boolean>('importFont') && config.appearance.monospaceFontFamily) {
    await workspaceConfig.update(
      'editor.fontFamily',
      config.appearance.monospaceFontFamily,
      vscode.ConfigurationTarget.Workspace
    );
  }

  // 첨부파일 경로를 files.defaultPath로 매핑 (참고용 — VSCode에 직접 대응 설정 없음)
  // 필요 시 확장 자체 설정으로 보존
  if (config.app.attachmentFolderPath) {
    await extensionConfig.update(
      '_attachmentFolderPath',
      config.app.attachmentFolderPath,
      vscode.ConfigurationTarget.Workspace
    );
  }
}
