const TASK_STATUS = Object.freeze({
  TODO: "todo",
  IN_PROGRESS: "in-progress",
  DONE: "done",
});

const TASK_PRIORITY = Object.freeze({
  LOW: "low",
  MEDIUM: "medium",
  HIGH: "high",
});

module.exports = {
  TASK_STATUS,
  TASK_PRIORITY,
  ALL_TASK_STATUSES: Object.values(TASK_STATUS),
  ALL_TASK_PRIORITIES: Object.values(TASK_PRIORITY),
};
