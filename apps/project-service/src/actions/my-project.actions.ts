import type { CreateProjectRequestBody } from "@ml-eom/shared-types/requests-bodies/project-service";
import { Project, ProjectDoc } from "../models/project.model";
import { AccessTokenPayloadData } from "@ml-eom/shared-types";
import UnauthorizedAction from "../errors/unauthorized-action";
import { configureGithubRepo, createGithubRepo } from "../libs/github";
import type { Project as ProjectResponse } from "@ml-eom/shared-types/database-schema";
import { canProvision } from "../libs/repository-plan";
import env from "../libs/env";
import pRetry from "p-retry";
import { HttpException } from "../libs/httpException";

function toResponse(project: ProjectDoc): ProjectResponse {
  return {
    name: project.name, owner: project.owner, repoName: project.repoName, repoId: project.repoId,
    org: project.org, private: project.private, description: project.description, status: project.status,
    createdBy: String(project.createdBy), createdAt: project.createdAt, updatedAt: project.updatedAt,
  };
}

export const createMyProject = async (data: CreateProjectRequestBody, authenticatedUser?: AccessTokenPayloadData) => {
  if (!authenticatedUser?.userId) throw HttpException.UNAUTHORIZED();
  if (!canProvision(authenticatedUser.userId, data, {
    operators: env.P12_PROVISIONER_IDS, organizations: env.P12_GITHUB_ORGS,
    allowPublic: env.P12_ALLOW_PUBLIC_REPOS,
  })) throw HttpException.FORBIDDEN("Création de dépôt non autorisée pour ce compte ou cette cible.");

  // 1. On enregistre l'intention AVANT l'effet de bord (champs whitelistés, pas de ...data)
  let project: ProjectDoc & { _id: Object };
  try {
    project = await Project.create({
      name: data.name,
      owner: data.org || env.GITHUB_USERNAME,
      repoName: data.repoName,
      org: data.org,
      private: data.private,
      description: data.description,
      status: "pending",
      createdBy: authenticatedUser.userId,
    });
  } catch (e: any) {
    if (e.code === 11000) throw HttpException.CONFLICT("Ce nom de repo est déjà utilisé");
    throw e;
  }

  // 2. Création du repo
  let repo;
  try {
    repo = await createGithubRepo(env.GITHUB_ACCESS_TOKEN, {
      owner: env.GITHUB_USERNAME,
      template: env.GITHUB_TEMPLATE_OWNER && env.GITHUB_TEMPLATE_REPO
        ? { owner: env.GITHUB_TEMPLATE_OWNER, repo: env.GITHUB_TEMPLATE_REPO }
        : undefined,
      repoName: data.repoName,
      private: data.private,
      description: data.description,
      org: data.org,
    });
    await configureGithubRepo(env.GITHUB_ACCESS_TOKEN, { repoName: repo.repoName, org: data.org }, 1);
  } catch (error) {
    await Project.updateOne(
      { _id: project._id },
      { status: "failed", failureReason: "GitHub repository creation failed" }
    ).catch((e) => console.error({ e, projectId: project._id }, "impossible de marquer failed"));
    throw new HttpException(502, "GitHub a refusé la création du dépôt.");
  }

  // 3. Finalisation (avec retries courts)
  try {
    const ready = await pRetry(() =>
      Project.findByIdAndUpdate(
        project._id,
        { status: "ready", repoId: String(repo.githubRepoId), repoName: repo.repoName, org: repo.org },
        { new: true }
      ),
      { retries: 3, minTimeout: 200 }
    );
    if (!ready) throw new Error("Project not found during finalization.");
    return toResponse(ready);
  } catch (error) {
    // Le repo existe, le projet reste "pending" : le job de réconciliation le réparera
    console.error({ projectId: project._id, repo }, "repo créé mais mise à jour DB échouée");
    throw HttpException.INTERNAL("Finalisation du projet en attente.");
  }
};

export const listMyProjects = async (authenticatedUser?: AccessTokenPayloadData): Promise<ProjectResponse[]> => {
  if (!authenticatedUser?.userId) throw HttpException.UNAUTHORIZED();
  const projects = await Project.find({ createdBy: authenticatedUser.userId }).lean();
  return projects.map(toResponse);
};
