import type { Project } from "../../database-schema";

export interface RepositoryOverview {
  fullName: string;
  url: string;
  defaultBranch: string;
  private: boolean;
  archived: boolean;
  stars: number;
  forks: number;
  branches: { name: string; sha: string; protected: boolean; url: string }[];
  openPullRequests: {
    number: number;
    title: string;
    author: string | null;
    head: string;
    base: string;
    draft: boolean;
    updatedAt: string;
    url: string;
  }[];
  hasMoreBranches: boolean;
  hasMorePullRequests: boolean;
}

export default interface GetMyProjectOverviewResponseBody {
  data: {
    project: Project;
    repository: RepositoryOverview;
  };
}
