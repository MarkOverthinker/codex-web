# Architecture

Codex Web is a single-owner self-hosted application. Express serves the API and built React assets. SQLite stores users, sessions, conversations, messages, job events, settings, and server-side queue state.

At viewport widths up to 900 CSS pixels, the same React workspace uses a single mobile header, on-demand tool sheets, full-screen auxiliary panels, and a composer sized to the visual viewport. `mobile-layout.tsx` owns responsive presentation, focus handling, and the UI-only back callback; `mobile-input.ts` keeps touch-screen Enter behavior consistent across primary and side chats. Business callbacks, authentication, and persistence are shared with the desktop UI, rather than reimplemented in a second client. Browser regression tests use isolated mock APIs and never execute production tasks.

The separate Android client (`android/`, version 0.2+) replaces the former WebView Activity with Kotlin/Compose screens. It implements its own presentation and navigation but reuses the existing HTTP/multipart API, Cookie + CSRF authentication, server drafts, queue, job events and Codex threads. `ClientModel` serializes draft saves, reports saving/success/failure accurately across best-effort logout and session expiry, fences stale session generations, and guards ambiguous send results with one immutable message snapshot before reconciliation; `NativeApi` restricts credentials to the configured HTTPS origin, refuses redirects, never automatically retries mutations, and rejects cookie responses from requests that predate credential clearing. Authentication-scoped Compose state disposes tool sheets, editors and confirmation callbacks when the session ends. Android Keystore protects locally backed-up drafts and session cookies, with drafts scoped by server, username and conversation. SSE cursors and foreground reconciliation preserve the server as the authoritative task state. There is no native task executor, backend schema fork, or change to worker UID isolation. See `docs/ANDROID.md` for the feature matrix and explicit preview gaps; JVM, Compose mock-API and Express/SQLite protocol tests cover different layers rather than constituting production end-to-end acceptance.

Android 0.3 adds a chat-first shell with a swipe-out project/status drawer, bottom navigation and a queue bottom sheet opened above the composer. `TaskGroups` follows web category identifiers and ordering; the additive `latest_job_status` query field distinguishes actual completion from idle state without a schema migration. `SnapshotCache` stores account/origin-scoped encrypted recent views (16 entries, 512 KiB per entry, 4 MiB per account, seven-day TTL), separately from unsent drafts. Cached conversations render before refresh and cannot send until verified; explicit access denial removes the snapshot. Cold starts still validate the server session, so this is not a full offline client. Request indicators belong to the relevant voice, upload, send or refresh control rather than a global page progress bar.

The web process runs as UID 10001. A local supervisor launches Codex work as UID 11001 with a tenant-specific `HOME`, `CODEX_HOME`, conversation workspace, and library. The worker has no access to the application database. Files shared between the web process and worker use explicit filesystem ACLs.

Each app-server turn client scopes notifications carrying `threadId` to the thread returned by start, resume, or fork. Child-agent notifications cannot replace the active parent turn, answer, reasoning, or context usage, or complete/fail/cancel the parent job. Parent-thread collaboration items still provide the durable subagent journal. Notifications without a thread ID retain legacy handling; after the parent reaches a terminal state, further notifications are ignored. Regression tests interleave parent and child events through a fake stdio app-server without invoking real agents.

Each conversation has an `uploads`, `outputs`, and temporary runtime area. The database record is created before the conversation workspace is initialized; the workspace and its local Git metadata are created on first upload or execution instead of during task creation. Generated deliverables are copied to durable application storage. Archiving only hides an idle conversation and keeps its complete history and files available for restoration. Deleting is separate: it cancels queued/running jobs, removes the workspace and deliverables without creating a missing workspace, and soft-deletes the database row so messages and events remain available for administrative diagnosis.

A primary conversation can own multiple hidden sidecar conversations through `conversation_side_chats`. Each relation records `last_opened_at`, allowing the UI to restore the most recently used side thread for a primary task while keeping an already-open side thread pinned across primary-task navigation. A sidecar is otherwise a normal conversation row, so it keeps an independent Codex thread, model/reasoning selection, messages, drafts, queue, files, and events without introducing a second persistence path. Primary and archived lists exclude sidecars. The side-chat promotion operation atomically removes the sidecar relation and keeps the same conversation row, so its history, drafts, files, queued work, working directory, and Codex thread become a primary task without copying data. Archive/restore updates the primary and all of its remaining sidecars, and deleting the primary cleans every related workspace, thread file, pending item, and soft-delete record.

