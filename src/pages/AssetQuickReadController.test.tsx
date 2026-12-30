import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
// Install the fixture's Vitest module mocks before loading the controller.
import {
  bridge,
  health,
  converted,
  job,
  jobId,
  persistence,
  prepareStart,
  startAndReceive,
  targetAccountId,
} from "./assetQuickReadControllerTestFixture";
import { AssetQuickReadUnavailableError } from "../assetQuickRead/launcher";
import { readPendingAssetResult, savePendingAssetResult } from "../assetQuickRead/pendingResult";
import {
  globalSnapshotRegions,
  snapshotRegionLabel,
} from "../assetQuickRead/gameRegion";
import type { AssetBridgeJob } from "../assetQuickRead/bridgeClient";
import { AssetQuickReadController } from "./AssetQuickReadController";
import { registerAssetQuickReadControllerIdentityCases } from "./AssetQuickReadController.testCases";

import {
  syntheticFile,
  workbenchHarness,
} from "./assetQuickReadControllerWorkbenchFixture";

beforeEach(() => {
  vi.mocked(readPendingAssetResult).mockReset().mockResolvedValue(null);
});

vi.mock(
  "../components/ExplanationPopover",
  () => import("../testing/ExplanationPopoverStub"),
);

it("supports live Quick Read for all four global accounts when the connected bridge advertises global_regions", async () => {
  const client = {
    ...bridge(),
    clientEdition: vi
      .fn()
      .mockResolvedValue({ edition: "global", liveSupported: true }),
  };
  client.connect.mockResolvedValue({
    ...health,
    version: "1.1.4",
    capabilities: [...health.capabilities, "client_edition", "global_regions"],
  });
  const workbench = workbenchHarness().render;
  const view = render(
    <AssetQuickReadController client={client} workbench={workbench} />,
  );
  for (const region of globalSnapshotRegions) {
    view.rerender(
      <AssetQuickReadController
        client={client}
        targetAccountId={region}
        activeAccountId={region}
        targetRegion={region}
        workbench={workbench}
      />,
    );
    await act(async () => vi.advanceTimersByTimeAsync(0));
    expect(
      screen.getByText(snapshotRegionLabel(region, false) + "账户"),
    ).toBeVisible();
    expect(screen.getByText("资产快读指南")).toBeVisible();
    expect(screen.getByRole("list", { name: "读取步骤" })).toBeVisible();
    expect(screen.getByRole("button", { name: "连接资产快读" })).toBeEnabled();
  }
  await prepareStart();
  await act(async () => vi.advanceTimersByTimeAsync(300));
  expect(screen.getByRole("button", { name: "一键读取" })).toBeEnabled();
});

it("blocks global live read with update guidance when connected to a legacy bridge without global_regions", async () => {
  const client = {
    ...bridge(),
    clientEdition: vi
      .fn()
      .mockResolvedValueOnce({ edition: "global", liveSupported: true })
      .mockResolvedValueOnce({ edition: "cn", liveSupported: true }),
  };
  client.connect.mockResolvedValue({
    ...health,
    capabilities: [...health.capabilities, "client_edition"],
  });
  render(
    <AssetQuickReadController
      client={client}
      targetAccountId={targetAccountId}
      activeAccountId={targetAccountId}
      workbench={workbenchHarness().render}
    />,
  );
  await prepareStart();
  expect(
    screen.getByText("正在核对游戏目录…", {
      selector: ".asset-quick-read__tool-status",
    }),
  ).toBeVisible();
  expect(screen.queryByText("准备游戏")).toBeNull();
  await act(async () => vi.advanceTimersByTimeAsync(300));
  expect(screen.getByText("国际服客户端 · 需更新工具")).toBeVisible();
  expect(screen.getByRole("button", { name: "一键读取" })).toBeDisabled();
  expect(client.start).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText("游戏安装目录"), {
    target: { value: "D:\\Other Game" },
  });
  await act(async () => vi.advanceTimersByTimeAsync(300));
  expect(screen.getByRole("button", { name: "一键读取" })).toBeEnabled();
});

