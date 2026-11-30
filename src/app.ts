import { ConnectorAuthorizationsService, type ConnectorAuthorizationConfig } from "./environments/connector-authorizations";
import { connectorConfigFromEnv } from "./environments/connector-env";
import { ConnectorAuthorityRepository } from "./environments/connector-authority-repository";
import { routeConnectorAuthorizationsApi, routeConnectorConsumption } from "./routes/connector-authorizations";
import { InboxTaskPromotion } from "./inbox/task-promotion";
import { GoalTasksRepository } from "./goal-tasks/repository";
import { GoalTasksService } from "./goal-tasks/service";
import { routeGoalTasksApi } from "./routes/goal-tasks";
import { AnswerService } from "./ai/answer-service";
import { AssetsRepository } from "./assets/repository";
import { WorkersAiMarkdownConverter } from "./assets/ai-markdown";
import { WorkersAiImageConverter } from "./assets/ai-image";
import { AssetService } from "./assets/service";
import { CitedAnswerService } from "./ai/cited-answer-service";
import { ChatTurnReceipts } from "./chat/turn-receipts";
import { ChatRepository } from "./chat/repository";
import { ChatConversationService } from "./chat/conversation-service";
import { D1ChatFeedbackRepository } from "./chat/feedback-repository";
import { ChatFeedbackService } from "./chat/feedback-service";
import { SourceSummaryService } from "./ai/source-summary-service";
import { FaqService } from "./ai/faq-service";
import { TimelineService } from "./ai/timeline-service";
import { BriefService } from "./ai/brief-service";
import { ComparisonService } from "./ai/comparison-service";
import { AuditRepository } from "./audit/repository";
import { AdminSummaryRepository } from "./admin-summary/repository";
import { AnalyticsRepository } from "./analytics/repository";
import { requireCapability } from "./authorization/policy";
import { RolesRepository } from "./authorization/roles-repository";
import { MenusRepository } from "./authorization/menus-repository";
import { AdminOperationReceipts } from "./operations/receipts";
import { APP_CONFIG, canonicalOrigin, configureCanonicalOrigin } from "./config";
import { AppError, createRequestContext, errorResponse, jsonResponse, logRequestFailure, methodNotAllowed, parseJsonRequest, requireSameOrigin, withStrictTransportSecurity, type RequestContext } from "./http";
import { AutomationAuthenticator } from "./identity/automation";
import { createGitHubOAuthClient, type GitHubOAuthDiagnostic } from "./identity/github-oauth";
import { createWeChatOAuthClient } from "./identity/wechat-oauth";
import { resolvePrincipal, type Principal } from "./identity/principal";
import { SessionService } from "./identity/session";
import { PasswordRepository } from "./password/repository";
import { PasswordAuthService } from "./password/service";
import { InvitationsRepository } from "./invitations/repository";
import { InvitationsService } from "./invitations/service";
import { emitStructuredLog } from "./ops/structured-log";
import { KnowledgeService } from "./knowledge/service";
import { createRequestPublishedContent } from "./knowledge/published-content";
import { WorkspaceRepository } from "./knowledge/workspace-repository";
import { LibraryRepository } from "./library/repository";
import { LibraryService } from "./library/service";
import { MembersRepository } from "./members/repository";
import { MembersService } from "./members/service";
import { PrivateNotesRepository } from "./private-notes/repository";
import { PrivateNotesService } from "./private-notes/service";
import { routeAdminApi } from "./routes/admin";
import { routeAccountApi } from "./routes/account";
import { routeAdminReviewApi } from "./routes/admin-review";
import { routeAdminSummaryApi } from "./routes/admin-summary";
import { routeAdminRolesApi } from "./routes/admin-roles";
import { routeAdminMenusApi } from "./routes/admin-menus";
import { routeAdminInvitationsApi } from "./routes/admin-invitations";
import { routeAgentApi } from "./routes/agent";
import { clearOAuthCookies, clearWeChatCookie, routeAuth } from "./routes/auth";
import { routeInvitationsApi } from "./routes/invitations";
import { routeLibraryApi } from "./routes/library";
import { routeMemberApi } from "./routes/member";
import { routeSession } from "./routes/session";
import { routeTelemetry } from "./routes/telemetry";
import { routeNavigationApi } from "./routes/navigation";
import { SpacesRepository } from "./spaces/repository";
import { SpacesService } from "./spaces/service";
import { PublicationRepository } from "./publication/repository";
import { PublicationService } from "./publication/service";
import { SubmissionsRepository } from "./submissions/repository";
import { SubmissionsService } from "./submissions/service";
import { TagsRepository } from "./tags/repository";
import { TagsService } from "./tags/service";
import { SourceReparseRepository } from "./sources/reparse-repository";
import { SourceReparseService } from "./sources/reparse-service";
import { SourcesRepository } from "./sources/repository";
import { SavedViewsRepository } from "./saved-views/repository";
import { SavedViewsService } from "./saved-views/service";
import { TasksRepository } from "./tasks/repository";
import { TasksService } from "./tasks/service";
import { InboxRepository } from "./inbox/repository";
import { InboxService } from "./inbox/service";
import { GoalsRepository } from "./goals/repository";
import { GoalsService } from "./goals/service";
import { ProjectsRepository } from "./projects/repository";
import { ProjectsService } from "./projects/service";
import { CalendarRepository } from "./calendar/repository";
import { CalendarService } from "./calendar/service";
import { GraphProjectionRepository } from "./graph/repository";
import { GraphProjectionService } from "./graph/service";
import { GraphSuggestionService } from "./graph/ai-suggestions";
import { FocusRepository } from "./focus/repository";
import { FocusService } from "./focus/service";
import { WorkbenchReviewRepository } from "./workbench-review/repository";
import { WorkbenchReviewService } from "./workbench-review/service";
import { CaptureRepository } from "./capture/repository";
import { CaptureClassificationService } from "./capture/service";
import { ProjectTimelineRepository } from "./project-timeline/repository";
import { ProjectTimelineService } from "./project-timeline/service";
import { EnvironmentsRepository } from "./environments/repository";
import { EnvironmentsService } from "./environments/service";
import { routeEnvironmentsApi } from "./routes/environments";
import { NotificationsRepository } from "./notifications/repository";
import { NotificationsService } from "./notifications/service";
import { DiscussionTargetAuthorization } from "./discussions/authorization";
import { DiscussionsRepository } from "./discussions/repository";
import { DiscussionsService } from "./discussions/service";
import { routeDiscussionsApi } from "./routes/discussions";
import { routeNotificationsApi } from "./routes/notifications";
import { routeTasksApi } from "./routes/tasks";
import { routeInboxApi } from "./routes/inbox";
import { routeGoalsApi } from "./routes/goals";
import { routeProjectsApi } from "./routes/projects";
import { routeCalendarApi } from "./routes/calendar";
import { routeFocusApi } from "./routes/focus";
import { routeWorkbenchReviewApi } from "./routes/workbench-review";
import { routeCaptureApi } from "./routes/capture";
import { routeProjectTimelineApi } from "./routes/project-timeline";
import { routeGraphApi } from "./routes/graph";
import { routeGraphSuggestionsApi } from "./routes/graph-suggestions";
import { TodayService } from "./today/service";
import { routeTodayApi } from "./routes/today";
import { ResearchRepository } from "./research/repository";
import { ResearchReportService } from "./ai/research-report-service";
import { MindmapService } from "./ai/mindmap-service";
import { StudioArtifactRepository, StudioArtifactService } from "./studio/artifacts";
import { createAiAdapter, type AiBindingLike } from "./ai/client";
import { FlashcardService } from "./ai/flashcard-service";
import { QuizService } from "./ai/quiz-service";
import { createArtifactDraftTool, createCompareSourcesTool, createListSourceConflictsTool, createNoteDraftTool, createReadSourceTool, createSaveResearchDraftTool, createSearchKnowledgeTool } from "./agent/tools";
import { AgentToolRunner } from "./agent/tool-runner";
import { MaintenanceControlService } from "./maintenance/control";
import { ReviewCommentsRepository } from "./review-comments/repository";
import { ReviewCommentsService } from "./review-comments/service";
import { FavoritesRepository } from "./favorites/repository";
import { FavoritesService } from "./favorites/service";
import { RecentVisitsRepository } from "./recent-visits/repository";
import { RecentVisitsService } from "./recent-visits/service";
import { DuplicateCandidatesRepository } from "./duplicates/repository";
import { DuplicateCandidatesService } from "./duplicates/service";
import { ReviewRepository } from "./review/repository";
import { ReviewService } from "./review/service";
import { WORKSPACE_ROUTE_CAPABILITIES } from "../shared/workspace-route-capabilities";
import type { UncertaintyReason, WorkScope } from "./maintenance/lifecycle";


