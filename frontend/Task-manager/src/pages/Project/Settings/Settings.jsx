import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import { Trash2 } from "lucide-react";
import usePageTitle from "../../../hooks/usePageTitle";
import useProjectRole from "../../../hooks/useProjectRole";
import Card from "../../../components/Card/Card";
import Input from "../../../components/Input/Input";
import Button from "../../../components/Button/Button";
import { createProjectSchema } from "../../../schemas/projectSchemas";
import { updateProjectThunk, deleteProjectThunk } from "../../../store/slices/projectsSlice";
import "./Settings.css";

const toInputDate = (value) => (value ? value.slice(0, 10) : "");

const ProjectSettings = () => {
  usePageTitle("Settings");
  const { projectId } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { isAdmin } = useProjectRole();
  const project = useSelector((state) => state.projects.current);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
    // Seeded once on mount from the already-loaded project (ProjectLayout guards
    // rendering until it's fetched). Resynced explicitly after a save below, rather
    // than via a reactive effect that could stomp in-progress edits — same fix as
    // Profile.jsx and TaskModal.jsx. `project` can still momentarily become null here
    // (deleting the project clears state.current a tick before navigate() unmounts
    // this component), so every field falls back safely instead of crashing on
    // `project.name`.
  } = useForm({
    resolver: zodResolver(createProjectSchema),
    defaultValues: {
      name: project?.name || "",
      description: project?.description || "",
      deadline: toInputDate(project?.deadline),
    },
  });

  const onSubmit = async (data) => {
    const result = await dispatch(updateProjectThunk({ projectId, data }));
    if (updateProjectThunk.fulfilled.match(result)) {
      reset({
        name: result.payload.name,
        description: result.payload.description || "",
        deadline: toInputDate(result.payload.deadline),
      });
    }
  };

  const handleDelete = async () => {
    const result = await dispatch(deleteProjectThunk(projectId));
    if (deleteProjectThunk.fulfilled.match(result)) {
      navigate("/dashboard");
    }
  };

  if (!isAdmin) {
    return <p className="text-muted">Only project admins can view settings.</p>;
  }

  return (
    <div className="project-settings">
      <Card as="form" onSubmit={handleSubmit(onSubmit)} className="project-settings__form">
        <h3>Project details</h3>
        <Input label="Project name" error={errors.name?.message} {...register("name")} />
        <Input label="Description" error={errors.description?.message} {...register("description")} />
        <Input label="Deadline" type="date" error={errors.deadline?.message} {...register("deadline")} />
        <Button type="submit" loading={isSubmitting}>
          Save changes
        </Button>
      </Card>

      <Card className="project-settings__danger">
        <h3>Danger zone</h3>
        <p className="text-muted">
          Deleting a project permanently removes it, its members, and all of its tasks.
        </p>
        {confirmingDelete ? (
          <div className="project-settings__confirm">
            <Button variant="danger" onClick={handleDelete}>
              Yes, delete this project
            </Button>
            <Button variant="secondary" onClick={() => setConfirmingDelete(false)}>
              Cancel
            </Button>
          </div>
        ) : (
          <Button variant="danger" onClick={() => setConfirmingDelete(true)}>
            <Trash2 size={14} />
            Delete project
          </Button>
        )}
      </Card>
    </div>
  );
};

export default ProjectSettings;