it("shows the wait-for-update message for the native client compatibility rejection", async () => {
  const client = bridge();
  client.status.mockResolvedValue({
    ...job,
    state: "error",
    code: "client_dispatch_version_or_seed_shape_rejected",
  });
  render(
    <AssetQuickReadController
      client={client}
      targetAccountId={targetAccountId}
      activeAccountId={targetAccountId}
    />,
  );
  await startAndReceive();
  expect(screen.getByText(/请等资产快读更新后再试/)).toBeVisible();
  expect(client.result).not.toHaveBeenCalled();
  expect(persistence.confirm).not.toHaveBeenCalled();
});

it("remembers the device directory across account changes and remounts without starting work", () => {
  const client = bridge();
  const props = { client, targetAccountId, activeAccountId: targetAccountId };
  const view = render(<AssetQuickReadController {...props} />);
  fireEvent.change(screen.getByLabelText("游戏安装目录"), {
    target: { value: "soda-source-ref:24d5780e541a1a1ad1393e8962be6e18" },
  });
  view.rerender(
    <AssetQuickReadController
      {...props}
      targetAccountId="other-account"
      activeAccountId="other-account"
    />,
  );
  expect(screen.getByLabelText("游戏安装目录")).toHaveValue(
    "soda-source-ref:24d5780e541a1a1ad1393e8962be6e18",
  );
  view.unmount();
  const reopened = render(<AssetQuickReadController {...props} />);
  expect(screen.getByLabelText("游戏安装目录")).toHaveValue(
    "soda-source-ref:24d5780e541a1a1ad1393e8962be6e18",
  );
  reopened.unmount();
  expect(client.connect).not.toHaveBeenCalled();
  expect(client.start).not.toHaveBeenCalled();
  expect(persistence.confirm).not.toHaveBeenCalled();
});

it("replaces the remembered directory on edit and respects explicitly clearing it", () => {
  const client = bridge();
  const view = render(<AssetQuickReadController client={client} />);
  fireEvent.change(screen.getByLabelText("游戏安装目录"), {
    target: { value: "soda-source-ref:24d5780e541a1a1ad1393e8962be6e18" },
  });
  fireEvent.change(screen.getByLabelText("游戏安装目录"), {
    target: { value: "soda-source-ref:27abc6baafa1a7f0d9dc3274811b30fb" },
  });
  view.unmount();
  const reopened = render(<AssetQuickReadController client={client} />);
  expect(screen.getByLabelText("游戏安装目录")).toHaveValue(
    "soda-source-ref:27abc6baafa1a7f0d9dc3274811b30fb",
  );
  fireEvent.change(screen.getByLabelText("游戏安装目录"), {
    target: { value: "" },
  });
  reopened.unmount();
  render(<AssetQuickReadController client={client} />);
  expect(screen.getByLabelText("游戏安装目录")).toHaveValue("");
});

it("keeps manual directory input usable when browser storage is unavailable", () => {
  const get = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
    throw new DOMException("Storage unavailable", "SecurityError");
  });
  const set = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new DOMException("Storage unavailable", "SecurityError");
  });
  try {
    render(<AssetQuickReadController client={bridge()} />);
    expect(screen.getByLabelText("游戏安装目录")).toHaveValue("");
    fireEvent.change(screen.getByLabelText("游戏安装目录"), {
      target: { value: "soda-source-ref:24d5780e541a1a1ad1393e8962be6e18" },
    });
    expect(screen.getByLabelText("游戏安装目录")).toHaveValue(
      "soda-source-ref:24d5780e541a1a1ad1393e8962be6e18",
    );
  } finally {
    get.mockRestore();
    set.mockRestore();
  }
});

it("uses the independent bridge and reviews early success without any account mutation", async () => {
  const client = bridge();
  render(
    <AssetQuickReadController
      client={client}
      targetAccountId={targetAccountId}
      activeAccountId={targetAccountId}
      targetAccountName="合成账户"
    />,
  );
  expect(client.connect).not.toHaveBeenCalled();
  await startAndReceive();
  expect(screen.getByRole("status")).toHaveTextContent(
    "已收到数据，尚未导入当前账户。",
  );
  expect(client.result).toHaveBeenCalledOnce();
  expect(persistence.prepare).toHaveBeenCalledWith(
    targetAccountId,
    converted.candidate,
    undefined,
    {
      syncMode: "live",
    },
  );
  expect(persistence.confirm).not.toHaveBeenCalled();
  expect(persistence.activate).not.toHaveBeenCalled();
  expect(screen.getByRole("button", { name: "导入" })).toBeEnabled();
  expect(
    screen.queryByRole("checkbox", { name: /我确认这是同一个游戏账户/ }),
  ).not.toBeInTheDocument();
  await act(async () => vi.advanceTimersByTimeAsync(180000));
  expect(client.status).toHaveBeenCalledOnce();
  expect(persistence.confirm).not.toHaveBeenCalled();
});

