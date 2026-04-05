import * as fs from 'fs';
import * as path from 'path';
import type {
  ObsidianVaultConfig,
  ObsidianAppConfig,
  ObsidianAppearanceConfig,
  ObsidianPluginManifest,
} from './types.js';

function readJson<T>(filePath: string, fallback: T): T {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
  } catch {
    return fallback;
  }
}

function loadPluginData(pluginsDir: string): {
  data: Record<string, unknown>;
  manifests: Record<string, ObsidianPluginManifest>;
} {
  const data: Record<string, unknown> = {};
  const manifests: Record<string, ObsidianPluginManifest> = {};

  if (!fs.existsSync(pluginsDir)) return { data, manifests };

  for (const pluginId of fs.readdirSync(pluginsDir)) {
    const pluginDir = path.join(pluginsDir, pluginId);
    if (!fs.statSync(pluginDir).isDirectory()) continue;

    const manifest = readJson<ObsidianPluginManifest | null>(
      path.join(pluginDir, 'manifest.json'),
      null
    );
    if (manifest) manifests[pluginId] = manifest;

    const pluginData = readJson<unknown>(path.join(pluginDir, 'data.json'), null);
    if (pluginData !== null) data[pluginId] = pluginData;
  }

  return { data, manifests };
}

export function readVaultConfig(vaultPath: string): ObsidianVaultConfig {
  const configDir = path.join(vaultPath, '.obsidian');

  const app = readJson<ObsidianAppConfig>(path.join(configDir, 'app.json'), {});
  const appearance = readJson<ObsidianAppearanceConfig>(
    path.join(configDir, 'appearance.json'),
    {}
  );
  const hotkeys = readJson<Record<string, Array<{ modifiers: string[]; key: string }>>>(
    path.join(configDir, 'hotkeys.json'),
    {}
  );
  const enabledPlugins = readJson<string[]>(
    path.join(configDir, 'community-plugins.json'),
    []
  );

  const { data: pluginData, manifests: pluginManifests } = loadPluginData(
    path.join(configDir, 'plugins')
  );

  return {
    vaultPath,
    app,
    appearance,
    hotkeys,
    enabledPlugins,
    pluginData,
    pluginManifests,
  };
}

export function isObsidianVault(folderPath: string): boolean {
  return fs.existsSync(path.join(folderPath, '.obsidian'));
}
