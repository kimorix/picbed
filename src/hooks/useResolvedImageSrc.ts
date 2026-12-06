import { useEffect, useState } from 'react';
import { fetchAuthenticatedPreviewUrl } from '@/services/githubApi';
import { useConfigStore } from '@/stores/useConfigStore';
import { useGalleryStore } from '@/stores/useGalleryStore';
import type { GalleryImage } from '@/types';
import { inspectImagePaletteAndSize } from '@/utils/colorExtractor';
import { buildCdnUrl } from '@/utils/linkBuilder';

export function useResolvedImageSrc(image: GalleryImage | null): {
  src: string;
  isLoadingAuth: boolean;
  handleLoadError: () => void;
} {
  const cdnProvider = useConfigStore((s) => s.cdnProvider);
  const customCdnTemplate = useConfigStore((s) => s.customCdnTemplate);
  const profiles = useConfigStore((s) => s.profiles);
  const activeProfileId = useConfigStore((s) => s.activeProfileId);
  const demoModeForced = useConfigStore((s) => s.demoModeForced);
  const enrichImageMetadata = useGalleryStore((s) => s.enrichImageMetadata);

  const activeProfile =
    !demoModeForced && activeProfileId
      ? profiles.find((p) => p.id === activeProfileId) || null
      : null;

  const [authBlobUrl, setAuthBlobUrl] = useState<string>('');
  const [fallbackStage, setFallbackStage] = useState<number>(0);
  const [isLoadingAuth, setIsLoadingAuth] = useState<boolean>(false);

  useEffect(() => {
    setFallbackStage(0);
    setAuthBlobUrl('');
  }, [image?.id, cdnProvider, customCdnTemplate]);

  useEffect(() => {
    if (!image) return;
    if (image.previewUrl) return;
    if (image.source !== 'github' || !activeProfile) return;

    const shouldUseAuthFetch = Boolean(activeProfile.isPrivate) || fallbackStage >= 2;
    if (!shouldUseAuthFetch) return;

    let cancelled = false;
    setIsLoadingAuth(true);
    fetchAuthenticatedPreviewUrl(activeProfile, image.path, image.mimeType)
      .then((url) => {
        if (!cancelled) {
          setAuthBlobUrl(url);
          setIsLoadingAuth(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setIsLoadingAuth(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [image, activeProfile, fallbackStage]);

  const resolvedSrc = (() => {
    if (!image) return '';
    if (image.previewUrl) return image.previewUrl;
    if (authBlobUrl) return authBlobUrl;
    if (fallbackStage === 1) {
      return buildCdnUrl(image, 'raw');
    }
    return buildCdnUrl(image, cdnProvider, customCdnTemplate);
  })();

  // Lazily enrich dimensions & dominant palette for remote GitHub images
  useEffect(() => {
    if (!image || !resolvedSrc) return;
    if (image.width && image.dominantColors && image.dominantColors.length > 0) {
      return;
    }

    let cancelled = false;
    inspectImagePaletteAndSize(resolvedSrc).then((info) => {
      if (cancelled) return;
      if (info.width > 0 || info.dominantColors.length > 0) {
        enrichImageMetadata(image.id, {
          width: info.width || image.width,
          height: info.height || image.height,
          dominantColors:
            info.dominantColors.length > 0
              ? info.dominantColors
              : image.dominantColors,
        });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [image?.id, resolvedSrc]);

  const handleLoadError = () => {
    setFallbackStage((prev) => Math.min(prev + 1, 2));
  };

  return { src: resolvedSrc, isLoadingAuth, handleLoadError };
}
