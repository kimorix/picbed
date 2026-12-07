import type {
  GalleryImage,
  GithubBranchSummary,
  GithubProfile,
  GithubRepoSummary,
  GithubTreeItem,
  GithubUploadResponse,
  GithubUserInfo,
} from '@/types';
import { blobToBase64, encodeGithubPath, normalizeRepoPath } from '@/utils/base64';
import {
  extractFolderFromPath,
  extractNameFromPath,
  getExtension,
  getMimeByExtension,
  isSupportedImagePath,
} from '@/utils/formatters';
import { appendUniqueSuffix } from '@/utils/naming';

const GITHUB_API_BASE = 'https://api.github.com';

export class GithubApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'GithubApiError';
    this.status = status;
  }
}

function buildHeaders(token: string, extra?: Record<string, string>): HeadersInit {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    ...extra,
  };
  if (token.trim()) {
    headers.Authorization = `Bearer ${token.trim()}`;
  }
  return headers;
}

async function githubRequest<T>(
  endpoint: string,
  token: string,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(`${GITHUB_API_BASE}${endpoint}`, {
    ...init,
    headers: {
      ...buildHeaders(token),
      ...(init?.headers as Record<string, string> | undefined),
    },
  });

  if (!response.ok) {
    let detail = response.statusText;
    try {
      const errBody = (await response.json()) as { message?: string };
      if (errBody?.message) detail = errBody.message;
    } catch {
      // ignore non-JSON body
    }

    if (response.status === 401) {
      throw new GithubApiError('GitHub Token 无效或已过期，请检查令牌权限', 401);
    }
    if (response.status === 403) {
      throw new GithubApiError(`GitHub 访问受限或超出速率限制：${detail}`, 403);
    }
    if (response.status === 404) {
      throw new GithubApiError(`未找到目标仓库、分支或文件路径（404：${detail}）`, 404);
    }
    throw new GithubApiError(`GitHub API 请求失败 (${response.status}): ${detail}`, response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

export async function verifyGithubToken(token: string): Promise<GithubUserInfo> {
  return githubRequest<GithubUserInfo>('/user', token);
}

export async function listUserRepos(token: string): Promise<GithubRepoSummary[]> {
  return githubRequest<GithubRepoSummary[]>(
    '/user/repos?per_page=100&sort=updated&affiliation=owner,collaborator,organization_member',
    token,
  );
}

export async function getRepoInfo(
  token: string,
  owner: string,
  repo: string,
): Promise<GithubRepoSummary> {
  return githubRequest<GithubRepoSummary>(
    `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
    token,
  );
}

export async function listRepoBranches(
  token: string,
  owner: string,
  repo: string,
): Promise<GithubBranchSummary[]> {
  return githubRequest<GithubBranchSummary[]>(
    `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/branches?per_page=100`,
    token,
  );
}

export async function updateRepoVisibility(
  token: string,
  owner: string,
  repo: string,
  isPrivate: boolean,
): Promise<GithubRepoSummary> {
  return githubRequest<GithubRepoSummary>(
    `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
    token,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ private: isPrivate }),
    },
  );
}

export async function fetchSignedDownloadUrl(
  profile: GithubProfile,
  repoPath: string,
): Promise<string | null> {
  const encodedPath = encodeGithubPath(repoPath);
  const endpoint = `/repos/${encodeURIComponent(profile.owner)}/${encodeURIComponent(
    profile.repo,
  )}/contents/${encodedPath}?ref=${encodeURIComponent(profile.branch)}`;

  const res = await githubRequest<{ download_url?: string | null }>(
    endpoint,
    profile.token,
  );
  return res?.download_url || null;
}

export async function createGithubRepo(
  token: string,
  params: { name: string; description: string; isPrivate: boolean },
): Promise<GithubRepoSummary> {
  return githubRequest<GithubRepoSummary>('/user/repos', token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: params.name.trim(),
      description: params.description.trim() || 'PrismHub 云端图床存储仓库',
      private: params.isPrivate,
      auto_init: true,
    }),
  });
}

function isEmptyRepositoryError(err: unknown): boolean {
  return (
    err instanceof GithubApiError &&
    err.status === 409 &&
    /empty/i.test(err.message)
  );
}

export async function getExistingFileSha(
  profile: GithubProfile,
  repoPath: string,
): Promise<string | null> {
  const encodedPath = encodeGithubPath(repoPath);
  const endpoint = `/repos/${encodeURIComponent(profile.owner)}/${encodeURIComponent(
    profile.repo,
  )}/contents/${encodedPath}?ref=${encodeURIComponent(profile.branch)}`;

  try {
    const res = await githubRequest<{ sha?: string } | Array<unknown>>(
      endpoint,
      profile.token,
    );
    if (res && !Array.isArray(res) && typeof res.sha === 'string') {
      return res.sha;
    }
    return null;
  } catch (err) {
    if (
      err instanceof GithubApiError &&
      (err.status === 404 || isEmptyRepositoryError(err))
    ) {
      return null;
    }
    throw err;
  }
}

