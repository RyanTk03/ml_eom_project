import { Octokit, type RestEndpointMethodTypes } from "@octokit/rest";
import env from "./env";
import { GithubRepositoryRef } from "../types/repository";
import { PLATFORM_TEAMS } from "./constants";
import pRetry from "p-retry";

const isNotFound = (e: unknown) => (e as { status?: number }).status === 404;

export const createGithubRepo = async (token: string, params: { repoName: string; private: boolean; org?: string; description?: string }) => {
  const octokit = new Octokit({ auth: token });

  const { data } = await octokit.rest.repos.createUsingTemplate({
    owner: params.org || env.GITHUB_USERNAME,
    template_owner: env.ML_PROJECT_TEMPLATE_GITHUB_OWNER,
    template_repo: env.ML_PROJECT_TEMPLATE_GITHUB_REPO,
    name: params.repoName,
    private: params.private,
    description: params.description,
  });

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

export async function configureGithubRepo(token: string, ref: GithubRepositoryRef, approvals = 1) {
  const gh = new Octokit({ auth: token });
  const ownersTeamId = await ensureTeams(gh, ref);
  await replacePlaceholders(gh, ref); // avant les règles, sinon le commit est refusé
  await ensureProductionEnvironment(gh, ref, ownersTeamId);
  await ensureRulesets(gh, ref, approvals);
}

async function ensureTeams(gh: Octokit, { org, repoName }: GithubRepositoryRef) {
  if (!org) {
    return;
  }

  const slug = `${repoName}-owners`;
  let teamId: number;
  try {
    teamId = (await gh.rest.teams.getByName({ org, team_slug: slug })).data.id;
  } catch (e) {
    console.log(e);
    if (!isNotFound(e)) throw e;
    teamId = (await gh.rest.teams.create({ org, name: slug, privacy: "closed" })).data.id;
  }

  // Sans accès en écriture, GitHub ignore l'équipe dans CODEOWNERS
  for (const team_slug of [slug, ...PLATFORM_TEAMS]) {
    await gh.rest.teams.addOrUpdateRepoPermissionsInOrg({
      org, team_slug, owner: org, repo: repoName, permission: "push",
    });
  }
  return teamId;
}

async function replacePlaceholders(gh: Octokit, { org, repoName }: GithubRepositoryRef) {
  const repo = { owner: org || env.GITHUB_USERNAME, repo: repoName };
  // La copie du template est asynchrone : on attend que main existe
  const head = await pRetry(() => gh.rest.git.getRef({ ...repo, ref: "heads/main" }), {
    retries: 6,
    minTimeout: 1000,
  });
  const parent = head.data.object.sha;
  const commit = await gh.rest.git.getCommit({ ...repo, commit_sha: parent });
  const tree = await gh.rest.git.getTree({ ...repo, tree_sha: commit.data.tree.sha, recursive: "true" });

  const changes: { path: string; mode: "100644" | "100755"; type: "blob"; content: string }[] = [];
  for (const file of tree.data.tree) {
    if (file.type !== "blob") continue;
    const blob = await gh.rest.git.getBlob({ ...repo, file_sha: file.sha! });
    const text = Buffer.from(blob.data.content, "base64").toString("utf-8");
    const content = text.replaceAll("__PROJECT_NAME__", repoName).replaceAll("__ORG__", org || env.GITHUB_USERNAME);
    if (content !== text) {
      changes.push({ path: file.path!, mode: file.mode as "100644" | "100755", type: "blob", content });
    }
  }
  if (changes.length === 0) return;

  const newTree = await gh.rest.git.createTree({ ...repo, base_tree: commit.data.tree.sha, tree: changes });
  const newCommit = await gh.rest.git.createCommit({
    ...repo, message: "chore: initialisation du projet", tree: newTree.data.sha, parents: [parent],
  });
  await gh.rest.git.updateRef({ ...repo, ref: "heads/main", sha: newCommit.data.sha });
}

async function ensureProductionEnvironment(gh: Octokit, { org, repoName }: GithubRepositoryRef, teamId?: number) {
  const ghEnv = { owner: org || env.GITHUB_USERNAME, repo: repoName, environment_name: "production" };
  await gh.rest.repos.createOrUpdateEnvironment({
    ...ghEnv,
    ...(teamId ? {
      prevent_self_review: teamId ? true : false,
      reviewers: [{ type: "Team", id: teamId }],
    } : {}),
    deployment_branch_policy: { protected_branches: false, custom_branch_policies: true },
  });
  const { data } = await gh.rest.repos.listDeploymentBranchPolicies(ghEnv);
  if (!data.branch_policies.some((p) => p.name === "model-v*")) {
    await gh.request("POST /repos/{owner}/{repo}/environments/{environment_name}/deployment-branch-policies", {
      ...ghEnv, name: "model-v*", type: "tag",
    });
  }
}

async function ensureRulesets(gh: Octokit, { org, repoName }: GithubRepositoryRef, approvals: number) {
  const repo = { owner: org || env.GITHUB_USERNAME, repo: repoName };
  const existing = (await gh.rest.repos.getRepoRulesets(repo)).data.map((r) => r.name);

  if (!existing.includes("protect-main")) {
    await gh.rest.repos.createRepoRuleset({
      ...repo,
      name: "protect-main",
      target: "branch",
      enforcement: "active",
      conditions: { ref_name: { include: ["~DEFAULT_BRANCH"], exclude: [] } },
      rules: [
        { type: "deletion" },
        { type: "non_fast_forward" },
        {
          type: "pull_request",
          parameters: {
            required_approving_review_count: approvals,
            require_code_owner_review: true,
            dismiss_stale_reviews_on_push: true,
            require_last_push_approval: true,
            required_review_thread_resolution: true,
          },
        },
        {
          type: "required_status_checks",
          parameters: {
            strict_required_status_checks_policy: true,
            required_status_checks: [{ context: "ci / validate" }],
          },
        },
      ],
    });
  }

  if (!existing.includes("protect-model-tags")) {
    await gh.rest.repos.createRepoRuleset({
      ...repo,
      name: "protect-model-tags",
      target: "tag",
      enforcement: "active",
      conditions: { ref_name: { include: ["refs/tags/model-v*"], exclude: [] } },
      // Rôles intégrés : 2 = maintain, 5 = admin
      bypass_actors: [2, 5].map((actor_id) => ({
        actor_id, actor_type: "RepositoryRole" as const, bypass_mode: "always" as const,
      })),
      rules: [{ type: "creation" }, { type: "update" }, { type: "deletion" }],
    });
  }
}
