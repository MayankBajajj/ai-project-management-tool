import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";
import usePageTitle from "../../hooks/usePageTitle";
import useAuth from "../../hooks/useAuth";
import Card from "../../components/Card/Card";
import Button from "../../components/Button/Button";
import { logoutThunk } from "../../store/slices/authSlice";
import "./AccountSettings.css";

const AccountSettings = () => {
  usePageTitle("Account Settings");
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useAuth();

  const handleLogout = async () => {
    await dispatch(logoutThunk());
    navigate("/login");
  };

  return (
    <div className="account-settings">
      <Card className="account-settings__card">
        <h3>Signed in as</h3>
        <p className="text-muted">{user?.email}</p>
      </Card>

      <Card className="account-settings__card">
        <h3>Session</h3>
        <p className="text-muted">Sign out of your account on this device.</p>
        <Button variant="danger" onClick={handleLogout}>
          <LogOut size={14} />
          Log out
        </Button>
      </Card>
    </div>
  );
};

export default AccountSettings;
