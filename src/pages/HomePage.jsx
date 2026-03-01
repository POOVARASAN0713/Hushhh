import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import TopNav from "../components/TopNav";
import {
  analyzeResumeImprovements,
  analyzeResumeATS,
  buildAIRecommendations,
  buildShareText,
  calculateReadinessScore,
  fetchAiResumeInsights,
  fetchAiResumeQuiz,
  fetchAiResumeQuizResult,
  getActionPlan,
  getQuestions,
  getResumeTips,
  getSmartProfileFromSavedData,
  getStoredUser,
  isProfileComplete
} from "../lib/kai";

export default function HomePage() {
  const navigate = useNavigate();
  const [userName, setUserName] = useState("Student");
  const [isGenerating, setIsGenerating] = useState(false);
  const [isQuizLoading, setIsQuizLoading] = useState(false);
  const [isQuizSubmitting, setIsQuizSubmitting] = useState(false);
  const [quizState, setQuizState] = useState({ questions: [], answers: {}, result: null, error: "" });
  const [profileStatus, setProfileStatus] = useState({ title: "Profile Status", text: "Checking profile completeness..." });
  const [analysis, setAnalysis] = useState({
    actionPlan: [],
    resumeTips: [],
    atsScore: "--",
    atsFindings: [],
    resumeStrengths: [],
    resumeImprovements: [],
    questions: [],
    recommendations: [],
    readinessScore: 0,
    readinessSummary: "Fill smart input form and generate your card.",
    cardStudentName: "Student",
    cardRole: "Target Role",
    shareText: "",
    profileMissing: [],
    analysisMode: "Rule-based"
  });

  useEffect(() => {
    const user = getStoredUser();
    if (!user) {
      navigate("/login", { replace: true });
      return;
    }
    setUserName(user.fullname || "Student");
    runDashboardAnalysis(false);
  }, [navigate]);

  const checklistKey = useMemo(() => {
    const profile = getSmartProfileFromSavedData();
    if (!profile) return "";
    return `kaiChecklist_${profile.role}_${profile.year}_${profile.branch}`;
  }, [analysis.cardRole, analysis.cardStudentName]);

  async function runDashboardAnalysis(showAlert) {
    const profile = getSmartProfileFromSavedData();
    const status = isProfileComplete(profile);

    if (!status.complete || !profile) {
      setProfileStatus({ title: "Profile Incomplete", text: `Missing: ${status.missing.join(", ")}` });
      setAnalysis((prev) => ({
        ...prev,
        actionPlan: [],
        resumeTips: [],
        atsScore: "--",
        atsFindings: [],
        resumeStrengths: [],
        resumeImprovements: [],
        questions: [],
        recommendations: [],
        readinessScore: 0,
        readinessSummary: "Complete profile to generate readiness analysis.",
        shareText: "",
        profileMissing: status.missing,
        analysisMode: "Rule-based"
      }));

      if (showAlert) {
        alert("Complete your profile first to unlock dashboard analysis.");
      }
      return;
    }

    setIsGenerating(true);

    const ruleAts = analyzeResumeATS(profile);
    const ruleInsights = analyzeResumeImprovements(profile);
    const fallbackPlan = getActionPlan(profile);
    const checks = JSON.parse(localStorage.getItem(`kaiChecklist_${profile.role}_${profile.year}_${profile.branch}`) || "[]");

    let ats = ruleAts;
    let resumeInsights = ruleInsights;
    let recommendations = [];
    let actionPlan = fallbackPlan;
    let analysisMode = "Rule-based";

    try {
      const ai = await fetchAiResumeInsights(profile);
      if (ai.atsScore > 0) {
        ats = { ...ruleAts, score: ai.atsScore };
      }
      if (ai.strengths.length || ai.improvements.length) {
        resumeInsights = {
          strengths: ai.strengths.length ? ai.strengths : ruleInsights.strengths,
          improvementAreas: ai.improvements.length ? ai.improvements : ruleInsights.improvementAreas
        };
      }
      recommendations = ai.recommendations;
      if (ai.sevenDayPlan.length === 7) {
        actionPlan = fallbackPlan.map((item, index) => ({
          ...item,
          task: `Day ${index + 1}: ${ai.sevenDayPlan[index]}`
        }));
      }
      analysisMode = "AI-powered";
    } catch (_error) {
      recommendations = buildAIRecommendations(profile, ats, calculateReadinessScore(profile, ats.score));
    }

    const readinessScore = calculateReadinessScore(profile, ats.score);
    const shareText = buildShareText(profile, ats.score, readinessScore);

    if (!recommendations.length) {
      recommendations = buildAIRecommendations(profile, ats, readinessScore);
    }

    setProfileStatus({ title: "Profile Complete", text: "Using your profile details for personalized analysis." });
    setAnalysis({
      actionPlan: actionPlan.map((item, index) => ({ ...item, checked: Boolean(checks[index]) })),
      resumeTips: getResumeTips(profile),
      atsScore: String(ats.score),
      atsFindings: ats.findings,
      resumeStrengths: resumeInsights.strengths,
      resumeImprovements: resumeInsights.improvementAreas,
      questions: getQuestions(profile.role),
      recommendations,
      readinessScore,
      readinessSummary: `You are ${readinessScore}% placement-ready for ${profile.role}. Keep consistent practice for the next 2 weeks.`,
      cardStudentName: profile.studentName,
      cardRole: profile.role,
      shareText,
      profileMissing: [],
      analysisMode
    });

    setIsGenerating(false);
  }

  function togglePlanCheck(index) {
    if (!checklistKey) return;
    setAnalysis((prev) => {
      const next = prev.actionPlan.map((item, idx) => (idx === index ? { ...item, checked: !item.checked } : item));
      localStorage.setItem(checklistKey, JSON.stringify(next.map((item) => item.checked)));
      return { ...prev, actionPlan: next };
    });
  }

  async function copyShareText() {
    if (!analysis.shareText) {
      alert("Generate readiness card first.");
      return;
    }

    try {
      await navigator.clipboard.writeText(analysis.shareText);
      alert("Share text copied!");
    } catch {
      alert("Copy failed. Please copy manually.");
    }
  }

  async function generateResumeQuiz() {
    const profile = getSmartProfileFromSavedData();
    const status = isProfileComplete(profile);

    if (!status.complete || !profile) {
      alert("Complete your profile first to generate quiz.");
      return;
    }

    setIsQuizLoading(true);
    setQuizState({ questions: [], answers: {}, result: null, error: "" });

    try {
      const quiz = await fetchAiResumeQuiz(profile);
      if (!quiz.questions.length) {
        throw new Error("Quiz generation returned empty questions.");
      }
      setQuizState({ questions: quiz.questions, answers: {}, result: null, error: "" });
    } catch (error) {
      setQuizState({ questions: [], answers: {}, result: null, error: error.message || "Failed to generate quiz." });
    }

    setIsQuizLoading(false);
  }

  function updateQuizAnswer(questionId, value) {
    setQuizState((prev) => ({
      ...prev,
      answers: {
        ...prev.answers,
        [questionId]: value
      }
    }));
  }

  async function submitResumeQuiz() {
    const profile = getSmartProfileFromSavedData();
    if (!profile) {
      alert("Complete profile first.");
      return;
    }

    const attempts = quizState.questions.map((item) => ({
      question: item.question,
      answer: String(quizState.answers[item.id] || "").trim()
    }));

    if (attempts.some((item) => !item.answer)) {
      alert("Please answer all quiz questions before submitting.");
      return;
    }

    setIsQuizSubmitting(true);
    try {
      const result = await fetchAiResumeQuizResult(profile, attempts);
      setQuizState((prev) => ({ ...prev, result, error: "" }));
    } catch (error) {
      setQuizState((prev) => ({ ...prev, error: error.message || "Failed to evaluate quiz." }));
    }
    setIsQuizSubmitting(false);
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <TopNav />
      <div className="mx-auto w-full max-w-6xl p-4">
        <h2 className="mb-4 text-2xl font-semibold">Welcome, {userName} 👋</h2>

        <div className="grid gap-4 md:grid-cols-2">
          <section className="rounded-xl bg-white p-4 shadow">
            <h3 className="text-lg font-semibold">Smart Input Form</h3>
            <p className="mb-3 text-sm text-slate-500">Kai now auto-uses your profile details. No manual dashboard input required.</p>
            <div className="mb-3 rounded-md border border-slate-200 bg-slate-50 p-3">
              <p className="font-semibold">{profileStatus.title}</p>
              <p className="text-sm text-slate-500">{profileStatus.text}</p>
            </div>
            <p className="mb-2 text-xs text-slate-500">Analysis mode: {analysis.analysisMode}</p>
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => runDashboardAnalysis(true)}
                disabled={isGenerating}
                className="w-full rounded-md bg-blue-600 px-4 py-2 font-medium text-white disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isGenerating ? "Generating..." : "Generate Plan & Analysis"}
              </button>
              {analysis.profileMissing.length > 0 && (
                <Link to="/profile" className="block w-full rounded-md border border-red-500 px-4 py-2 text-center text-sm font-medium text-red-600">
                  Complete Profile First
                </Link>
              )}
            </div>
          </section>

          <section className="rounded-xl bg-white p-4 shadow">
            <h3 className="text-lg font-semibold">7-Day Action Plan</h3>
            <p className="mb-3 text-sm text-slate-500">Day-wise tasks with resource links and checklist.</p>
            {analysis.actionPlan.length === 0 ? (
              <p className="text-sm text-slate-500">Generate your plan to view personalized tasks.</p>
            ) : (
              <div className="space-y-2">
                {analysis.actionPlan.map((item, index) => (
                  <div key={item.task} className="rounded-md border border-slate-200 p-2 text-sm">
                    <label className="flex items-start gap-2">
                      <input type="checkbox" checked={item.checked} onChange={() => togglePlanCheck(index)} className="mt-1" />
                      <span>{item.task}</span>
                    </label>
                    <a href={item.resource.url} target="_blank" rel="noreferrer" className="mt-1 block text-blue-600">
                      Resource: {item.resource.title}
                    </a>
                  </div>
                ))}
              </div>
            )}

            <hr className="my-3" />
            <h4 className="font-semibold">ATS-Friendly Resume Tips</h4>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600">
              {analysis.resumeTips.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
            <hr className="my-3" />
            <h4 className="font-semibold">Resume ATS Analysis</h4>
            <p className="font-semibold text-green-600">ATS Score: {analysis.atsScore}%</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600">
              {analysis.atsFindings.map((finding) => (
                <li key={finding}>{finding}</li>
              ))}
            </ul>
            <hr className="my-3" />
            <h4 className="font-semibold">AI Resume Improvements</h4>
            {analysis.resumeStrengths.length > 0 && (
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-green-700">
                {analysis.resumeStrengths.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
              {analysis.resumeImprovements.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>

          <section className="rounded-xl bg-white p-4 shadow">
            <h3 className="text-lg font-semibold">Mock Interview Questions</h3>
            <p className="mb-3 text-sm text-slate-500">Practice role-based questions instantly.</p>
            <ol className="list-decimal space-y-2 pl-5 text-sm text-slate-700">
              {analysis.questions.map((question) => (
                <li key={question}>{question}</li>
              ))}
            </ol>
          </section>

          <section className="rounded-xl bg-white p-4 shadow md:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-semibold">AI Resume Quiz</h3>
              <button
                type="button"
                onClick={generateResumeQuiz}
                disabled={isQuizLoading}
                className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isQuizLoading ? "Generating Quiz..." : "Generate Resume Quiz"}
              </button>
            </div>
            <p className="mt-2 text-sm text-slate-500">AI creates questions from your resume and gives scored feedback after submission.</p>

            {quizState.error && <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{quizState.error}</p>}

            {quizState.questions.length > 0 && (
              <div className="mt-4 space-y-4">
                {quizState.questions.map((item, index) => (
                  <div key={item.id} className="rounded-md border border-slate-200 p-3">
                    <p className="mb-2 text-sm font-medium">Q{index + 1}. {item.question}</p>
                    <textarea
                      rows={3}
                      value={quizState.answers[item.id] || ""}
                      onChange={(event) => updateQuizAnswer(item.id, event.target.value)}
                      placeholder="Type your answer"
                      className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                ))}

                <button
                  type="button"
                  onClick={submitResumeQuiz}
                  disabled={isQuizSubmitting}
                  className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isQuizSubmitting ? "Evaluating..." : "Submit Quiz & Get Result"}
                </button>
              </div>
            )}

            {quizState.result && (
              <div className="mt-5 rounded-md border border-slate-200 bg-slate-50 p-4">
                <p className="text-lg font-semibold text-emerald-700">
                  Quiz Score: {quizState.result.score} / {quizState.result.maxScore}
                </p>
                <p className="mt-1 text-sm text-slate-700">{quizState.result.overallFeedback}</p>

                <div className="mt-4 space-y-3">
                  {quizState.result.results.map((item, index) => (
                    <div key={`${item.question}-${index}`} className="rounded-md border border-slate-200 bg-white p-3">
                      <p className="text-sm font-semibold">Q{index + 1}: {item.question}</p>
                      <p className="mt-1 text-xs text-slate-500">Your answer: {item.answer || "-"}</p>
                      <p className="mt-1 text-sm text-blue-700">Rating: {item.rating}/10</p>
                      <p className="mt-1 text-sm text-slate-700">Feedback: {item.feedback || "No feedback provided."}</p>
                      <p className="mt-1 text-sm text-amber-700">Improve: {item.improvement || "Keep refining with more specific examples."}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          <section className="rounded-xl bg-white p-4 shadow">
            <h3 className="text-lg font-semibold">Placement Readiness Card</h3>
            <p className="mb-3 text-sm text-slate-500">Share your readiness score in WhatsApp groups.</p>
            <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
              <div className="mb-2 flex items-center justify-between">
                <strong>{analysis.cardStudentName}</strong>
                <span className="rounded-full bg-blue-600 px-2 py-0.5 text-xs text-white">{analysis.cardRole}</span>
              </div>
              <p className="text-4xl font-bold text-green-600">{analysis.readinessScore}%</p>
              <p className="text-sm text-slate-600">{analysis.readinessSummary}</p>
            </div>
            <textarea readOnly rows={4} value={analysis.shareText} placeholder="Share text appears here..." className="mt-3 w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
            <button type="button" onClick={copyShareText} className="mt-2 w-full rounded-md border border-blue-600 px-4 py-2 text-sm font-medium text-blue-600">
              Copy Share Text
            </button>
            <hr className="my-3" />
            <h4 className="font-semibold">AI Recommendations</h4>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600">
              {analysis.recommendations.map((recommendation) => (
                <li key={recommendation}>{recommendation}</li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
