import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { FolderKanban } from "lucide-react";
import Button from "../../components/Button/Button";
import { getInviteRequest } from "../../services/api/inviteApi";
import { setPendingInvite } from "../../utils/inviteRedirect";
import { extractErrorMessage } from "../../utils/errorMessage";
import "./AcceptInvite.css";

const AcceptInvite = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const [invite, setInvite] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    getInviteRequest(token)
      .then((res) => setInvite(res.data.invite))
      .catch((err) => setError(extractErrorMessage(err)));
  }, [token]);

  const goTo = (path) => {
    setPendingInvite(invite.email, invite.projectId);
    navigate(path);
  };

  if (error) {
    return (
      <div className="accept-invite">
        <FolderKanban size={28} />
        <h2>Invite not found</h2>
        <p className="text-muted">{error}</p>
        <Button onClick={() => navigate("/login")}>Go to login</Button>
      </div>
    );
  }

  if (!invite) {
    return <div className="accept-invite">Loading invite…</div>;
  }

  return (
    <div className="accept-invite">
      <FolderKanban size={28} />
      <h2>You're invited to {invite.projectName}</h2>
      <p className="text-muted">
        Join as <strong>{invite.role}</strong> using <strong>{invite.email}</strong>. Sign up if
        you're new, or log in if you already have an account with that email.
      </p>
      <div className="accept-invite__actions">
        <Button onClick={() => goTo("/signup")}>Sign up</Button>
        <Button variant="secondary" onClick={() => goTo("/login")}>
          Log in
        </Button>
      </div>
    </div>
  );
};

export default AcceptInvite;
