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

  // 첨부파일 경로는 등록된 설정키에만 저장 (미등록키 쓰기 시 activation 실패)
  // 추후 package.json contributes.configuration에 추가 후 활성화
}