export interface AppDependencies {
  /** Trusted server configuration; absent means connector issuance is disabled. */
  connectorAuthorization?: ConnectorAuthorizationConfig;
  /** Request-local only; supplied by the guarded entry after admission. */
  workScope?: WorkScope;
  ai?: Ai;
  githubFetch?: typeof fetch;
  assetFetch?: typeof fetch;
  sessionDatabase?: D1Database;
  /** Test/preview override; production uses the optional Env.ORIGINALS binding. */
  assetStorage?: R2Bucket | null;
  oauthDiagnostic?: (diagnostic: GitHubOAuthDiagnostic & { requestId: string }) => void;
  analyticsNow?: () => Date;
  reviewNow?: () => Date;
  /** Password auth seams for tests. */
  passwordAuth?: {
    id?: () => string;
    auditId?: () => string;
    now?: () => Date;
    registrationLimit?: number;
    registrationFailureLimit?: number;
    recoveryLimit?: number;
    recoveryTtlMs?: number;
    loginFailureThreshold?: number;
    lockMs?: number;
  };
  onBackgroundFailure?: (reason: UncertaintyReason) => void;
  /** Test-only seam: runs after entry authorization and before the write batch. */
  beforeDecisionWrite?: () => Promise<void>;
}

export function createApp(dependencies: AppDependencies = {}): ExportedHandler<Env> {
  const handler: ExportedHandler<Env> = {
    async fetch(request, env, ctx): Promise<Response> {
      configureCanonicalOrigin((env as Env & { PUBLIC_ORIGIN?: string }).PUBLIC_ORIGIN);
      const context = createRequestContext(request);
      const url = new URL(request.url);
      const connectorAuthorization = dependencies.connectorAuthorization
        ?? await connectorConfigFromEnv((env as Env & { CONNECTOR_AUTHORIZATION?: string }).CONNECTOR_AUTHORIZATION);
      const requestDependencies = connectorAuthorization === dependencies.connectorAuthorization
        ? dependencies
        : { ...dependencies, ...(connectorAuthorization ? { connectorAuthorization } : {}) };

      try {
        if (url.pathname.startsWith("/auth/")) {
          const services = createRequestServices(env, ctx, context, requestDependencies);
          try {
            const response = await routeAuth(request, url, context, services);
            if (!response) throw new AppError("NOT_FOUND", "Not found", 404);
            return response;
          } finally {
            services.legacyRepository.dispose();
            services.publishedContent.dispose();
          }
        }

        if (url.pathname === "/unkernel/alpine.erofs") {
          return await rangedAssetResponse(request, env);
        }

        if (!url.pathname.startsWith("/api/")) {
          const assetRequest = knownWorkspaceRoute(url.pathname)
            ? new Request(new URL("/", url), request)
            : request;
          return withAssetSecurityHeaders(await env.ASSETS.fetch(assetRequest), context.requestId, request);
        }

        const services = createRequestServices(env, ctx, context, requestDependencies);
        try {
          if (url.pathname === "/api/auth/providers") {
            if (request.method !== "GET") return methodNotAllowed("GET", context);
            return jsonResponse({
              github: hasOAuthCredentialPair(env.GITHUB_OAUTH_CLIENT_ID, env.GITHUB_OAUTH_CLIENT_SECRET),
              wechat: services.wechat.isConfigured(),
            }, 200, context.requestId);
          }
          if (url.pathname === "/api/telemetry/pageview") {
            const telemetry = await routeTelemetry(request, url, context, {
              analytics: services.analytics,
              sessions: services.sessions,
              now: services.analyticsNow,
            });
            if (telemetry) return telemetry;
          }
          const connectorConsumption = await routeConnectorConsumption(request, url, context, services);
          if (connectorConsumption) return connectorConsumption;
          const resolved = await resolvePrincipal(request, {
            sessions: services.sessions,
            automation: services.automation,
            permissions: services.roles,
            maxBodyBytes: APP_CONFIG.maxJsonRequestBytes,
          });
          if (resolved.principal.kind === "member" && !isSafeMethod(resolved.request.method)) {
            requireSameOrigin(resolved.request, canonicalOrigin());
          }
          return await dispatchApiRequest(resolved.request, url, context, resolved.principal, services);
        } finally {
          services.legacyRepository.dispose();
          services.publishedContent.dispose();
        }
      } catch (error) {
        // A converted response is not proof that unexpected work completed.
        // Known client/domain denials remain releasable; raw D1 failures have
        // already been observed independently, before any business translation.
        if (!(error instanceof AppError) || error.status >= 500) {
          dependencies.workScope?.markUncertain("APP_UNEXPECTED_ERROR");
        }
        logRequestFailure(request, context, error);
        const response = errorResponse(error, context.requestId);
        return url.pathname === "/auth/github/callback" ? clearOAuthCookies(response)
          : url.pathname === "/auth/wechat/callback" ? clearWeChatCookie(response) : response;
      }
    },
  };
  // HSTS is transport-level and must cover every response the worker emits —
  // the HTML shell and static assets, JSON APIs, OAuth redirects, agent
  // streams and empty bodies — so it is applied once at this boundary rather
  // than in each content-type-specific header builder.
  return {
    fetch: async (request, env, ctx) => withStrictTransportSecurity(await handler.fetch!(request, env, ctx)),
  };
}

