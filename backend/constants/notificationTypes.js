const NOTIFICATION_TYPES = Object.freeze({
  TASK_ASSIGNED: "task_assigned",
  COMMENT_ADDED: "comment_added",
  REPLY_ADDED: "reply_added",
  MENTIONED: "mentioned",
  CHAT_MESSAGE: "chat_message",
  FILE_UPLOADED: "file_uploaded",
  DUE_DATE_REMINDER: "due_date_reminder",
});

module.exports = { NOTIFICATION_TYPES, ALL_NOTIFICATION_TYPES: Object.values(NOTIFICATION_TYPES) };
