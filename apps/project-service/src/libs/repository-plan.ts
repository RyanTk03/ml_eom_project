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
