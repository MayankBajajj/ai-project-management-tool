import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Search } from "lucide-react";
import Modal from "../../components/Modal/Modal";
import Avatar from "../../components/Avatar/Avatar";
import useAuth from "../../hooks/useAuth";
import { startDmThunk, fetchConversationsThunk } from "../../store/slices/chatSlice";
import "./NewDmModal.css";

// Restricted to this project's members — a DM can only ever be started with someone
// you already share a project with, never a global user search.
const NewDmModal = ({ isOpen, onClose, onNavigate }) => {
  const dispatch = useDispatch();
  const { user } = useAuth();
  const members = useSelector((state) => state.members.items);
  const [query, setQuery] = useState("");

  const candidates = members
    .filter((m) => m.user._id !== user._id)
    .filter((m) => {
      const q = query.trim().toLowerCase();
      if (!q) return true;
      return m.user.name.toLowerCase().includes(q) || m.user.email.toLowerCase().includes(q);
    });

  const handlePick = async (member) => {
    const result = await dispatch(startDmThunk(member.user._id));
    if (startDmThunk.fulfilled.match(result)) {
      await dispatch(fetchConversationsThunk());
      onNavigate(result.payload);
      setQuery("");
      onClose();
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Message a project member">
      <div className="new-dm">
        <div className="new-dm__search">
          <Search size={16} />
          <input
            className="input-field__control"
            placeholder="Search this project's members"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            autoFocus
          />
        </div>
        <ul className="new-dm__results">
          {candidates.map((member) => (
            <li key={member.user._id} onClick={() => handlePick(member)}>
              <Avatar name={member.user.name} src={member.user.avatarUrl} size={30} />
              <div>
                <p>{member.user.name}</p>
                <span className="text-subtle">{member.user.email}</span>
              </div>
            </li>
          ))}
          {candidates.length === 0 && <li className="text-subtle">No matching members</li>}
        </ul>
      </div>
    </Modal>
  );
};

export default NewDmModal;
