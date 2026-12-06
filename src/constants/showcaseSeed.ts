import type { GalleryImage } from '@/types';

function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.trim())}`;
}

// 1. Serene Nordic Misty Ridges (Muted Slate, Mist Porcelain & Warm Sun)
const AURORA_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" width="1920" height="1080">
  <defs>
    <linearGradient id="sky" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#E6ECEF"/>
      <stop offset="55%" stop-color="#F2F4F3"/>
      <stop offset="100%" stop-color="#DDE5E7"/>
    </linearGradient>
    <linearGradient id="ridgeFar" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#9AAAB4"/>
      <stop offset="100%" stop-color="#C8D3D8"/>
    </linearGradient>
    <linearGradient id="ridgeMid" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#5B707D"/>
      <stop offset="100%" stop-color="#879BA6"/>
    </linearGradient>
    <linearGradient id="ridgeNear" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#25333D"/>
      <stop offset="100%" stop-color="#172128"/>
    </linearGradient>
  </defs>
  <rect width="1920" height="1080" fill="url(#sky)"/>
  <circle cx="1410" cy="285" r="108" fill="#D88C6A" opacity="0.86"/>
  <path d="M0 640 Q320 470 680 590 T1380 520 T1920 575 L1920 1080 L0 1080 Z" fill="url(#ridgeFar)" opacity="0.72"/>
  <path d="M0 740 Q420 560 840 700 T1620 620 L1920 695 L1920 1080 L0 1080 Z" fill="url(#ridgeMid)" opacity="0.88"/>
  <path d="M0 845 Q360 725 760 830 T1520 755 L1920 825 L1920 1080 L0 1080 Z" fill="url(#ridgeNear)"/>
</svg>`;

// 2. Swiss Modernist Architectural Editorial Poster (Warm Stone, Charcoal & Terracotta)
const VERTICAL_POSTER_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1520" width="1080" height="1520">
  <rect width="1080" height="1520" fill="#EFECE6"/>
  <rect x="68" y="68" width="944" height="1384" fill="#F8F6F1" stroke="#D8D2C7" stroke-width="2"/>
  <rect x="140" y="150" width="800" height="520" fill="#1F2421"/>
  <circle cx="540" cy="410" r="168" fill="#EDE8DF"/>
  <path d="M372 410 A168 168 0 0 1 708 410 Z" fill="#B86B4B"/>
  <rect x="140" y="730" width="380" height="460" fill="#C9C1B4"/>
  <path d="M140 1190 L520 730 L520 1190 Z" fill="#8C9A90"/>
  <rect x="560" y="730" width="380" height="215" fill="#2B3A36"/>
  <rect x="560" y="975" width="380" height="215" fill="#D9D3C7"/>
  <rect x="140" y="1260" width="280" height="20" rx="4" fill="#232323"/>
  <rect x="140" y="1302" width="460" height="12" rx="3" fill="#8A847B"/>
  <rect x="820" y="1260" width="120" height="54" rx="4" fill="#B86B4B"/>
</svg>`;

// 3. Transparent Brushed Titanium & Jade Geometric Emblem (True Alpha Channel)
const TRANSPARENT_CRYSTAL_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="800" height="800">
  <defs>
    <linearGradient id="f1" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#2C3E3B"/>
      <stop offset="100%" stop-color="#182220"/>
    </linearGradient>
    <linearGradient id="f2" x1="100%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#6B8E85"/>
      <stop offset="100%" stop-color="#3B544E"/>
    </linearGradient>
    <linearGradient id="f3" x1="50%" y1="0%" x2="50%" y2="100%">
      <stop offset="0%" stop-color="#D7E0DD"/>
      <stop offset="100%" stop-color="#94A8A2"/>
    </linearGradient>
  </defs>
  <polygon points="400,84 656,288 400,418" fill="url(#f2)"/>
  <polygon points="400,84 144,288 400,418" fill="url(#f3)"/>
  <polygon points="144,288 400,716 400,418" fill="#465C57"/>
  <polygon points="656,288 400,716 400,418" fill="url(#f1)"/>
  <polygon points="400,156 556,284 400,362 244,284" fill="#FFFFFF" opacity="0.28"/>
</svg>`;

