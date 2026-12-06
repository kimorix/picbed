import { create } from 'zustand';
import { uploadImageToGithub } from '@/services/githubApi';
import type { GalleryImage, UploadTask } from '@/types';
import { blobToBase64, normalizeRepoPath } from '@/utils/base64';
import { copyTextToClipboard } from '@/utils/clipboard';
import { inspectImagePaletteAndSize } from '@/utils/colorExtractor';
import {
  extractFolderFromPath,
  getExtension,
  isSupportedImagePath,
} from '@/utils/formatters';
import { processImageBeforeUpload } from '@/utils/imageProcessor';
import { formatImageLink } from '@/utils/linkBuilder';
import {
  generateTargetFilename,
  resolveDirectoryTemplate,
} from '@/utils/naming';
import { useConfigStore } from './useConfigStore';
import { useGalleryStore } from './useGalleryStore';
import { useToastStore } from './useToastStore';

interface UploadStoreState {
  tasks: UploadTask[];
  isWorkbenchExpanded: boolean;
  isRunningQueue: boolean;

  setWorkbenchExpanded: (expanded: boolean) => void;
  enqueueFiles: (files: File[], overrideFolder?: string) => void;
  startUploadQueue: () => Promise<void>;
  retryFailedTasks: () => Promise<void>;
  removeTask: (id: string) => void;
  clearCompletedTasks: () => void;
}

let uploadSeq = 0;

async function blobToDataUrl(blob: Blob): Promise<string> {
  const b64 = await blobToBase64(blob);
  return `data:${blob.type || 'image/png'};base64,${b64}`;
}

