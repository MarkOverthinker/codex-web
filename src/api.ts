import type { TaskListCategorySettings } from "./task-categories.js";
import type { GitReview, ReviewScope } from "./git-review.js";
import type { MessageSourceReference } from "./message-source.js";
import type { VoiceOptions } from "./voice-options.js";
import type { Automation, AutomationInput, AutomationRun } from "./automation-types.js";
import { billingQuery, type BillingRange } from "./billing-range.js";

export type { MessageSourceReference } from "./message-source.js";

export const BASE_PATH = "/codex-web";

export type VoiceModelOption = { id: string; label: string; local: boolean };
export type Session = { authenticated: boolean; username?: string; displayName?: string; csrfToken?: string; chatFontSize?: number; chatColumnWidth?: number; voiceEnabled?: boolean; voiceModels?: VoiceModelOption[]; canChangeUsername?: boolean; providerManagementEnabled?: boolean };
export type Conversation = {
  id: string; title: string; title_source: "default" | "ai" | "manual" | "legacy"; status: "idle" | "running"; has_unread_result: number; has_pending_work: number; rollout_bytes: number | null; archived_at: string | null; created_at: string; updated_at: string;
  contextUsage?: { usedTokens: number; contextWindow: number | null; updatedAt: string | null } | null;
  working_dir: string | null;
  codex_thread_id?: string | null;
  fork_source_thread_id?: string | null;
  fork_last_turn_id?: string | null;
  fork_source_message_id?: string | null;
};
export type SideChatSummary = {
  conversation: Conversation;
  parentConversationId: string;
  parentConversationTitle: string;
  createdAt: string;
  lastOpenedAt: string;
};
export type WorkingDirFavorite = { path: string; label: string; added_at: string };
export type WorkingDirSettings = { enabled: boolean; favorites: WorkingDirFavorite[]; defaultWorkingDir: string | null };
export type HostPathEntryType = "dir" | "file" | "link" | "other";
export type HostPathEntry = {
  name: string;
  path: string;
  type: HostPathEntryType;
  size: number | null;
  mtime: string | null;
};
export type HostDirectoryListing = {
  path: string;
  parent: string | null;
  entries: HostPathEntry[];
  truncated: boolean;
};
export type FileTreeRoot = {
  id: "working-dir" | "workspace" | "library";
  label: string;
  path: string;
  available: boolean;
};
export type FileTreeEntry = {
  name: string;
  path: string;
  display_path: string;
  type: HostPathEntryType;
  mime_type: string;
  size: number | null;
  mtime: string | null;
  previewable: boolean;
};
export type FileTreeListing = {
  rootId: FileTreeRoot["id"];
  path: string;
  parentPath: string | null;
  entries: FileTreeEntry[];
  truncated: boolean;
};
export type FileTreePreview = {
  mimeType: string;
  content: string;
};
export type ReloadStatus = {
  available: boolean;
  state?: string;
  busy?: boolean;
  lastResult?: {
    command?: string;
    ok?: boolean;
    finishedAt?: string;
    idle?: boolean;
    running?: number;
    error?: string;
  };
};
export type WorkFile = {
  id: string; original_name: string; relative_path: string; host_path?: string; mime_type: string; size: number; kind: "upload" | "output";
};
export type Message = {
  id: string; role: "user" | "assistant" | "system"; content: string; quote_excerpt: string | null; source_reference: MessageSourceReference | null; created_at: string; files: WorkFile[]; can_edit?: boolean; can_fork?: boolean;
};
export type PendingPrompt = {
  id: string;
  conversation_id: string;
  content: string;
  quote_excerpt: string | null;
  source_reference: MessageSourceReference | null;
  agent_model: string;
  reasoning_effort: string;
  sandbox_mode?: SandboxMode;
  position: number;
  status: "queued" | "editing";
  files: WorkFile[];
  created_at: string;
  updated_at: string;
};
export type ComposerDraft = {
  conversation_id: string;
  content: string;
  quote_excerpt: string | null;
  source_reference: MessageSourceReference | null;
  files: WorkFile[];
  created_at: string;
  updated_at: string;
};
export type Job = { id: string; status: string; conversation_id: string; queuePosition?: number; startedAt?: string | null };
// The online Codex catalog is authoritative. Keep this open so a newer CLI can
// expose a new reasoning level without requiring a front-end release first.
export type ReasoningEffort = string;
export type SandboxMode = "workspace-write" | "danger-full-access";
export type SandboxModeOption = {
  id: SandboxMode;
  label: string;
  description: string;
};
export type AgentModelOption = {
  id: string;
  label: string;
  description: string;
  reasoningEfforts: ReasoningEffort[];
  provider?: string;
  providerName?: string;
  upstreamModel?: string;
  displayName?: string;
};
export type AgentProviderOption = { id: string; name: string };
export type AgentOptions = {
  providers: AgentProviderOption[];
  models: AgentModelOption[];
  reasoningEfforts: Array<{ id: ReasoningEffort; label: string }>;
  sandboxModes: SandboxModeOption[];
  defaults: { model: string; reasoningEffort: ReasoningEffort; provider?: string | null; sandbox: SandboxMode };
  selection: AgentSelection;
  codexConfigured?: boolean;
  codexConfigHint?: string;
};
export type AgentSelection = { model: string; reasoningEffort: ReasoningEffort; provider?: string | null; sandbox?: SandboxMode };
export type Provider = {
  id: string;
  name: string;
  baseUrl: string;
  modelsFile: string | null;
  autoReviewModelOverride: string | null;
  wireApi: "responses" | "chat" | "anthropic";
  requiresOpenaiAuth: boolean;
  enabled: boolean;
  hasApiKey: boolean;
  apiKeyHint: string;
  extraConfig: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
};
export type ProviderModel = {
  id: string;
  providerId: string;
  modelId: string;
  slug: string;
  displayName: string;
  description: string;
  reasoningEfforts: string[];
  modelContextWindow: number;
  autoCompactTokenLimit: number;
  inputModalities: string[];
  priority: number;
  visible: boolean;
  createdAt: string;
  updatedAt: string;
};
export type ProviderState = { providers: Provider[]; models: ProviderModel[] };
export type BillingPricingRule = {
  user_id: string;
  provider_id: string;
  model_id: string;
  input_per_million: number;
  cached_input_per_million: number;
  cache_write_per_million: number;
  output_per_million: number;
  currency: string;
  source: "manual" | "remote";
  pricing_url: string | null;
  peak_enabled: number;
  peak_input_per_million: number | null;
  peak_cached_input_per_million: number | null;
  peak_cache_write_per_million: number | null;
  peak_output_per_million: number | null;
  peak_start_minute: number | null;
  peak_end_minute: number | null;
  peak_weekdays: string;
  timezone: string;
  updated_at: string;
};
export type BillingModel = { providerId: string; providerName: string; modelId: string; displayName: string; enabled: boolean };
export type BillingState = {
  rangeDays: number;
  from: string;
  to: string;
  summary: { calls: number; inputTokens: number; cachedInputTokens: number; cacheWriteInputTokens: number; outputTokens: number; reasoningOutputTokens: number; cacheHitRate: number; estimatedCost: number; currency: string; unpricedCalls: number };
  byProvider: Array<{ providerId: string; providerName: string; calls: number; inputTokens: number; cachedInputTokens: number; outputTokens: number; cacheHitRate: number; estimatedCost: number | null; currency: string }>;
  byModel: Array<{ providerId: string; providerName: string; modelId: string; calls: number; inputTokens: number; cachedInputTokens: number; outputTokens: number; cacheHitRate: number; estimatedCost: number | null; currency: string }>;
  byClient: Array<{ sourceKind: "web" | "rollout"; originator: string; clientName: string; calls: number; inputTokens: number; outputTokens: number; estimatedCost: number | null; currency: string }>;
  rules: BillingPricingRule[];
  models: BillingModel[];
};