// 4. Clean Architectural Blueprint Topology (Warm Paper & Precision Ink)
const ARCH_DIAGRAM_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 960" width="1600" height="960">
  <rect width="1600" height="960" rx="24" fill="#F7F8FA"/>
  <g stroke="#E5E8EC" stroke-width="1.5">
    <line x1="0" y1="160" x2="1600" y2="160"/><line x1="0" y1="320" x2="1600" y2="320"/>
    <line x1="0" y1="480" x2="1600" y2="480"/><line x1="0" y1="640" x2="1600" y2="640"/>
    <line x1="0" y1="800" x2="1600" y2="800"/><line x1="320" y1="0" x2="320" y2="960"/>
    <line x1="640" y1="0" x2="640" y2="960"/><line x1="960" y1="0" x2="960" y2="960"/>
    <line x1="1280" y1="0" x2="1280" y2="960"/>
  </g>
  <rect x="130" y="360" width="280" height="240" rx="22" fill="#FFFFFF" stroke="#18181B" stroke-width="3"/>
  <rect x="640" y="220" width="320" height="200" rx="22" fill="#FFFFFF" stroke="#334155" stroke-width="2.5"/>
  <rect x="640" y="540" width="320" height="200" rx="22" fill="#FFFFFF" stroke="#0F766E" stroke-width="2.5"/>
  <rect x="1180" y="360" width="290" height="240" rx="22" fill="#18181B"/>
  <path d="M410 450 C520 450, 520 320, 640 320" fill="none" stroke="#334155" stroke-width="4"/>
  <path d="M410 510 C520 510, 520 640, 640 640" fill="none" stroke="#0F766E" stroke-width="4"/>
  <path d="M960 320 C1070 320, 1070 450, 1180 450" fill="none" stroke="#334155" stroke-width="4"/>
  <path d="M960 640 C1070 640, 1070 510, 1180 510" fill="none" stroke="#0F766E" stroke-width="4"/>
  <circle cx="270" cy="445" r="32" fill="#18181B" opacity="0.08"/>
  <circle cx="800" cy="300" r="28" fill="#334155" opacity="0.1"/>
  <circle cx="800" cy="620" r="28" fill="#0F766E" opacity="0.12"/>
  <circle cx="1325" cy="445" r="32" fill="#FFFFFF" opacity="0.14"/>
  <rect x="190" y="515" width="160" height="16" rx="8" fill="#334155"/>
  <rect x="710" y="360" width="180" height="16" rx="8" fill="#475569"/>
  <rect x="710" y="680" width="180" height="16" rx="8" fill="#0F766E"/>
  <rect x="1245" y="515" width="160" height="16" rx="8" fill="#E4E4E7"/>
</svg>`;

// 5. Bauhaus Warm Sand & Terracotta Sun Print
const NORDIC_POSTER_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1350" width="1080" height="1350">
  <rect width="1080" height="1350" fill="#F5F0E6"/>
  <rect x="72" y="72" width="936" height="1206" rx="18" fill="#EDE4D5"/>
  <circle cx="540" cy="490" r="224" fill="#C8644B"/>
  <path d="M72 860 Q340 700 620 850 T1008 820 L1008 1278 L72 1278 Z" fill="#CFA97E"/>
  <path d="M72 980 Q420 840 760 990 T1008 950 L1008 1278 L72 1278 Z" fill="#263B40"/>
  <circle cx="330" cy="330" r="40" fill="#3A6B63"/>
</svg>`;

// 6. Deep Mineral Celadon & Slate Waves
const OCEANIC_WAVE_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 900" width="1920" height="900">
  <defs>
    <linearGradient id="ocean" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#1A2A2C"/>
      <stop offset="55%" stop-color="#274346"/>
      <stop offset="100%" stop-color="#3B6064"/>
    </linearGradient>
  </defs>
  <rect width="1920" height="900" fill="url(#ocean)"/>
  <path d="M0 420 C420 260, 760 580, 1220 380 C1520 250, 1740 430, 1920 350 L1920 900 L0 900 Z" fill="#52797A" opacity="0.42"/>
  <path d="M0 560 C480 410, 880 700, 1360 510 C1620 405, 1780 540, 1920 490 L1920 900 L0 900 Z" fill="#7FA3A0" opacity="0.4"/>
  <path d="M0 700 C540 590, 960 820, 1480 670 C1700 605, 1830 700, 1920 660 L1920 900 L0 900 Z" fill="#C9DBD7" opacity="0.32"/>
