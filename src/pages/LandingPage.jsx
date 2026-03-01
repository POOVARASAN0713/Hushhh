import { Link } from "react-router-dom";

export default function LandingPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-r from-blue-900 to-blue-600 p-4">
      <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl">
        <h1 className="mb-1 text-center text-2xl font-bold text-slate-900">Kai Placement Copilot</h1>
        <p className="mb-6 text-center text-sm text-slate-500">Your smart companion for placement success</p>

        <Link to="/login" className="mb-3 block w-full rounded-md bg-blue-600 px-4 py-2 text-center font-medium text-white">
          Already a User? Login
        </Link>

        <Link to="/register" className="mb-3 block w-full rounded-md bg-green-600 px-4 py-2 text-center font-medium text-white">
          New to Kai? Register Now
        </Link>

        <div className="my-2 text-center text-xs text-slate-500">OR</div>

        <button
          type="button"
          className="flex w-full items-center justify-center gap-2 rounded-md border border-slate-300 px-4 py-2 text-slate-700"
        >
          <img src="https://img.icons8.com/color/48/google-logo.png" alt="Google" className="h-5 w-5" />
          Login with Google
        </button>
      </div>
    </main>
  );
}