Forking a completed primary-conversation turn creates another sidecar without changing the primary branch. The header targets the latest completed turn, while an assistant-answer action can target any loaded completed turn; the server maps that answer back to its preceding user message. The sidecar copies the visible user/assistant history through the selected turn, stores `fork_source_thread_id`, `fork_last_turn_id`, and `fork_source_message_id`, and leaves `codex_thread_id` empty until its first queued message. The worker then calls `thread/fork` with `lastTurnId`; the new thread ID is persisted before the turn starts and the pending fork metadata is cleared. If the sidecar is promoted before its first send, rollout references for its copied history temporarily resolve through `fork_source_thread_id`; after the first send, the new `codex_thread_id` takes precedence. Codex fork boundaries are turn-based rather than arbitrary positions within a turn. Deletion checks the whole primary/sidecar family together so a source rollout is removed only when no active conversation outside that family still uses it.

Structured message references are stored in `messages.source_reference`, `composer_drafts.source_reference`, and `pending_prompts.source_reference`. For side-chat quotes the server resolves the selected excerpt against the authenticated tenant's `sessions/` and `archived_sessions/` rollout files, preferring `response_item` message records and using role, complete message text, excerpt containment, and timestamp distance to disambiguate candidates. Structured first-turn responses are also matched through their decoded `answer` field because the rollout stores the response-schema JSON while the conversation displays only the answer. A promoted, not-yet-sent Fork conversation uses its source thread while resolving copied history. The browser receives only the Codex-Home-relative JSONL path plus one-based line, byte offset, JSON Pointer, item ID, and half-open text character range. The strict side-reference API briefly retries while a completed turn is still being flushed to disk, then returns `source-jsonl-pending` if no persisted rollout record exists instead of fabricating a locator. A separate `conversation-context` reference is created by the side-chat context shortcut: it snapshots all persisted user and assistant messages from the primary conversation, preserves the snapshot in the side composer and pending message records, and intentionally has no single-message JSONL locator.

In host mode (`HOST_MODE=true`), a conversation may instead run Codex with its
working directory pointed at a host path the tenant machine user can access:
the runtime's `CODEX_HOME` and `CODEX_SQLITE_HOME` are isolated under
`TENANT_ROOT/<user-id>/host-codex-home`. The desktop `~/.codex` is only read
for initial configuration/history migration and explicit history import.
Provider generation, credential refresh, SQLite state and rollout deletion
operate on independent Web copies. This separates application state; it does
not change the host-mode Unix identity or grant a new filesystem security boundary.
The host path browser streams directory entries asynchronously. Directory
selection requests `mode=dir` to skip regular files before the 1,000-result
limit; the default attachment mode retains file sizes and timestamps.
Metadata lookups run in batches of 16. The browser initially renders 32 rows,
reveals more near the end or by button, and cancels requests on close.
Opening the new-task directory menu and typing a path use local state.

Per-user favorites and a default directory are persisted in `user_settings`,
and each conversation stores its own `working_dir`. Uploads, outputs, and the
temporary runtime area remain in the conversation's own workspace, and
deliverable persistence is unchanged. Deleting a conversation never touches
the selected host directory. Tasks sharing the same directory are serialized
so concurrent Codex sessions cannot write the same project repository at once.
While a job is queued, the UI can promote it to start immediately with an
explicit confirmation; this intentionally bypasses the serialization guard,
so the user accepts that two sessions may write the same directory at once.
Task-list categories are also persisted per user in `user_settings`: custom
category names, which directories they contain, the pinned-category order, and
hidden-category keys. Without an explicit task drag, conversations inside each
category are ordered by `updated_at` with the most recently active task first.
Automatic startup repair of unavailable model, provider, reasoning, or sandbox
selections updates only those configuration fields and preserves `updated_at`, so
an application upgrade cannot make inactive conversations appear recently active.
The browser derives the grouped sidebar view from conversations, favorites, and
that settings record; category expanded/collapsed state and desktop sidebar
visibility are kept in `localStorage`.
The first startup after the task-order fix removes legacy persisted drag orders
once, because older accidental gestures could otherwise continue to override
the activity order after an upgrade. New explicit drags remain persistent.
The working-dir feature is host-mode only; isolated tenants keep the
per-conversation workspace model and the tenant boundary is unchanged.

The resizable repository workspace unifies the conversation-scoped file explorer
and Git change review. Environment metadata exposes branch/upstream status and
local ahead/behind counts without fetching remote state. Per-file reviews share
syntax highlighting and safe Markdown rendering with file browsing; staged and
branch previews read the index/HEAD version rather than the working file.
Explicit commit/push confirmations create ordinary durable Codex messages with
selected paths and repository/HEAD preconditions. They do not introduce a Git
write endpoint or bypass existing worker identity, sandbox, or approval rules;
queue acknowledgement is not Git-operation success. See `docs/GIT_REVIEW.md`.

