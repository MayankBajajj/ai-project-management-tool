const fs = require("fs");
const path = require("path");
const { PDFParse } = require("pdf-parse");
const ProjectMember = require("../models/ProjectMember");
const Project = require("../models/Project");
const Task = require("../models/Task");
const ProjectFile = require("../models/ProjectFile");

// Hard ceiling on assembled context size. The chars/4 estimate is consistently
// optimistic (worse for code/JSON/non-English text), so this budgets to 5,000 —
// well under the model's real practical limit — as a deliberate safety margin
// rather than cutting it close.
const TOKEN_BUDGET = 5000;
const TEXT_EXTENSIONS = new Set([".txt", ".md", ".csv", ".json", ".log"]);
const MAX_FILE_EXCERPT_CHARS = 1200;
const MAX_TASK_DESCRIPTION_CHARS = 150;
const MAX_TASKS = 30;
const MIN_TASKS_KEPT = 5;

const estimateTokens = (text) => Math.ceil((text || "").length / 4);

const localPathForFile = (url) => {
  const filename = url.split("/").pop();
  return path.join(__dirname, "..", "uploads", filename);
};

const readTextExcerpt = (url) => {
  try {
    const content = fs.readFileSync(localPathForFile(url), "utf8");
    return content.length > MAX_FILE_EXCERPT_CHARS
      ? `${content.slice(0, MAX_FILE_EXCERPT_CHARS)}…`
      : content;
  } catch {
    return null;
  }
};

// Same disk-storage mechanism as readTextExcerpt (this project only ever writes
// uploads to backend/uploads/ via multer — see uploadMiddleware.js — no S3/GridFS
// to reconcile with). Failure modes are all expected and handled the same way:
// corrupted file, scanned/image-only PDF with no text layer, or a password-
// protected PDF all just produce no usable text, which is exactly what the catch
// block (and the "no extractable text" check) here degrades gracefully from.
//
// PERF NOTE: this re-parses the PDF from disk on every chat message that includes
// it in context, synchronously, with no caching — acceptable for this feature's
// "simple, synchronous, no queue" first pass, but if PDFs turn out to be large or
// frequently referenced, the extracted text should be cached (e.g. a field on the
// ProjectFile document itself, populated once at upload time or on first read)
// instead of re-parsed every request. Not implemented now — flagging so it isn't
// forgotten, same as the original binary-format gap was flagged before this.
const readPdfExcerpt = async (url, originalName) => {
  let parser;
  try {
    const buffer = fs.readFileSync(localPathForFile(url));
    parser = new PDFParse({ data: buffer });
    const result = await parser.getText();
    const text = (result.text || "").trim();
    if (!text) {
      console.error(`aiContext: PDF "${originalName}" has no extractable text (likely scanned/image-only)`);
      return null;
    }
    return text.length > MAX_FILE_EXCERPT_CHARS ? `${text.slice(0, MAX_FILE_EXCERPT_CHARS)}…` : text;
  } catch (error) {
    // Covers a corrupted file, a password-protected PDF pdf-parse can't open, or
    // any other parse failure — all degrade the same way, to the caller returning
    // null and this file falling back to the metadata-only tag.
    console.error(`aiContext: failed to extract PDF "${originalName}": ${error.message}`);
    return null;
  } finally {
    await parser?.destroy();
  }
};

const formatTask = (task, { includeProjectName = false, includeAssignee = false } = {}) => {
  const doneCount = task.subtasks?.filter((s) => s.done).length ?? 0;
  const totalSub = task.subtasks?.length ?? 0;
  const due = task.dueDate ? new Date(task.dueDate).toISOString().slice(0, 10) : "no due date";
  const checklist = totalSub ? `, checklist ${doneCount}/${totalSub}` : "";
  const projectLabel = includeProjectName ? ` (project: ${task.projectId?.name || "unknown"})` : "";
  const assigneeLabel = includeAssignee ? `, assignee: ${task.assignedTo?.name || "unassigned"}` : "";
  const description = (task.description || "").trim();
  const descriptionLabel = description
    ? ` — ${description.slice(0, MAX_TASK_DESCRIPTION_CHARS)}${description.length > MAX_TASK_DESCRIPTION_CHARS ? "…" : ""}`
    : "";
  return `- "${task.title}" [status: ${task.status}, priority: ${task.priority}, due: ${due}${checklist}${assigneeLabel}]${projectLabel}${descriptionLabel}`;
};

// Renders a task-list section from whatever items currently remain — called again
// each time trimming pops an item, so the header/count in the text stays honest.
const renderTaskSection = (items, header, formatOptions) => ({
  header,
  items,
  formatOptions,
  text: items.length
    ? `${header}\n${items.map((t) => formatTask(t, formatOptions)).join("\n")}`
    : `${header} (none)`,
});

