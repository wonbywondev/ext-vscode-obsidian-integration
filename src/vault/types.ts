export interface ObsidianHotkey {
  modifiers: string[];
  key: string;
}

export interface ObsidianAppConfig {
  promptDelete?: boolean;
  attachmentFolderPath?: string;
  alwaysUpdateLinks?: boolean;
  pdfExportSettings?: Record<string, unknown>;
}

export interface ObsidianAppearanceConfig {
  cssTheme?: string;
  monospaceFontFamily?: string;
  translucency?: boolean;
  accentColor?: string;
  theme?: string;
}

export interface ObsidianPluginManifest {
  id: string;
  name: string;
  version: string;
  description?: string;
  author?: string;
  isDesktopOnly?: boolean;
}

export interface ObsidianVaultConfig {
  vaultPath: string;
  app: ObsidianAppConfig;
  appearance: ObsidianAppearanceConfig;
  hotkeys: Record<string, ObsidianHotkey[]>;
  enabledPlugins: string[];
  /** pluginId → data.json 내용 */
  pluginData: Record<string, unknown>;
  /** pluginId → manifest.json 내용 */
  pluginManifests: Record<string, ObsidianPluginManifest>;
}
