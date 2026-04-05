import * as vscode from 'vscode';
import type { ObsidianHotkey, ObsidianVaultConfig } from '../vault/types.js';

const MODIFIER_MAP: Record<string, string> = {
  Mod: process.platform === 'darwin' ? 'cmd' : 'ctrl',
  Ctrl: 'ctrl',
  Alt: 'alt',
  Shift: 'shift',
  Meta: 'meta',
};

/** Obsidian 커맨드 ID → VSCode 커맨드 ID 매핑 (알려진 것만) */
const COMMAND_MAP: Record<string, string> = {
  'obsidian-git:push':            'git.push',
  'obsidian-git:pull':            'git.pull',
  'obsidian-git:commit':          'git.commit',
  'editor:toggle-bold':           'markdown.extension.editing.toggleBold',
  'editor:toggle-italic':         'markdown.extension.editing.toggleItalic',
  'editor:toggle-code':           'markdown.extension.editing.toggleCodeSpan',
  'app:go-back':                  'workbench.action.navigateBack',
  'app:go-forward':               'workbench.action.navigateForward',
  'switcher:open':                'workbench.action.quickOpen',
  'command-palette:open':         'workbench.action.showCommands',
  'editor:focus-top':             'cursorTop',
  'editor:focus-bottom':          'cursorBottom',
};

function convertBinding(binding: ObsidianHotkey): string {
  const mods = binding.modifiers.map(m => MODIFIER_MAP[m] ?? m.toLowerCase());
  return [...mods, binding.key.toLowerCase()].join('+');
}

export async function applyHotkeys(config: ObsidianVaultConfig): Promise<void> {
  const mappable = Object.entries(config.hotkeys)
    .flatMap(([obsCmd, bindings]) =>
      bindings.map(b => ({ obsCmd, vscodeCmd: COMMAND_MAP[obsCmd], binding: b }))
    )
    .filter(item => item.vscodeCmd && item.binding.key);

  if (mappable.length === 0) return;

  const lines = mappable
    .map(item => `  ${convertBinding(item.binding)} → ${item.vscodeCmd}`)
    .join('\n');

  const answer = await vscode.window.showInformationMessage(
    `Obsidian Bridge: ${mappable.length}개의 단축키를 VSCode에 이식할 수 있습니다.\n\n${lines}`,
    { modal: true },
    '적용',
    '건너뜀'
  );

  if (answer !== '적용') return;

  // VSCode는 keybindings.json을 직접 수정하는 API가 없어 커맨드로 열어줌
  // 실제 이식은 추후 keybindings.json 파싱+병합으로 구현
  await vscode.commands.executeCommand('workbench.action.openGlobalKeybindingsFile');
  await vscode.window.showInformationMessage(
    'keybindings.json을 열었습니다. 아래 항목들을 수동으로 추가하거나, 자동 이식 기능 업데이트를 기다려주세요.',
    { modal: false }
  );
}
