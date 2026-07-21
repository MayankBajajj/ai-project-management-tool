const asyncHandler = require("../utils/asyncHandler");
const AIProviderError = require("../utils/AIProviderError");
const aiService = require("../services/aiService");
const { buildContext, getActiveTasksForPriorities } = require("../services/aiContext.service");
const AIChatMessage = require("../models/AIChatMessage");

const MAX_PRIORITY_REASON_CHARS = 160;
const FALLBACK_REASON = "Ranked by due date and priority (AI ranking unavailable).";

const serializeTaskForPriorities = (task) => ({
  _id: task._id,
  title: task.title,
  status: task.status,
  priority: task.priority,
  dueDate: task.dueDate,
  project: task.projectId ? { _id: task.projectId._id, name: task.projectId.name } : null,
});

const SYSTEM_PROMPT = `You are the AI assistant built into a project management tool.
You help the logged-in user understand their tasks and projects.

Rules:
- Only use the facts given to you in the CONTEXT section below. Never invent task
  names, people, dates, or numbers that aren't in the context.
- If the answer isn't in the context, say plainly that you don't have that
  information — don't guess.
- If a project file's content is used in your answer, cite it like "(from
  filename.txt)" or "(from filename.pdf)".
- Text files (.txt/.md/.csv/.json/.log) and PDF files have their actual content
  available to you when readable. Other formats (DOCX, XLSX, images) — and any PDF
  that turned out to be scanned/image-only, corrupted, or password-protected — are
  listed as "metadata only, contents not readable yet". You can mention that such a
  file exists, but don't claim to know what's inside it.
- Be concise. Prefer short paragraphs or bullet points over long prose.`;

// @desc    Ask the AI assistant a question, grounded in the caller's real data
// @route   POST /api/ai/chat
// @access  Private
const chat = asyncHandler(async (req, res) => {
  const { message, projectId } = req.body;

  const { contextText, resolvedProjectId } = await buildContext({
    user: req.user,
    projectId: projectId || null,
  });

  await AIChatMessage.create({
    user: req.user._id,
    projectId: resolvedProjectId,
    role: "user",
    content: message,
  });

  let reply;
  try {
    reply = await aiService.chatComplete({
      systemPrompt: SYSTEM_PROMPT,
      messages: [{ role: "user", content: `CONTEXT:\n${contextText}\n\nUSER QUESTION: ${message}` }],
    });
  } catch (error) {
    if (error instanceof AIProviderError) {
      return res.status(503).json({
        message: "AI is temporarily unavailable — please try again in a moment.",
        unavailable: true,
      });
    }
    throw error;
  }

  await AIChatMessage.create({
    user: req.user._id,
    projectId: resolvedProjectId,
    role: "assistant",
    content: reply,
  });

  res.status(200).json({ reply, projectId: resolvedProjectId });
});

// @desc    Get the AI chat thread for the current scope (a project, or the global thread)
// @route   GET /api/ai/chat/history?projectId=
// @access  Private
const getHistory = asyncHandler(async (req, res) => {
  const { projectId } = req.query;

  const messages = await AIChatMessage.find({
    user: req.user._id,
    projectId: projectId || null,
  })
    .sort({ createdAt: -1 })
    .limit(50);

  res.status(200).json({ messages: messages.reverse() });
});

// @desc    Rank the caller's open tasks across every project by urgency, with a
//          one-line reason per task. Never lets the LLM invent a task — it only
//          ever reorders/reasons about the real tasks fetched from the DB, and any
//          id it hallucinates, drops, or repeats is caught and corrected below. If
//          both AI providers are down, still returns a useful list (the same
//          due-date-first order the tasks were fetched in) rather than an error.
// @route   GET /api/ai/my-priorities
// @access  Private
const myPriorities = asyncHandler(async (req, res) => {
  const tasks = await getActiveTasksForPriorities(req.user);

  if (tasks.length === 0) {
    return res.status(200).json({ priorities: [], source: "none" });
  }

  const taskLines = tasks
    .map((task) => {
      const due = task.dueDate ? new Date(task.dueDate).toISOString().slice(0, 10) : "no due date";
      return `id=${task._id} title="${task.title}" project="${task.projectId?.name || "unknown"}" priority=${task.priority} status=${task.status} due=${due}`;
    })
    .join("\n");

  const rankingPrompt = `Rank these tasks by how urgently the user should work on them
next — overdue and soon-due tasks first, higher priority first among similar due
dates, use judgment for ties. Respond with STRICT JSON only, no prose, in exactly
this shape:
{"ranking": [{"id": "<task id exactly as given>", "reason": "<one short sentence, under 20 words>"}]}
Include every task id exactly once. Never invent an id that isn't listed below.

TASKS:
${taskLines}`;

  let ranking = null;
  try {
    const raw = await aiService.chatComplete({
      systemPrompt: "You are a task-prioritization assistant. Output only valid JSON, nothing else.",
      messages: [{ role: "user", content: rankingPrompt }],
      jsonMode: true,
    });
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed?.ranking)) ranking = parsed.ranking;
  } catch (error) {
    // Covers both a hard provider failure (AIProviderError) and a malformed/
    // non-JSON response — either way we fall back to the deterministic order
    // below rather than failing the request.
    console.error("aiController.myPriorities: AI ranking unavailable, using fallback order:", error.message);
  }

  const taskById = new Map(tasks.map((task) => [String(task._id), task]));
  const usedIds = new Set();
  const priorities = [];

  if (ranking) {
    for (const entry of ranking) {
      const id = String(entry?.id || "");
      const task = taskById.get(id);
      if (!task || usedIds.has(id)) continue; // never trust an id the DB doesn't recognize, or a repeat
      usedIds.add(id);
      const reason =
        typeof entry.reason === "string" && entry.reason.trim()
          ? entry.reason.trim().slice(0, MAX_PRIORITY_REASON_CHARS)
          : FALLBACK_REASON;
      priorities.push({ task: serializeTaskForPriorities(task), reason });
    }
  }

  // Anything the model dropped, mis-referenced, or (if it failed entirely) every
  // task — appended in the same due-date-first order they were fetched in.
  for (const task of tasks) {
    const id = String(task._id);
    if (usedIds.has(id)) continue;
    priorities.push({ task: serializeTaskForPriorities(task), reason: FALLBACK_REASON });
  }

  res.status(200).json({ priorities, source: ranking ? "ai" : "fallback" });
});

module.exports = { chat, getHistory, myPriorities };