const buildFileSection = async (projectId) => {
  const files = await ProjectFile.find({ projectId }).sort({ createdAt: -1 }).limit(20);
  if (files.length === 0) return null;

  const lines = await Promise.all(
    files.map(async (file) => {
      const ext = path.extname(file.originalName).toLowerCase();

      if (TEXT_EXTENSIONS.has(ext)) {
        const excerpt = readTextExcerpt(file.url);
        if (excerpt !== null) return `File "${file.originalName}":\n${excerpt}`;
      } else if (ext === ".pdf") {
        const excerpt = await readPdfExcerpt(file.url, file.originalName);
        if (excerpt !== null) return `File "${file.originalName}" (PDF):\n${excerpt}`;
      }

      // DOCX/XLSX/images, or a PDF/text file that failed to extract for any reason.
      return `[${file.originalName} — metadata only, contents not readable yet]`;
    })
  );

  return { text: `Project files:\n${lines.join("\n\n")}` };
};

// Returns { contextText, resolvedProjectId }. `resolvedProjectId` is the projectId
// actually used for grounding — null if none was given, or if the caller isn't
// actually a member of the requested project (never trust a client-supplied id).
const buildContext = async ({ user, projectId }) => {
  let project = null;
  let projectSection = null;
  let taskSection;
  let fileSection = null;
  let callerLine = `You are chatting with ${user.name}.`;

  if (projectId) {
    const membership = await ProjectMember.findOne({ projectId, userId: user._id });
    if (membership) project = await Project.findById(projectId);
  }

  if (project) {
    const [todo, inProgress, done] = await Promise.all([
      Task.countDocuments({ projectId: project._id, status: "todo" }),
      Task.countDocuments({ projectId: project._id, status: "in-progress" }),
      Task.countDocuments({ projectId: project._id, status: "done" }),
    ]);
    projectSection = {
      text:
        `Current project: "${project.name}"\n` +
        `Description: ${project.description || "(none)"}\n` +
        `Deadline: ${project.deadline ? new Date(project.deadline).toISOString().slice(0, 10) : "(none)"}\n` +
        `Task counts: ${todo} to do, ${inProgress} in progress, ${done} done.`,
    };

    // Every task in the project, not just the caller's own — a project-scoped
    // question like "tell me about task X" or "summarize this project" needs to be
    // answerable about any task, not just ones assigned to whoever's asking. Each
    // line is tagged with its assignee so the model can still correctly answer
    // "my tasks" vs. "the team's tasks" by cross-referencing against the caller
    // line above.
    const tasks = await Task.find({ projectId: project._id })
      .sort({ dueDate: 1 })
      .limit(MAX_TASKS)
      .populate("assignedTo", "name");
    taskSection = renderTaskSection(tasks, "Tasks in this project:", { includeAssignee: true });

    fileSection = await buildFileSection(project._id);
  } else {
    const memberships = await ProjectMember.find({ userId: user._id }).select("projectId");
    const projectIds = memberships.map((m) => m.projectId);
    const tasks = await Task.find({ assignedTo: user._id, projectId: { $in: projectIds } })
      .sort({ dueDate: 1 })
      .limit(MAX_TASKS)
      .populate("projectId", "name");
    taskSection = renderTaskSection(tasks, "Your tasks across all your projects:", { includeProjectName: true });
  }

  const assemble = () =>
    [callerLine, projectSection?.text, taskSection.text, fileSection?.text].filter(Boolean).join("\n\n");

  let contextText = assemble();

  // Trim order: (1) shrink file excerpts, (2) drop lowest-priority tasks (the list
  // is sorted by due date, so this drops the furthest-out ones first), (3) truncate
  // the project description. The current user question is never trimmed — that
  // happens in the controller, outside this budget.
  if (fileSection && estimateTokens(contextText) > TOKEN_BUDGET) {
    fileSection.text = `${fileSection.text.slice(0, Math.floor(fileSection.text.length / 2))}\n…(truncated)`;
    contextText = assemble();
  }

  while (estimateTokens(contextText) > TOKEN_BUDGET && taskSection.items.length > MIN_TASKS_KEPT) {
    taskSection.items.pop();
    taskSection = renderTaskSection(taskSection.items, taskSection.header, taskSection.formatOptions);
    contextText = assemble();
  }

  if (projectSection && estimateTokens(contextText) > TOKEN_BUDGET) {
    projectSection.text = `${projectSection.text.slice(0, 500)}\n…(description truncated)`;
    contextText = assemble();
  }

  return { contextText, resolvedProjectId: project ? String(project._id) : null };
};

const MAX_PRIORITY_TASKS = 40;

// Every not-done task assigned to this user, across every project they're a member
// of — the raw material for the "My Priorities" feature (aiController.myPriorities).
// Sorted by due date ascending so a deterministic fallback (no AI ranking) is still
// a reasonable answer on its own, not just LLM input.
const getActiveTasksForPriorities = async (user) => {
  const memberships = await ProjectMember.find({ userId: user._id }).select("projectId");
  const projectIds = memberships.map((m) => m.projectId);
  return Task.find({
    assignedTo: user._id,
    projectId: { $in: projectIds },
    status: { $ne: "done" },
  })
    .sort({ dueDate: 1 })
    .limit(MAX_PRIORITY_TASKS)
    .populate("projectId", "name");
};

module.exports = { buildContext, estimateTokens, getActiveTasksForPriorities };