it("imports only after the explicit import click and offers guarded recovery", async () => {
  const client = bridge();
  const refresh = vi.fn();
  render(
    <AssetQuickReadController
      client={client}
      targetAccountId={targetAccountId}
      activeAccountId={targetAccountId}
      targetAccountName="合成账户"
      onImported={refresh}
    />,
  );
  await startAndReceive();
  expect(persistence.confirm).not.toHaveBeenCalled();
  await act(async () =>
    fireEvent.click(screen.getByRole("button", { name: "导入" })),
  );
  expect(persistence.confirm).toHaveBeenCalledOnce();
  expect(persistence.confirm.mock.calls[0][2]).toEqual({
    accountId: targetAccountId,
    snapshotSha256: "a".repeat(64),
    sameGameAccountAndCounts: true,
    observedDiscCount: 0,
  });
  expect(screen.getByRole("status")).toHaveTextContent("本机");
  fireEvent.click(screen.getByRole("button", { name: "撤销本次导入" }));
  expect(persistence.restore).not.toHaveBeenCalled();
  await act(async () =>
    fireEvent.click(screen.getByRole("button", { name: "确认撤销导入" })),
  );
  expect(persistence.restore).toHaveBeenCalledWith(
    targetAccountId,
    "synthetic-recovery",
    "restore_asset_quick_read",
  );
  expect(refresh).toHaveBeenCalledTimes(2);
});

it("shows mixed rarity counts before confirming their full import", async () => {
  const client = bridge();
  converted.candidate.counts.discs = 3;
  converted.candidate.counts.sDiscs = 1;
  converted.candidate.discs.discs = (["S", "A", "B"] as const).map((rarity, i) => ({
    setId: "set-woodpecker-electro",
    slot: 1,
    level: 0,
    rarity,
    mainStat: "hp_flat",
    subStats: [],
    locked: false,
    sourceId: "asset-quick-read:" + (990001 + i),
  }));
  render(
    <AssetQuickReadController
      client={client}
      targetAccountId={targetAccountId}
      activeAccountId={targetAccountId}
      targetAccountName="合成账户"
    />,
  );
  await startAndReceive();
  expect(screen.getByText(/S 级 1 张 · A 级 1 张 · B 级 1 张/)).toBeVisible();
  expect(persistence.confirm).not.toHaveBeenCalled();
  await act(async () =>
    fireEvent.click(screen.getByRole("button", { name: "导入" })),
  );
  expect(persistence.confirm.mock.calls[0][2]).toMatchObject({
    observedDiscCount: 3,
  });
});

it("cancels a late start response after the selected account changes", async () => {
  const client = bridge();
  let resolveStart!: (value: AssetBridgeJob) => void;
  client.start.mockImplementation(
    () =>
      new Promise<AssetBridgeJob>((resolve) => {
        resolveStart = resolve;
      }),
  );
  const { rerender } = render(
    <AssetQuickReadController
      client={client}
      targetAccountId={targetAccountId}
      activeAccountId={targetAccountId}
      targetAccountName="合成账户"
    />,
  );
  await prepareStart();
  act(() =>
    fireEvent.click(
      screen.getByRole("button", {
        name: /^(一键读取|开始本次资产快读|开始读取)$/,
      }),
    ),
  );
  rerender(
    <AssetQuickReadController
      client={client}
      targetAccountId="account-other"
      activeAccountId="account-other"
      targetAccountName="另一个合成账户"
    />,
  );
  await act(async () => resolveStart(job));
  await act(async () => vi.advanceTimersByTimeAsync(0));
  expect(client.cancel).toHaveBeenCalledWith(jobId);
  expect(persistence.prepare).not.toHaveBeenCalled();
  expect(persistence.confirm).not.toHaveBeenCalled();
  expect(screen.getByRole("status")).toHaveTextContent("尚未接通");
});

