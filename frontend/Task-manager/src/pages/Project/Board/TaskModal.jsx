import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useDispatch } from "react-redux";
import Modal from "../../../components/Modal/Modal";
import Input from "../../../components/Input/Input";
import Button from "../../../components/Button/Button";
import AssigneePicker from "../../../components/AssigneePicker/AssigneePicker";
import useAuth from "../../../hooks/useAuth";
import useProjectRole from "../../../hooks/useProjectRole";
import { taskFormSchema } from "../../../schemas/taskSchemas";
import { createTaskThunk } from "../../../store/slices/tasksSlice";
import "./TaskModal.css";

// Creation only — viewing/editing an existing task now lives on the dedicated Task
// Details page (/projects/:projectId/tasks/:taskId), not a modal.
const TaskModal = ({ isOpen, onClose, projectId, members }) => {
  const dispatch = useDispatch();
  const { user } = useAuth();
  const { isAdminOrManager } = useProjectRole();
  const isEmployeeRestricted = !isAdminOrManager;

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(taskFormSchema) });

  useEffect(() => {
    if (!isOpen) return;
    reset({
      title: "",
      description: "",
      priority: "medium",
      dueDate: "",
      assignedTo: isEmployeeRestricted ? user._id : "",
    });
  }, [isOpen, isEmployeeRestricted, user._id, reset]);

  const onSubmit = async (data) => {
    const payload = { ...data, assignedTo: data.assignedTo || undefined };
    const result = await dispatch(createTaskThunk({ projectId, data: payload }));
    if (createTaskThunk.fulfilled.match(result)) onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="New task">
      <form onSubmit={handleSubmit(onSubmit)} className="task-form">
        <Input label="Title" error={errors.title?.message} {...register("title")} />
        <Input label="Description" error={errors.description?.message} {...register("description")} />

        <div className="task-form__row">
          <div className="input-field">
            <label className="input-field__label">Priority</label>
            <select className="input-field__control" {...register("priority")}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
          <Input label="Due date" type="date" error={errors.dueDate?.message} {...register("dueDate")} />
        </div>

        <div className="input-field">
          <label className="input-field__label">Assignee</label>
          <AssigneePicker
            members={members}
            value={watch("assignedTo")}
            onChange={(userId) => setValue("assignedTo", userId, { shouldDirty: true })}
            disabled={isEmployeeRestricted}
            disabledHint={isEmployeeRestricted ? "Members can only assign tasks to themselves." : null}
          />
        </div>

        <div className="task-form__actions">
          <Button type="submit" loading={isSubmitting}>
            Create task
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default TaskModal;
