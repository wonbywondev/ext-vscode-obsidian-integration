import * as vscode from 'vscode';
import type { ObsidianVaultConfig } from '../vault/types.js';

interface PluginStrategy {
  /** 동등한 VSCode Marketplace extension ID */
  vscodeExt?: string;
  /** 설치 권장 메시지 */
  message?: string;
}

const PLUGIN_MAP: Record<string, PluginStrategy> = {
  'obsidian-excalidraw-plugin': {
    vscodeExt: 'pomdtr.excalidraw-editor',
    message: 'Excalidraw 파일을 VSCode에서 열 수 있습니다.',
  },
  'templater-obsidian': {
    message: 'Templater → VSCode Snippets로 부분 대체 가능합니다.',
  },
  'obsidian-git': {
    message: 'VSCode 내장 Git이 대부분의 기능을 제공합니다.',
  },
  'dataview': {
    message: 'Obsidian Bridge 내장 Dataview 엔진이 기본 쿼리를 처리합니다.',
  },
  'obsidian-tasks-plugin': {
    message: 'Obsidian Bridge 내장 Tasks 파서가 활성화됩니다.',
  },
};

export async function applyPluginMappings(config: ObsidianVaultConfig): Promise<number> {
  let mappedCount = 0;
  const installSuggestions: Array<{ ext: string; name: string }> = [];

  for (const pluginId of config.enabledPlugins) {
    const strategy = PLUGIN_MAP[pluginId];
    if (!strategy) continue;

    mappedCount++;

    if (strategy.vscodeExt) {
      const ext = vscode.extensions.getExtension(strategy.vscodeExt);
      if (!ext) {
        installSuggestions.push({
          ext: strategy.vscodeExt,
          name: config.pluginManifests[pluginId]?.name ?? pluginId,
        });
      }
    }
  }

  // 설치 권장 알림 (한 번에)
  if (installSuggestions.length > 0) {
    const names = installSuggestions.map(s => s.name).join(', ');
    const answer = await vscode.window.showInformationMessage(
      `Obsidian Bridge: ${names} 플러그인의 VSCode 동등 확장을 설치하시겠습니까?`,
      '확장 설치',
      '나중에'
    );
    if (answer === '확장 설치') {
      for (const { ext } of installSuggestions) {
        await vscode.commands.executeCommand('workbench.extensions.installExtension', ext);
      }
    }
  }

  return mappedCount;
}