it("stops during reading and ignores a result already in flight", async () => {
  const client = bridge();
  let resolveResult!: (value: unknown) => void;
  client.result.mockImplementation(
    () =>
      new Promise((resolve) => {
        resolveResult = resolve;
      }),
  );
  render(
    <AssetQuickReadController
      client={client}
      targetAccountId={targetAccountId}
      activeAccountId={targetAccountId}
      targetAccountName="合成账户"
    />,
  );
  await prepareStart();
  await act(async () =>
    fireEvent.click(
      screen.getByRole("button", {
        name: /^(一键读取|开始本次资产快读|开始读取)$/,
      }),
    ),
  );
  await act(async () => {
    vi.advanceTimersByTime(1000);
    await Promise.resolve();
  });
  await act(async () =>
    fireEvent.click(screen.getByRole("button", { name: "停止本次资产快读" })),
  );
  await act(async () =>
    resolveResult({
      jobId,
      targetAccountId,
      snapshot: {},
      sha256: "a".repeat(64),
    }),
  );
  expect(screen.getByRole("status")).toHaveTextContent("读取在停止前已完成，本次结果未导入");
  expect(screen.getByRole("status")).not.toHaveTextContent("读取已停止");
  expect(persistence.prepare).not.toHaveBeenCalled();
  expect(persistence.confirm).not.toHaveBeenCalled();
});

it("rejects a different job or account result before any candidate adoption", async () => {
  const client = bridge();
  client.result.mockResolvedValue({
    jobId,
    targetAccountId: "account-other",
    snapshot: {},
    sha256: "a".repeat(64),
  });
  render(
    <AssetQuickReadController
      client={client}
      targetAccountId={targetAccountId}
      activeAccountId={targetAccountId}
      targetAccountName="合成账户"
    />,
  );
  await startAndReceive();
  expect(screen.getByRole("status")).toHaveTextContent("未采用结果");
  expect(persistence.prepare).not.toHaveBeenCalled();
  expect(persistence.confirm).not.toHaveBeenCalled();
});

it("returns to preparation after a finished job has an unreadable result", async () => {
  const client = bridge();
  const harness = workbenchHarness();
  client.result.mockRejectedValueOnce(new Error("结果读取失败"));
  render(
    <AssetQuickReadController
      client={client}
      targetAccountId={targetAccountId}
      activeAccountId={targetAccountId}
      workbench={harness.render}
    />,
  );
  await startAndReceive();
  expect(harness.read().state).toBe("error");
  expect(harness.read().busy).toBe(false);
  expect(client.cancel).not.toHaveBeenCalled();
  expect(screen.getByRole("button", { name: "返回" })).toBeEnabled();
  await act(async () =>
    fireEvent.click(screen.getByRole("button", { name: "返回" })),
  );
  expect(harness.read().state).toBe("idle");
  expect(persistence.prepare).not.toHaveBeenCalled();
  expect(persistence.confirm).not.toHaveBeenCalled();
});

it("recovers a completed read when automatic cancellation races a dropped status reply", async () => {
  const client = bridge();
  const harness = workbenchHarness();
  client.status.mockRejectedValue(
    new AssetQuickReadUnavailableError("offline"),
  );
  client.cancel.mockResolvedValueOnce({
    ...job,
    state: "received",
    candidateAvailable: true,
  });
  render(
    <AssetQuickReadController
      client={client}
      targetAccountId={targetAccountId}
      activeAccountId={targetAccountId}
      targetAccountName="合成账户"
      workbench={harness.render}
    />,
  );
  await startAndReceive();
  await act(async () => vi.advanceTimersByTimeAsync(250));
  expect(client.status).toHaveBeenCalledTimes(2);
  expect(client.cancel).toHaveBeenCalledExactlyOnceWith(jobId);
  expect(client.result).toHaveBeenCalledExactlyOnceWith(jobId);
  expect(harness.read().state).toBe("received");
  expect(screen.getByRole("button", { name: "导入" })).toBeEnabled();
  expect(savePendingAssetResult).toHaveBeenCalledExactlyOnceWith(
    targetAccountId,
    expect.any(Object),
    "a".repeat(64),
    undefined,
    false,
    expect.objectContaining({
      startedAt: expect.any(Number),
      onSaved: expect.any(Function),
    }),
  );
  await act(async () => vi.advanceTimersByTimeAsync(5000));
  expect(client.start).toHaveBeenCalledOnce();
  expect(client.status).toHaveBeenCalledTimes(2);
  expect(persistence.prepare).toHaveBeenCalledOnce();
  expect(persistence.confirm).not.toHaveBeenCalled();
  await act(async () =>
    fireEvent.click(screen.getByRole("button", { name: "导入" })),
  );
  expect(persistence.confirm).toHaveBeenCalledOnce();
  expect(harness.read().state).toBe("completed");
});

