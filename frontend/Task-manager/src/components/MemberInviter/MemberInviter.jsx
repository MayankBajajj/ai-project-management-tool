import { useState } from "react";
import { useDispatch } from "react-redux";
import { Search, Copy, Check, Mail } from "lucide-react";
import toast from "react-hot-toast";
import Avatar from "../Avatar/Avatar";
import Button from "../Button/Button";
import { searchUsersRequest } from "../../services/api/userApi";
import { createInviteRequest } from "../../services/api/inviteApi";
import { addMemberThunk } from "../../store/slices/membersSlice";
import { extractErrorMessage } from "../../utils/errorMessage";
import "./MemberInviter.css";

const ROLES = ["employee", "manager", "admin"];
const EMAIL_RE = /\S+@\S+\.\S+/;

// Shared "add someone to this project" widget, used from the Members page and from
// the Create Project flow. Handles both cases behind one search box:
//  - the email/name matches an existing user -> add them as a member immediately
//  - the email doesn't match anyone yet -> create a pending invite + shareable link,
//    they're joined automatically the moment they sign up or log in with that email
const MemberInviter = ({ projectId, onMemberAdded }) => {
  const dispatch = useDispatch();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [role, setRole] = useState("employee");
  const [submitting, setSubmitting] = useState(false);
  const [inviteLink, setInviteLink] = useState(null);
  const [copied, setCopied] = useState(false);

  const handleSearch = async (value) => {
    setQuery(value);
    setSelectedUser(null);
    setInviteLink(null);
    if (!value.trim()) {
      setResults([]);
      return;
    }
    const res = await searchUsersRequest(value.trim());
    setResults(res.data.users);
  };

  const handleAddExisting = async () => {
    setSubmitting(true);
    const result = await dispatch(addMemberThunk({ projectId, userId: selectedUser._id, role }));
    setSubmitting(false);
    if (addMemberThunk.fulfilled.match(result)) {
      resetAndClose();
    }
  };

  const handleInviteByEmail = async () => {
    setSubmitting(true);
    try {
      const res = await createInviteRequest(projectId, { email: query.trim(), role });
      if (res.data.type === "member") {
        toast.success("Added to project");
        onMemberAdded?.();
        resetAndClose();
      } else {
        const link = `${window.location.origin}/invite/${res.data.invite.token}`;
        setInviteLink(link);
        toast.success("Invite created — share the link below");
      }
    } catch (error) {
      toast.error(extractErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const resetAndClose = () => {
    setQuery("");
    setResults([]);
    setSelectedUser(null);
    setRole("employee");
    setInviteLink(null);
    onMemberAdded?.();
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(inviteLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const queryLooksLikeEmail = EMAIL_RE.test(query.trim());

  if (inviteLink) {
    return (
      <div className="member-inviter">
        <div className="member-inviter__link-box">
          <Mail size={16} />
          <p>
            No account exists for <strong>{query}</strong> yet. Share this link — they'll join as{" "}
            <strong>{role}</strong> the moment they sign up or log in with that email.
          </p>
          <div className="member-inviter__link-row">
            <input className="input-field__control" readOnly value={inviteLink} />
            <Button variant="secondary" onClick={handleCopy}>
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? "Copied" : "Copy"}
            </Button>
          </div>
        </div>
        <Button variant="ghost" onClick={resetAndClose}>
          Done
        </Button>
      </div>
    );
  }

  return (
    <div className="member-inviter">
      <div className="input-field">
        <label className="input-field__label">Search by name or email</label>
        <div className="member-inviter__search">
          <Search size={16} />
          <input
            className="input-field__control"
            placeholder="jane@company.com"
            value={query}
            onChange={(event) => handleSearch(event.target.value)}
          />
        </div>
      </div>

      {results.length > 0 && !selectedUser && (
        <ul className="member-inviter__results">
          {results.map((user) => (
            <li key={user._id} onClick={() => setSelectedUser(user)}>
              <Avatar name={user.name} src={user.avatarUrl} size={28} />
              <div>
                <p>{user.name}</p>
                <span className="text-subtle">{user.email}</span>
              </div>
            </li>
          ))}
        </ul>
      )}

      {selectedUser && (
        <div className="member-inviter__selected">
          <Avatar name={selectedUser.name} src={selectedUser.avatarUrl} size={32} />
          <div>
            <p>{selectedUser.name}</p>
            <span className="text-subtle">{selectedUser.email}</span>
          </div>
        </div>
      )}

      {query.trim() && results.length === 0 && !selectedUser && (
        <p className="text-subtle member-inviter__no-match">
          No account found for "{query}".{" "}
          {queryLooksLikeEmail
            ? "You can still invite this email below."
            : "Try searching by their full email address to invite them."}
        </p>
      )}

      <div className="input-field">
        <label className="input-field__label">Role</label>
        <select
          className="input-field__control"
          value={role}
          onChange={(event) => setRole(event.target.value)}
        >
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {r.charAt(0).toUpperCase() + r.slice(1)}
            </option>
          ))}
        </select>
      </div>

      {selectedUser ? (
        <Button onClick={handleAddExisting} loading={submitting}>
          Add to project
        </Button>
      ) : (
        <Button onClick={handleInviteByEmail} disabled={!queryLooksLikeEmail} loading={submitting}>
          <Mail size={14} />
          Invite by email
        </Button>
      )}
    </div>
  );
};

export default MemberInviter;
