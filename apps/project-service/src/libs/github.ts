import { Octokit } from "@octokit/rest";
import { buildRepoPlan, type RepoRequest } from "./repository-plan";

export const createGithubRepo = async (token: string, params: RepoRequest) => {
  const octokit = new Octokit({ auth: token });
  const plan = buildRepoPlan(params);
  const { data } = plan.kind === "template"
    ? await octokit.rest.repos.createUsingTemplate(plan.args)
    : plan.kind === "organization"
      ? await octokit.rest.repos.createInOrg(plan.args)
      : await octokit.rest.repos.createForAuthenticatedUser(plan.args);

  return {
    githubRepoId: data.id,
    repoUrl: data.html_url,
    owner: data.owner.login,
    repoName: data.name,
    org: data.owner.type === "Organization" ? data.owner.login : undefined,
  };
};

export const getGithubRepo = async (token: string, owner: string, repo: string) => {
  const octokit = new Octokit({ auth: token });
  try {
    const { data } = await octokit.rest.repos.get({ owner, repo });
    return data;
  } catch (e: any) {
    if (e.status === 404) return null;
    throw e;
  }
};

export const deleteGithubRepo = async (token: string, owner: string, repo: string) => {
  const octokit = new Octokit({ auth: token });
  await octokit.rest.repos.delete({ owner, repo });
};