it.each(["account", "job", "unavailable", "result", "switched", "restarted"])(
  "rejects an invalid or stale completion after dropped status replies (%s)",
  async (reason) => {
    const client = bridge();
    const harness = workbenchHarness();
    let finish!: (value: AssetBridgeJob) => void;
    client.status.mockRejectedValue(
      new AssetQuickReadUnavailableError("offline"),
    );
    client.cancel.mockImplementationOnce(
      () =>
        new Promise<AssetBridgeJob>((resolve) => {
          finish = resolve;
        }),
    );
    if (reason === "result")
      client.result.mockResolvedValueOnce({
        jobId,
        targetAccountId: "other",
        snapshot: {},
      });
    const props = {
      client,
      targetAccountId,
      activeAccountId: targetAccountId,
      workbench: harness.render,
    };
    const view = render(<AssetQuickReadController {...props} />);
    await startAndReceive();
    await act(async () => vi.advanceTimersByTimeAsync(250));
    if (reason === "switched")
      view.rerender(
        <AssetQuickReadController
          {...props}
          targetAccountId="other"
          activeAccountId="other"
        />,
      );
    if (reason === "restarted") {
      await act(async () =>
        fireEvent.click(
          screen.getByRole("button", { name: "停止本次资产快读" }),
        ),
      );
      expect(harness.read().state).toBe("stopped");
      await act(async () =>
        fireEvent.click(screen.getByRole("button", { name: "返回" })),
      );
      await act(async () => vi.advanceTimersByTimeAsync(0));
      client.start.mockResolvedValueOnce({
        ...job,
        jobId: crypto.randomUUID(),
      });
      await act(async () =>
        fireEvent.click(screen.getByRole("button", { name: "一键读取" })),
      );
      expect(client.start).toHaveBeenCalledTimes(2);
    }
    await act(async () =>
      finish({
        ...job,
        state: "received",
        candidateAvailable: reason !== "unavailable",
        jobId: reason === "job" ? crypto.randomUUID() : jobId,
        targetAccountId: reason === "account" ? "other" : targetAccountId,
      }),
    );
    if (reason === "restarted") expect(harness.read().state).toBe("starting");
    else if (reason === "switched") expect(harness.read().state).toBe("idle");
    else {
      expect(harness.read().state).toBe("error");
      expect(client.cancel).toHaveBeenCalledOnce();
    }
    expect(client.result).toHaveBeenCalledTimes(reason === "result" ? 1 : 0);
    expect(persistence.prepare).not.toHaveBeenCalled();
    expect(savePendingAssetResult).not.toHaveBeenCalled();
    expect(persistence.confirm).not.toHaveBeenCalled();
  },
);

it("releases the failed workspace when automatic cancellation confirms the owned job stopped", async () => {
  const client = bridge();
  const harness = workbenchHarness();
  client.status.mockRejectedValueOnce(new Error("连接中断"));
  render(
    <AssetQuickReadController
      client={client}
      targetAccountId={targetAccountId}
      activeAccountId={targetAccountId}
      workbench={harness.render}
    />,
  );
  await startAndReceive();
  expect(client.cancel).toHaveBeenCalledOnce();
  expect(client.cancel).toHaveBeenCalledWith(jobId);
  expect(harness.read().state).toBe("error");
  expect(harness.read().busy).toBe(false);
  await act(async () =>
    fireEvent.click(screen.getByRole("button", { name: "返回" })),
  );
  expect(harness.read().state).toBe("idle");
  expect(persistence.confirm).not.toHaveBeenCalled();
});

it("rechecks failed imports without retrying writes automatically", async () => {
  const client = bridge();
  persistence.confirm.mockRejectedValueOnce(
    new Error("账户在检查后发生了变化"),
  );
  render(
    <AssetQuickReadController
      client={client}
      targetAccountId={targetAccountId}
      activeAccountId={targetAccountId}
      targetAccountName="合成账户"
    />,
  );
  await startAndReceive();
  await act(async () =>
    fireEvent.click(screen.getByRole("button", { name: "导入" })),
  );
  expect(persistence.confirm).toHaveBeenCalledOnce();
  expect(persistence.prepare).toHaveBeenCalledTimes(2);
  expect(screen.getByRole("button", { name: "导入" })).toBeEnabled();
  expect(screen.getByRole("status")).toHaveTextContent(
    "账户在检查后发生了变化",
  );
});

