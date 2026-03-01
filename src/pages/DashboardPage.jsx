import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import TopNav from "../components/TopNav";
import { defaultTasks, getStoredProfile, getStoredUser } from "../lib/kai";

export default function DashboardPage() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [tasks, setTasks] = useState([]);

  useEffect(() => {
    const storedUser = getStoredUser();
    if (!storedUser) {
      alert("Please login first!");
      navigate("/login", { replace: true });
      return;
    }

    setUser(storedUser);
    const savedTasks = JSON.parse(localStorage.getItem("kaiTasks") || "null");
    setTasks(savedTasks || defaultTasks);
  }, [navigate]);

  const profileComplete = useMemo(() => {
    const profile = getStoredProfile();
    return Boolean(profile && profile.name && profile.dept && profile.year && profile.role);
  }, [user]);

  const scoreData = useMemo(() => {
    if (!tasks.length) {
      return { finalScore: 0, suggestion: "Keep improving daily.", completed: false };
    }

    const done = tasks.filter((task) => task.done).length;
    const taskScore = Math.round((done / tasks.length) * 100);
    const profileBonus = profileComplete ? 20 : 0;
    const finalScore = Math.min(100, Math.round(taskScore * 0.8 + profileBonus));

    let suggestion = "Keep improving daily.";
    if (finalScore >= 70 && finalScore < 100) suggestion = "Great progress! Finish remaining tasks.";
    if (finalScore === 100) suggestion = "Excellent! You are fully ready for this cycle.";

    return { finalScore, suggestion, completed: done === tasks.length && profileComplete };
  }, [tasks, profileComplete]);

  useEffect(() => {
    if (tasks.length) {
      localStorage.setItem("kaiTasks", JSON.stringify(tasks));
    }
  }, [tasks]);

  function completeTask(index) {
    setTasks((prev) => prev.map((task, idx) => (idx === index ? { ...task, done: true } : task)));
  }

  function completeAll() {
    setTasks((prev) => prev.map((task) => ({ ...task, done: true })));
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <TopNav />
      <div className="mx-auto w-full max-w-6xl p-4">
        <h2 className="text-2xl font-semibold">Welcome, {user?.fullname || "Student"} 👋</h2>
        <p className="text-slate-500">{user?.email || ""}</p>

        {!profileComplete && (
          <div className="mt-3 rounded-md border border-amber-300 bg-amber-100 px-4 py-3 text-sm text-amber-900">
            Complete your profile in the Profile page to generate performance dashboard.
          </div>
        )}

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <section className="rounded-xl bg-white p-4 shadow">
            <h3 className="text-lg font-semibold">Placement Readiness</h3>
            <div
              className="mx-auto my-4 flex h-36 w-36 items-center justify-center rounded-full"
              style={{ background: `conic-gradient(#4f8cff ${scoreData.finalScore}%, #e5e7eb 0%)` }}
            >
              <div className="flex h-24 w-24 items-center justify-center rounded-full bg-white text-2xl font-bold text-slate-900">
                {scoreData.finalScore}%
              </div>
            </div>
            <p className="text-center text-sm text-slate-600">{scoreData.suggestion}</p>
            <p className={`text-center font-semibold ${scoreData.completed ? "text-green-600" : "text-red-600"}`}>
              Dashboard Status: {scoreData.completed ? "Completed ✅" : "In Progress"}
            </p>
          </section>

          <section className="rounded-xl bg-white p-4 shadow">
            <h3 className="text-lg font-semibold">Today&apos;s Tasks</h3>
            <div className="mt-3 space-y-2">
              {tasks.map((task, index) => (
                <div key={task.title} className="flex items-center justify-between border-b border-slate-200 py-2 text-sm">
                  <span>{task.title}</span>
                  {task.done ? (
                    <span className="font-bold text-green-600">✔</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => completeTask(index)}
                      className="rounded-md bg-green-600 px-3 py-1 text-xs font-medium text-white"
                    >
                      Done
                    </button>
                  )}
                </div>
              ))}
            </div>
            <button type="button" onClick={completeAll} className="mt-3 w-full rounded-md bg-blue-600 px-4 py-2 font-medium text-white">
              Mark All Complete
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
