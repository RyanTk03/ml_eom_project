import { test } from "node:test";
import assert from "node:assert/strict";
import { ownedReadyProjectFilter, collectRepositoryOverview, hasNextPage, OVERVIEW_PAGE_SIZE } from "../src/libs/repository-overview.ts";

const creator = "1234567890abcdef12345678";
const other = "1234567890abcdef12345679";
const target = { repoId: "1234", owner: "Example", repoName: "ml-demo" };
function fixture() {
  const state = {
    remote: {
      id: 1234, owner: { login: "example" }, name: "ML-demo",
      default_branch: "main", private: true, archived: false,
      stargazers_count: 4, forks_count: 1,
      // Fields not included in the overview must not leak.
      permissions: { admin: true }, private_internal: "do-not-return",
    },
    branches: { items: [
      { name: "main", commit: { sha: "abcdef" }, protected: true },
      { name: "test/candidate", commit: { sha: "012345" }, protected: false },
    ], hasMore: false },
    pulls: { items: [
      { number: 7, title: "Improve model", user: { login: "dev" }, base: { ref: "main" }, head: { label: "dev:test/candidate" }, draft: false, updated_at: "2026-12-19T00:00:00Z" },
      { number: 8, title: "Draft", user: null, base: { ref: "main" }, head: { label: "dev:draft" }, draft: true, updated_at: "2026-12-19T00:00:01Z" },
    ], hasMore: true },
    reads: 0,
  };
  const api = {
    getRepository: async () => state.remote,
    listBranches: async () => { state.reads++; return state.branches; },
    listOpenPullRequests: async () => { state.reads++; return state.pulls; },
  };
  return { state, api };
}

test("lookup is creator-scoped, ready-only, and uses the exact GitHub id", () => {
  assert.deepEqual(ownedReadyProjectFilter(creator, "1234"), { createdBy: creator, repoId: "1234", status: "ready" });
  assert.deepEqual(ownedReadyProjectFilter(other, "1234"), { createdBy: other, repoId: "1234", status: "ready" });
  for (const invalid of [undefined, null, "", "../123", "owner/repo", "0", "001", 1234, { $ne: "" }]) {
    assert.equal(ownedReadyProjectFilter(creator, invalid), null);
  }
  assert.equal(ownedReadyProjectFilter(undefined, "1234"), null);
  assert.equal(ownedReadyProjectFilter("invalid", "1234"), null);
});

test("overview uses verified identity and only exposes the allowed fields", async () => {
  const { api } = fixture();
  const data = await collectRepositoryOverview(target, api);
  assert.equal(data.fullName, "example/ML-demo");
  assert.equal(data.url, "https://github.com/example/ML-demo");
  assert.equal(data.private, true);
  assert.equal(data.stars, 4);
  assert.equal(data.forks, 1);
  assert.equal(data.defaultBranch, "main");
  assert.equal(data.branches[0].protected, true);
  assert.equal(data.branches[1].url, "https://github.com/example/ML-demo/tree/test%2Fcandidate");
  assert.equal(data.openPullRequests[0].url, "https://github.com/example/ML-demo/pull/7");
  assert.equal(data.openPullRequests[1].author, null);
  assert.equal(data.openPullRequests[1].draft, true);
  assert.equal(data.hasMorePullRequests, true);
  assert.equal(data.hasMoreBranches, false);
  assert.equal("permissions" in data, false);
  assert.equal(JSON.stringify(data).includes("do-not-return"), false);
});

test("mismatched identity is rejected before listing branches or pull requests", async () => {
  for (const altered of [{ id: 999 }, { owner: { login: "elsewhere" } }, { name: "different" }]) {
    const { api, state } = fixture();
    Object.assign(state.remote, altered);
    await assert.rejects(collectRepositoryOverview(target, api), /identity/);
    assert.equal(state.reads, 0);
  }
});

test("GitHub failures are not converted into empty or apparently healthy lists", async () => {
  const { api } = fixture();
  api.listOpenPullRequests = async () => { throw new Error("forbidden"); };
  await assert.rejects(collectRepositoryOverview(target, api), /forbidden/);
});

test("pagination is explicit and limited to 100 records per list", () => {
  assert.equal(OVERVIEW_PAGE_SIZE, 100);
  assert.equal(hasNextPage(undefined), false);
  assert.equal(hasNextPage('<https://api.github.com/page=2>; rel="next", <https://api.github.com/page=5>; rel="last"'), true);
  assert.equal(hasNextPage('<https://api.github.com/page=1>; rel="prev"'), false);
});

test("a truly empty repository can present empty lists without pretending there is data", async () => {
  const { api, state } = fixture();
  state.branches = { items: [], hasMore: false };
  state.pulls = { items: [], hasMore: false };
  const overview = await collectRepositoryOverview(target, api);
  assert.deepEqual(overview.branches, []);
  assert.deepEqual(overview.openPullRequests, []);
});