function githubPutWithProgress<T>(
  endpoint: string,
  token: string,
  bodyJson: string,
  onProgress?: (percent: number) => void,
): Promise<T> {
  const isFetchMocked =
    typeof globalThis.fetch === 'function' && 'mock' in globalThis.fetch;

  if (typeof XMLHttpRequest === 'undefined' || isFetchMocked || !onProgress) {
    onProgress?.(45);
    return githubRequest<T>(endpoint, token, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: bodyJson,
    }).then((res) => {
      onProgress?.(100);
      return res;
    });
  }

  return new Promise<T>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', `${GITHUB_API_BASE}${endpoint}`, true);
    xhr.setRequestHeader('Accept', 'application/vnd.github+json');
    xhr.setRequestHeader('X-GitHub-Api-Version', '2022-11-28');
    xhr.setRequestHeader('Content-Type', 'application/json');
    if (token.trim()) {
      xhr.setRequestHeader('Authorization', `Bearer ${token.trim()}`);
    }

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        // Upload transfer accounts for 0% -> 88%, leaving 88% -> 100% for GitHub server commit creation
        const uploadPct = Math.min(
          88,
          Math.round((event.loaded / event.total) * 88),
        );
        onProgress(uploadPct);
      }
    };

    xhr.upload.onload = () => {
      onProgress(92);
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(100);
        try {
          resolve(JSON.parse(xhr.responseText) as T);
        } catch {
          reject(new GithubApiError('解析 GitHub 响应失败', xhr.status));
        }
        return;
      }

      let detail = xhr.statusText || 'Error';
      try {
        const parsed = JSON.parse(xhr.responseText) as { message?: string };
        if (parsed?.message) detail = parsed.message;
      } catch {
        // ignore
      }

      if (xhr.status === 401) {
        reject(new GithubApiError('GitHub Token 无效或已过期，请检查令牌权限', 401));
      } else if (xhr.status === 403) {
        reject(new GithubApiError(`GitHub 访问受限或超出速率限制：${detail}`, 403));
      } else if (xhr.status === 404) {
        reject(
          new GithubApiError(`未找到目标仓库、分支或文件路径（404：${detail}）`, 404),
        );
      } else {
        reject(
          new GithubApiError(
            `GitHub API 请求失败 (${xhr.status}): ${detail}`,
            xhr.status,
          ),
        );
      }
    };

    xhr.onerror = () => {
      reject(new GithubApiError('网络连接中断，上传至 GitHub 失败', 0));
    };

    xhr.send(bodyJson);
  });
}

export async function uploadImageToGithub(
  profile: GithubProfile,
  params: {
    repoPath: string;
    blob: Blob;
    filename: string;
    onProgress?: (percent: number) => void;
  },
): Promise<{
  finalPath: string;
  finalName: string;
  sha: string;
  size: number;
  commitUrl: string;
  downloadUrl: string | null;
}> {
  let finalPath = normalizeRepoPath(params.repoPath);
  let existingSha = await getExistingFileSha(profile, finalPath);

  if (existingSha && profile.conflictStrategy === 'rename') {
    finalPath = appendUniqueSuffix(finalPath);
    existingSha = null;
  }

  const base64Content = await blobToBase64(params.blob);

  const sendPut = async (
    pathToPut: string,
    shaToUse: string | null,
    includeBranch = true,
  ) => {
    const finalFile = extractNameFromPath(pathToPut);
    const commitMessage = (
      profile.commitTemplate || 'chore(picbed): upload {{filename}}'
    ).replace(/\{\{filename\}\}/g, finalFile);

    const encodedPath = encodeGithubPath(pathToPut);
    const endpoint = `/repos/${encodeURIComponent(profile.owner)}/${encodeURIComponent(
      profile.repo,
    )}/contents/${encodedPath}`;

    const payload: Record<string, string> = {
      message: commitMessage,
      content: base64Content,
    };
    if (includeBranch && profile.branch) {
      payload.branch = profile.branch;
    }
    if (shaToUse) {
      payload.sha = shaToUse;
    }

    return githubPutWithProgress<GithubUploadResponse>(
      endpoint,
      profile.token,
      JSON.stringify(payload),
      params.onProgress,
    );
  };

  let result: GithubUploadResponse;
  try {
    result = await sendPut(finalPath, existingSha, true);
  } catch (err) {
    if (
      isEmptyRepositoryError(err) ||
      (err instanceof GithubApiError && err.status === 404 && !existingSha)
    ) {
      // Uninitialized empty Git repository: omit branch parameter to initialize default branch
      result = await sendPut(finalPath, null, false);
    } else if (err instanceof GithubApiError && err.status === 409) {
      // Automatically recover from transient 409 Git ref race condition
      const refreshedSha = await getExistingFileSha(profile, finalPath);
      if (refreshedSha && profile.conflictStrategy === 'rename') {
        finalPath = appendUniqueSuffix(finalPath);
        result = await sendPut(finalPath, null, true);
      } else {
        result = await sendPut(finalPath, refreshedSha, true);
      }
    } else {
      throw err;
    }
  }

  const finalName = extractNameFromPath(finalPath);

  return {
    finalPath: result.content.path || finalPath,
    finalName: result.content.name || finalName,
    sha: result.content.sha,
    size: result.content.size || params.blob.size,
    commitUrl: result.commit.html_url,
    downloadUrl: result.content.download_url || null,
  };
}

