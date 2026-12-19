import { test } from "node:test";
import assert from "node:assert/strict";
import { buildRepoPlan } from "../src/libs/repository-plan.ts";

const common = { owner: "operator", repoName: "sample", private: true };

test("legacy personal and organization paths stay unchanged", () => {
  assert.equal(buildRepoPlan(common).kind, "personal");
  assert.equal(buildRepoPlan(common).args.auto_init, true);
  const plan = buildRepoPlan({ ...common, org: "team" });
  assert.equal(plan.kind, "organization");
  assert.equal(plan.args.org, "team");
});

test("template generation keeps the intended destination and visibility", () => {
  const request = { ...common, template: { owner: "platform", repo: "ml-template" } };
  assert.equal(buildRepoPlan(request).args.owner, "operator");
  const plan = buildRepoPlan({ ...request, org: "team" });
  assert.equal(plan.kind, "template");
  assert.deepEqual(plan.args, {
    name: "sample", private: true, description: undefined, owner: "team",
    template_owner: "platform", template_repo: "ml-template", include_all_branches: false,
  });
});
