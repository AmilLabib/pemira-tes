import { Outlet, useLocation } from "react-router";
import Nav from "../../components/WebVote/Common/Nav";

const Layout: React.FC = () => {
  const { pathname } = useLocation();
  const hideNav =
    pathname === "/xK9mP2vL5nQ8wR4zB7j1/sertif" || pathname.startsWith("/xK9mP2vL5nQ8wR4zB7j1/sertif/");

  return (
    <>
      {!hideNav && <Nav />}
      <Outlet />
    </>
  );
};

export default Layout;