export const useUploadStore = create<UploadStoreState>((set, get) => ({
  tasks: [],
  isWorkbenchExpanded: false,
  isRunningQueue: false,

  setWorkbenchExpanded: (isWorkbenchExpanded) => set({ isWorkbenchExpanded }),

  enqueueFiles: (incomingFiles, overrideFolder) => {
    const validFiles = incomingFiles.filter(
      (file) =>
        file.type.startsWith('image/') || isSupportedImagePath(file.name),
    );

    if (validFiles.length === 0) {
      useToastStore.getState().pushToast({
        title: '未检测到受支持的图片文件',
        description: '支持 PNG、JPG、WebP、SVG、GIF、AVIF、BMP、ICO 格式',
        variant: 'warning',
      });
      return;
    }

    const configState = useConfigStore.getState();
    const activeProfile = configState.getActiveProfile();
    const { pipeline } = configState;
    const baseDir = activeProfile ? activeProfile.baseDir : '';

    const resolvedDir =
      overrideFolder !== undefined && overrideFolder !== 'ALL' && overrideFolder !== 'FAVORITES'
        ? normalizeRepoPath(overrideFolder)
        : resolveDirectoryTemplate(baseDir, pipeline.targetSubDir);

    const newTasks: UploadTask[] = validFiles.map((file) => {
      uploadSeq += 1;
      const origExt = getExtension(file.name) || 'png';
      const targetExt =
        origExt === 'svg' || origExt === 'gif' || origExt === 'ico'
          ? origExt
          : pipeline.outputFormat === 'original'
            ? origExt
            : pipeline.outputFormat === 'jpeg'
              ? 'jpg'
              : pipeline.outputFormat;

      const targetName = generateTargetFilename(
        file.name,
        pipeline.namingRule,
        targetExt,
        pipeline.customPrefix,
      );
      const targetPath = normalizeRepoPath(resolvedDir, targetName);
      const previewUrl =
        typeof URL.createObjectURL === 'function'
          ? URL.createObjectURL(file)
          : '';

      return {
        id: `upload-${Date.now()}-${uploadSeq}`,
        file,
        previewUrl,
        targetName,
        targetPath,
        originalSize: file.size,
        status: 'queued',
        progress: 0,
        createdAt: Date.now(),
      };
    });

    set((state) => ({
      tasks: [...newTasks, ...state.tasks],
      isWorkbenchExpanded: true,
    }));

    if (pipeline.autoUploadOnSelect) {
      void get().startUploadQueue();
    } else {
      useToastStore.getState().pushToast({
        title: `已加入待上传队列（${newTasks.length} 张）`,
        description: '确认参数后点击「开始上传」推送至仓库',
        variant: 'info',
      });
    }
  },

  startUploadQueue: async () => {
    if (get().isRunningQueue) return;
    set({ isRunningQueue: true });

    const completedImages: GalleryImage[] = [];

    try {
      while (true) {
        const nextTask = get().tasks.find((t) => t.status === 'queued');
        if (!nextTask) break;

        const configState = useConfigStore.getState();
        const activeProfile = configState.getActiveProfile();
        const { pipeline } = configState;

        set((state) => ({
          tasks: state.tasks.map((t) =>
            t.id === nextTask.id
              ? { ...t, status: 'processing', progress: 25, error: undefined }
              : t,
          ),
        }));

        try {
          const processed = await processImageBeforeUpload(
            nextTask.file,
            pipeline,
          );
          const paletteInfo = nextTask.previewUrl
            ? await inspectImagePaletteAndSize(nextTask.previewUrl)
            : { width: 0, height: 0, dominantColors: [] };

          const width = processed.width || paletteInfo.width || undefined;
          const height = processed.height || paletteInfo.height || undefined;

          set((state) => ({
            tasks: state.tasks.map((t) =>
              t.id === nextTask.id
                ? {
                    ...t,
                    status: 'uploading',
                    progress: 65,
                    processedSize: processed.blob.size,
                    width,
                    height,
                  }
                : t,
            ),
          }));

          let createdImage: GalleryImage;

          if (activeProfile) {
            // Serialized commit to GitHub REST API prevents 409 branch HEAD conflicts
            const ghResult = await uploadImageToGithub(activeProfile, {
              repoPath: nextTask.targetPath,
              blob: processed.blob,
              filename: nextTask.targetName,
            });

            createdImage = {
              id: `gh-${activeProfile.owner}-${activeProfile.repo}-${activeProfile.branch}-${ghResult.finalPath}`,
              name: ghResult.finalName,
              path: ghResult.finalPath,
              folder: extractFolderFromPath(ghResult.finalPath),
              sha: ghResult.sha,
              size: ghResult.size,
              originalSize: nextTask.originalSize,
              width,
              height,
              mimeType: processed.mimeType,
              extension: processed.extension,
              createdAt: new Date().toISOString(),
              source: 'github',
              owner: activeProfile.owner,
              repo: activeProfile.repo,
              branch: activeProfile.branch,
              previewUrl: nextTask.previewUrl,
              commitUrl: ghResult.commitUrl,
              dominantColors: paletteInfo.dominantColors,
              tags: extractFolderFromPath(ghResult.finalPath)
                ? [extractFolderFromPath(ghResult.finalPath).split('/').pop()!]
                : ['新上传'],
              favorite: false,
            };
          } else {
            // Demo Sandbox Mode: persist compact preview as Data URL (if <= 1.8MB) or Object URL
            const previewUrl =
              processed.blob.size <= 1_800_000
                ? await blobToDataUrl(processed.blob)
                : nextTask.previewUrl;

            createdImage = {
              id: `demo-upload-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              name: nextTask.targetName,
              path: nextTask.targetPath,
              folder: extractFolderFromPath(nextTask.targetPath),
              sha: Array.from({ length: 40 }, () =>
                Math.floor(Math.random() * 16).toString(16),
              ).join(''),
              size: processed.blob.size,
              originalSize: nextTask.originalSize,
              width,
              height,
              mimeType: processed.mimeType,
              extension: processed.extension,
              createdAt: new Date().toISOString(),
              source: 'demo',
              owner: 'prism-studio',
              repo: 'visual-assets',
              branch: 'main',
              previewUrl,
              dominantColors: paletteInfo.dominantColors,
              tags: ['本地演示上传'],
              favorite: false,
            };
          }

          useGalleryStore.getState().prependUploadedImage(createdImage);
          completedImages.push(createdImage);

          set((state) => ({
            tasks: state.tasks.map((t) =>
              t.id === nextTask.id
                ? {
                    ...t,
                    status: 'success',
                    progress: 100,
                    targetPath: createdImage.path,
                    targetName: createdImage.name,
                    resultImageId: createdImage.id,
                  }
                : t,
            ),
          }));
        } catch (err) {
          const errMsg = err instanceof Error ? err.message : '上传失败';
          set((state) => ({
            tasks: state.tasks.map((t) =>
              t.id === nextTask.id
                ? { ...t, status: 'error', progress: 100, error: errMsg }
                : t,
            ),
          }));
          useToastStore.getState().pushToast({
            title: `${nextTask.file.name} 上传失败`,
            description: errMsg,
            variant: 'error',
          });
        }
      }

      if (completedImages.length > 0) {
        const cfg = useConfigStore.getState();
        if (cfg.pipeline.autoCopyAfterUpload) {
          const links = completedImages
            .map((img) =>
              formatImageLink(
                img,
                cfg.preferredLinkFormat,
                cfg.cdnProvider,
                cfg.customCdnTemplate,
              ),
            )
            .join('\n');
          const copied = await copyTextToClipboard(links);
          useToastStore.getState().pushToast({
            title: `成功上传 ${completedImages.length} 张图片${copied ? '，已自动复制链接' : ''}`,
            description: cfg.getActiveProfile()
              ? `已推送至 GitHub 仓库 ${cfg.getActiveProfile()!.owner}/${cfg.getActiveProfile()!.repo}`
              : '已存入演示图库（连接 GitHub 仓库后可直传云端）',
            variant: 'success',
          });
        } else {
          useToastStore.getState().pushToast({
            title: `已完成 ${completedImages.length} 张图片上传`,
            variant: 'success',
          });
        }
      }
    } finally {
      set({ isRunningQueue: false });
    }
  },

  retryFailedTasks: async () => {
    set((state) => ({
      tasks: state.tasks.map((t) =>
        t.status === 'error'
          ? { ...t, status: 'queued', progress: 0, error: undefined }
          : t,
      ),
    }));
    await get().startUploadQueue();
  },

  removeTask: (id) =>
    set((state) => ({
      tasks: state.tasks.filter((t) => t.id !== id),
    })),

  clearCompletedTasks: () =>
    set((state) => ({
      tasks: state.tasks.filter((t) => t.status !== 'success'),
    })),
}));
