import { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import Avatar from "../Avatar/Avatar";
import "./AssigneePicker.css";

// Type-to-filter combobox over an already-loaded project member list (no network
// calls) — lets you find the right person by name or email instead of scrolling a
// plain <select>. `value` is the assignee's userId; `onChange` receives the new
// userId ("" for unassigned).
const AssigneePicker = ({ members, value, onChange, disabled, disabledHint }) => {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);

  const selectedMember = members.find((m) => m.user._id === value);

  // Keep the visible text in sync when the value changes from outside (e.g. the
  // form resetting to load a different task), without fighting the user's typing.
  useEffect(() => {
    setQuery(selectedMember ? selectedMember.user.name : "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filtered = members.filter((m) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return m.user.name.toLowerCase().includes(q) || m.user.email.toLowerCase().includes(q);
  });

  const handleSelect = (member) => {
    onChange(member.user._id);
    setQuery(member.user.name);
    setOpen(false);
  };

  const handleClear = (event) => {
    event.stopPropagation();
    onChange("");
    setQuery("");
  };

  return (
    <div className="assignee-picker" ref={wrapperRef}>
      <div className="assignee-picker__input-wrap">
        <Search size={14} />
        <input
          className="input-field__control"
          placeholder="Search member by name or email"
          value={query}
          disabled={disabled}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
            if (value) onChange("");
          }}
          onFocus={() => setOpen(true)}
        />
        {value && !disabled && (
          <button
            type="button"
            className="assignee-picker__clear"
            onClick={handleClear}
            aria-label="Clear assignee"
          >
            <X size={14} />
          </button>
        )}
      </div>

      {open && !disabled && (
        <ul className="assignee-picker__results">
          <li
            className="assignee-picker__unassigned"
            onClick={() => {
              onChange("");
              setQuery("");
              setOpen(false);
            }}
          >
            Unassigned
          </li>
          {filtered.map((member) => (
            <li key={member.user._id} onClick={() => handleSelect(member)}>
              <Avatar name={member.user.name} src={member.user.avatarUrl} size={24} />
              <div>
                <p>{member.user.name}</p>
                <span className="text-subtle">{member.user.email}</span>
              </div>
            </li>
          ))}
          {filtered.length === 0 && <li className="assignee-picker__empty">No matching member</li>}
        </ul>
      )}

      {disabledHint && <span className="text-subtle">{disabledHint}</span>}
    </div>
  );
};

export default AssigneePicker;
