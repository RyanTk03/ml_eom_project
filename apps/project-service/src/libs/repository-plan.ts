export interface RepoRequest {
  repoName: string;
  private: boolean;
  owner: string;
  org?: string;
  description?: string;
  template?: { owner: string; repo: string };
}

// The source template is configured by the operator, never supplied by clients.
export function buildRepoPlan(params: RepoRequest) {
  const common = {
    name: params.repoName,
    private: params.private,
    description: params.description,
  };
  if (params.template) {
    return {
      kind: "template",
      args: {
        ...common,
        owner: params.org ?? params.owner,
        template_owner: params.template.owner,
        template_repo: params.template.repo,
        include_all_branches: false,
      },
    } as const;
  }
  if (params.org) {
    return { kind: "organization", args: { ...common, org: params.org, auto_init: true } } as const;
  }
  return { kind: "personal", args: { ...common, auto_init: true } } as const;
}

export function parseRepoForm(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const v = value as Record<string, unknown>;
  if (Object.keys(v).some(key => !["name", "repoName", "private", "description", "org"].includes(key))) return null;
  if (typeof v.name !== "string" || !v.name.trim() || v.name.trim().length > 100) return null;
  if (typeof v.repoName !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/.test(v.repoName)) return null;
  if (typeof v.private !== "boolean") return null;
  if (v.description !== undefined && (typeof v.description !== "string" || v.description.length > 350)) return null;
  if (v.org !== undefined && (typeof v.org !== "string" || !/^(?:[A-Za-z0-9][A-Za-z0-9-]{0,38})?$/.test(v.org))) return null;
  return { name: v.name.trim(), repoName: v.repoName, private: v.private, org: v.org || undefined, description: v.description };
}

export function canProvision(
  actor: string,
  repo: { org?: string; private: boolean },
  policy: { operators: string[]; organizations: string[]; allowPublic: boolean },
) {
  return policy.operators.includes(actor) &&
    (repo.private || policy.allowPublic) &&
    (!repo.org || policy.organizations.some(org => org.toLowerCase() === repo.org!.toLowerCase()));
}
