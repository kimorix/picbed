import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from '@/App';
import { useConfigStore } from '@/stores/useConfigStore';
import { useUploadStore } from '@/stores/useUploadStore';

describe('PrismHub App full interactive workflow', () => {
  it('renders showcase gallery, collapses sidebar, switches themes, opens inspector, lightbox & settings', async () => {
    render(<App />);

    // Brand & initial showcase gallery items
    expect(screen.getByText('PrismHub 星图床')).toBeInTheDocument();
    expect(document.documentElement.dataset.theme).toBe('alabaster');
    expect(document.documentElement.dataset.accent).toBe('monochrome');
    expect(screen.getByText('aurora-nebula-4k.svg')).toBeInTheDocument();

    // Collapse & expand left sidebar
    fireEvent.click(screen.getByLabelText('收起侧边栏'));
    expect(useConfigStore.getState().sidebarCollapsed).toBe(true);
    expect(screen.queryByText('PrismHub 星图床')).not.toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('展开侧边栏'));
    expect(useConfigStore.getState().sidebarCollapsed).toBe(false);
    expect(screen.getByText('PrismHub 星图床')).toBeInTheDocument();

    // Open Theme & Accent Palette Popover and switch surface + accent
    fireEvent.click(screen.getByLabelText('切换外观主题与强调色'));
    fireEvent.click(screen.getByText('暖砂纸本'));
    expect(document.documentElement.dataset.theme).toBe('ivory');
    fireEvent.click(screen.getByText('薄荷翠绿'));
    expect(document.documentElement.dataset.accent).toBe('emerald');
    fireEvent.click(screen.getByText('活力暖橙'));
    expect(document.documentElement.dataset.accent).toBe('orange');
    fireEvent.click(screen.getByText('纯净皓白'));
    expect(document.documentElement.dataset.theme).toBe('alabaster');

    // Switch to Showcase Exhibition view
    fireEvent.click(screen.getByTitle('展厅视图'));
    expect(screen.getByText('视觉主色板（点击复制色值）')).toBeInTheDocument();

    // Switch to List Table view
    fireEvent.click(screen.getByTitle('列表视图'));
    expect(screen.getByText('文件名 / 仓库路径')).toBeInTheDocument();

    // Switch back to Grid view & filter by search query
    fireEvent.click(screen.getByTitle('网格视图'));
    const searchInput = screen.getByPlaceholderText(
      '搜索文件名、目录、标签或备注...',
    );
    fireEvent.change(searchInput, { target: { value: 'prism-crystal' } });
    expect(screen.getByText('prism-crystal-badge.svg')).toBeInTheDocument();
    expect(screen.queryByText('aurora-nebula-4k.svg')).not.toBeInTheDocument();

    // Click card title button to open Inspector Drawer & add tag
    fireEvent.click(screen.getByText('prism-crystal-badge.svg'));
    expect(screen.getByText('多格式加速外链一键复制')).toBeInTheDocument();

    const tagInput = screen.getByPlaceholderText('输入新标签按回车添加...');
    fireEvent.change(tagInput, { target: { value: '精选测试' } });
    fireEvent.submit(tagInput.closest('form')!);
    expect(screen.getByText('#精选测试')).toBeInTheDocument();

    // Open Fullscreen Lightbox from Inspector & close it
    fireEvent.click(screen.getByRole('button', { name: /全屏灯箱/ }));
    expect(
      screen.getByRole('dialog', { name: /全屏灯箱预览/ }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('关闭灯箱'));

    // Close inspector & clear search
    fireEvent.click(screen.getByLabelText('关闭详情面板'));
    fireEvent.click(screen.getByLabelText('清空搜索'));
    expect(screen.getByText('aurora-nebula-4k.svg')).toBeInTheDocument();

    // Open GitHub Settings Modal & switch tabs
    fireEvent.click(screen.getByLabelText('打开仓库设置'));
    expect(
      screen.getByText('图床仓库连接与全局工作流配置'),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /CDN 加速与域名模板/ }));
    expect(
      screen.getByText('国内与全球节点高速缓存分发，适合公开仓库博客与文档配图'),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /压缩与水印策略/ }));
    expect(
      screen.getByText('启用上传前自动嵌入版权文字水印'),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText('关闭设置窗口'));
  });

  it('processes and uploads new image files with visible progress bars', async () => {
    render(<App />);

    const svgFile = new File(
      ['<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"></svg>'],
      'unit-test-badge.svg',
      { type: 'image/svg+xml' },
    );

    await act(async () => {
      useUploadStore.getState().enqueueFiles([svgFile], 'ui-assets/icons');
    });

    await waitFor(() => {
      expect(
        screen.getAllByText(/unit-test-badge\.svg/).length,
      ).toBeGreaterThan(0);
      const progressBars = screen.getAllByRole('progressbar');
      expect(progressBars.length).toBeGreaterThan(0);
      expect(progressBars[0]).toHaveAttribute('aria-valuenow', '100');
    });
  });
});
