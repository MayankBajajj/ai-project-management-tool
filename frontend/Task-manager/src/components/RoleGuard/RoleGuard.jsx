import useProjectRole from "../../hooks/useProjectRole";

// Renders children only if the logged-in user's role in the CURRENT project is in
// `allow`. Role is always resolved per-project (useProjectRole), never globally.
const RoleGuard = ({ allow = [], children }) => {
  const { role } = useProjectRole();
  if (!role || !allow.includes(role)) return null;
  return children;
};

export default RoleGuard;
