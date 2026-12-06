import type { AccentColorId, ThemeMode } from '@/types';

export interface SurfaceThemeOption {
  id: ThemeMode;
  label: string;
  subtitle: string;
  isDark: boolean;
  canvasHex: string;
  surfaceHex: string;
  inkHex: string;
}

export interface AccentColorOption {
  id: AccentColorId;
  label: string;
  swatchHex: string;
}

export const SURFACE_THEME_OPTIONS: SurfaceThemeOption[] = [
  {
    id: 'alabaster',
    label: '纯净皓白',
    subtitle: '美术馆级极简纯白留白',
    isDark: false,
    canvasHex: '#F7F8FA',
    surfaceHex: '#FFFFFF',
    inkHex: '#141518',
  },
  {
    id: 'ivory',
    label: '暖砂纸本',
    subtitle: '温润羊皮纸与杂志质感',
    isDark: false,
    canvasHex: '#F5F2EC',
    surfaceHex: '#FCFBF8',
    inkHex: '#231F1C',
  },
  {
    id: 'celadon',
    label: '青瓷雾白',
    subtitle: '东方青釉微冷鼠尾草调',
    isDark: false,
    canvasHex: '#F1F5F3',
    surfaceHex: '#FAFCFB',
    inkHex: '#182420',
  },
  {
    id: 'glacier',
    label: '冰川银灰',
    subtitle: '瑞士精密冷调银白工作台',
    isDark: false,
    canvasHex: '#F0F4F8',
    surfaceHex: '#FFFFFF',
    inkHex: '#131C26',
  },
  {
    id: 'obsidian',
    label: '曜石暗房',
    subtitle: '纯正中性碳黑专业审片室',
    isDark: true,
    canvasHex: '#111113',
    surfaceHex: '#19191C',
    inkHex: '#F4F4F6',
  },
];

export const ACCENT_COLOR_OPTIONS: AccentColorOption[] = [
  {
    id: 'monochrome',
    label: '曜石极简',
    swatchHex: '#18181B',
  },
  {
    id: 'emerald',
    label: '松石黛绿',
    swatchHex: '#115E59',
  },
  {
    id: 'cobalt',
    label: '瑞士深蓝',
    swatchHex: '#1D4ED8',
  },
  {
    id: 'bronze',
    label: '琥珀古铜',
    swatchHex: '#9A5833',
  },
  {
    id: 'burgundy',
    label: '勃艮第红',
    swatchHex: '#9F1239',
  },
  {
    id: 'slate',
    label: '静谧岩蓝',
    swatchHex: '#3F5175',
  },
];