The right-side file explorer is conversation-scoped. It exposes the conversation
workspace and tenant library in every deployment, plus the selected host working
directory in host mode. Directory contents are loaded lazily through the
authenticated file-tree API. Previewable text is returned through a bounded
preview endpoint; images and PDFs are served through a separately authorized
file endpoint. The explorer hides runtime directories and common credential
names, rejects traversal, and does not provide filesystem mutation operations.

The browser keeps the long-running task view responsive by batching SSE
progress events into short render frames and by memoizing the message list,
individual Markdown messages, and conversation rows. Conversation polling
compares list fields before replacing state, search uses a deferred value, and
off-screen sidebar rows use `content-visibility`. In the paginated chat, both
prompts and replies keep their real heights. An off-screen estimate can be
too large for short prompts or too small for long replies. Replacing it while
scrolling forces layout and can shift the reading position or scrollbar.
Keeping real heights also stabilizes scroll restoration after prepending a
page of older messages. A single resize observer on the scroll viewport
keeps the latest message in view when the header wraps or the window changes
size, but does nothing when the reader has scrolled up.
Assistant file lists use a stable
Markdown-first partition and render only the first three cards until explicitly
expanded, which bounds the default height of turns with many deliverables.
Expanded lists render in batches of 24 and use browser content visibility and
intrinsic size containment for cards, so opening a large result set does not
create or paint every file at once.

Job events remain fully durable in SQLite, but conversation detail and SSE
recovery endpoints read only the most recent bounded event window. Queries use
the `(job_id, seq)` primary key so a long task cannot force the server or
browser to materialize its entire progress history during login, navigation,
or reconnect. Both the live timer and completed total duration use the
job's persisted `startedAt` (the first running status in durable history),
not a later running status from that window. Completed duration ends at the
terminal event timestamp, excludes queue time, and only falls back to the
visible start event when persisted start metadata is unavailable.

Reasoning text streams as growing snapshots; publishing every token-sized
delta would produce tens of thousands of events for one thought. The server
therefore emits reasoning progress only when a snapshot grows enough or too
much time passes, flushes the latest text before the stream moves on, and the
browser folds those snapshots back into the single live journal entry for the
same reasoning stream. Persisted steps also carry item-scoped ids so the
completed reasoning panel merges by item part instead of relying on the first
line of a still-growing step. Live journal normalization never mutates source
events or earlier render results. Memoized notes compare kind, timestamp and
text rather than the freshly normalized event object. The elapsed clock
updates its own row, pauses in hidden tabs and catches up from the original
start time when visible again. Completed steps and approval disclosures keep
their summaries in the DOM but mount Markdown only while expanded and visible
inside the parent panel. Collapsing the parent releases the bodies without
forgetting which steps were open. The running view includes available step bodies as well as
summary text, removes duplicate text, and does not replace a longer snapshot
with a shorter prefix. Identified reasoning items are not merged solely
because their text matches. Only content supplied by the upstream event stream
can be displayed.

Live entries are indexed by reasoning step id, including updates interleaved
with other items. Matching ids update the original entry even when display
sanitization rewrites earlier characters (for example, a partial brand name
becoming a complete name), so prefix matching is only a fallback for legacy
events without ids. A shorter prefix does not overwrite a fuller snapshot;
other same-id corrections use the latest supplied text.

The composer textarea is intentionally non-controlled so typing does not
rerender the workspace on every keystroke. `inputRef` owns the live DOM value;
restoring, editing, and clearing text use the separate `composerInputRevision`
counter to force the external-sync layout effect even when the React `input`
state already contains the same value. Any future external composer mutation
must go through `applyExternalComposerText`. A successful send also marks the
current conversation as having an empty loaded draft before `reconcile`; an
older in-flight conversation response must not restore the submitted text.

Task rows inside a category use a long-press gesture for reordering so that
normal vertical swipes still scroll the list on touch devices. Rows keep
`touch-action: pan-y`; a 350ms press arms the drag, locks the container's
touch action, and expands the category for live reordering, while moving more
than 10px before the press completes cancels it and lets the scroll proceed.
Only a press that actually crosses another row persists the new order.

Markdown rendering uses GFM, KaTeX for math, and static highlight.js token
styling for fenced code blocks. Chat, side chat, snippets and previews share
one lazily initialized highlighting transformer, not rendered documents or
syntax trees. Each message resolves citations before its memoized Markdown
boundary so additional history or output files invalidate the parser only
when the resulting text or the message's own attachments change.
Math accepts `$...$`/`$$...$$` as well as
LaTeX `\(...\)`/`\[...\]` and bare `[`/`]` display-math lines, which are
normalized to the `$`/`$$` forms before rendering; malformed math falls back
to readable text instead of breaking the message.

