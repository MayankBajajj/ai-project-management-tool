import { useSelector } from "react-redux";

// Reads the logged-in user's role for the currently loaded project — always
// per-project, never a global role. Returns null until the project has loaded.
const useProjectRole = () => {
  const myRole = useSelector((state) => state.projects.current?.myRole ?? null);
  return {
    role: myRole,
    isAdmin: myRole === "admin",
    isManager: myRole === "manager",
    isAdminOrManager: myRole === "admin" || myRole === "manager",
  };
};

export default useProjectRole;