export type PresetPrompt = {
  id: string;
  name: string;
  content: string;
  position: number;
  defaultEnabled: boolean;
  createdAt: string;
  updatedAt: string;
};
export type ReasoningStep = {
  id?: string;
  title?: string;
  detail?: string;
  summary?: string;
};
export type JobEvent = {
  seq?: number;
  type?: string;
  created_at?: string;
  kind?: "status" | "reasoning" | "update" | "command" | "file" | "search" | "tool" | "todo" | "subagent" | "error" | string;
  label?: string;
  detail?: string;
  files?: string[];
  items?: Array<{ text: string; completed: boolean }>;
  status?: string;
  queuePosition?: number;
  jobsAhead?: number;
  message?: string;
  steps?: ReasoningStep[];
  reviewId?: string;
  reviewStatus?: string;
  riskLevel?: string;
  userAuthorization?: string;
  subagentTool?: string;
  usedTokens?: number;
  contextWindow?: number | null;
  subagentStatus?: string;
  subagentActivity?: string;
  agentThreadIds?: string[];
  agentStates?: Record<string, string>;
  agentPrompt?: string;
  agentPath?: string;
  agentThreadId?: string;
};
export type ConversationDetail = {
  conversation: Conversation;
  agentSelection: AgentSelection;
  messages: Message[];
  outputFiles: WorkFile[];
  messagePage: MessagePage;
  pendingPrompts: PendingPrompt[];
  editingPrompt: PendingPrompt | null;
  composerDraft: ComposerDraft | null;
  enabledPresetPromptIds: string[];
  activeJob: Job | null;
  contextUsage: { usedTokens: number; contextWindow: number | null; updatedAt: string | null } | null;
  latestJob: Job | null;
  jobEvents: JobEvent[];
  rolloutBytes: number | null;
};
export type MessagePage = { hasMore: boolean; nextCursor: string | null };
export type ConversationMessagesPage = { messages: Message[]; messagePage: MessagePage };
export type CodeSnippetWindow = {
  outputFileId?: string;
  markdownDigest?: string;
  path: string;
  originalName: string;
  totalLines: number;
  start: number;
  end: number;
  line: number;
  lines: string[];
  content?: string;
};
export type ImportableSession = {
  threadId: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  fileSize: number;
  cwd: string | null;
  originator: string | null;
  model: string | null;
};
export type PendingMutationResponse = {
  job?: Job;
  pendingPrompt?: PendingPrompt | null;
  editingPrompt?: PendingPrompt | null;
  activeJob?: Job | null;
  queued?: boolean;
  needsInstruction?: boolean;
  guidance?: string;
};

