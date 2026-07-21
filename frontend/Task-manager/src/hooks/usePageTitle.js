import { useEffect } from "react";
import { useOutletContext } from "react-router-dom";

// Lets any page inside AppLayout set the Navbar's title without prop drilling —
// AppLayout owns the title state and passes the setter down via Outlet context.
const usePageTitle = (title) => {
  const context = useOutletContext();
  useEffect(() => {
    context?.setTitle(title);
  }, [title, context]);
};

export default usePageTitle;
