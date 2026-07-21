// Set by the /invite/:token landing page before sending the user to Login/SignUp,
// read back here right after a successful auth to land them straight on the
// project they were invited to instead of the generic dashboard.
const PENDING_EMAIL_KEY = "pendingInviteEmail";
const PENDING_PROJECT_KEY = "pendingInviteProjectId";

export const getPendingInviteEmail = () => sessionStorage.getItem(PENDING_EMAIL_KEY) || "";

export const setPendingInvite = (email, projectId) => {
  sessionStorage.setItem(PENDING_EMAIL_KEY, email);
  sessionStorage.setItem(PENDING_PROJECT_KEY, projectId);
};

export const consumePostAuthRedirect = (joinedProjectIds = []) => {
  const pendingProjectId = sessionStorage.getItem(PENDING_PROJECT_KEY);
  sessionStorage.removeItem(PENDING_EMAIL_KEY);
  sessionStorage.removeItem(PENDING_PROJECT_KEY);

  if (pendingProjectId && joinedProjectIds.includes(pendingProjectId)) {
    return `/projects/${pendingProjectId}/board`;
  }
  if (joinedProjectIds.length > 0) {
    return `/projects/${joinedProjectIds[0]}/board`;
  }
  return "/dashboard";
};
