import { useSelector } from "react-redux";

const useAuth = () => {
  const { user, status, initialized } = useSelector((state) => state.auth);
  return { user, isAuthenticated: Boolean(user), status, initialized };
};

export default useAuth;
