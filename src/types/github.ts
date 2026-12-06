export type ConflictStrategy = 'rename' | 'overwrite';

export interface GithubProfile {
  id: string;
  name: string;
  token: string;
  owner: string;
  repo: string;
  branch: string;
  baseDir: string;
  isPrivate?: boolean;
  avatarUrl?: string;
  commitTemplate: string;
  conflictStrategy: ConflictStrategy;
}

export interface GithubUserInfo {
  login: string;
  name: string | null;
  avatar_url: string;
  html_url: string;
  public_repos: number;
}

export interface GithubRepoSummary {
  id: number;
  name: string;
  full_name: string;
  private: boolean;
  default_branch: string;
  description: string | null;
  size: number;
  updated_at: string;
  owner: {
    login: string;
    avatar_url: string;
  };
}

export interface GithubBranchSummary {
  name: string;
  protected: boolean;
}

export interface GithubTreeItem {
  path: string;
  mode: string;
  type: 'blob' | 'tree';
  sha: string;
  size?: number;
  url: string;
}

export interface GithubUploadResponse {
  content: {
    name: string;
    path: string;
    sha: string;
    size: number;
    html_url: string;
    download_url: string | null;
  };
  commit: {
    sha: string;
    html_url: string;
    message: string;
  };
}
