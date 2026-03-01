import { Link, useLocation, useNavigate } from "react-router-dom";
import { clearSession } from "../lib/kai";

const navLinks = [
  { to: "/home", label: "Home" },
  { to: "/profile", label: "Profile" },
  { to: "/dashboard", label: "Dashboard" }
];

export default function TopNav() {
  const location = useLocation();
  const navigate = useNavigate();

  function logout() {
    clearSession();
    navigate("/");
  }

  return (
    <nav className="bg-blue-700 px-4 py-3 text-white">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between">
        <span className="text-lg font-semibold">Kai Placement Copilot</span>
        <div className="flex items-center gap-2">
          {navLinks.map((item) => {
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`rounded-md px-3 py-1.5 text-sm ${
                  active ? "bg-white text-blue-700" : "border border-white/50 text-white"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={logout}
            className="rounded-md bg-red-600 px-3 py-1.5 text-sm font-medium text-white"
          >
            Logout
          </button>
        </div>
      </div>
    </nav>
  );
}