function hasOAuthCredentialPair(clientId: unknown, clientSecret: unknown): boolean {
  const valid = (value: unknown, max: number) => typeof value === "string"
    && value.length > 0 && value.length <= max && /^[\x21-\x7e]+$/u.test(value);
  return valid(clientId, 256) && valid(clientSecret, 1024);
}

// Shell paths that are not menu-registry routes. `/login` is the anonymous
// sign-in entry the landing page links to; the client renders the two-method
// sign-in card there for anonymous visitors, so it must receive the same shell
// as any other workspace route. Keep this out of the route-capability registry,
// which drives maturity/inventory/ledger pins.
const publicShellPaths: Record<string, true> = { "/login": true };

const workspaceRoutes = new Set<string>(
  WORKSPACE_ROUTE_CAPABILITIES
    .filter(({ availability }) => availability === "ready")
    .map(({ path }) => path),
);

function knownWorkspaceRoute(pathname: string): boolean {
  return publicShellPaths[pathname] === true
    || workspaceRoutes.has(pathname)
    || /^\/knowledge\/[A-Za-z0-9_-]{1,128}$/u.test(pathname)
    || /^\/messages\/[A-Za-z0-9_-]{1,128}$/u.test(pathname)
    || /^\/projects\/[A-Za-z0-9_-]{1,128}\/timeline$/u.test(pathname)
    || /^\/admin\/submissions\/[A-Za-z0-9_-]{1,128}$/u.test(pathname)
    // The role editor and role detail pages are dispatched by app-routes.ts and gated by
    // role:manage on the client; their direct paths must be served the shell like the
    // sibling admin parameter routes, otherwise a refresh or a deep link is a bare 404.
    || pathname === "/admin/roles/new"
    || /^\/admin\/roles\/[A-Za-z0-9_-]{1,128}$/u.test(pathname)
    // The recycle bin's fixed path is a registry route above; this pattern carries
    // its item-administration page (`/admin/knowledge/:id`), which app-routes.ts
    // resolves to the same page kind family.
    || /^\/admin\/knowledge\/[A-Za-z0-9_-]{1,128}$/u.test(pathname);
}

