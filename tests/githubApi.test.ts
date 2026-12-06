import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  deleteImageFromGithub,
  syncGalleryFromGithubTree,
  uploadImageToGithub,
  verifyGithubToken,
} from '@/services/githubApi';
import type { GithubProfile } from '@/types';

const mockProfile: GithubProfile = {
  id: 'p1',
  name: 'Test Repo',
  token: 'ghp_test_secret_token',
  owner: 'octocat',
  repo: 'picbed',
  branch: 'main',
  baseDir: 'images',
  commitTemplate: 'chore(picbed): upload {{filename}}',
  conflictStrategy: 'rename',
};

describe('GitHub REST API storage service', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('verifies token via GET /user with Bearer authorization', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          login: 'octocat',
          name: 'The Octocat',
          avatar_url: 'https://avatars.githubusercontent.com/u/1',
          html_url: 'https://github.com/octocat',
          public_repos: 12,
        }),
        { status: 200 },
      ),
    );

    const user = await verifyGithubToken('ghp_abc123');
    expect(user.login).toBe('octocat');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [, reqInit] = fetchMock.mock.calls[0];
    expect((reqInit?.headers as Record<string, string>).Authorization).toBe(
      'Bearer ghp_abc123',
    );
  });

  it('auto-renames target file when conflictStrategy is rename and file already exists', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      // 1st call: GET existing file -> returns existing sha
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ sha: 'existing-sha-123' }), {
          status: 200,
        }),
      )
      // 2nd call: PUT renamed file -> returns 201 Created
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            content: {
              name: 'hero-renamed.webp',
              path: 'images/hero-renamed.webp',
              sha: 'new-sha-999',
              size: 4096,
              html_url: 'https://github.com/octocat/picbed/blob/main/images/hero-renamed.webp',
              download_url: null,
            },
            commit: {
              sha: 'commit-sha-1',
              html_url: 'https://github.com/octocat/picbed/commit/commit-sha-1',
              message: 'chore(picbed): upload hero.webp',
            },
          }),
          { status: 201 },
        ),
      );

    const blob = new Blob([new Uint8Array([1, 2, 3, 4])], {
      type: 'image/webp',
    });
    const res = await uploadImageToGithub(mockProfile, {
      repoPath: 'images/hero.webp',
      blob,
      filename: 'hero.webp',
    });

    expect(res.sha).toBe('new-sha-999');
    expect(fetchMock).toHaveBeenCalledTimes(2);

    // Ensure PUT URL was renamed and body did NOT overwrite existing sha
    const [putUrl, putInit] = fetchMock.mock.calls[1];
    expect(String(putUrl)).toMatch(/\/contents\/images\/hero-[0-9a-f]{5}\.webp$/);
    const parsedBody = JSON.parse(String(putInit?.body)) as Record<string, string>;
    expect(parsedBody.sha).toBeUndefined();
    expect(parsedBody.branch).toBe('main');
  });

  it('passes existing sha in PUT payload when conflictStrategy is overwrite', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ sha: 'existing-sha-456' }), {
          status: 200,
        }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            content: {
              name: 'avatar.png',
              path: 'images/avatar.png',
              sha: 'updated-sha-789',
              size: 1024,
              html_url: '',
              download_url: null,
            },
            commit: {
              sha: 'c2',
              html_url: 'https://github.com/octocat/picbed/commit/c2',
              message: 'update',
            },
          }),
          { status: 200 },
        ),
      );

    await uploadImageToGithub(
      { ...mockProfile, conflictStrategy: 'overwrite' },
      {
        repoPath: 'images/avatar.png',
        blob: new Blob(['hello'], { type: 'image/png' }),
        filename: 'avatar.png',
      },
    );

    const [, putInit] = fetchMock.mock.calls[1];
    const parsedBody = JSON.parse(String(putInit?.body)) as Record<string, string>;
    expect(parsedBody.sha).toBe('existing-sha-456');
  });

  it('syncs recursive Git tree, filters image blobs, and extracts folders', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          sha: 'root-tree',
          truncated: false,
          tree: [
            { path: 'README.md', mode: '100644', type: 'blob', sha: 's1', size: 120, url: '' },
            { path: 'images/2026', mode: '040000', type: 'tree', sha: 't1', url: '' },
            { path: 'images/2026/cover.webp', mode: '100644', type: 'blob', sha: 'img1', size: 52000, url: '' },
            { path: 'other/logo.svg', mode: '100644', type: 'blob', sha: 'img2', size: 8400, url: '' },
          ],
        }),
        { status: 200 },
      ),
    );

    const restricted = await syncGalleryFromGithubTree(mockProfile, {
      restrictToBaseDir: true,
    });
    expect(restricted.images).toHaveLength(1);
    expect(restricted.images[0].path).toBe('images/2026/cover.webp');
    expect(restricted.folders).toContain('images/2026');
  });

  it('handles brand-new empty GitHub repositories (409 Git Repository is empty) gracefully', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ message: 'Git Repository is empty.' }), {
        status: 409,
      }),
    );

    const synced = await syncGalleryFromGithubTree(mockProfile);
    expect(synced.images).toEqual([]);
    expect(synced.folders).toEqual(['images']);
    expect(synced.truncated).toBe(false);
  });

  it('deletes image from GitHub with blob sha', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ commit: { sha: 'del-1' } }), { status: 200 }),
    );

    await deleteImageFromGithub(mockProfile, {
      repoPath: 'images/old.png',
      sha: 'blob-sha-001',
      filename: 'old.png',
    });

    const [, delInit] = fetchMock.mock.calls[0];
    expect(delInit?.method).toBe('DELETE');
    expect(JSON.parse(String(delInit?.body))).toMatchObject({
      sha: 'blob-sha-001',
      branch: 'main',
    });
  });
});