export async function deleteImageFromGithub(
  profile: GithubProfile,
  params: { repoPath: string; sha: string; filename: string },
): Promise<void> {
  let shaToDelete = params.sha;
  if (!shaToDelete) {
    const remoteSha = await getExistingFileSha(profile, params.repoPath);
    if (!remoteSha) return;
    shaToDelete = remoteSha;
  }

  const encodedPath = encodeGithubPath(params.repoPath);
  const endpoint = `/repos/${encodeURIComponent(profile.owner)}/${encodeURIComponent(
    profile.repo,
  )}/contents/${encodedPath}`;

  await githubRequest(endpoint, profile.token, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: `chore(picbed): delete ${params.filename}`,
      sha: shaToDelete,
      branch: profile.branch,
    }),
  });
}

export async function syncGalleryFromGithubTree(
  profile: GithubProfile,
  options?: { restrictToBaseDir?: boolean },
): Promise<{ images: GalleryImage[]; folders: string[]; truncated: boolean }> {
  const normalizedBase = normalizeRepoPath(profile.baseDir);
  const endpoint = `/repos/${encodeURIComponent(profile.owner)}/${encodeURIComponent(
    profile.repo,
  )}/git/trees/${encodeURIComponent(profile.branch)}?recursive=1`;

  let res: {
    sha: string;
    tree: GithubTreeItem[];
    truncated?: boolean;
  };

  try {
    res = await githubRequest<{
      sha: string;
      tree: GithubTreeItem[];
      truncated?: boolean;
    }>(endpoint, profile.token);
  } catch (err) {
    // Newly created GitHub repository with 0 commits returns 409 "Git Repository is empty."
    if (isEmptyRepositoryError(err)) {
      return {
        images: [],
        folders: normalizedBase ? [normalizedBase] : [],
        truncated: false,
      };
    }
    throw err;
  }
  const folderSet = new Set<string>();
  if (normalizedBase) folderSet.add(normalizedBase);

  const images: GalleryImage[] = [];
  const nowIso = new Date().toISOString();

  for (const item of res.tree || []) {
    if (options?.restrictToBaseDir && normalizedBase) {
      if (item.path !== normalizedBase && !item.path.startsWith(`${normalizedBase}/`)) {
        continue;
      }
    }

    if (item.type === 'tree') {
      folderSet.add(item.path);
      continue;
    }

    if (item.type === 'blob' && isSupportedImagePath(item.path)) {
      const name = extractNameFromPath(item.path);
      const ext = getExtension(name);
      const folder = extractFolderFromPath(item.path);
      if (folder) folderSet.add(folder);

      images.push({
        id: `gh-${profile.owner}-${profile.repo}-${profile.branch}-${item.path}`,
        name,
        path: item.path,
        folder,
        sha: item.sha,
        size: item.size || 0,
        mimeType: getMimeByExtension(ext),
        extension: ext,
        createdAt: nowIso,
        source: 'github',
        owner: profile.owner,
        repo: profile.repo,
        branch: profile.branch,
        isPrivateRepo: Boolean(profile.isPrivate),
        tags: folder ? [folder.split('/').pop() || folder] : [],
        favorite: false,
      });
    }
  }

  return {
    images,
    folders: Array.from(folderSet).sort((a, b) => a.localeCompare(b, 'zh-CN')),
    truncated: Boolean(res.truncated),
  };
}

const privateBlobCache = new Map<string, string>();

export async function fetchAuthenticatedPreviewUrl(
  profile: GithubProfile,
  repoPath: string,
  mimeType: string,
): Promise<string> {
  const cacheKey = `${profile.owner}/${profile.repo}@${profile.branch}:${repoPath}`;
  const cached = privateBlobCache.get(cacheKey);
  if (cached) return cached;

  const encodedPath = encodeGithubPath(repoPath);
  const response = await fetch(
    `${GITHUB_API_BASE}/repos/${encodeURIComponent(profile.owner)}/${encodeURIComponent(
      profile.repo,
    )}/contents/${encodedPath}?ref=${encodeURIComponent(profile.branch)}`,
    {
      headers: buildHeaders(profile.token, {
        Accept: 'application/vnd.github.raw',
      }),
    },
  );

  if (!response.ok) {
    throw new GithubApiError('私有仓库原图加载失败', response.status);
  }

  const rawBuffer = await response.arrayBuffer();
  const blob = new Blob([rawBuffer], { type: mimeType || 'image/png' });
  const blobUrl = URL.createObjectURL(blob);
  privateBlobCache.set(cacheKey, blobUrl);
  return blobUrl;
}
