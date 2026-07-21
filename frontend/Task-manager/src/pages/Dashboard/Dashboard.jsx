import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Plus, FolderKanban } from "lucide-react";
import usePageTitle from "../../hooks/usePageTitle";
import { fetchMyProjectsThunk } from "../../store/slices/projectsSlice";
import Button from "../../components/Button/Button";
import ProjectCard from "./ProjectCard";
import CreateProjectModal from "./CreateProjectModal";
import "./Dashboard.css";

const Dashboard = () => {
  usePageTitle("My Projects");
  const dispatch = useDispatch();
  const { items: projects, status } = useSelector((state) => state.projects);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    dispatch(fetchMyProjectsThunk());
  }, [dispatch]);

  return (
    <div className="dashboard">
      <div className="dashboard__toolbar">
        <p className="text-muted">Every project you're a member of, across all your teams.</p>
        <Button onClick={() => setModalOpen(true)}>
          <Plus size={16} />
          Create Project
        </Button>
      </div>

      {status === "loading" && <p className="text-muted">Loading projects…</p>}

      {status === "succeeded" && projects.length === 0 && (
        <div className="dashboard__empty">
          <FolderKanban size={40} />
          <h3>No projects yet</h3>
          <p className="text-muted">Create your first project to start assigning tasks.</p>
          <Button onClick={() => setModalOpen(true)}>
            <Plus size={16} />
            Create Project
          </Button>
        </div>
      )}

      {projects.length > 0 && (
        <div className="dashboard__grid">
          {projects.map((project) => (
            <ProjectCard key={project._id} project={project} />
          ))}
        </div>
      )}

      <CreateProjectModal isOpen={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
};

export default Dashboard;
