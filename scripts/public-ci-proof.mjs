import { appendFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const workflow = ".github/workflows/ci.yml";
const runtimePrefix = "Validated runtime ";
const runtimeIdentity = /^(?:[a-zA-Z0-9._-]+\/){4}[a-zA-Z0-9._-]+$/u;
const checks = new Map([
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
]);

export function selectReusablePublicRun({
  runs,
  repository,
  commit,
  runId,
  jobName,
  runtime,
  readJobs,
}) {
  if (!checks.has(jobName) || !runtimeIdentity.test(runtime ?? ""))
    return Promise.resolve(null);
  return findCompletedRun();

  async function findCompletedRun() {
    for (const run of runs) {
      if (
        !Number.isSafeInteger(run.id) ||
        run.id === runId ||
        !Number.isSafeInteger(run.run_attempt) ||
        run.run_attempt < 1 ||
        run.path !== workflow ||
        run.head_sha !== commit ||
        run.repository?.full_name !== repository ||
        run.head_repository?.full_name !== repository ||
        run.event !== "push" ||
        run.status !== "completed" ||
        run.conclusion !== "success"
      )
        continue;
      // Release candidates enable usage statistics. Main verifies the ordinary public build.
      if (jobName === "verify" && run.head_branch?.startsWith("codex/release/"))
        continue;
      const jobs = await readJobs(run.id, run.run_attempt);
      if (
        jobs.length !== checks.size ||
        new Set(jobs.map(({ name }) => name)).size !== checks.size
      )
        continue;
      if (
        jobs.every((job) => {
          const expected = checks.get(job.name);
          const markers =
            job.steps?.filter((step) => step.name.startsWith(runtimePrefix)) ??
            [];
          const identity =
            markers.length === 1 &&
            markers[0].status === "completed" &&
            markers[0].conclusion === "success"
              ? markers[0].name.slice(runtimePrefix.length)
              : "";
          return (
            expected &&
            job.head_sha === commit &&
            job.run_id === run.id &&
            job.run_attempt === run.run_attempt &&
            job.status === "completed" &&
            job.conclusion === "success" &&
            runtimeIdentity.test(identity) &&
            (job.name !== jobName || identity === runtime) &&
            expected.every((name) =>
              job.steps?.some(
                (step) =>
                  step.name === name &&
                  step.status === "completed" &&
                  step.conclusion === "success",
              ),
            )
          );
        })
      )
        return { id: run.id, attempt: run.run_attempt };
    }
    return null;
  }
}

export function publicCiRuntime(env = process.env, version = process.version) {
  const parts = [
    env.ImageOS,
    env.ImageVersion,
    env.RUNNER_OS,
    env.RUNNER_ARCH,
    version,
  ];
  return parts.every(
    (part) => typeof part === "string" && /^[a-zA-Z0-9._-]+$/u.test(part),
  )
    ? parts.join("/")
    : "";
}

async function priorProof(env, jobName) {
  const repository = env.GITHUB_REPOSITORY;
  const commit = env.GITHUB_SHA;
  const runId = Number(env.GITHUB_RUN_ID);
  const apiUrl = env.GITHUB_API_URL;
  const fetchCredential = env.GH_TOKEN;
  const runtime = publicCiRuntime(env);
  if (
    env.GITHUB_EVENT_NAME !== "push" ||
    env.GITHUB_REF !== "refs/heads/main" ||
    !/^[\w.-]+\/[\w.-]+$/u.test(repository ?? "") ||
    !/^[a-f0-9]{40}$/u.test(commit ?? "") ||
    !Number.isSafeInteger(runId) ||
    !runtime ||
    !apiUrl ||
    !fetchCredential
  )
    return null;
  const read = async (resource) => {
    const response = await fetch(
      apiUrl + "/repos/" + repository + "/actions/" + resource,
      {
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: "Bearer " + fetchCredential,
          "X-GitHub-Api-Version": "2022-11-28",
        },
        signal: AbortSignal.timeout(8000),
        redirect: "error",
      },
    );
    if (!response.ok)
      throw new Error("GitHub Actions proof API returned " + response.status);
    return response.json();
  };
  const { workflow_runs: runs } = await read(
    "workflows/ci.yml/runs?event=push&status=success&per_page=20&head_sha=" +
      commit,
  );
  return selectReusablePublicRun({
    runs,
    repository,
    commit,
    runId,
    jobName,
    runtime,
    async readJobs(id, attempt) {
      const { jobs } = await read(
        "runs/" + id + "/attempts/" + attempt + "/jobs?per_page=20",
      );
      return jobs;
    },
  });
}

async function main(mode, env, jobName) {
  if (mode === "--runtime") {
    appendFileSync(
      env.GITHUB_OUTPUT,
      "identity=" + publicCiRuntime(env) + "\n",
    );
    return;
  }
  if (mode !== "--reuse") throw new Error("Use --runtime or --reuse");
  let accepted;
  try {
    accepted = await priorProof(env, jobName);
  } catch {
    // Reuse is optional. Continue with the original checks if provenance cannot be resolved.
    console.log("Retained public CI proof unavailable. Running public checks.");
  }
  if (accepted) {
    appendFileSync(env.GITHUB_OUTPUT, "run-id=" + accepted.id + "\n");
    console.log(
      "Verified earlier public CI run " +
        accepted.id +
        " attempt " +
        accepted.attempt,
    );
  }
}

if (
  process.argv[1] &&
  pathToFileURL(resolve(process.argv[1])).href === import.meta.url
)
  await main(process.argv[2], process.env, process.argv[3]);