it("keeps cancellation available when transport and automatic cancellation both fail", async () => {
  const client = bridge();
  client.status.mockRejectedValueOnce(new Error("连接中断"));
  client.cancel.mockRejectedValueOnce(new Error("停止请求连接中断"));
  render(
    <AssetQuickReadController
      client={client}
      targetAccountId={targetAccountId}
      activeAccountId={targetAccountId}
      targetAccountName="合成账户"
    />,
  );
  await startAndReceive();
  expect(
    screen.getByRole("button", { name: "重新连接资产快读" }),
  ).toBeDisabled();
  await act(async () =>
    fireEvent.click(
      screen.getByRole("button", { name: "尝试停止本次资产快读" }),
    ),
  );
  expect(client.cancel).toHaveBeenCalledTimes(2);
  expect(screen.getByRole("status")).toHaveTextContent("已停止");
  expect(persistence.prepare).not.toHaveBeenCalled();
  expect(persistence.confirm).not.toHaveBeenCalled();
});

it("offers persisted recovery after remounting without pairing, capture or automatic restore", async () => {
  persistence.readRecovery.mockResolvedValue({
    recoveryKey: "saved-recovery",
    createdAt: "2026-10-10T00:00:00Z",
    canRestore: true,
  });
  const client = bridge();
  await act(async () =>
    render(
      <AssetQuickReadController
        client={client}
        targetAccountId={targetAccountId}
        activeAccountId={targetAccountId}
        targetAccountName="合成账户"
      />,
    ),
  );
  expect(persistence.readRecovery).toHaveBeenCalledWith(targetAccountId);
  expect(screen.getByRole("button", { name: "撤销上次导入" })).toBeEnabled();
  fireEvent.click(screen.getByRole("button", { name: "撤销上次导入" }));
  expect(screen.getByRole("button", { name: "确认撤销导入" })).toBeEnabled();
  expect(persistence.restore).not.toHaveBeenCalled();
  expect(persistence.confirm).not.toHaveBeenCalled();
  expect(client.connect).not.toHaveBeenCalled();
  expect(client.start).not.toHaveBeenCalled();
});

it.each([false, true])(
  "keeps a retained receipt protected from later changes (workbench=%s)",
  async (workbench) => {
    persistence.readRecovery.mockResolvedValue({
      recoveryKey: "saved-recovery",
      createdAt: "2026-10-10T00:00:00Z",
      canRestore: false,
      unavailableReason: "导入后账户已有其他修改，恢复副本保留，不能直接覆盖。",
    });
    await act(async () =>
      render(
        <AssetQuickReadController
          client={bridge()}
          targetAccountId={targetAccountId}
          activeAccountId={targetAccountId}
          targetAccountName="合成账户"
          workbench={workbench ? workbenchHarness().render : undefined}
        />,
      ),
    );
    if (!workbench) {
      expect(screen.getByText(/恢复副本保留，不能直接覆盖/)).toBeVisible();
    } else {
      expect(
        screen.getByRole("button", { name: "撤销上次导入" }),
      ).toHaveAttribute(
        "title",
        expect.stringMatching(/恢复副本保留，不能直接覆盖/),
      );
    }
    expect(screen.getByRole("button", { name: "撤销上次导入" })).toBeDisabled();
    expect(persistence.restore).not.toHaveBeenCalled();
  },
);

it("ignores a saved-recovery lookup arriving after the selected account changes", async () => {
  let resolveSaved!: (value: unknown) => void;
  persistence.readRecovery.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        resolveSaved = resolve;
      }),
  );
  const client = bridge();
  const view = render(
    <AssetQuickReadController
      client={client}
      targetAccountId={targetAccountId}
      activeAccountId={targetAccountId}
      targetAccountName="合成账户"
    />,
  );
  view.rerender(
    <AssetQuickReadController
      client={client}
      targetAccountId="account-other"
      activeAccountId="account-other"
      targetAccountName="另一个合成账户"
    />,
  );
  await act(async () =>
    resolveSaved({
      recoveryKey: "old-account-recovery",
      createdAt: "2026-10-10T00:00:00Z",
      canRestore: true,
    }),
  );
  expect(
    screen.queryByRole("button", { name: "撤销上次导入" }),
  ).not.toBeInTheDocument();
  expect(persistence.restore).not.toHaveBeenCalled();
});

