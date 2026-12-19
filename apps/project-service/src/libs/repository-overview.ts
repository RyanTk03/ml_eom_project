import type { RepositoryOverview } from "@ml-eom/shared-types/responses-bodies/project-service";

export const OVERVIEW_PAGE_SIZE = 100;

export function ownedReadyProjectFilter(actor: string | undefined, repoId: unknown) {
  // A GitHub numeric repository ID is a lookup key, not an authorization credential.
  if (!actor || !/^[a-f0-9]{24}$/i.test(actor)) return null;
  if (typeof repoId !== "string" || !/^[1-9][0-9]{0,19}$/.test(repoId)) return null;
  return { createdBy: actor, repoId, status: "ready" as const };
}

export interface RepositoryTarget {
  repoId: string;
  owner: string;
  repoName: string;
}

interface RemoteRepository {
  id: number;
  owner: { login: string };
  name: string;
  default_branch: string;
  private: boolean;
  archived: boolean;
  stargazers_count: number;
  forks_count: number;
}

interface RemoteBranch {
  name: string;
  commit: { sha: string };
  protected: boolean;
}

interface RemotePullRequest {
  number: number;
  title: string;
  user: { login: string } | null;
  head: { label: string };
  base: { ref: string };
  draft?: boolean;
  updated_at: string;
}

interface Page<T> {
  items: T[];
  hasMore: boolean;
}

export interface RepositoryOverviewPort {
  getRepository(): Promise<RemoteRepository>;
  listBranches(): Promise<Page<RemoteBranch>>;
  listOpenPullRequests(): Promise<Page<RemotePullRequest>>;
}

export function hasNextPage(link: string | undefined) {
  return /;\s*rel="next"(?:\s|,|$)/.test(link ?? "");
}

export async function collectRepositoryOverview(
  target: RepositoryTarget,
  api: RepositoryOverviewPort,
): Promise<RepositoryOverview> {
  const repository = await api.getRepository();
  if (String(repository.id) !== target.repoId ||
      repository.owner.login.toLowerCase() !== target.owner.toLowerCase() ||
      repository.name.toLowerCase() !== target.repoName.toLowerCase()) {
    // Never expose a different repository after a rename/deletion/recreation.
    throw new Error("Stored repository identity no longer matches GitHub");
  }

  const [branches, pulls] = await Promise.all([api.listBranches(), api.listOpenPullRequests()]);
  const url = `https://github.com/${encodeURIComponent(repository.owner.login)}/${encodeURIComponent(repository.name)}`;
  return {
    fullName: `${repository.owner.login}/${repository.name}`,
    url,
    defaultBranch: repository.default_branch,
    private: repository.private,
    archived: repository.archived,
    stars: repository.stargazers_count,
    forks: repository.forks_count,
    branches: branches.items.map(branch => ({
      name: branch.name,
      sha: branch.commit.sha,
      protected: branch.protected,
      url: `${url}/tree/${encodeURIComponent(branch.name)}`,
    })),
    openPullRequests: pulls.items.map(pr => ({
      number: pr.number,
      title: pr.title,
      author: pr.user?.login ?? null,
      head: pr.head.label,
      base: pr.base.ref,
      draft: Boolean(pr.draft),
      updatedAt: pr.updated_at,
      url: `${url}/pull/${pr.number}`,
    })),
    hasMoreBranches: branches.hasMore,
    hasMorePullRequests: pulls.hasMore,
  };
}