Assistant replies that mention `file:line` references are rendered as
clickable code references. The web process serves bounded line windows around
the referenced line from files the conversation can already reach: the
conversation workspace, registered deliverables, the tenant library, or (in
host mode) the conversation's selected working directory. Paths are
revalidated with `resolveInside`, traversal is rejected, and scrolling the
preview lazily requests adjacent windows.
Output files stay behind a collapsed, conditionally rendered list; opening a file loads only that file's preview and moves previewed files to the front of the list. Entering a task does not open a file preview automatically.

Conversation Markdown previews download the displayed source and reuse the
output share control. Registered outputs use their file ID. For other eligible
Markdown documents, only an explicit share saves a digest-checked result;
the link never follows subsequent edits to the workspace file.

Local Codex CLI sessions can be imported into the web UI. The importer scans the executor's Codex Home (`sessions/` and `archived_sessions/`), reads each rollout's user turns and final agent replies, and creates a conversation whose `codex_thread_id` points at the existing thread. When a rollout records `turn_context.payload.turn_id`, that ID is stored on the corresponding imported user message so it can also be edited and resent. The rollout file stays the single source of truth: imported history is readable in the browser and later web turns resume the same thread; deleting the imported conversation removes the underlying rollout files just like any other conversation.

Usage accounting has two inputs. Completed Web turns write authoritative rows
from app-server token events with a user/thread/turn identity. A background
reconciler scans only newly appended rollout bytes and upserts missing turns;
rollout data cannot overwrite a Web row with the same identity. Its cursor is
stored independently from conversations, and external usage may legitimately
have null job/conversation foreign keys. In host mode both the desktop and
private Web Codex Homes are scanned. The scanner parses usage metadata only and
does not persist conversation content.

In host mode the importer also recovers the rollout's recorded `cwd` into the
conversation's `working_dir` (with the same canonicalization and safety checks
as user-selected directories), so imported sessions join working-directory
categories automatically. If that directory is missing or now points into
managed storage, the conversation is imported without a working directory
instead of failing.

Queued prompts and their attachments are stored by the server. The browser is only a view of that state. A queued prompt can be reordered, edited, deleted, or converted into a live steering instruction for the currently running Codex turn. Completed user messages retain their Codex turn ID. Editing one creates a replacement user message and job in a transaction, copies only the retained uploads, marks the selected message and all later visible messages as superseded, and persists the source turn ID on `jobs.fork_before_turn_id`. The worker executes `thread/fork` with `beforeTurnId`, starts the replacement turn on the new thread, and then updates the conversation's thread ID. Superseded messages, files, and jobs remain in SQLite for audit while normal message queries hide that branch. Running and queued states are derived independently so an idle-but-queued conversation is not presented as actively executing.

Already-created queued jobs carry a durable `skip_queue` flag when promoted.
The dispatcher gives promoted jobs priority on restart, and the promotion API
atomically moves the job into the running state so the immediate start works
even while the regular queue pump is busy.

Queue positions are computed per shared working directory: every running job
and every queued job that precedes the current one in that directory counts as
work ahead, so the UI can show both the remaining jobs and the current place
in line. Standalone workspaces stay scoped to their own conversation.

On graceful shutdown, dispatch stops first and the process waits for active Codex executions to finish; queued work remains durable. If the process disappears while a job is running, startup marks that job interrupted and appends a visible message/event. It does not automatically retry a possibly side-effecting turn. Transient upstream disconnects and rate-limit responses during a live turn are a separate, bounded retry path.

Conversation detail checks the current Codex rollout file size without loading the file. The UI warns at 500 MiB and points the user toward archiving the completed conversation and starting a fresh task.

Optional voice transcription receives a bounded context envelope. The budget is shared across the current draft, attachment names, small heads of text attachments, recent messages, technical terms, and at most a few validated images. Temporary audio remains HMAC-signed and short-lived.

The public edition deliberately excludes host-root execution, Docker socket access, host filesystem mounts, private network routing, and multi-user provisioning.

### Subagent status in the main conversation

The current/latest task has a dedicated subagent panel in the main chat: live counts, per-thread status, and expandable task/thread details. It remains visible after the parent finishes until the next task replaces its events. Parent collaboration events carry structured `agentStates` and `agentPrompt`; a completed spawn or wait tool call is not proof that a child finished. Unknown legacy states remain unknown; unresolved running states after parent termination are marked unconfirmed. Child notifications remain isolated from parent lifecycle handling. Subagent events are retained outside the rolling process window and included in database replay so refresh preserves the panel, including for long tasks.
