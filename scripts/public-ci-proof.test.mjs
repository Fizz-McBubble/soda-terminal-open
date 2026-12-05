import assert from "node:assert/strict";
import { test } from "node:test";
import {
  publicCiRuntime,
  selectReusablePublicRun,
} from "./public-ci-proof.mjs";

const commit = "1".repeat(40);
const repository = "owner/source";
const runtime = "ubuntu26/20261203.1/Linux/X64/v22.23.5";
const trusted = {
  id: 10,
  run_attempt: 2,
  head_sha: commit,
  repository: { full_name: repository },
  head_repository: { full_name: repository },
  path: ".github/workflows/ci.yml",
  event: "push",
  status: "completed",
  conclusion: "success",
};
const profiles = [
  [
    "preflight",
    [
      "Verify source and runtime",
      "Run Node release checks",
      "Smoke-test release edge",
    ],
  ],
  ["tests (1/3)", ["Run Vitest shard"]],
  ["tests (2/3)", ["Run Vitest shard"]],
  ["tests (3/3)", ["Run Vitest shard"]],
  ["verify", ["Build public source"]],
];
const jobs = profiles.map(([name, steps]) => ({
  name,
  head_sha: commit,
  run_id: 10,
  run_attempt: 2,
  status: "completed",
  conclusion: "success",
  steps: [...steps, "Validated runtime " + runtime].map((name) => ({
    name,
    status: "completed",
    conclusion: "success",
  })),
}));
const accept = (runs, list, options) =>
  selectReusablePublicRun({
    runs,
    repository,
    commit,
    runId: 11,
    runtime,
    async readJobs(id, attempt) {
      assert.deepEqual([id, attempt], [10, 2]);
      return list;
    },
    ...options,
  });

test("reuses a same-workflow, same-environment successful push exactly once", async () => {
  assert.deepEqual(await accept([trusted], jobs), { id: 10, attempt: 2 });
});

test("does not reuse runs from a fork, PR, different SHA or workflow or current attempt", async () => {
  for (const changes of [
    { event: "pull_request" },
    { head_repository: { full_name: "other/source" } },
    { head_sha: "2".repeat(40) },
    { path: ".github/workflows/alternative.yml" },
    { id: 11 },
    { conclusion: "failure" },
  ])
    assert.equal(await accept([{ ...trusted, ...changes }], jobs), null);
});

test("requires each check and its exact hosted runtime on the same completed attempt", async () => {
  for (const list of [
    jobs.slice(1),
    [jobs[0], ...jobs.slice(0, 4)],
    [...jobs.slice(0, -1), { ...jobs.at(-1), run_attempt: 1 }],
    [
      ...jobs.slice(0, -1),
      { ...jobs.at(-1), steps: jobs.at(-1).steps.slice(1) },
    ],
    [...jobs.slice(0, -1), { ...jobs.at(-1), conclusion: "cancelled" }],
  ])
    assert.equal(await accept([trusted], list), null);
  assert.equal(
    await accept([trusted], jobs, { runtime: runtime + ".new" }),
    null,
  );
  assert.equal(publicCiRuntime({}), "");
  assert.equal(
    publicCiRuntime(
      {
        ImageOS: "ubuntu26",
        ImageVersion: "20261203.1",
        RUNNER_OS: "Linux",
        RUNNER_ARCH: "X64",
      },
      "v22.23.5",
    ),
    runtime,
  );
});
