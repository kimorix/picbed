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
    swatchHex: '#3F3F46',
  },
  {
    id: 'cobalt',
    label: '晴空蔚蓝',
    swatchHex: '#3B82F6',
  },
  {
    id: 'emerald',
    label: '薄荷翠绿',
    swatchHex: '#10B981',
  },
  {
    id: 'orange',
    label: '活力暖橙',
    swatchHex: '#F97316',
  },
  {
    id: 'violet',
    label: '优雅丁香',
    swatchHex: '#8B5CF6',
  },
  {
    id: 'rose',
    label: '樱花柔粉',
    swatchHex: '#EC4899',
  },
  {
    id: 'bronze',
    label: '琥珀暖金',
    swatchHex: '#D97706',
  },
  {
    id: 'burgundy',
    label: '珊瑚玫红',
    swatchHex: '#F43F5E',
  },
  {
    id: 'slate',
    label: '雾蓝岩灰',
    swatchHex: '#64748B',
  },
];
