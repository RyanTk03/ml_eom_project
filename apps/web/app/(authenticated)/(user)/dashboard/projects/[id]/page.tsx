"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowUpRight, GitBranch, GitPullRequest, RefreshCw, Lock, Globe } from "lucide-react";
import { getMyProjectOverview } from "@/api/endpoints/my-project";
import { Loader } from "@/components/Loader";

const panel = "rounded-xl border border-subtle bg-surface p-5";
const externalLink = "inline-flex items-center gap-1 text-accent hover:underline";
const button = "inline-flex items-center gap-2 rounded-lg border border-subtle bg-surface px-4 py-2 text-xs font-mono hover:border-accent disabled:opacity-50";

function countLabel(count: number, hasMore: boolean) {
  return hasMore ? `${count}+` : String(count);
}

export default function ProjectDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const validId = typeof id === "string" && /^[1-9][0-9]{0,19}$/.test(id);
  const query = useQuery({
    queryKey: ["project-overview", id],
    queryFn: () => getMyProjectOverview(id),
    enabled: validId,
    retry: false,
    gcTime: 0,
    staleTime: 0,
    refetchOnMount: "always",
  });
  const overview = query.data?.data.data;

  return (
    <div className="min-h-screen bg-canvas bg-telemetry-grid">
      <header className="sticky top-0 z-40 border-b border-subtle bg-canvas/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-6">
          <Link href="/dashboard/projects" className="inline-flex items-center gap-2 text-sm text-secondary hover:text-accent">
            <ArrowLeft className="h-4 w-4" /> Projects
          </Link>
          <button type="button" className={button} disabled={!validId || query.isFetching}
            onClick={() => query.refetch()}>
            <RefreshCw className={`h-3.5 w-3.5 ${query.isFetching ? "animate-spin" : ""}`} /> Refresh
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-10 space-y-6">
        {!validId ? (
          <div className={panel} role="alert">Project unavailable.</div>
        ) : query.isPending || query.isFetching ? (
          <Loader variant="card" label="Loading repository..." />
        ) : query.isError || !overview ? (
          <div className={panel} role="alert">
            <p className="text-status-critical">Unable to load this repository.</p>
            <p className="mt-2 text-sm text-secondary">Check that the project is ready and GitHub access is available.</p>
          </div>
        ) : (
          <>
            <section className={panel}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="mb-2 flex items-center gap-2 text-xs font-mono text-secondary break-all">
                    {overview.repository.private ? <Lock className="h-4 w-4 shrink-0" /> : <Globe className="h-4 w-4 shrink-0" />}
                    {overview.repository.fullName}
                  </div>
                  <h1 className="text-3xl font-bold text-primary break-words">{overview.project.name}</h1>
                  {overview.project.description && <p className="mt-2 text-sm text-secondary break-words">{overview.project.description}</p>}
                  <p className="mt-3 text-xs text-secondary">
                    Default branch: <span className="font-mono text-primary">{overview.repository.defaultBranch}</span>
                    {overview.repository.archived ? " · Archived" : ""}
                  </p>
                </div>
                <a href={overview.repository.url} target="_blank" rel="noopener noreferrer" className={externalLink}>
                  Repository on GitHub <ArrowUpRight className="h-4 w-4" />
                </a>
              </div>
            </section>
            <section className="grid grid-cols-2 gap-3 md:grid-cols-4" aria-label="Repository statistics">
              {[
                ["Branches", countLabel(overview.repository.branches.length, overview.repository.hasMoreBranches)],
                ["Open pull requests", countLabel(overview.repository.openPullRequests.length, overview.repository.hasMorePullRequests)],
                ["Stars", String(overview.repository.stars)],
                ["Forks", String(overview.repository.forks)],
              ].map(([label, value]) => (
                <div className={panel} key={label}>
                  <p className="text-xs text-secondary">{label}</p>
                  <p className="mt-2 text-2xl font-bold font-mono text-primary">{value}</p>
                </div>
              ))}
            </section>

            <div className="grid gap-5 lg:grid-cols-2">
              <section className={panel}>
                <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold"><GitBranch className="h-4 w-4 text-accent" /> Branches</h2>
                {!overview.repository.branches.length && <p className="text-sm text-secondary">No branches returned.</p>}
                <ul className="divide-y divide-subtle">
                  {overview.repository.branches.map(branch => (
                    <li key={branch.name} className="flex items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <a className={`${externalLink} text-sm break-all`} href={branch.url} target="_blank" rel="noopener noreferrer">
                          {branch.name}
                        </a>
                        <p className="font-mono text-xs text-muted">{branch.sha.slice(0, 7)}{branch.name === overview.repository.defaultBranch ? " · Default" : ""}</p>
                      </div>
                      <span className={`rounded-md border px-2 py-1 text-xs shrink-0 ${branch.protected ? "border-status-healthy/30 text-status-healthy" : "border-subtle text-secondary"}`}>
                        {branch.protected ? "Protected" : "Not protected"}
                      </span>
                    </li>
                  ))}
                </ul>
                {overview.repository.hasMoreBranches && <p className="mt-3 text-xs text-secondary">Showing the first 100 branches. Open GitHub for more.</p>}
              </section>

              <section className={panel}>
                <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold"><GitPullRequest className="h-4 w-4 text-accent" /> Open pull requests</h2>
                {!overview.repository.openPullRequests.length && <p className="text-sm text-secondary">No open pull requests.</p>}
                <ul className="divide-y divide-subtle">
                  {overview.repository.openPullRequests.map(pr => (
                    <li key={pr.number} className="space-y-2 py-3">
                      <div className="flex items-start justify-between gap-3">
                        <p className="min-w-0 font-semibold text-sm break-words">#{pr.number} {pr.title}</p>
                        <span className="shrink-0 text-xs font-mono text-secondary">{pr.draft ? "Draft" : "Open"}</span>
                      </div>
                      <p className="text-xs text-muted break-all">{pr.author ?? "Unknown author"} · {pr.head} → {pr.base}</p>
                      <a href={pr.url} target="_blank" rel="noopener noreferrer" className={`${externalLink} text-xs`}>
                        View / review on GitHub <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    </li>
                  ))}
                </ul>
                {overview.repository.hasMorePullRequests && <p className="mt-3 text-xs text-secondary">Showing the first 100 open pull requests. Open GitHub for more.</p>}
                <p className="mt-4 border-t border-subtle pt-3 text-xs text-secondary">
                  Reviews, approvals and merges are performed in GitHub by authorized users.
                </p>
              </section>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
