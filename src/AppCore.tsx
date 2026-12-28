import { withWorkspaceTransitions } from './motion/viewTransition'
import { workspaceStyles } from "./styles/routeStyles";
import {
  useMemo,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";
import {
  createBrowserRouter,
  Navigate,
  Outlet,
  RouterProvider,
  useLocation,
  useNavigation,
} from "react-router-dom";
import type { initializeDatabase } from "./db/database";
import { getActiveAccount } from "./accounts/repository";
import { AppErrorBoundary } from "./components/AppErrorBoundary";
import {
  AppInitializationGate,
  AppRouteError,
  AppRouteLoading,
} from "./components/AppEntryState";
import { AppShell } from "./components/AppShell";
import { AccountDecisionWorldProvider } from "./application/accountDecisionWorld";
import { InstallerSessions } from "./scanner/InstallerSessions";
import {
  shouldAutoCalculatePlayerDecisionWorld,
  playerDecisionInputObservation,
} from "./application/decisionRoutePolicy";
import type { CalculationQueryClient } from "./application/calculationQueryContract";
import { createOnlineCalculationConsentClient } from "./application/onlineCalculationConsentClient";
import type { RuntimeSelectionReader } from "./application/accountDecisionWorldModel";
import { getAppLocale } from "./i18n/locale";
import { UsageStatistics } from "./usageStatistics/UsageStatistics";
import {
  LegacyAgentsRedirect,
  LegacyAssaultRedirect,
  LegacyBuildAdviceRedirect,
  LegacyDataCenterRedirect,
  LegacyDiscWorkbenchRedirect,
  LegacyAssetDiscDetailRedirect,
  LegacyLoadoutJourneyRedirect,
  LegacyOptimizerAgentRedirect,
  LegacyOptimizerCompareRedirect,
  LegacyOptimizerPlanRedirect,
  LegacyOptimizerRootRedirect,
  LegacyOptimizerTeamRedirect,
  LegacyRosterRedirect,
  LegacyTemplateRedirect,
} from "./routes/legacyRedirects";

async function loadHomeRoute() {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(
        () =>
          reject(
            new Error(
              getAppLocale() === "en"
                ? "Home page resources timed out."
                : "首页资源加载超时。",
            ),
          ),
        20_000,
      );
    });
    const { DashboardPage } = await Promise.race([
      import("./pages/DashboardPage"),
      timeout,
    ]);
    return { Component: DashboardPage };
  } finally {
    clearTimeout(timer);
  }
}

export type DecisionEnvironment = {
  mode: "local" | "remote";
  queryClient: CalculationQueryClient;
  prepareTeamDecision?: () => void;
  prepareDevelopmentFacts?: () => void;
  runtimeSelectionReader: RuntimeSelectionReader;
  repairRuntimeSelection: (() => Promise<unknown>) | null;
};

export type HealthProviderComponent = ComponentType<{
  children: ReactNode;
  databaseInitializer?: typeof initializeDatabase;
}>;

function PlayerDecisionWorld({
  decisionEnvironment,
  pendingRoute = false,
}: {
  pendingRoute?: boolean;
  decisionEnvironment: DecisionEnvironment;
}) {
  const { pathname, search } = useLocation();
  const navigation = useNavigation();
  const isDevelopmentDirectory =
    pathname.replace(/\/+$/, "").toLowerCase() === "/development";
  const onlineMode = decisionEnvironment.mode === "remote";
  const [onlineAllowed, setOnlineAllowed] = useState(() => {
    try {
      return (
        sessionStorage.getItem("soda-online-calculation-consent-v1") ===
        "allowed"
      );
    } catch {
      return false;
    }
  });
  const allowOnlineCalculation = () => {
    try {
      sessionStorage.setItem("soda-online-calculation-consent-v1", "allowed");
    } catch {
      // Private browsing may block storage; consent still applies to this page.
    }
    setOnlineAllowed(true);
  };
  const queryClient = useMemo<CalculationQueryClient>(() => {
    if (!onlineMode || onlineAllowed) return decisionEnvironment.queryClient;
    return createOnlineCalculationConsentClient(
      decisionEnvironment.queryClient,
    );
  }, [onlineAllowed, onlineMode, decisionEnvironment]);
  const personalFactsAvailable =
    !onlineMode && Boolean(queryClient.queryDevelopmentWorkbenchFacts);
  const personalSessionAvailable =
    !onlineMode &&
    Boolean(
      queryClient.openPersonalDevelopmentSession &&
      queryClient.queryPersonalDevelopmentCandidates &&
      queryClient.queryPersonalDevelopmentRoute &&
      queryClient.releasePersonalDevelopmentSession &&
      queryClient.hasPersonalDevelopmentSession,
    );
  return (
    <AppShell
      navigationPending={navigation.state !== "idle"}
      pendingPath={navigation.location?.pathname}
      onAllowOnlineCalculation={
        onlineMode && !onlineAllowed ? allowOnlineCalculation : undefined
      }
    >
      {pendingRoute ? (
        <AppRouteLoading />
      ) : (
        <AppInitializationGate>
          <UsageStatistics />
          <AccountDecisionWorldProvider
            queryClient={queryClient}
            runtimeSelectionReader={decisionEnvironment.runtimeSelectionReader}
            repairRuntimeSelection={decisionEnvironment.repairRuntimeSelection}
            networkWaitRoute={
              !onlineMode && /^\/(?:warehouse\/discs|loadouts\/team)\/?$/.test(pathname)
                ? pathname + search
                : undefined
            }
            autoCalculate={shouldAutoCalculatePlayerDecisionWorld({
              pathname,
              search,
              mode: decisionEnvironment.mode,
              onlineMode,
              onlineAllowed,
              personalFactsAvailable,
              personalSessionAvailable,
            })}
            observeInput={playerDecisionInputObservation(
              pathname,
              decisionEnvironment.mode,
              personalFactsAvailable,
              personalSessionAvailable,
              search,
            )}
            enableDevelopmentDirectoryScaffold={isDevelopmentDirectory}
          >
            <Outlet context={decisionEnvironment.mode} />
          </AccountDecisionWorldProvider>
        </AppInitializationGate>
      )}
    </AppShell>
  );
}

