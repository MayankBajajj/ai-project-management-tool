import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Navigate, Outlet, useParams } from "react-router-dom";
import { fetchProjectThunk, clearCurrentProject } from "../../../store/slices/projectsSlice";
import usePageTitle from "../../../hooks/usePageTitle";
import "./ProjectLayout.css";

// Loads the project + the logged-in user's ProjectMember role once per project id,
// then exposes it to the Board/Members/Settings tabs via useProjectRole().
const ProjectLayout = () => {
  const { projectId } = useParams();
  const dispatch = useDispatch();
  const { current, currentStatus } = useSelector((state) => state.projects);

  useEffect(() => {
    dispatch(fetchProjectThunk(projectId));
    return () => dispatch(clearCurrentProject());
  }, [projectId, dispatch]);

  usePageTitle(current?.name || "Project");

  if (currentStatus === "loading" || currentStatus === "idle") {
    return <div className="project-layout__loading">Loading project…</div>;
  }

  if (currentStatus === "failed") {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
};

export default ProjectLayout;
