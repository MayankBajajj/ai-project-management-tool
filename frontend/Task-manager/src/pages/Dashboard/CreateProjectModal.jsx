import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import Modal from "../../components/Modal/Modal";
import Input from "../../components/Input/Input";
import Button from "../../components/Button/Button";
import MemberInviter from "../../components/MemberInviter/MemberInviter";
import { createProjectSchema } from "../../schemas/projectSchemas";
import { createProjectThunk } from "../../store/slices/projectsSlice";
import "./CreateProjectModal.css";

const CreateProjectModal = ({ isOpen, onClose }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  // Two-step flow: fill in project details, then (optionally) invite teammates
  // right away instead of having to find the Members tab afterward.
  const [createdProject, setCreatedProject] = useState(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(createProjectSchema) });

  const onSubmit = async (data) => {
    const result = await dispatch(createProjectThunk(data));
    if (createProjectThunk.fulfilled.match(result)) {
      reset();
      setCreatedProject(result.payload);
    }
  };

  const handleClose = () => {
    setCreatedProject(null);
    onClose();
  };

  const handleGoToProject = () => {
    const projectId = createdProject._id;
    setCreatedProject(null);
    onClose();
    navigate(`/projects/${projectId}/board`);
  };

  if (createdProject) {
    return (
      <Modal isOpen={isOpen} onClose={handleClose} title={`Invite people to "${createdProject.name}"`}>
        <MemberInviter projectId={createdProject._id} />
        <Button variant="ghost" onClick={handleGoToProject} className="create-project-form__done">
          Done, take me to the project
        </Button>
      </Modal>
    );
  }

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Create a project">
      <form onSubmit={handleSubmit(onSubmit)} className="create-project-form">
        <Input label="Project name" placeholder="Launch Website" error={errors.name?.message} {...register("name")} />
        <Input label="Description" placeholder="What is this project about?" error={errors.description?.message} {...register("description")} />
        <Input label="Deadline" type="date" error={errors.deadline?.message} {...register("deadline")} />
        <Button type="submit" loading={isSubmitting}>
          Create project
        </Button>
      </form>
    </Modal>
  );
};

export default CreateProjectModal;
