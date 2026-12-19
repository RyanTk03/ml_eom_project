import type { AccessTokenPayloadData } from "@ml-eom/shared-types";
import type { GetMyProjectOverviewResponseBody } from "@ml-eom/shared-types/responses-bodies/project-service";
import env from "../libs/env";
import { HttpException } from "../libs/httpException";
import { ownedReadyProjectFilter } from "../libs/repository-overview";
import { getGithubRepositoryOverview } from "../libs/github-overview";
import { Project } from "../models/project.model";

export async function getMyProjectOverview(id: unknown, actor?: AccessTokenPayloadData):
  Promise<GetMyProjectOverviewResponseBody["data"]> {
  if (!actor?.userId) throw HttpException.UNAUTHORIZED();
  const filter = ownedReadyProjectFilter(actor.userId, id);
  if (!filter) throw HttpException.NOT_FOUND("Projet introuvable.");
  // Authorization happens before the service token can be used against GitHub.
  const project = await Project.findOne(filter).lean();
  if (!project || !project.repoId) throw HttpException.NOT_FOUND("Projet introuvable.");
  try {
    const repository = await getGithubRepositoryOverview(env.GITHUB_ACCESS_TOKEN, {
      repoId: project.repoId,
      owner: project.owner,
      repoName: project.repoName,
    });
    return {
      project: {
        name: project.name, owner: project.owner, repoName: project.repoName,
        repoId: project.repoId, org: project.org, private: project.private,
        description: project.description, status: project.status,
        createdBy: String(project.createdBy), createdAt: project.createdAt, updatedAt: project.updatedAt,
      },
      repository,
    };
  } catch {
    // Don't relay Octokit errors, headers, or token information to clients.
    throw new HttpException(502, "Informations GitHub indisponibles ou dépôt non concordant.");
  }
}
