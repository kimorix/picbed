export type CdnProviderId = 'jsdelivr' | 'raw' | 'statically' | 'ghproxy' | 'custom';

export type LinkFormat = 'markdown' | 'url' | 'html' | 'bbcode' | 'markdown_linked';

export type NamingRule =
  | 'timestamp_orig'
  | 'date_hash'
  | 'uuid'
  | 'original'
  | 'timestamp';

export type OutputFormat = 'original' | 'webp' | 'jpeg' | 'png';

export type ViewMode = 'masonry' | 'grid' | 'showcase' | 'list';

export type SortField = 'createdAt' | 'size' | 'name' | 'dimensions';

export type SortOrder = 'desc' | 'asc';

export type ThemeMode =
  | 'alabaster'
  | 'ivory'
  | 'celadon'
  | 'glacier'
  | 'obsidian';

export type AccentColorId =
  | 'monochrome'
  | 'cobalt'
  | 'emerald'
  | 'orange'
  | 'violet'
  | 'rose'
  | 'bronze'
  | 'burgundy'
  | 'slate';

export type BackdropStyle = 'light' | 'checkerboard' | 'dark';

export type WatermarkPosition = 'bottom-right' | 'bottom-left' | 'center';

export interface UploadPipelineSettings {
  targetSubDir: string;
  namingRule: NamingRule;
  customPrefix: string;
  outputFormat: OutputFormat;
  quality: number;
  maxDimension: number;
  autoUploadOnSelect: boolean;
  autoCopyAfterUpload: boolean;
  watermarkEnabled: boolean;
  watermarkText: string;
  watermarkPosition: WatermarkPosition;
  watermarkOpacity: number;
}

export interface CdnPreset {
  id: CdnProviderId;
  label: string;
  badge: string;
  description: string;
  template: string;
}