function createRequestServices(
  env: Env,
  ctx: ExecutionContext,
  context: RequestContext,
  dependencies: AppDependencies,
) {
  const ai = createAiAdapter((dependencies.ai || env.AI) as unknown as AiBindingLike) as unknown as typeof env.AI;
  const audit = new AuditRepository(env.DB);
  const maintenance = new MaintenanceControlService(env.MAINTENANCE?.getByName("production"), env.MAINTENANCE_CONTROL_TOKEN);
  const roles = new RolesRepository(env.DB);
  const menus = new MenusRepository(env.DB);
  const analyticsNow = dependencies.analyticsNow ?? (() => new Date());
  const analytics = new AnalyticsRepository(env.DB, analyticsNow);
  const memberRecords = new MembersRepository(env.DB, audit);
  const members = new MembersService(memberRecords, env, {
    workScope: dependencies.workScope,
    waitUntil: (promise) => ctx.waitUntil(promise),
    onBackgroundFailure: dependencies.onBackgroundFailure,
  });
  const spaceRecords = new SpacesRepository(env.DB, audit);
  const legacyRepository = new WorkspaceRepository(env.KNOWLEDGE, APP_CONFIG.workspaceName, undefined, dependencies.workScope);
  const publishedContent = createRequestPublishedContent(env.KNOWLEDGE, APP_CONFIG.workspaceName, dependencies.workScope);
  const publicationRecords = new PublicationRepository(env.DB, { workScope: dependencies.workScope, beforeDecisionWrite: dependencies.beforeDecisionWrite });
  const tags = new TagsService(new TagsRepository(env.DB));
  const operationReceipts = new AdminOperationReceipts(env.DB);
  const library = new LibraryService(new LibraryRepository(env.DB), publishedContent.reader, audit, dependencies.workScope);
  const studioArtifacts = new StudioArtifactService(
    new StudioArtifactRepository(env.DB, () => new Date()),
    library,
  );
  const sources = new SourcesRepository(env.DB);
  const submissions = new SubmissionsService(new SubmissionsRepository(env.DB, audit));
  const duplicates = new DuplicateCandidatesService(new DuplicateCandidatesRepository(env.DB, audit));
  const review = new ReviewService(new ReviewRepository(env.DB), dependencies.reviewNow);
  const taskRecords = new TasksRepository(env.DB);
  const inboxRecords = new InboxRepository(env.DB);
  const goalRecords = new GoalsRepository(env.DB);
  const projectRecords = new ProjectsRepository(env.DB);
  const calendarRecords = new CalendarRepository(env.DB);
  const calendar = new CalendarService(calendarRecords, { tasks: taskRecords, projects: projectRecords });
  const focus = new FocusService(new FocusRepository(env.DB), { tasks: taskRecords });
  const workbenchReview = new WorkbenchReviewService(new WorkbenchReviewRepository(env.DB), undefined, dependencies.workScope);
  const capture = new CaptureClassificationService(new CaptureRepository(env.DB), new InboxService(inboxRecords));
  const projectTimelineRecords = new ProjectTimelineRepository(env.DB);
  const projectTimeline = new ProjectTimelineService(projectTimelineRecords, projectRecords);
  const discussionRecords = new DiscussionsRepository(env.DB);
  const discussionAuthorization = new DiscussionTargetAuthorization(env.DB);
  const notificationRecords = new NotificationsRepository(env.DB);
  const notifications = new NotificationsService(notificationRecords, {
    dueSource: notificationRecords,
    targetAuthorizer: {
      async canReadTarget(recipientMemberId, targetKind, targetId) {
        if (targetKind === "task") return (await taskRecords.findOwned(recipientMemberId, targetId)) !== null;
        if (targetKind === "knowledge_item") return taskRecords.isKnowledgeVisible(recipientMemberId, targetId);
        if (targetKind === "discussion_thread") {
          return (await discussionAuthorization.findAuthorizedThread(recipientMemberId, targetId)) !== null;
        }
        if (targetKind === "submission") {
          return (await env.DB.prepare(
            `SELECT s.id FROM submissions s JOIN members m ON m.id = ?
             WHERE s.id = ? AND m.status = 'active'
               AND (s.submitter_id = m.id OR m.role = 'admin') LIMIT 1`,
          ).bind(recipientMemberId, targetId).first()) !== null;
        }
        return false;
      },
    },
  });
  const researchReports = new ResearchReportService(new ResearchRepository(env.DB), ai);
  const agentTools = new AgentToolRunner(memberRecords, [
    createSearchKnowledgeTool(library),
    createReadSourceTool(library),
    createCompareSourcesTool(library),
    createListSourceConflictsTool(sources),
    createNoteDraftTool(submissions),
    createArtifactDraftTool(researchReports, submissions),
    createSaveResearchDraftTool(researchReports, submissions),
  ], { audit });
  const assets = new AssetService(
    dependencies.assetStorage === undefined ? env.ORIGINALS : dependencies.assetStorage ?? undefined,
    new AssetsRepository(env.DB),
    {
      workScope: dependencies.workScope,
      maxTotalBytes: APP_CONFIG.maxAssetTotalBytes,
      markdownConverter: new WorkersAiMarkdownConverter(env.AI),
      imageConverter: new WorkersAiImageConverter(env.AI),
      fetch: dependencies.assetFetch,
      onFailure: () => dependencies.onBackgroundFailure?.("BACKGROUND_WORK_FAILED"),
    },
  );
  const waitUntil = (promise: Promise<unknown>) => ctx.waitUntil(promise);
  const sessions = new SessionService(dependencies.sessionDatabase || env.DB, memberRecords, { waitUntil, workScope: dependencies.workScope });
  const invitationRecords = new InvitationsRepository(env.DB);
  const invitations = new InvitationsService(invitationRecords);
  const passwords = new PasswordAuthService(
    new PasswordRepository(env.DB, audit),
    dependencies.passwordAuth,
  );
  return {
    answers: new AnswerService(ai),
    ai,
    agentSessions: env.AGENT_SESSIONS,
    agentTools,
    assets,
    automation: new AutomationAuthenticator(env.DB, env, { waitUntil, workScope: dependencies.workScope, onBackgroundFailure: dependencies.onBackgroundFailure }),
    audit,
    analytics,
    analyticsNow,
    citedAnswers: new CitedAnswerService(ai),
    chatTurnReceipts: new ChatTurnReceipts(env.DB),
    chatConversations: new ChatConversationService(new ChatRepository(env.DB)),
    chatFeedback: new ChatFeedbackService(new ChatRepository(env.DB), new D1ChatFeedbackRepository(env.DB)),
    sourceSummaries: new SourceSummaryService(ai),
    faqs: new FaqService(ai),
    timelines: new TimelineService(ai),
    briefs: new BriefService(ai),
    comparisons: new ComparisonService(ai),
    researchReports,
    mindmaps: new MindmapService(ai),
    flashcards: new FlashcardService(ai),
    quizzes: new QuizService(ai),
    studioArtifacts,
    knowledge: new KnowledgeService(legacyRepository),
    library,
    graph: new GraphProjectionService(new GraphProjectionRepository(env.DB, {}, dependencies.workScope), { workScope: dependencies.workScope }),
    graphSuggestions: new GraphSuggestionService(ai),
    privateNotes: new PrivateNotesService(new PrivateNotesRepository(env.DB)),
    legacyRepository,
    memberRecords,
    members,
    invitations,
    passwords,
    publication: new PublicationService(publicationRecords, publishedContent.committer, publishedContent.remover),
    publishedContent,
    oauth: createGitHubOAuthClient({
      clientId: env.GITHUB_OAUTH_CLIENT_ID || "",
      clientSecret: env.GITHUB_OAUTH_CLIENT_SECRET || "",
    }, {
      fetch: dependencies.githubFetch || globalThis.fetch,
      now: () => Date.now(),
      randomBytes: (length) => crypto.getRandomValues(new Uint8Array(length)),
      onUpstreamFailure: (diagnostic) => {
        const correlated = { requestId: context.requestId, ...diagnostic };
        if (dependencies.oauthDiagnostic) dependencies.oauthDiagnostic(correlated);
        else emitStructuredLog("warn", correlated);
      },
    }),
    wechat: createWeChatOAuthClient({
      appId: env.WECHAT_APP_ID || "",
      appSecret: env.WECHAT_APP_SECRET || "",
    }),
    sessions,
    connectorAuthorizations: new ConnectorAuthorizationsService(new ConnectorAuthorityRepository(env.DB), sessions, dependencies.connectorAuthorization),
    spaces: new SpacesService(spaceRecords, spaceRecords),
    submissions,
    duplicates,
    tags,
    sourceReparse: new SourceReparseService(new SourceReparseRepository(env.DB)),
    savedViews: new SavedViewsService(new SavedViewsRepository(env.DB)),
    notifications,
    discussions: new DiscussionsService(discussionRecords, discussionAuthorization, { notifications, audit }),
    tasks: new TasksService(taskRecords, { audit, notifications }),
    inbox: new InboxService(inboxRecords, {
      promoteTask: (memberId, item, updatedAt) => new InboxTaskPromotion(env.DB).promote(memberId, item, updatedAt),
    }),
    goals: new GoalsService(goalRecords),
    goalTasks: new GoalTasksService(new GoalTasksRepository(env.DB), new GoalsService(goalRecords)),
    projects: new ProjectsService(projectRecords, { goals: goalRecords, tasks: taskRecords }),
    calendar,
    focus,
    workbenchReview,
    workScope: dependencies.workScope,
    capture,
    projectTimeline,
    today: new TodayService({
      tasks: new TasksService(taskRecords, { audit, notifications }),
      inbox: new InboxService(inboxRecords),
      projects: new ProjectsService(projectRecords, { goals: goalRecords, tasks: taskRecords }),
      calendar: new CalendarService(calendarRecords, { tasks: taskRecords, projects: projectRecords }),
    }, undefined, dependencies.workScope),
    adminSummary: new AdminSummaryRepository(env.DB, audit, analyticsNow),
    environments: new EnvironmentsService(new EnvironmentsRepository(env.DB)),
    reviewComments: new ReviewCommentsService(new ReviewCommentsRepository(env.DB)),
    favorites: new FavoritesService(new FavoritesRepository(env.DB)),
    recentVisits: new RecentVisitsService(new RecentVisitsRepository(env.DB)),
    review,
    roles,
    menus,
    maintenance,
    operationReceipts,
  };
}

