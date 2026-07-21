import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useParams } from "react-router-dom";
import { UserPlus, X } from "lucide-react";
import usePageTitle from "../../../hooks/usePageTitle";
import useAuth from "../../../hooks/useAuth";
import useProjectRole from "../../../hooks/useProjectRole";
import { fetchMembersThunk, changeRoleThunk, removeMemberThunk } from "../../../store/slices/membersSlice";
import Card from "../../../components/Card/Card";
import Avatar from "../../../components/Avatar/Avatar";
import Badge from "../../../components/Badge/Badge";
import Button from "../../../components/Button/Button";
import RoleGuard from "../../../components/RoleGuard/RoleGuard";
import InviteMemberModal from "./InviteMemberModal";
import "./Members.css";

const ROLES = ["employee", "manager", "admin"];
const roleBadgeVariant = { admin: "primary", manager: "secondary", employee: "neutral" };

const Members = () => {
  usePageTitle("Members");
  const { projectId } = useParams();
  const dispatch = useDispatch();
  const { user } = useAuth();
  const { isAdmin, isAdminOrManager } = useProjectRole();
  const members = useSelector((state) => state.members.items);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    dispatch(fetchMembersThunk(projectId));
  }, [projectId, dispatch]);

  return (
    <div className="members-page">
      <div className="members-page__toolbar">
        <p className="text-muted">Everyone with access to this project.</p>
        <RoleGuard allow={["admin", "manager"]}>
          <Button onClick={() => setModalOpen(true)}>
            <UserPlus size={16} />
            Invite Member
          </Button>
        </RoleGuard>
      </div>

      <Card className="members-page__list">
        {members.map((member) => (
          <div key={member._id} className="member-row">
            <Avatar name={member.user.name} src={member.user.avatarUrl} size={36} />
            <div className="member-row__info">
              <p>{member.user.name}</p>
              <span className="text-subtle">{member.user.email}</span>
            </div>

            {isAdmin ? (
              <select
                className="member-row__role-select"
                value={member.role}
                onChange={(event) =>
                  dispatch(
                    changeRoleThunk({ projectId, memberId: member._id, role: event.target.value })
                  )
                }
              >
                {ROLES.map((role) => (
                  <option key={role} value={role}>
                    {role.charAt(0).toUpperCase() + role.slice(1)}
                  </option>
                ))}
              </select>
            ) : (
              <Badge variant={roleBadgeVariant[member.role]}>{member.role}</Badge>
            )}

            {isAdminOrManager && member.user._id !== user._id && (
              <button
                className="member-row__remove"
                onClick={() => dispatch(removeMemberThunk({ projectId, memberId: member._id }))}
                aria-label="Remove member"
              >
                <X size={16} />
              </button>
            )}
          </div>
        ))}
      </Card>

      <InviteMemberModal isOpen={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
};

export default Members;
