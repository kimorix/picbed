import type { CdnPreset, LinkFormat, NamingRule, OutputFormat } from '@/types';

export const CDN_PRESETS: CdnPreset[] = [
  {
    id: 'jsdelivr',
    label: 'jsDelivr 全球加速',
    badge: '推荐 CDN',
    description: '国内与全球节点高速缓存分发，适合公开仓库博客与文档配图',
    template: 'https://cdn.jsdelivr.net/gh/{owner}/{repo}@{branch}/{path}',
  },
  {
    id: 'raw',
    label: 'GitHub Raw 原生直链',
    badge: '官方源站',
    description: 'GitHub 官方原始文件流地址，实时更新无缓存延迟',
    template: 'https://raw.githubusercontent.com/{owner}/{repo}/{branch}/{path}',
  },
  {
    id: 'statically',
    label: 'Statically 图像加速',
    badge: '多源 CDN',
    description: '基于 Cloudflare / Fastly 的开源静态资源边缘加速网络',
    template: 'https://cdn.statically.io/gh/{owner}/{repo}@{branch}/{path}',
  },
  {
    id: 'ghproxy',
    label: 'GHProxy 镜像加速',
    badge: '镜像代理',
    description: '对 GitHub Raw 链接进行边缘代理加速',
    template:
      'https://mirror.ghproxy.com/https://raw.githubusercontent.com/{owner}/{repo}/{branch}/{path}',
  },
  {
    id: 'custom',
    label: '自定义域名模板',
    badge: '私有网关',
    description: '支持 {owner}、{repo}、{branch}、{path} 占位符的专属域名模板',
    template: 'https://img.example.com/{path}',
  },
];

export const LINK_FORMAT_OPTIONS: Array<{
  id: LinkFormat;
  label: string;
  shortLabel: string;
  example: string;
}> = [
  {
    id: 'markdown',
    label: 'Markdown 语法',
    shortLabel: 'MD',
    example: '![image.webp](https://...)',
  },
  {
    id: 'url',
    label: 'URL 纯直链',
    shortLabel: 'URL',
    example: 'https://cdn.jsdelivr.net/...',
  },
  {
    id: 'html',
    label: 'HTML 标签',
    shortLabel: 'HTML',
    example: '<img src="https://..." alt="image" />',
  },
  {
    id: 'bbcode',
    label: 'BBCode 论坛码',
    shortLabel: 'BBC',
    example: '[img]https://...[/img]',
  },
  {
    id: 'markdown_linked',
    label: '可点击大图 Markdown',
    shortLabel: 'MD+',
    example: '[![image](https://...)](https://...)',
  },
];

export const NAMING_RULE_OPTIONS: Array<{
  id: NamingRule;
  label: string;
  description: string;
}> = [
  {
    id: 'timestamp_orig',
    label: '时间戳 + 原文件名',
    description: '20261207-0016-hero-banner.webp（兼顾可读性与防重名）',
  },
  {
    id: 'date_hash',
    label: '日期 + 短哈希',
    description: '20261207-a8f3k9c2.webp（整洁短链，适合对外发布）',
  },
  {
    id: 'uuid',
    label: '随机唯一 ID',
    description: 'f47ac10b-58cc-4372.webp（彻底隐藏本地原始命名）',
  },
  {
    id: 'original',
    label: '保持原文件名',
    description: 'hero-banner.webp（语义清晰，适合固定引用资产）',
  },
  {
    id: 'timestamp',
    label: '纯精确时间戳',
    description: '20261207001625812.webp（按时间字典序严格递增）',
  },
];

export const OUTPUT_FORMAT_OPTIONS: Array<{
  id: OutputFormat;
  label: string;
  badge?: string;
}> = [
  { id: 'webp', label: '智能转 WebP', badge: '省流 65%' },
  { id: 'original', label: '保持原格式' },
  { id: 'jpeg', label: '转为 JPEG' },
  { id: 'png', label: '转为无损 PNG' },
];

export const IMAGE_EXTENSIONS = new Set([
  'png',
  'jpg',
  'jpeg',
  'webp',
  'gif',
  'svg',
  'avif',
  'bmp',
  'ico',
]);