function isSafeMethod(method: string): boolean {
  return method === "GET" || method === "HEAD" || method === "OPTIONS";
}

async function dispatchApiRequest(
  request: Request,
  url: URL,
  context: RequestContext,
  principal: Principal,
  services: ReturnType<typeof createRequestServices>,
): Promise<Response> {
  if (url.pathname === "/api/health") {
    if (principal.kind !== "automation") throw new AppError("FORBIDDEN", "Automation access required", 403);
    if (request.method !== "GET") return methodNotAllowed("GET", context);
    return jsonResponse({ ok: true }, 200, context.requestId);
  }

  const session = routeSession(request, url, context, principal);
  if (session) return session;
  const account = await routeAccountApi(request, url, context, principal, { passwords: services.passwords, sessions: services.sessions });
  if (account) return account;
  const navigation = await routeNavigationApi(request, url, context, principal, { menus: services.menus });
  if (navigation) return navigation;
  const invitations = await routeInvitationsApi(request, url, context, principal, { invitations: services.invitations });
  if (invitations) return invitations;
  const adminInvitations = await routeAdminInvitationsApi(request, url, context, principal, { invitations: services.invitations });
  if (adminInvitations) return adminInvitations;
  const agent = await routeAgentApi(request, url, context, principal, {
    sessions: services.agentSessions,
    ai: services.ai,
    tools: services.agentTools,
    library: services.library,
    citedAnswers: services.citedAnswers,
    workScope: services.workScope,
  });
  if (agent) return agent;
  const member = await routeMemberApi(request, url, context, principal, services);
  if (member) return member;
  const tasks = await routeTasksApi(request, url, context, principal, { tasks: services.tasks });
  if (tasks) return tasks;
  const graph = await routeGraphApi(request, url, context, principal, { graph: services.graph });
  if (graph) return graph;
  const graphSuggestions = await routeGraphSuggestionsApi(request, url, context, principal, {
    graph: services.graph,
    suggestions: services.graphSuggestions,
  });
  if (graphSuggestions) return graphSuggestions;
  const inbox = await routeInboxApi(request, url, context, principal, { inbox: services.inbox });
  if (inbox) return inbox;
  const goalTasks = await routeGoalTasksApi(request, url, context, principal, { goalTasks: services.goalTasks });
  if (goalTasks) return goalTasks;
  const goals = await routeGoalsApi(request, url, context, principal, { goals: services.goals });
  if (goals) return goals;
  const projectTimeline = await routeProjectTimelineApi(request, url, context, principal, { projectTimeline: services.projectTimeline });
  if (projectTimeline) return projectTimeline;
  const projects = await routeProjectsApi(request, url, context, principal, { projects: services.projects });
  if (projects) return projects;
  const calendar = await routeCalendarApi(request, url, context, principal, { calendar: services.calendar });
  if (calendar) return calendar;
  const focus = await routeFocusApi(request, url, context, principal, { focus: services.focus });
  if (focus) return focus;
  const workbenchReview = await routeWorkbenchReviewApi(request, url, context, principal, { review: services.workbenchReview });
  if (workbenchReview) return workbenchReview;
  const capture = await routeCaptureApi(request, url, context, principal, { capture: services.capture });
  if (capture) return capture;
  const today = await routeTodayApi(request, url, context, principal, { today: services.today });
  if (today) return today;
  const connectorAuthorizations = await routeConnectorAuthorizationsApi(request, url, context, principal, services);
  if (connectorAuthorizations) return connectorAuthorizations;
  const environments = await routeEnvironmentsApi(request, url, context, principal, { environments: services.environments });
  if (environments) return environments;
  const notifications = await routeNotificationsApi(request, url, context, principal, { notifications: services.notifications });
  if (notifications) return notifications;
  const discussions = await routeDiscussionsApi(request, url, context, principal, { discussions: services.discussions });
  if (discussions) return discussions;
  const admin = await routeAdminApi(request, url, context, principal, services);
  if (admin) return admin;
  const adminRoles = await routeAdminRolesApi(request, url, context, principal, { roles: services.roles });
  if (adminRoles) return adminRoles;
  const adminMenus = await routeAdminMenusApi(request, url, context, principal, { menus: services.menus });
  if (adminMenus) return adminMenus;
  const library = await routeLibraryApi(request, url, context, principal, services);
  if (library) return library;
  const adminReview = await routeAdminReviewApi(request, url, context, principal, services);
  if (adminReview) return adminReview;
  const adminSummary = await routeAdminSummaryApi(request, url, context, principal, services);
  if (adminSummary) return adminSummary;

  if (url.pathname === "/api/notes") {
    if (request.method === "GET") {
      requireCapability(principal, "legacy:read");
      return jsonResponse({ notes: await services.knowledge.listNotes() }, 200, context.requestId);
    }
    if (request.method === "POST") {
      requireCapability(principal, "legacy:write");
      const result = await services.legacyRepository.commitNote(
        await parseJsonRequest(request, APP_CONFIG.maxJsonRequestBytes),
      );
      return jsonResponse({ note: result.note }, result.created ? 201 : 200, context.requestId);
    }
    return methodNotAllowed("GET, POST", context);
  }

  if (url.pathname === "/api/search") {
    if (request.method !== "GET") return methodNotAllowed("GET", context);
    requireCapability(principal, "legacy:read");
    return jsonResponse({ hits: await services.knowledge.search(url.searchParams.get("q") || "") }, 200, context.requestId);
  }

  if (url.pathname === "/api/chat") {
    if (request.method !== "POST") return methodNotAllowed("POST", context);
    requireCapability(principal, "legacy:read");
    const body = await parseJsonRequest(request, APP_CONFIG.maxJsonRequestBytes);
    const question = getQuestion(body);
    const sources = await services.knowledge.search(question, 6);
    return jsonResponse(await services.answers.answer(question, sources), 200, context.requestId);
  }

  throw new AppError("NOT_FOUND", "Not found", 404);
}