</svg>`;

// 7. Minimalist Alabaster Studio Dashboard Specimen
const UI_KIT_CARD_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 1080" width="1440" height="1080">
  <rect width="1440" height="1080" fill="#EAECEF"/>
  <rect x="150" y="130" width="1140" height="820" rx="28" fill="#FFFFFF" stroke="#D8DCE2" stroke-width="2"/>
  <circle cx="214" cy="190" r="8" fill="#D4D4D8"/>
  <circle cx="244" cy="190" r="8" fill="#D4D4D8"/>
  <circle cx="274" cy="190" r="8" fill="#D4D4D8"/>
  <rect x="210" y="250" width="470" height="270" rx="18" fill="#18181B"/>
  <rect x="250" y="300" width="160" height="18" rx="6" fill="#71717A"/>
  <rect x="250" y="340" width="260" height="46" rx="8" fill="#FAFAFA"/>
  <rect x="720" y="250" width="510" height="126" rx="18" fill="#F4F5F7"/>
  <rect x="720" y="394" width="510" height="126" rx="18" fill="#F4F5F7"/>
  <rect x="210" y="556" width="1020" height="324" rx="18" fill="#F8F9FA" stroke="#E4E7EC" stroke-width="2"/>
  <path d="M280 800 L450 705 L620 742 L810 640 L985 682 L1155 612" fill="none" stroke="#115E59" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

export const SHOWCASE_SEED_IMAGES: GalleryImage[] = [
  {
    id: 'demo-aurora-nebula',
    name: 'aurora-nebula-4k.svg',
    path: 'wallpapers/2026/aurora-nebula-4k.svg',
    folder: 'wallpapers/2026',
    sha: '9f8e7d6c5b4a3210fedcba9876543210abcdef01',
    size: 184320,
    originalSize: 412800,
    width: 1920,
    height: 1080,
    mimeType: 'image/svg+xml',
    extension: 'svg',
    createdAt: '2026-12-06T21:30:00.000Z',
    source: 'demo',
    owner: 'prism-studio',
    repo: 'visual-assets',
    branch: 'main',
    previewUrl: svgToDataUrl(AURORA_SVG),
    dominantColors: ['#E6ECEF', '#5B707D', '#25333D', '#D88C6A', '#9AAAB4'],
    tags: ['壁纸', '北欧晨雾', '4K'],
    favorite: true,
    note: '北欧低饱和度远山晨雾横版视觉主图',
  },
  {
    id: 'demo-cyber-skyline',
    name: 'cyber-dusk-vertical.svg',
    path: 'photography/editorial/cyber-dusk-vertical.svg',
    folder: 'photography/editorial',
    sha: '8a7b6c5d4e3f210987654321fedcba0987654321',
    size: 142600,
    originalSize: 298400,
    width: 1080,
    height: 1520,
    mimeType: 'image/svg+xml',
    extension: 'svg',
    createdAt: '2026-12-06T19:15:00.000Z',
    source: 'demo',
    owner: 'prism-studio',
    repo: 'visual-assets',
    branch: 'main',
    previewUrl: svgToDataUrl(VERTICAL_POSTER_SVG),
    dominantColors: ['#EFECE6', '#1F2421', '#B86B4B', '#8C9A90', '#C9C1B4'],
    tags: ['竖版海报', '瑞士网格', '杂志'],
    favorite: true,
    note: '瑞士现代主义建筑几何竖版展览海报',
  },
  {
    id: 'demo-transparent-crystal',
    name: 'prism-crystal-badge.svg',
    path: 'ui-assets/icons/prism-crystal-badge.svg',
    folder: 'ui-assets/icons',
    sha: '7c6d5e4f3a2b109876543210abcdef1234567890',
    size: 28940,
    width: 800,
    height: 800,
    mimeType: 'image/svg+xml',
    extension: 'svg',
    createdAt: '2026-12-06T16:40:00.000Z',
    source: 'demo',
    owner: 'prism-studio',
    repo: 'visual-assets',
    branch: 'main',
    previewUrl: svgToDataUrl(TRANSPARENT_CRYSTAL_SVG),
    dominantColors: ['#2C3E3B', '#6B8E85', '#D7E0DD', '#465C57', '#182220'],
    tags: ['透明通道', '青釉徽标', 'Icon'],
    favorite: false,
    note: '含 Alpha 透明背景，可在灯箱切换棋盘格/深浅底检视边缘',
  },
  {
    id: 'demo-arch-diagram',
    name: 'cdn-edge-topology.svg',
    path: 'blog/architecture/cdn-edge-topology.svg',
    folder: 'blog/architecture',
    sha: '6d5e4f3a2b1c098765432109fedcba9876543211',
    size: 96400,
    originalSize: 215000,
    width: 1600,
    height: 960,
    mimeType: 'image/svg+xml',
    extension: 'svg',
    createdAt: '2026-12-05T14:20:00.000Z',
    source: 'demo',
    owner: 'prism-studio',
    repo: 'visual-assets',
    branch: 'main',
    previewUrl: svgToDataUrl(ARCH_DIAGRAM_SVG),
    dominantColors: ['#F7F8FA', '#18181B', '#334155', '#0F766E', '#E5E8EC'],
    tags: ['技术博客', '架构图', 'CDN'],
    favorite: false,
    note: '极简白底技术架构与边缘节点拓扑示意图',
  },
  {
    id: 'demo-nordic-poster',
    name: 'bauhaus-desert-sun.svg',
    path: 'photography/editorial/bauhaus-desert-sun.svg',
    folder: 'photography/editorial',
    sha: '5e4f3a2b1c0d987654321098abcdef0123456789',
    size: 118200,
    width: 1080,
    height: 1350,
    mimeType: 'image/svg+xml',
    extension: 'svg',
    createdAt: '2026-12-05T09:10:00.000Z',
    source: 'demo',
    owner: 'prism-studio',
    repo: 'visual-assets',
    branch: 'main',
    previewUrl: svgToDataUrl(NORDIC_POSTER_SVG),
    dominantColors: ['#EDE4D5', '#C8644B', '#CFA97E', '#263B40', '#3A6B63'],
    tags: ['包豪斯', '暖砂色', '展厅精选'],
    favorite: true,
    note: '展厅模式暖砂纸本色调艺术画作样本',
  },
  {
    id: 'demo-glass-uikit',
    name: 'glassmorphism-analytics.svg',
    path: 'ui-assets/cards/glassmorphism-analytics.svg',
    folder: 'ui-assets/cards',
    sha: '4f3a2b1c0d9e876543210987fedcba0192837465',
    size: 164800,
    originalSize: 382000,
    width: 1440,
    height: 1080,
    mimeType: 'image/svg+xml',
    extension: 'svg',
    createdAt: '2026-12-04T20:05:00.000Z',
    source: 'demo',
    owner: 'prism-studio',
    repo: 'visual-assets',
    branch: 'main',
    previewUrl: svgToDataUrl(UI_KIT_CARD_SVG),
    dominantColors: ['#FFFFFF', '#18181B', '#115E59', '#EAECEF', '#F4F5F7'],
    tags: ['UI设计', '极简留白', '组件库'],
    favorite: false,
    note: '纯净白底产品数据看板界面设计稿',
  },
  {
    id: 'demo-oceanic-wave',
    name: 'emerald-tide-ultrawide.svg',
    path: 'wallpapers/2026/emerald-tide-ultrawide.svg',
    folder: 'wallpapers/2026',
    sha: '3a2b1c0d9e8f765432109876abcdef5647382910',
    size: 131072,
    width: 1920,
    height: 900,
    mimeType: 'image/svg+xml',
    extension: 'svg',
    createdAt: '2026-12-03T11:45:00.000Z',
    source: 'demo',
    owner: 'prism-studio',
    repo: 'visual-assets',
    branch: 'main',
    previewUrl: svgToDataUrl(OCEANIC_WAVE_SVG),
    dominantColors: ['#1A2A2C', '#274346', '#52797A', '#7FA3A0', '#C9DBD7'],
    tags: ['带鱼屏', '青黛层峦', '壁纸'],
    favorite: false,
    note: '21:9 超宽幅矿物青黛流体壁纸',
  },
];
