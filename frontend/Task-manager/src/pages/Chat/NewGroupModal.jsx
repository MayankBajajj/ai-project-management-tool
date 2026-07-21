import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import Modal from "../../components/Modal/Modal";
import Input from "../../components/Input/Input";
import Button from "../../components/Button/Button";
import Avatar from "../../components/Avatar/Avatar";
import useAuth from "../../hooks/useAuth";
import { createGroupThunk } from "../../store/slices/chatSlice";
import "./NewGroupModal.css";

// Any project member can spin up a custom sub-group scoped to a subset of the
// project's members — e.g. just the frontend folks — separate from the one
// automatic all-hands project chat.
const NewGroupModal = ({ isOpen, onClose, projectId, onCreated }) => {
  const dispatch = useDispatch();
  const { user } = useAuth();
  const members = useSelector((state) => state.members.items);
  const [name, setName] = useState("");
  const [selected, setSelected] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const toggleMember = (userId) => {
    setSelected((prev) => (prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!name.trim() || selected.length === 0) return;
    setSubmitting(true);
    const result = await dispatch(createGroupThunk({ projectId, name: name.trim(), memberIds: selected }));
    setSubmitting(false);
    if (createGroupThunk.fulfilled.match(result)) {
      onCreated(result.payload._id);
      setName("");
      setSelected([]);
      onClose();
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="New custom group">
      <form className="new-group" onSubmit={handleSubmit}>
        <Input label="Group name" placeholder="Frontend team" value={name} onChange={(e) => setName(e.target.value)} />

        <div className="input-field">
          <label className="input-field__label">Members</label>
          <ul className="new-group__members">
            {members
              .filter((m) => m.user._id !== user._id)
              .map((member) => (
                <li key={member.user._id} onClick={() => toggleMember(member.user._id)}>
                  <input type="checkbox" checked={selected.includes(member.user._id)} readOnly />
                  <Avatar name={member.user.name} src={member.user.avatarUrl} size={26} />
                  <span>{member.user.name}</span>
                </li>
              ))}
          </ul>
        </div>

        <Button type="submit" loading={submitting} disabled={!name.trim() || selected.length === 0}>
          Create group
        </Button>
      </form>
    </Modal>
  );
};

export default NewGroupModal;
