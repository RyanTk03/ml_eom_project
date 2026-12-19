import { Octokit } from "@octokit/rest";
import { collectRepositoryOverview, hasNextPage, OVERVIEW_PAGE_SIZE, type RepositoryTarget } from "./repository-overview";

// Read-only: the existing provisioning service remains responsible for all GitHub writes.
export async function getGithubRepositoryOverview(token: string, target: RepositoryTarget) {
  const gh = new Octokit({ auth: token });
  const ref = { owner: target.owner, repo: target.repoName };
  return collectRepositoryOverview(target, {
    async getRepository() {
      return (await gh.rest.repos.get(ref)).data;
    },
    async listBranches() {
      const response = await gh.rest.repos.listBranches({ ...ref, per_page: OVERVIEW_PAGE_SIZE });
      return { items: response.data, hasMore: hasNextPage(response.headers.link) };
    },
    async listOpenPullRequests() {
      const response = await gh.rest.pulls.list({
        ...ref, state: "open", sort: "updated", direction: "desc", per_page: OVERVIEW_PAGE_SIZE,
      });
      return { items: response.data, hasMore: hasNextPage(response.headers.link) };
    },
  });
}
