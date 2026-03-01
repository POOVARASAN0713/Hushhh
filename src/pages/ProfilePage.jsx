import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import TopNav from "../components/TopNav";
import {
  API_BASE,
  getStoredProfile,
  getStoredUser,
  mapProfileToDbPayload,
  mapUserToLocalProfile,
  setStoredProfile,
  setStoredUser
} from "../lib/kai";

const DEPARTMENTS = ["CSE", "IT", "ECE", "EEE", "MECH", "CIVIL", "Other"];
const YEARS = ["1st Year", "2nd Year", "3rd Year", "4th Year"];

export default function ProfilePage() {
  const navigate = useNavigate();
  const [resumeFileName, setResumeFileName] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [savedSnapshot, setSavedSnapshot] = useState(null);
  const [lastUpdated, setLastUpdated] = useState("");
  const [form, setForm] = useState({
    name: "",
    role: "",
    dept: "CSE",
    year: "1st Year",
    image: "https://bootdey.com/img/Content/avatar/avatar7.png",
    linkedin: "",
    github: "",
    leetcode: "",
    resumeSummary: "",
    resumeName: ""
  });

  useEffect(() => {
    const user = getStoredUser();
    if (!user) {
      navigate("/login", { replace: true });
      return;
    }

    const stored = getStoredProfile();
    const fallback = mapUserToLocalProfile(user);
    const profile = stored || fallback;

    setForm((prev) => ({
      ...prev,
      ...profile,
      name: profile.name || user.fullname || "",
      image: profile.image || prev.image
    }));
    setResumeFileName(profile.resumeName || "");
    setSavedSnapshot({
      ...profile,
      name: profile.name || user.fullname || "",
      image: profile.image || "https://bootdey.com/img/Content/avatar/avatar7.png",
      resumeName: profile.resumeName || ""
    });

    const storedUpdatedAt = localStorage.getItem("kaiProfileLastUpdated") || "";
    setLastUpdated(storedUpdatedAt);
  }, [navigate]);

  const previewDeptYear = useMemo(() => `${form.dept || "Department"} | ${form.year || "Year"}`, [form.dept, form.year]);
  const hasPendingChanges = useMemo(() => {
    if (!savedSnapshot) return false;
    const current = JSON.stringify({ ...form, resumeName: resumeFileName || form.resumeName || "" });
    const saved = JSON.stringify({ ...savedSnapshot, resumeName: savedSnapshot.resumeName || "" });
    return current !== saved;
  }, [form, resumeFileName, savedSnapshot]);

  function onImageChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setForm((prev) => ({ ...prev, image: String(reader.result) }));
    reader.readAsDataURL(file);
  }

  function onResumeChange(event) {
    const file = event.target.files?.[0];
    const fileName = file?.name || "";
    setResumeFileName(fileName);
    setForm((prev) => ({ ...prev, resumeName: fileName }));
  }

  async function onSave() {
    const nextProfile = { ...form, resumeName: resumeFileName || form.resumeName };
    setIsSaving(true);
    setStoredProfile(nextProfile);

    const user = getStoredUser();
    if (!user?._id) {
      alert("Please login again to sync profile with database.");
      setIsSaving(false);
      return;
    }

    try {
      const payload = mapProfileToDbPayload(nextProfile, user.fullname);
      const response = await fetch(`${API_BASE}/updateProfile/${user._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const updatedUser = await response.json().catch(() => ({}));
      if (!response.ok) {
        alert(updatedUser.message || "Profile update failed in DB.");
        setIsSaving(false);
        return;
      }

      setStoredUser(updatedUser);
      const syncedProfile = mapUserToLocalProfile(updatedUser);
      setStoredProfile(syncedProfile);
      setForm((prev) => ({ ...prev, ...syncedProfile }));
      setResumeFileName(syncedProfile.resumeName || "");
      setSavedSnapshot(syncedProfile);

      const updatedAt = new Date().toLocaleString();
      localStorage.setItem("kaiProfileLastUpdated", updatedAt);
      setLastUpdated(updatedAt);

      if (nextProfile.resumeSummary) {
        localStorage.setItem("kaiSmartProfile", JSON.stringify({ skills: nextProfile.resumeSummary, hours: 7 }));
      }

      alert("Profile Updated Successfully!");
    } catch {
      alert("Server not reachable. Profile saved locally only.");
      setSavedSnapshot(nextProfile);

      const updatedAt = new Date().toLocaleString();
      localStorage.setItem("kaiProfileLastUpdated", updatedAt);
      setLastUpdated(updatedAt);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <TopNav />
      <div className="mx-auto grid w-full max-w-6xl gap-4 p-4 lg:grid-cols-3">
        <section className="rounded-xl bg-white p-4 shadow">
          <div className="flex flex-col items-center text-center">
            <img src={form.image} alt="Profile" className="h-36 w-36 rounded-full object-cover" />
            <h3 className="mt-3 text-xl font-semibold">{form.name || "Student Name"}</h3>
            <p className="text-sm text-slate-500">{form.role || "Preferred Role"}</p>
            <p className="text-sm text-slate-500">{previewDeptYear}</p>
          </div>

          <div className="mt-4 space-y-3">
            <div>
              <label className="mb-1 block text-sm font-medium">Resume (PDF)</label>
              <input type="file" accept="application/pdf" onChange={onResumeChange} className="w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm" />
              {resumeFileName && <p className="mt-1 text-xs text-slate-500">Selected: {resumeFileName}</p>}
            </div>
            <textarea
              rows={4}
              value={form.resumeSummary}
              onChange={(event) => setForm((prev) => ({ ...prev, resumeSummary: event.target.value }))}
              placeholder="Paste your resume summary / key bullet points for ATS analysis"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="url"
              value={form.linkedin}
              onChange={(event) => setForm((prev) => ({ ...prev, linkedin: event.target.value }))}
              placeholder="LinkedIn URL"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="url"
              value={form.github}
              onChange={(event) => setForm((prev) => ({ ...prev, github: event.target.value }))}
              placeholder="GitHub URL"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="url"
              value={form.leetcode}
              onChange={(event) => setForm((prev) => ({ ...prev, leetcode: event.target.value }))}
              placeholder="LeetCode URL"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </section>

        <section className="rounded-xl bg-white p-4 shadow lg:col-span-2">
          <div className="space-y-4">
            <div className={`rounded-md border px-3 py-2 text-sm ${hasPendingChanges ? "border-amber-300 bg-amber-50 text-amber-800" : "border-emerald-300 bg-emerald-50 text-emerald-800"}`}>
              {hasPendingChanges
                ? "You have unsaved profile changes. Click Update Profile to save image and details."
                : "Profile is up to date. Changes are saved only when you click Update Profile."}
            </div>
            {lastUpdated && <p className="text-sm text-slate-500">Last updated: {lastUpdated}</p>}
            <div>
              <label className="mb-1 block text-sm font-medium">Profile Photo</label>
              <input type="file" accept="image/*" onChange={onImageChange} className="w-full rounded-md border border-slate-300 px-2 py-1.5 text-sm" />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">Full Name</label>
              <input
                type="text"
                value={form.name}
                onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
                className="w-full rounded-md border border-slate-300 px-3 py-2"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">Preferred Role</label>
              <input
                type="text"
                value={form.role}
                onChange={(event) => setForm((prev) => ({ ...prev, role: event.target.value }))}
                className="w-full rounded-md border border-slate-300 px-3 py-2"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium">Department</label>
                <select
                  value={form.dept}
                  onChange={(event) => setForm((prev) => ({ ...prev, dept: event.target.value }))}
                  className="w-full rounded-md border border-slate-300 px-3 py-2"
                >
                  {DEPARTMENTS.map((dept) => (
                    <option key={dept}>{dept}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">Year</label>
                <select
                  value={form.year}
                  onChange={(event) => setForm((prev) => ({ ...prev, year: event.target.value }))}
                  className="w-full rounded-md border border-slate-300 px-3 py-2"
                >
                  {YEARS.map((year) => (
                    <option key={year}>{year}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={onSave}
                disabled={!hasPendingChanges || isSaving}
                className="rounded-md bg-green-600 px-4 py-2 font-medium text-white disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSaving ? "Updating..." : "Update Profile"}
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
