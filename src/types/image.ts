export type ImageSource = 'github' | 'demo';

export type ImageOrientation = 'landscape' | 'portrait' | 'square';

export interface GalleryImage {
  id: string;
  name: string;
  path: string;
  folder: string;
  sha: string;
  size: number;
  originalSize?: number;
  width?: number;
  height?: number;
  mimeType: string;
  extension: string;
  createdAt: string;
  source: ImageSource;
  owner: string;
  repo: string;
  branch: string;
  previewUrl?: string;
  downloadUrl?: string;
  isPrivateRepo?: boolean;
  commitUrl?: string;
  dominantColors?: string[];
  tags: string[];
  favorite: boolean;
  note?: string;
}

export type UploadTaskStatus =
  | 'queued'
  | 'processing'
  | 'uploading'
  | 'success'
  | 'error';

export interface UploadTask {
  id: string;
  file: File;
  previewUrl: string;
  targetName: string;
  targetPath: string;
  originalSize: number;
  processedSize?: number;
  width?: number;
  height?: number;
  status: UploadTaskStatus;
  progress: number;
  stageLabel?: string;
  error?: string;
  resultImageId?: string;
  createdAt: number;
}

export interface GalleryMetadataPatch {
  tags?: string[];
  favorite?: boolean;
  note?: string;
  dominantColors?: string[];
  width?: number;
  height?: number;
  originalSize?: number;
  createdAt?: string;
  downloadUrl?: string;
}