it("renders workbench parts without duplicate steps or file buttons and inspects a unified file offline", async () => {
  const harness = workbenchHarness();
  const client = bridge();
  vi.stubGlobal("crypto", {
    randomUUID: () => "00000000-0000-4000-8000-000000000001",
    subtle: { digest: vi.fn().mockResolvedValue(new Uint8Array(32).buffer) },
  });
  try {
    await act(async () =>
      render(
        <AssetQuickReadController
          client={client}
          targetAccountId={targetAccountId}
          activeAccountId={targetAccountId}
          targetAccountName="合成账户"
          workbench={harness.render}
        />,
      ),
    );
    expect(harness.read().task).toBeNull();
    expect(harness.read().hasTask).toBe(false);
    expect(
      screen.queryByRole("list", { name: "资产快读与导入进度" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "检查资产快读结果（JSON）" }),
    ).not.toBeInTheDocument();
    await act(async () => vi.advanceTimersByTimeAsync(0));
    await act(async () => harness.read().inspectFile(syntheticFile()));
    expect(client.connect).not.toHaveBeenCalled();
    expect(harness.read().state).toBe("received");
    expect(harness.read().hasTask).toBe(true);
    expect(harness.read().busy).toBe(false);
    expect(screen.getByTestId("task")).toHaveTextContent("本次读取结果");
    expect(screen.getByTestId("task")).toHaveTextContent("合成账户");
    expect(screen.getByText("1 位")).toBeVisible();
    expect(screen.getByText("0 张")).toBeVisible();
    expect(
      screen.queryByRole("region", { name: "代理人读取详情" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("list", { name: "代理人读取预览" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    expect(persistence.confirm).not.toHaveBeenCalled();
  } finally {
    vi.unstubAllGlobals();
  }
});

it("blocks new file, connect and import actions while keeping an owned capture stoppable", async () => {
  const harness = workbenchHarness();
  const client = bridge();
  const props = {
    client,
    targetAccountId,
    activeAccountId: targetAccountId,
    targetAccountName: "合成账户",
    workbench: harness.render,
  };
  const rendered = render(<AssetQuickReadController {...props} blocked />);
  expect(screen.getByRole("button", { name: "连接资产快读" })).toBeDisabled();
  await act(async () => harness.read().inspectFile(syntheticFile()));
  expect(persistence.prepare).not.toHaveBeenCalled();
  rendered.rerender(<AssetQuickReadController {...props} />);
  await prepareStart();
  await act(async () =>
    fireEvent.click(
      screen.getByRole("button", {
        name: /^(一键读取|开始本次资产快读|开始读取)$/,
      }),
    ),
  );
  expect(harness.read().busy).toBe(true);
  rendered.rerender(<AssetQuickReadController {...props} blocked />);
  expect(
    screen.getByRole("button", { name: "停止本次资产快读" }),
  ).toBeEnabled();
  await act(async () => harness.read().inspectFile(syntheticFile()));
  expect(persistence.prepare).not.toHaveBeenCalled();
  await act(async () =>
    fireEvent.click(screen.getByRole("button", { name: "停止本次资产快读" })),
  );
  expect(client.cancel).toHaveBeenCalledWith(jobId);
  expect(harness.read().state).toBe("stopped");
  expect(harness.read().busy).toBe(false);
});

it("imports the observed candidate directly once without a manual synchronization choice", async () => {
  const client = bridge();
  const harness = workbenchHarness();
  render(
    <AssetQuickReadController
      client={client}
      targetAccountId={targetAccountId}
      activeAccountId={targetAccountId}
      targetAccountName="合成账户"
      workbench={harness.render}
    />,
  );
  await startAndReceive();
  const impact = screen.getByTestId('task')
  expect(impact).toHaveTextContent('驱动盘')
  expect(impact).not.toHaveTextContent(/导入前自动备份|游戏标记|配装与分析|同步移除/)
  expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
  expect(
    screen.queryByRole("region", { name: "同步手动养成" }),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole("checkbox", { name: /同时用本次读取值/ }),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole("checkbox", { name: /我确认这是同一个游戏账户/ }),
  ).not.toBeInTheDocument();
  expect(persistence.confirm).not.toHaveBeenCalled();
  let finish!: (value: unknown) => void;
  persistence.confirm.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  const button = screen.getByRole("button", { name: "导入" });
  fireEvent.click(button);
  fireEvent.click(button);
  expect(persistence.confirm).toHaveBeenCalledOnce();
  expect(persistence.confirm.mock.calls[0][2]).toEqual({
    accountId: targetAccountId,
    snapshotSha256: "a".repeat(64),
    sameGameAccountAndCounts: true,
    observedDiscCount: 0,
  });
  expect(screen.getByRole("button", { name: "导入中…" })).toBeDisabled();
  await act(async () =>
    finish({
      observedAgents: 1,
      observedDiscs: 0,
      totalDiscs: 0,
      recoveryKey: "synthetic-recovery",
    }),
  );
  expect(screen.getByRole("heading", { name: "导入完成" })).toBeVisible();
  expect(harness.read().recovery).toBeNull();
  const restore = screen.getByRole("button", { name: "撤销本次导入" });
  expect(restore.closest(".asset-quick-read__actions")).toContainElement(
    screen.getByRole("button", { name: "导出" }),
  );
  expect(screen.getByTestId("task")).toContainElement(restore);
  fireEvent.click(restore);
  expect(persistence.restore).not.toHaveBeenCalled();
  const confirmRestore = screen.getByRole("button", { name: "确认撤销导入" });
  await act(async () => {
    fireEvent.click(confirmRestore);
    fireEvent.click(confirmRestore);
  });
  expect(persistence.restore).toHaveBeenCalledExactlyOnceWith(
    targetAccountId,
    "synthetic-recovery",
    "restore_asset_quick_read",
  );
});

it("keeps diagnostics in workbench actions and moves undo into import history", async () => {
  const harness = workbenchHarness();
  persistence.readRecovery.mockResolvedValue({
    recoveryKey: "existing-recovery",
    createdAt: "2026-10-10T00:00:00Z",
    canRestore: true,
  });
  render(
    <AssetQuickReadController
      client={bridge()}
      targetAccountId={targetAccountId}
      activeAccountId={targetAccountId}
      targetAccountName="合成主账户"
      workbench={harness.render}
    />,
  );
  await act(async () => {
    await vi.advanceTimersByTimeAsync(100);
  });

  const diagnosisRegion = screen.getByRole("region", { name: "资产快读诊断" });
  expect(diagnosisRegion).toHaveClass("scanner-diagnostic-entry--inline");
  const actions = diagnosisRegion.closest<HTMLElement>(
    ".asset-quick-read__actions",
  )!;
  expect(actions).toBeInTheDocument();

  const recoveryButton = screen.getByRole("button", { name: "撤销上次导入" });
  expect(recoveryButton).toHaveClass("asset-quick-read__recovery-trigger");
  expect(actions).not.toContainElement(recoveryButton);
  expect(screen.getByTestId("import-history")).toContainElement(recoveryButton);

  fireEvent.click(recoveryButton);
  const dialog = screen.getByRole("dialog", { name: "撤销这次资产快读导入？" });
  expect(dialog).toBeInTheDocument();
  expect(dialog).toHaveTextContent("合成主账户");

  fireEvent.click(within(dialog).getByRole("button", { name: "取消" }));
  expect(
    screen.queryByRole("dialog", { name: "撤销这次资产快读导入？" }),
  ).not.toBeInTheDocument();
});

registerAssetQuickReadControllerIdentityCases();

it('keeps live Global provenance on a failed confirmation without replaying a removal', async () => {
  converted.candidate.gameRegion = 'Asia'
  const harness = workbenchHarness()
  render(
    <AssetQuickReadController
      client={bridge()}
      targetAccountId={targetAccountId}
      activeAccountId={targetAccountId}
      targetAccountName="合成账户"
      workbench={harness.render}
    />,
  )
  await startAndReceive()
  persistence.confirm.mockRejectedValueOnce(new Error('synthetic changed plan'))
  await act(async () => fireEvent.click(screen.getByRole('button', { name: '导入' })))
  expect(persistence.confirm).toHaveBeenCalledTimes(1)
  expect(persistence.prepare).toHaveBeenLastCalledWith(
    targetAccountId,
    converted.candidate,
    undefined,
    { syncMode: 'merge_only', liveCapture: true },
  )
})