export default function AppCore({
  databaseInitializer,
  decisionEnvironment,
  HealthProvider,
}: {
  databaseInitializer?: typeof initializeDatabase;
  decisionEnvironment: DecisionEnvironment;
  HealthProvider: HealthProviderComponent;
}) {
  const prepareForAccount = (prepare?: () => void) => {
    if (prepare)
      void getActiveAccount().then(
        (account) => account && prepare(),
        () => {},
      );
  };

  const [router] = useState(() => {
    const playerRouter = createBrowserRouter([
      {
        // Keep the same React owner across cold route resolution so first clicks and audio survive.
        hydrateFallbackElement: (
          <PlayerDecisionWorld
            decisionEnvironment={decisionEnvironment}
            pendingRoute
          />
        ),
        ErrorBoundary: AppRouteError,
        element: (
          <PlayerDecisionWorld decisionEnvironment={decisionEnvironment} />
        ),
        children: [
          {
            path: "development/:agentId/loadouts",
            lazy: async () => ({
              Component: (await import("./pages/AgentLoadoutComparisonPage"))
                .AgentLoadoutComparisonPage,
            }),
          },
          {
            path: "development/:agentId",
            loader: workspaceStyles("assets"),
            lazy: async () => {
              prepareForAccount(decisionEnvironment.prepareDevelopmentFacts);
              return {
                Component: (await import("./pages/AgentDevelopmentWorkbenchPage"))
                  .AgentDevelopmentWorkbenchPage,
              };
            },
          },
          {
            path: "development",
            lazy: async () => {
              prepareForAccount(decisionEnvironment.prepareDevelopmentFacts);
              return {
                Component: (
                  await import("./pages/AgentDevelopmentGoldenDirectoryPage")
                ).AgentDevelopmentGoldenDirectoryPage,
              };
            },
          },
          {
            index: true,
            lazy: loadHomeRoute,
          },
          {
            path: "assets",
            loader: workspaceStyles("assets"),
            lazy: async () => ({
              Component: (await import("./pages/AssetCenterPage"))
                .AssetCenterPage,
            }),
          },
          {
            path: "assets/:assetType",
            loader: workspaceStyles("assets"),
            lazy: async () => ({
              Component: (await import("./pages/AssetCenterPage"))
                .AssetCenterPage,
            }),
          },
          {
            path: "warehouse/discs",
            loader: workspaceStyles("warehouse"),
            lazy: async () => {
              prepareForAccount(decisionEnvironment.prepareTeamDecision);
              return {
                Component: (await import("./pages/WarehouseDiscsPage"))
                  .WarehouseDiscsPage,
              };
            },
          },
          {
            path: "agents/:agentId",
            element: <LegacyAgentsRedirect />,
          },
          {
            path: "agents",
            element: <LegacyAgentsRedirect />,
          },
          {
            path: "workbench/disc-analysis",
            element: <LegacyDiscWorkbenchRedirect />,
          },
          {
            path: "optimizer",
            element: <LegacyOptimizerRootRedirect />,
          },
          {
            path: "loadouts/team",
            loader: workspaceStyles("team"),
            lazy: async () => {
              prepareForAccount(decisionEnvironment.prepareTeamDecision);
              return {
                Component: (await import("./pages/optimizer/TeamPicker"))
                  .TeamPicker,
              };
            },
          },
          {
            path: "loadouts/team/portfolio",
            element: <Navigate replace to="/loadouts/team" />,
          },
          {
            path: "loadouts/team/:teamKey",
            loader: workspaceStyles("team"),
            lazy: async () => {
              const [page] = await Promise.all([
                import("./pages/OptimizerFlowPage"),
                import("./pages/TeamPlan"),
              ]);
              return { Component: page.OptimizerFlowPage };
            },
          },
          {
            path: "loadouts/team/result",
            element: <LegacyLoadoutJourneyRedirect />,
          },
          {
            path: "loadouts/agent",
            element: <LegacyLoadoutJourneyRedirect />,
          },
          {
            path: "loadouts/agent/:agentId",
            element: <LegacyLoadoutJourneyRedirect />,
          },
          {
            path: "loadouts/agent/result",
            element: <LegacyLoadoutJourneyRedirect />,
          },
          {
            path: "loadouts/compare",
            element: <LegacyOptimizerCompareRedirect />,
          },
          {
            path: "loadouts/plans/:planId",
            loader: workspaceStyles("team"),
            lazy: async () => ({
              Component: (await import("./pages/optimizer/SavedPlanRoute"))
                .SavedPlanRoute,
            }),
          },
          {
            path: "optimizer/team",
            element: <LegacyOptimizerTeamRedirect />,
          },
          {
            path: "optimizer/team/result",
            element: <LegacyOptimizerTeamRedirect />,
          },
          {
            path: "optimizer/team/:teamKey",
            element: <LegacyOptimizerTeamRedirect />,
          },
          {
            path: "optimizer/agent",
            element: <LegacyOptimizerAgentRedirect />,
          },
          {
            path: "optimizer/agent/result",
            element: <LegacyOptimizerAgentRedirect />,
          },
          {
            path: "optimizer/agent/:agentId",
            element: <LegacyOptimizerAgentRedirect />,
          },
          {
            path: "optimizer/compare",
            element: <LegacyOptimizerCompareRedirect />,
          },
          {
            path: "optimizer/plans/:planId",
            element: <LegacyOptimizerPlanRedirect />,
          },
          {
            path: "roster",
            element: <LegacyRosterRedirect />,
          },
          {
            path: "assault/optimizer",
            element: <LegacyAssaultRedirect />,
          },
          {
            path: "assault/results/:id",
            element: <Navigate to="/loadouts/team" replace />,
          },
          {
            path: "assets/discs/:discId",
            element: <LegacyAssetDiscDetailRedirect />,
          },
          {
            path: "assets/discs/:discId/edit",
            element: <LegacyAssetDiscDetailRedirect />,
          },
          {
            path: "system/templates",
            element: <LegacyTemplateRedirect />,
          },
          {
            path: "system/data",
            element: <LegacyDataCenterRedirect />,
          },
          {
            path: "system/data/import-discs",
            loader: workspaceStyles("scanner"),
            lazy: async () => ({
              Component: (await import("./pages/FormalDiscImportPage"))
                .FormalDiscImportPage,
            }),
          },
          {
            path: "system/scanner",
            loader: workspaceStyles("scanner"),
            lazy: async () => ({
              Component: (await import("./pages/ScannerAssistantPage"))
                .ScannerAssistantPage,
            }),
          },
          {
            path: "system/help",
            lazy: async () => ({
              Component: (await import("./pages/HelpAndPrivacyPage"))
                .HelpAndPrivacyPage,
            }),
          },
          ...(import.meta.env.DEV
            ? [
                {
                  path: "system/data/review-dev",
                  lazy: async () => ({
                    Component: (await import("./pages/DataManagementPage"))
                      .DevDataManagementPage,
                  }),
                },
                {
                  path: "system/data/audit",
                  lazy: async () => ({
                    Component: (await import("./pages/DataManagementPage"))
                      .DevPlayerAccountAuditPage,
                  }),
                },
              ]
            : []),
          {
            path: "knowledge/data",
            element: <Navigate to="/" replace />,
          },
          {
            path: "knowledge/build",
            element: <LegacyBuildAdviceRedirect />,
          },
          {
            path: "*",
            lazy: async () => ({
              Component: (await import("./pages/PlaceholderPage"))
                .PlaceholderPage,
            }),
          },
        ],
      },
    ])
    return withWorkspaceTransitions(playerRouter)
  })

  const routerView = <RouterProvider router={router} />;
  return (
    <AppErrorBoundary>
      <InstallerSessions>
        <HealthProvider databaseInitializer={databaseInitializer}>
          <AppInitializationGate loadingFallback={routerView}>{routerView}</AppInitializationGate>
        </HealthProvider>
      </InstallerSessions>
    </AppErrorBoundary>
  );
}
