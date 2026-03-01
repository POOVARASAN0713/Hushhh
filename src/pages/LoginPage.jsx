import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { API_BASE, getStoredUser, mapUserToLocalProfile, setStoredProfile, setStoredUser } from "../lib/kai";

export default function LoginPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });

  useEffect(() => {
    if (getStoredUser()) {
      navigate("/profile", { replace: true });
    }
  }, [navigate]);

  async function onSubmit(event) {
    event.preventDefault();

    try {
      const response = await fetch(`${API_BASE}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form)
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.user) {
        alert(data.message || "Invalid Email or Password!");
        return;
      }

      setStoredUser(data.user);
      setStoredProfile(mapUserToLocalProfile(data.user));

      if (!localStorage.getItem("kaiSmartProfile")) {
        localStorage.setItem("kaiSmartProfile", JSON.stringify({ skills: data.user.resumeSummary || "", hours: 7 }));
      }

      alert("Login Successful!");
      navigate("/profile");
    } catch {
      alert("Server not reachable. Please run backend server.");
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
      <div className="w-full max-w-md rounded-xl bg-white p-6 shadow">
        <h2 className="mb-5 text-center text-2xl font-semibold">Kai Placement Copilot</h2>
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium">Email</label>
            <input
              type="email"
              value={form.email}
              onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))}
              pattern="^[a-zA-Z0-9._%+-]+@kpriet\.ac\.in$"
              title="Only @kpriet.ac.in email allowed"
              required
              className="w-full rounded-md border border-slate-300 px-3 py-2 outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">Password</label>
            <input
              type="password"
              value={form.password}
              onChange={(event) => setForm((prev) => ({ ...prev, password: event.target.value }))}
              minLength={6}
              required
              className="w-full rounded-md border border-slate-300 px-3 py-2 outline-none focus:border-blue-500"
            />
          </div>

          <button type="submit" className="w-full rounded-md bg-blue-600 px-4 py-2 font-medium text-white">
            Login
          </button>
        </form>
        <p className="mt-4 text-center text-sm text-slate-600">
          New user? <Link to="/register" className="text-blue-600">Create account</Link>
        </p>
      </div>
    </main>
  );
}
