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
    jobName: "preflight",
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

test("requires all original checks and matching runtime for the job being reused", async () => {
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

test("a mixed runner rollout invalidates only the jobs whose own runtime changed", async () => {
  const updatedRuntime = runtime.replace("20261203.1", "20261207.1");
  const mixed = jobs.map((job) =>
    job.name === "tests (2/3)"
      ? {
          ...job,
          steps: job.steps.map((step) => ({
            ...step,
            name: step.name.replace(runtime, updatedRuntime),
          })),
        }
      : job,
  );
  assert.deepEqual(await accept([trusted], mixed, { jobName: "preflight" }), {
    id: 10,
    attempt: 2,
  });
  assert.deepEqual(await accept([trusted], mixed, { jobName: "verify" }), {
    id: 10,
    attempt: 2,
  });
  assert.equal(
    await accept([trusted], mixed, { jobName: "tests (2/3)" }),
    null,
  );
  assert.deepEqual(
    await accept([trusted], mixed, {
      jobName: "tests (2/3)",
      runtime: updatedRuntime,
    }),
    {
      id: 10,
      attempt: 2,
    },
  );
  assert.equal(
    await accept([trusted], mixed, { jobName: "tests (4/3)" }),
    null,
  );
});

test("a release-mode build cannot satisfy the ordinary main build, while its test evidence is reusable", async () => {
  const release = { ...trusted, head_branch: "codex/release/comparison-candidate" };
  assert.equal(await accept([release], jobs, { jobName: "verify" }), null);
  assert.deepEqual(await accept([release], jobs, { jobName: "tests (1/3)" }), { id: 10, attempt: 2 });
});