function getQuestion(value: unknown): string {
  if (!value || typeof value !== "object" || Array.isArray(value)) return "";
  const question = (value as Record<string, unknown>).question;
  return typeof question === "string" ? question : "";
}

/** Vite content-hashes every emitted asset, so its name changes whenever its bytes do. */
const IMMUTABLE_ASSET = /^\/assets\/[^/]+-[A-Za-z0-9_-]{8,}\.[A-Za-z0-9.]+$/u;

function withAssetSecurityHeaders(response: Response, requestId: string, request: Request): Response {
  const headers = new Headers(response.headers);
  // The HTML shell contains the hashed React entrypoint. Never let an edge
  // cache keep an older shell after a deployment, otherwise browser actions
  // (such as the POST-only logout control) can be wired to a stale bundle.
  if (headers.get("content-type")?.toLowerCase().startsWith("text/html") === true) {
    headers.set("cache-control", "no-store");
  } else if (IMMUTABLE_ASSET.test(new URL(request.url).pathname)) {
    // A hashed asset can never change under its own name, so a repeat visit — and a
    // manual 3D retry after a slow first load — must not download it again.
    headers.set("cache-control", "public, max-age=31536000, immutable");
  }
  // Cloudflare Web Analytics may inject its beacon into HTML responses. Keep
  // the script and reporting endpoints explicitly allowlisted instead of
  // relying on default-src (which would block the beacon at the browser).
  headers.set(
    "content-security-policy",
    "default-src 'self'; script-src 'self' https://static.cloudflareinsights.com 'wasm-unsafe-eval'; connect-src 'self' ws://127.0.0.1:*; base-uri 'none'; object-src 'none'; frame-ancestors 'none'",
  );
  headers.set("referrer-policy", "no-referrer");
  headers.set("x-content-type-options", "nosniff");
  headers.set("x-frame-options", "DENY");
  headers.set("x-request-id", requestId);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

/** Workers Assets does not honor Range for this 3.9 MiB EROFS. unkernel reads
 * its distro image with byte ranges, so serve the pinned asset with bounded
 * 206 responses from the same origin instead of relying on a third-party host. */
async function rangedAssetResponse(request: Request, env: Env): Promise<Response> {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response(null, { status: 405, headers: { allow: "GET, HEAD", "cache-control": "no-store" } });
  }
  const asset = await env.ASSETS.fetch(new Request(new URL("/unkernel/alpine.erofs", request.url), { method: "GET" }));
  if (!asset.ok) return asset;
  const bytes = new Uint8Array(await asset.arrayBuffer());
  const headers = new Headers({
    "accept-ranges": "bytes",
    "cache-control": "public, max-age=31536000, immutable",
    "content-type": "application/octet-stream",
    "x-content-type-options": "nosniff",
  });
  const range = request.headers.get("range");
  if (!range) return new Response(request.method === "HEAD" ? null : bytes, { status: 200, headers });
  const match = /^bytes=(\d*)-(\d*)$/u.exec(range.trim());
  if (!match || (match[1] === "" && match[2] === "")) {
    headers.set("content-range", `bytes */${bytes.length}`);
    return new Response(null, { status: 416, headers });
  }
  const start = match[1] === "" ? Math.max(0, bytes.length - Number(match[2])) : Number(match[1]);
  const end = match[1] !== "" && match[2] !== "" ? Number(match[2]) : match[1] === "" ? bytes.length - 1 : bytes.length - 1;
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || end < start || start >= bytes.length) {
    headers.set("content-range", `bytes */${bytes.length}`);
    return new Response(null, { status: 416, headers });
  }
  const boundedEnd = Math.min(end, bytes.length - 1);
  headers.set("content-length", String(boundedEnd - start + 1));
  headers.set("content-range", `bytes ${start}-${boundedEnd}/${bytes.length}`);
  return new Response(request.method === "HEAD" ? null : bytes.slice(start, boundedEnd + 1), { status: 206, headers });
}