export class ApiError extends Error {
  readonly code?: string;
  constructor(message: string, code?: string) {
    super(message);
    this.name = "ApiError";
    this.code = code;
  }
}

let csrfToken = "";
export function setCsrf(value?: string) { csrfToken = value ?? ""; }

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !(init.body instanceof FormData)) headers.set("Content-Type", "application/json");
  if (init.method && !["GET", "HEAD"].includes(init.method.toUpperCase()) && csrfToken) headers.set("X-CSRF-Token", csrfToken);
  const response = await fetch(`${BASE_PATH}/api${path}`, { ...init, headers, credentials: "same-origin" });
  if (response.status === 204) return undefined as T;
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError(body.error || `请求失败 (${response.status})`, body.code);
  return body as T;
}

export const api = {
  automations: () => request<{ automations: Automation[] }>("/automations"),
  saveAutomation: (input: AutomationInput, id?: string) => request<{ automation: Automation }>(id ? `/automations/${id}` : "/automations", { method: id ? "PUT" : "POST", body: JSON.stringify(input) }),
  enableAutomation: (id: string, enabled: boolean) => request<{ automation: Automation }>(`/automations/${id}`, { method: "PATCH", body: JSON.stringify({ enabled }) }),
  deleteAutomation: (id: string) => request<void>(`/automations/${id}`, { method: "DELETE" }),
  runAutomation: (id: string) => request<{ runId: string }>(`/automations/${id}/run`, { method: "POST" }),
  automationRuns: (automationId?: string, offset = 0) => request<{ runs: AutomationRun[] }>(`/automation-runs?${new URLSearchParams({ ...(automationId ? { automationId } : {}), offset: String(offset) })}`),
  terminalOpen: (id: string, size: { cols: number; rows: number }, signal?: AbortSignal) => request<{ terminalId: string }>(`/conversations/${id}/terminal`, { method: "POST", body: JSON.stringify(size), signal }),
  terminalRead: (id: string, terminalId: string, after: number, signal?: AbortSignal) => request<import("./terminal-protocol.js").TerminalSnapshot>(`/conversations/${id}/terminal/${terminalId}?after=${after}&waitMs=10000`, { signal }),
  terminalUpdate: (id: string, terminalId: string, command: { action: "write"; data: string } | { action: "resize"; cols: number; rows: number }, signal?: AbortSignal) => request<{ ok: true }>(`/conversations/${id}/terminal/${terminalId}`, { method: "POST", body: JSON.stringify(command), signal }),
  terminalClose: (id: string, terminalId: string) => request<{ ok: true }>(`/conversations/${id}/terminal/${terminalId}`, { method: "DELETE" }),
  review: (id: string, scope: ReviewScope, base?: string, file?: string, signal?: AbortSignal) => {
    const query = new URLSearchParams({ scope });
    if (base) query.set("base", base);
    if (file !== undefined) query.set("file", file);
    return request<GitReview>(`/conversations/${id}/review?${query}`, { signal });
  },
  session: () => request<Session>("/auth/session"),
  login: (username: string, password: string) => request<Session>("/auth/login", { method: "POST", body: JSON.stringify({ username, password }) }),
  logout: () => request<{ ok: true }>("/auth/logout", { method: "POST" }),
  updateAccount: (payload: { currentPassword: string; newUsername?: string; newPassword?: string }) =>
    request<Session>("/auth/account", { method: "PUT", body: JSON.stringify(payload) }),
  conversations: () => request<{ conversations: Conversation[] }>("/conversations"),
  archivedConversations: (query = "") => request<{ conversations: Conversation[] }>(`/conversations/archived${query ? `?query=${encodeURIComponent(query)}` : ""}`),
  importableSessions: () => request<{ sessions: ImportableSession[] }>("/conversations/importable-sessions"),
  importSessions: (threadIds: string[]) => request<{ conversations: Conversation[]; skipped: string[] }>(
    "/conversations/import-sessions",
    { method: "POST", body: JSON.stringify({ threadIds }) },
  ),
  agentOptions: () => request<AgentOptions>("/agent-options"),
  updateAgentSelection: (selection: AgentSelection, conversationId?: string) => request<{ selection: AgentSelection }>(
    conversationId ? `/conversations/${conversationId}/agent-selection` : "/agent-selection",
    { method: "PUT", body: JSON.stringify(selection) },
  ),
  providers: () => request<ProviderState>("/providers"),
  billing: (range: BillingRange = 30) => request<BillingState>(`/billing?${billingQuery(range)}`),
  syncBillingUsage: (range: BillingRange = 30) => request<{ result: { filesScanned: number; inserted: number; updated: number; unchanged: number }; billing: BillingState }>(`/billing/sync-usage?${billingQuery(range)}`, { method: "POST", body: JSON.stringify({}) }),
  updateBillingRule: (providerId: string, modelId: string, payload: { inputPerMillion: number; cacheReadPerMillion: number; cacheWritePerMillion: number; outputPerMillion: number; currency?: string; peakEnabled?: boolean; peakInputPerMillion?: number; peakCacheReadPerMillion?: number; peakCacheWritePerMillion?: number; peakOutputPerMillion?: number; peakStart?: string; peakEnd?: string; peakWeekdays?: number[]; timezone?: string }, range: BillingRange = 30) =>
    request<BillingState>(`/billing/pricing-rules/${encodeURIComponent(providerId)}/${encodeURIComponent(modelId)}?${billingQuery(range)}`, { method: "PUT", body: JSON.stringify(payload) }),
  recalculateBilling: (range: BillingRange = 30) => request<BillingState>(`/billing/recalculate?${billingQuery(range)}`, { method: "POST", body: JSON.stringify({}) }),
  syncBillingPricing: (providerId?: string, pricingUrl?: string, range: BillingRange = 30) => providerId
    ? request<{ imported: number; url: string; billing: BillingState }>(`/billing/providers/${encodeURIComponent(providerId)}/sync-pricing?${billingQuery(range)}`, { method: "POST", body: JSON.stringify({ pricingUrl }) })
    : request<{ imported: number; results: Array<{ providerId: string; imported: number; error?: string }>; billing: BillingState }>(`/billing/sync-pricing?${billingQuery(range)}`, { method: "POST", body: JSON.stringify({}) }),
  createProvider: (payload: { name: string; baseUrl: string; apiKey?: string; modelsFile?: string; autoReviewModelOverride?: string | null; wireApi?: Provider["wireApi"]; requiresOpenaiAuth?: boolean; enabled?: boolean }) =>
    request<{ provider: Provider }>("/providers", { method: "POST", body: JSON.stringify(payload) }),
  updateProvider: (id: string, payload: Partial<Omit<Provider, "id" | "createdAt" | "updatedAt" | "hasApiKey" | "apiKeyHint" | "extraConfig">> & { apiKey?: string | null }) =>
    request<{ provider: Provider }>(`/providers/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  deleteProvider: (id: string) => request<void>(`/providers/${id}`, { method: "DELETE" }),
  importProviderConfig: () => request<ProviderState>("/providers/import-config", { method: "POST" }),
  importProviderModels: (providerId: string) => request<{ models: ProviderModel[] }>(
    `/providers/${providerId}/import-models`, { method: "POST" },
  ),
  createProviderModel: (providerId: string, payload: { modelId: string; displayName?: string; description?: string; reasoningEfforts?: string[]; inputModalities?: string[]; modelContextWindow?: number | null; autoCompactTokenLimit?: number | null; priority?: number; visible?: boolean }) =>
    request<{ models: ProviderModel[] }>(`/providers/${providerId}/models`, { method: "POST", body: JSON.stringify(payload) }),
  updateProviderModel: (providerId: string, modelId: string, payload: Partial<Omit<ProviderModel, "id" | "providerId" | "slug" | "createdAt" | "updatedAt" | "modelContextWindow" | "autoCompactTokenLimit">> & { modelContextWindow?: number | null; autoCompactTokenLimit?: number | null }) =>
    request<{ models: ProviderModel[] }>(`/providers/${providerId}/models/${modelId}`, { method: "PUT", body: JSON.stringify(payload) }),
  deleteProviderModel: (providerId: string, modelId: string) => request<void>(
    `/providers/${providerId}/models/${modelId}`, { method: "DELETE" },
  ),
  presetPrompts: () => request<{ presetPrompts: PresetPrompt[] }>("/preset-prompts"),
  createPresetPrompt: (name: string, content: string, defaultEnabled = false) =>
    request<{ presetPrompt: PresetPrompt }>("/preset-prompts", { method: "POST", body: JSON.stringify({ name, content, defaultEnabled }) }),
  updatePresetPrompt: (id: string, payload: { name?: string; content?: string; position?: number; defaultEnabled?: boolean }) =>
    request<{ presetPrompt: PresetPrompt }>(`/preset-prompts/${id}`, { method: "PUT", body: JSON.stringify(payload) }),
  deletePresetPrompt: (id: string) => request<void>(`/preset-prompts/${id}`, { method: "DELETE" }),
  setConversationPresetPrompts: (conversationId: string, presetPromptIds: string[]) =>
    request<{ enabledPresetPromptIds: string[] }>(
      `/conversations/${conversationId}/preset-prompts`,
      { method: "PUT", body: JSON.stringify({ presetPromptIds }) },
    ),
  updateChatFontSize: (chatFontSize: number) => request<{ chatFontSize: number }>("/user-settings/chat-font-size", {
    method: "PUT", body: JSON.stringify({ chatFontSize }),
  }),
  updateChatColumnWidth: (chatColumnWidth: number) => request<{ chatColumnWidth: number }>("/user-settings/chat-column-width", {
    method: "PUT", body: JSON.stringify({ chatColumnWidth }),
  }),
  updateProviderManagement: (enabled: boolean) => request<{ providerManagementEnabled: boolean }>("/user-settings/provider-management", {
    method: "PUT", body: JSON.stringify({ enabled }),
  }),
  workingDirs: () => request<{ settings: WorkingDirSettings }>("/working-dirs"),
  fileTree: (conversationId: string, rootId?: FileTreeRoot["id"], directoryPath?: string) => request<{ roots: FileTreeRoot[]; listing?: FileTreeListing }>(
    `/conversations/${conversationId}/file-tree${rootId ? `?root=${encodeURIComponent(rootId)}&path=${encodeURIComponent(directoryPath ?? "")}` : ""}`,
  ),
  fileTreePreview: (conversationId: string, rootId: FileTreeRoot["id"], filePath: string, signal?: AbortSignal) => request<FileTreePreview>(
    `/conversations/${conversationId}/file-tree/preview?root=${encodeURIComponent(rootId)}&path=${encodeURIComponent(filePath)}`,
    { signal },
  ),
  fileTreeFileUrl: (conversationId: string, rootId: FileTreeRoot["id"], filePath: string, download = false) =>
    `${BASE_PATH}/api/conversations/${conversationId}/file-tree/file?root=${encodeURIComponent(rootId)}&path=${encodeURIComponent(filePath)}${download ? "&download=1" : ""}`,
  browsePath: (path?: string, mode: "dir" | "files" = "files", signal?: AbortSignal) => {
    const query = new URLSearchParams({ mode });
    if (path) query.set("path", path);
    return request<{ listing: HostDirectoryListing }>(`/path-browser?${query}`, { signal });
  },
  reloadStatus: () => request<ReloadStatus>("/reload-status"),
  updateFavoriteWorkingDir: (payload: { action: "add" | "remove" | "rename" | "move"; path?: string; label?: string; direction?: "up" | "down" }) =>
    request<{ settings: WorkingDirSettings }>("/working-dirs/favorites", { method: "PUT", body: JSON.stringify(payload) }),
  setDefaultWorkingDir: (path: string | null) =>
    request<{ settings: WorkingDirSettings }>("/working-dirs/default", { method: "PUT", body: JSON.stringify({ path }) }),
  taskCategories: () => request<{ settings: TaskListCategorySettings }>("/task-categories"),
  createTaskCategory: (name: string) =>
    request<{ settings: TaskListCategorySettings }>("/task-categories/custom", { method: "POST", body: JSON.stringify({ name }) }),
  renameTaskCategory: (id: string, name: string) =>
    request<{ settings: TaskListCategorySettings }>(`/task-categories/custom/${id}`, { method: "PATCH", body: JSON.stringify({ name }) }),
  deleteTaskCategory: (id: string) =>
    request<{ settings: TaskListCategorySettings }>(`/task-categories/custom/${id}`, { method: "DELETE" }),
  assignTaskCategoryDir: (dir: string, categoryId: string | null) =>
    request<{ settings: TaskListCategorySettings }>("/task-categories/dirs", { method: "PUT", body: JSON.stringify({ dir, categoryId }) }),
  updateTaskCategoryPins: (keys: string[]) =>
    request<{ settings: TaskListCategorySettings }>("/task-categories/pins", { method: "PUT", body: JSON.stringify({ keys }) }),
  updateTaskCategoryHidden: (keys: string[]) =>
    request<{ settings: TaskListCategorySettings }>("/task-categories/hidden", { method: "PUT", body: JSON.stringify({ keys }) }),
  updateTaskCategoryConversationOrder: (categoryKey: string, conversationIds: string[]) =>
    request<{ settings: TaskListCategorySettings }>("/task-categories/conversation-order", {
      method: "PUT",
      body: JSON.stringify({ categoryKey, conversationIds }),
    }),
  createConversation: (workingDir?: string | null) =>
    request<{ conversation: Conversation; agentSelection: AgentSelection }>("/conversations", { method: "POST", body: JSON.stringify({ workingDir }) }),
  createConversationFromSource: (sourceConversationId: string, sourceMessageId: string, excerpt: string) =>
    request<{ conversation: Conversation; agentSelection: AgentSelection; composerDraft: ComposerDraft }>(
      "/conversations/from-source",
      { method: "POST", body: JSON.stringify({ sourceConversationId, sourceMessageId, excerpt }) },
    ),
  sideChat: (parentConversationId: string) => request<{ conversation: Conversation | null }>(`/conversations/${parentConversationId}/side-chat`),
  sideChats: () => request<{ sideChats: SideChatSummary[] }>("/side-chats"),
  sideChatsForConversation: (parentConversationId: string) => request<{ sideChats: SideChatSummary[] }>(`/conversations/${parentConversationId}/side-chats`),
  createSideChat: (parentConversationId: string) => request<{ conversation: Conversation; agentSelection: AgentSelection }>(
    `/conversations/${parentConversationId}/side-chat`, { method: "POST" },
  ),
  createNewSideChat: (parentConversationId: string) => request<{ conversation: Conversation; agentSelection: AgentSelection }>(
    `/conversations/${parentConversationId}/side-chats`, { method: "POST" },
  ),
  forkSideChat: (parentConversationId: string, sourceMessageId: string) => request<{ conversation: Conversation; agentSelection: AgentSelection }>(
    `/conversations/${parentConversationId}/side-chats/fork`, { method: "POST", body: JSON.stringify({ sourceMessageId }) },
  ),
  openSideChat: (sideConversationId: string) => request<{ conversation: Conversation }>(
    `/side-chats/${sideConversationId}/open`, { method: "POST" },
  ),
  promoteSideChat: (sideConversationId: string) => request<{ conversation: Conversation }>(
    `/side-chats/${sideConversationId}/promote`, { method: "POST" },
  ),
  setSelectedSideChatReference: (sideConversationId: string, sourceConversationId: string, sourceMessageId: string, excerpt: string, content = "") =>
    request<{ conversation: Conversation; agentSelection: AgentSelection; composerDraft: ComposerDraft; reference: MessageSourceReference }>(
      `/side-chats/${sideConversationId}/reference`,
      { method: "POST", body: JSON.stringify({ sourceConversationId, sourceMessageId, excerpt, content }) },
    ),
  setSelectedSideChatContext: (sideConversationId: string, sourceConversationId: string) =>
    request<{ conversation: Conversation; agentSelection: AgentSelection; composerDraft: ComposerDraft; reference: MessageSourceReference }>(
      `/side-chats/${sideConversationId}/context`,
      { method: "POST", body: JSON.stringify({ sourceConversationId }) },
    ),
  setSideChatReference: (parentConversationId: string, sourceMessageId: string, excerpt: string, content = "") =>
    request<{ conversation: Conversation; agentSelection: AgentSelection; composerDraft: ComposerDraft; reference: MessageSourceReference }>(
      `/conversations/${parentConversationId}/side-chat/reference`,
      { method: "POST", body: JSON.stringify({ sourceMessageId, excerpt, content }) },
    ),
  setSideChatContext: (parentConversationId: string) =>
    request<{ conversation: Conversation; agentSelection: AgentSelection; composerDraft: ComposerDraft; reference: MessageSourceReference }>(
      `/conversations/${parentConversationId}/side-chat/context`,
      { method: "POST" },
    ),
  updateConversationWorkingDir: (id: string, workingDir: string | null, confirm = false) =>
    request<{ conversation: Conversation }>(`/conversations/${id}/working-dir`, { method: "PUT", body: JSON.stringify({ workingDir, confirm }) }),
  conversation: (id: string) => request<ConversationDetail>(`/conversations/${id}`),
  conversationMessages: (id: string, before: string) => request<ConversationMessagesPage>(
    `/conversations/${id}/messages?before=${encodeURIComponent(before)}`,
  ),
  codeSnippet: (conversationId: string, params: { path: string; line: number; before?: number; after?: number; full?: boolean }, signal?: AbortSignal) => request<CodeSnippetWindow>(
    `/conversations/${conversationId}/code-snippet?path=${encodeURIComponent(params.path)}&line=${params.line}${params.full ? "&full=1" : ""}${params.before ? `&before=${params.before}` : ""}${params.after ? `&after=${params.after}` : ""}`,
    { signal },
  ),
  createFileShare: (id: string) => request<{ url: string; expiresAt: string }>(`/files/${id}/share`, { method: "POST" }),
  shareMarkdown: (id: string, path: string, digest: string) => request<{ url: string; expiresAt: string }>(
    `/conversations/${id}/code-snippet/share`, { method: "POST", body: JSON.stringify({ path, digest }) },
  ),
  renameConversation: (id: string, title: string) => request<{ conversation: Conversation }>(`/conversations/${id}`, { method: "PATCH", body: JSON.stringify({ title }) }),
  markConversationSeen: (id: string) => request<{ conversation: Conversation }>(`/conversations/${id}/seen`, { method: "POST" }),
  deleteConversation: (id: string) => request<void>(`/conversations/${id}`, { method: "DELETE" }),
  archiveConversation: (id: string) => request<{ conversation: Conversation }>(`/conversations/${id}/archive`, { method: "POST" }),
  restoreConversation: (id: string) => request<{ conversation: Conversation }>(`/conversations/${id}/restore`, { method: "POST" }),
  cancelConversation: (id: string) => request<{ ok: true }>(`/conversations/${id}/cancel`, { method: "POST" }),
  saveConversationDraft: (id: string, content: string, quoteExcerpt = "", sourceReference: MessageSourceReference | null = null, keepalive = false) => request<{ composerDraft: ComposerDraft | null }>(
    `/conversations/${id}/draft`,
    { method: "PUT", body: JSON.stringify({ content, quoteExcerpt, sourceReference }), keepalive },
  ),
  uploadConversationDraftFiles: (id: string, files: File[]) => {
    const body = new FormData();
    files.forEach((file) => body.append("files", file));
    return request<{ composerDraft: ComposerDraft }>(`/conversations/${id}/draft/files`, { method: "POST", body });
  },
  addHostDraftFiles: (id: string, paths: string[]) =>
    request<{ composerDraft: ComposerDraft }>(`/conversations/${id}/draft/files/from-host`, {
      method: "POST",
      body: JSON.stringify({ paths }),
    }),
  deleteConversationDraftFile: (id: string, fileId: string) => request<{ composerDraft: ComposerDraft | null }>(
    `/conversations/${id}/draft/files/${fileId}`, { method: "DELETE" },
  ),
  deleteConversationDraft: (id: string) => request<void>(`/conversations/${id}/draft`, { method: "DELETE" }),
  sendMessage: (id: string, message: string, files: File[], quoteExcerpt = "", useComposerDraft = false, sourceReference: MessageSourceReference | null = null) => {
    const body = new FormData();
    body.set("message", message);
    body.set("quoteExcerpt", quoteExcerpt);
    if (sourceReference) body.set("sourceReference", JSON.stringify(sourceReference));
    if (useComposerDraft) body.set("useComposerDraft", "true");
    files.forEach((file) => body.append("files", file));
    return request<PendingMutationResponse>(`/conversations/${id}/messages`, { method: "POST", body });
  },
  editMessage: (conversationId: string, messageId: string, message: string, files: File[], removedFileIds: string[], quoteExcerpt = "", sourceReference: MessageSourceReference | null = null) => {
    const body = new FormData();
    body.set("message", message);
    body.set("quoteExcerpt", quoteExcerpt);
    body.set("sourceReference", JSON.stringify(sourceReference));
    body.set("removedFileIds", JSON.stringify(removedFileIds));
    files.forEach((file) => body.append("files", file));
    return request<PendingMutationResponse>(`/conversations/${conversationId}/messages/${messageId}`, { method: "PUT", body });
  },
  transcribeAudio: (audio: Blob, fileName: string, context: { conversationId?: string; draftText?: string; attachmentNames?: string[]; model?: string; options?: VoiceOptions } = {}, signal?: AbortSignal) => {
    const body = new FormData();
    body.set("audio", audio, fileName);
    body.set("conversationId", context.conversationId ?? "");
    body.set("draftText", context.draftText ?? "");
    body.set("attachmentNames", JSON.stringify(context.attachmentNames ?? []));
    if (context.model) body.set("model", context.model);
    if (context.options) body.set("options", JSON.stringify(context.options));
    return request<{ text: string }>("/transcriptions", { method: "POST", body, signal });
  },
  reorderPendingPrompts: (conversationId: string, ids: string[]) => request<{ pendingPrompts: PendingPrompt[] }>(
    `/conversations/${conversationId}/pending-prompts/order`,
    { method: "PUT", body: JSON.stringify({ ids }) },
  ),
  editPendingPrompt: (conversationId: string, promptId: string) => request<{ editingPrompt: PendingPrompt }>(
    `/conversations/${conversationId}/pending-prompts/${promptId}/edit`, { method: "POST" },
  ),
  restorePendingPrompt: (conversationId: string, promptId: string) => request<{ pendingPrompt: PendingPrompt | null; activeJob: Job | null }>(
    `/conversations/${conversationId}/pending-prompts/${promptId}/restore`, { method: "POST" },
  ),
  updatePendingPrompt: (conversationId: string, promptId: string, message: string, files: File[], removedFileIds: string[], quoteExcerpt = "", sourceReference: MessageSourceReference | null = null) => {
    const body = new FormData();
    body.set("message", message);
    body.set("quoteExcerpt", quoteExcerpt);
    if (sourceReference) body.set("sourceReference", JSON.stringify(sourceReference));
    body.set("removedFileIds", JSON.stringify(removedFileIds));
    files.forEach((file) => body.append("files", file));
    return request<PendingMutationResponse>(
      `/conversations/${conversationId}/pending-prompts/${promptId}`, { method: "PUT", body },
    );
  },
  deletePendingPrompt: (conversationId: string, promptId: string) => request<void>(
    `/conversations/${conversationId}/pending-prompts/${promptId}`, { method: "DELETE" },
  ),
  steerPendingPrompt: (conversationId: string, promptId: string) => request<{ ok: true; turnId: string }>(
    `/conversations/${conversationId}/pending-prompts/${promptId}/steer`, { method: "POST" },
  ),
  skipQueuedJob: (id: string) => request<{ ok: true; job?: Job }>(`/jobs/${id}/skip-queue`, { method: "POST" }),
  cancelJob: (id: string) => request<{ ok: true }>(`/jobs/${id}/cancel`, { method: "POST" }),
  reportClientError: (report: { message: string; stack?: string; componentStack?: string; source: string; href: string }) =>
    request<{ ok: true }>("/client-errors", { method: "POST", body: JSON.stringify(report) }),
};

export function fileUrl(file: WorkFile, download = false): string {
  return `${BASE_PATH}/api/files/${file.id}${download ? "?download=1" : ""}`;
}
