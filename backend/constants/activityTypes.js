const ACTIVITY_TYPES = Object.freeze({
  TASK_CREATED: "task_created",
  STATUS_CHANGED: "status_changed",
  PRIORITY_CHANGED: "priority_changed",
  ASSIGNEE_CHANGED: "assignee_changed",
  FIELD_UPDATED: "field_updated",
  FILE_UPLOADED: "file_uploaded",
  FILE_DELETED: "file_deleted",
  COMMENT_ADDED: "comment_added",
  REPLY_ADDED: "reply_added",
  COMMENT_EDITED: "comment_edited",
  COMMENT_DELETED: "comment_deleted",
  SUBTASK_ADDED: "subtask_added",
  SUBTASK_TOGGLED: "subtask_toggled",
});

module.exports = { ACTIVITY_TYPES, ALL_ACTIVITY_TYPES: Object.values(ACTIVITY_TYPES) };
