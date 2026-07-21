import { useNavigate } from "react-router-dom";
import { CalendarDays } from "lucide-react";
import Card from "../../components/Card/Card";
import Badge from "../../components/Badge/Badge";
import "./ProjectCard.css";

const roleBadgeVariant = { admin: "primary", manager: "secondary", employee: "neutral" };

const ProjectCard = ({ project }) => {
  const navigate = useNavigate();

  return (
    <Card className="project-card" onClick={() => navigate(`/projects/${project._id}/board`)}>
      <div className="project-card__header">
        <h3>{project.name}</h3>
        <Badge variant={roleBadgeVariant[project.myRole] || "neutral"}>{project.myRole}</Badge>
      </div>
      {project.description && <p className="text-muted project-card__desc">{project.description}</p>}
      {project.deadline && (
        <div className="project-card__meta">
          <CalendarDays size={14} />
          <span>{new Date(project.deadline).toLocaleDateString()}</span>
        </div>
      )}
    </Card>
  );
};

export default ProjectCard;
