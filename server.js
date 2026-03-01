import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import OpenAI from "openai";

const app = express();
const openai = process.env.OPENAI_API_KEY ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY }) : null;

app.use(cors());
app.use(express.json());

mongoose.connect("mongodb://127.0.0.1:27017/kai_placement")
.then(() => console.log("MongoDB Connected"))
.catch(err => console.log(err));

function isDbConnected() {
    return mongoose.connection.readyState === 1;
}

const userSchema = new mongoose.Schema({
    fullname: String,
    email: { type: String, unique: true },
    password: String,
    department: String,
    year: String,
    preferredRole: String,
    profileImage: String,
    linkedin: String,
    github: String,
    leetcode: String,
    resumeSummary: String,
    resumeName: String
});

const User = mongoose.model("User", userSchema);

app.get("/health", (req, res) => {
    res.json({
        status: "ok",
        dbConnected: isDbConnected()
    });
});

app.post("/register", async (req, res) => {
    if (!isDbConnected()) {
        return res.status(503).json({ message: "Database unavailable. Please start MongoDB and try again." });
    }

    try {
        const newUser = new User(req.body);
        await newUser.save();
        res.json({ message: "User Registered Successfully" });
    } catch (error) {
        if (error && error.code === 11000) {
            return res.status(400).json({ message: "Email already exists" });
        }
        res.status(500).json({ message: "Registration failed. Please try again." });
    }
});

app.post("/login", async (req, res) => {
    if (!isDbConnected()) {
        return res.status(503).json({ message: "Database unavailable. Please start MongoDB and try again." });
    }

    const { email, password } = req.body;

    try {
        const user = await User.findOne({ email, password });

        if (!user) {
            res.status(401).json({ message: "Invalid credentials" });
        } else {
            res.json({ message: "Login Successful", user });
        }
    } catch (error) {
        res.status(500).json({ message: "Login failed. Please try again." });
    }
});

app.put("/updateProfile/:id", async (req, res) => {
    if (!isDbConnected()) {
        return res.status(503).json({ message: "Database unavailable. Please start MongoDB and try again." });
    }

    try {
        const updatedUser = await User.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true }
        );

        if (!updatedUser) {
            return res.status(404).json({ message: "User not found" });
        }

        res.json(updatedUser);
    } catch (err) {
        res.status(400).json({ message: "Update Failed" });
    }
});

function parseAiJson(rawText) {
    if (!rawText) return null;
    const text = String(rawText).trim();

    try {
        return JSON.parse(text);
    } catch (_error) {
        const match = text.match(/\{[\s\S]*\}/);
        if (!match) {
            return null;
        }
        try {
            return JSON.parse(match[0]);
        } catch (_nestedError) {
            return null;
        }
    }
}

function buildFallbackResumeQuiz(profile) {
    const role = profile?.role || "SDE";
    const resumeSummary = profile?.resumeSummary || "";
    const resumeKeywords = resumeSummary
        .toLowerCase()
        .split(/[^a-z0-9+#.]+/)
        .filter(Boolean)
        .filter(word => word.length > 3)
        .slice(0, 6);

    const roleQuestionMap = {
        SDE: [
            "Explain one project architecture from your resume and justify your tech stack choice.",
            "Describe one performance optimization you did and how you measured improvement.",
            "Pick a challenging bug from your resume project and explain debugging steps.",
            "How would you scale one feature from your project for 10x users?",
            "Which DSA concept from your project is most important and why?"
        ],
        "Data Analyst": [
            "Explain one dataset from your resume and your cleaning approach.",
            "Describe one dashboard you built and the most important KPI used.",
            "How did your analysis influence a decision or recommendation?",
            "Which SQL operations were critical in your work and why?",
            "How did you validate the quality of your data insights?"
        ],
        Marketing: [
            "Describe one campaign from your resume and the goal you targeted.",
            "What conversion metric did you track and how did it improve?",
            "How did you identify your target audience for the campaign?",
            "Which channel performed best and what did you change based on data?",
            "How would you improve one campaign further with the same budget?"
        ],
        Product: [
            "Explain one product decision from your resume and the trade-off made.",
            "Which success metric did you define and how did you track it?",
            "How did user feedback change your feature prioritization?",
            "Describe a conflict between stakeholders and how you handled it.",
            "If you had one more sprint, what would you improve first?"
        ],
        "Core Engineer": [
            "Describe one technical project from your resume and your core contribution.",
            "Which standards or safety constraints mattered most in your work?",
            "How did you validate test results in your project?",
            "What was the hardest technical challenge and how did you solve it?",
            "How would you improve reliability if this project goes to production?"
        ]
    };

    const baseQuestions = roleQuestionMap[role] || roleQuestionMap.SDE;
    const keywordQuestion = resumeKeywords.length
        ? `Your resume mentions ${resumeKeywords.slice(0, 3).join(", ")}. Explain one achievement using these skills with measurable impact.`
        : "Describe one top resume achievement with measurable impact and your exact contribution.";

    return {
        questions: baseQuestions.slice(0, 4).concat(keywordQuestion).map((question, index) => ({
            id: index + 1,
            question
        })),
        mode: "fallback"
    };
}

function buildFallbackQuizResult(attempts) {
    const evaluated = attempts.map((attempt) => {
        const answer = String(attempt?.answer || "").trim();
        const wordCount = answer.split(/\s+/).filter(Boolean).length;
        const hasMetric = /\d+%|\d+\s*(users|projects|clients|days|hrs|hours|records|bugs|sales|features)/i.test(answer);
        const hasStructure = /(because|therefore|so that|result|impact|improved|reduced|increased)/i.test(answer);

        let rating = 3;
        if (wordCount >= 20) rating += 3;
        if (wordCount >= 40) rating += 1;
        if (hasMetric) rating += 2;
        if (hasStructure) rating += 1;
        rating = Math.max(1, Math.min(10, rating));

        const feedback = wordCount < 20
            ? "Answer is too short; add more context and your specific contribution."
            : "Good attempt with relevant context. Add stronger impact emphasis for interview quality.";

        const improvement = hasMetric
            ? "Add clearer STAR structure (Situation, Task, Action, Result) to make the answer sharper."
            : "Include at least one measurable outcome (percentage, time saved, scale) in your answer.";

        return {
            question: String(attempt?.question || "").trim(),
            answer,
            rating,
            feedback,
            improvement
        };
    });

    const avgRating = evaluated.length ? evaluated.reduce((sum, item) => sum + item.rating, 0) / evaluated.length : 0;
    const score = Math.round((avgRating / 10) * 100);

    return {
        score,
        maxScore: 100,
        results: evaluated,
        overallFeedback: score >= 75
            ? "Strong answers overall. Focus on crisp delivery and role-specific depth for interviews."
            : "Good start. Improve structure, depth, and measurable impact in each answer.",
        mode: "fallback"
    };
}

app.post("/ai/resume-insights", async (req, res) => {
    const { profile } = req.body || {};

    if (!profile || !profile.role || !profile.resumeSummary) {
        return res.status(400).json({ message: "Profile with role and resumeSummary is required." });
    }

    if (!openai) {
        return res.status(503).json({ message: "AI service not configured. Set OPENAI_API_KEY on server." });
    }

    const prompt = `You are a strict but supportive placement mentor.
Analyze this student profile and resume summary.

Return ONLY valid JSON with this exact shape:
{
  "atsScore": number,
  "strengths": string[],
  "improvements": string[],
  "recommendations": string[],
  "sevenDayPlan": string[]
}

Rules:
- atsScore must be 0 to 100.
- strengths: 3 to 5 concise bullets.
- improvements: 4 to 7 specific, actionable bullets focused on resume quality.
- recommendations: 4 to 7 personalized placement recommendations.
- sevenDayPlan: exactly 7 items, one line per day.
- Keep output concise and practical for a college placement context.

Student profile JSON:
${JSON.stringify(profile, null, 2)}`;

    try {
        const response = await openai.responses.create({
            model: "gpt-5-mini",
            input: prompt
        });

        const text = response.output_text || "";
        const parsed = parseAiJson(text);

        if (!parsed || !Array.isArray(parsed.sevenDayPlan) || !Array.isArray(parsed.improvements)) {
            return res.status(502).json({ message: "AI response format invalid. Please try again." });
        }

        res.json({
            atsScore: Math.max(0, Math.min(100, Number(parsed.atsScore) || 0)),
            strengths: Array.isArray(parsed.strengths) ? parsed.strengths : [],
            improvements: parsed.improvements,
            recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
            sevenDayPlan: parsed.sevenDayPlan.slice(0, 7)
        });
    } catch (error) {
        res.status(500).json({
            message: "AI analysis failed. Please try again.",
            details: error?.message || "Unknown AI error"
        });
    }
});

app.post("/ai/resume-quiz", async (req, res) => {
    const { profile } = req.body || {};

    if (!profile || !profile.role || !profile.resumeSummary) {
        return res.status(400).json({ message: "Profile with role and resumeSummary is required." });
    }

    if (!openai) {
        return res.json(buildFallbackResumeQuiz(profile));
    }

    const prompt = `Create a short placement quiz from this student resume.

Return ONLY valid JSON with shape:
{
  "questions": [
    {"id": 1, "question": "..."},
    {"id": 2, "question": "..."},
    {"id": 3, "question": "..."},
    {"id": 4, "question": "..."},
    {"id": 5, "question": "..."}
  ]
}

Rules:
- exactly 5 questions.
- questions must be specific to role and resume summary.
- keep each question clear and interview-style.

Student profile JSON:
${JSON.stringify(profile, null, 2)}`;

    try {
        const response = await openai.responses.create({
            model: "gpt-5-mini",
            input: prompt
        });

        const parsed = parseAiJson(response.output_text || "");
        if (!parsed || !Array.isArray(parsed.questions) || parsed.questions.length < 3) {
            return res.status(502).json({ message: "AI quiz format invalid. Please try again." });
        }

        const questions = parsed.questions
            .slice(0, 5)
            .map((item, index) => ({
                id: Number(item?.id) || index + 1,
                question: String(item?.question || "").trim()
            }))
            .filter(item => item.question);

        if (!questions.length) {
            return res.status(502).json({ message: "AI quiz generation returned empty questions." });
        }

        res.json({ questions });
    } catch (error) {
        res.json(buildFallbackResumeQuiz(profile));
    }
});

app.post("/ai/resume-quiz/result", async (req, res) => {
    const { profile, attempts } = req.body || {};

    if (!profile || !profile.role || !Array.isArray(attempts) || !attempts.length) {
        return res.status(400).json({ message: "Profile and quiz attempts are required." });
    }

    if (!openai) {
        return res.json(buildFallbackQuizResult(attempts));
    }

    const prompt = `Evaluate this placement quiz attempt.

Return ONLY valid JSON with shape:
{
  "score": number,
  "maxScore": number,
  "results": [
    {"question": "...", "answer": "...", "rating": number, "feedback": "...", "improvement": "..."}
  ],
  "overallFeedback": "..."
}

Rules:
- maxScore must be 100.
- score must be 0 to 100.
- rating must be 1 to 10 for each answer.
- results length must match attempts length.
- feedback and improvement should be concise and actionable.

Student profile JSON:
${JSON.stringify(profile, null, 2)}

Quiz attempts JSON:
${JSON.stringify(attempts, null, 2)}`;

    try {
        const response = await openai.responses.create({
            model: "gpt-5-mini",
            input: prompt
        });

        const parsed = parseAiJson(response.output_text || "");
        if (!parsed || !Array.isArray(parsed.results)) {
            return res.status(502).json({ message: "AI quiz result format invalid. Please try again." });
        }

        const cleanedResults = parsed.results.slice(0, attempts.length).map((item, index) => ({
            question: String(item?.question || attempts[index]?.question || "").trim(),
            answer: String(item?.answer || attempts[index]?.answer || "").trim(),
            rating: Math.max(1, Math.min(10, Number(item?.rating) || 1)),
            feedback: String(item?.feedback || "").trim(),
            improvement: String(item?.improvement || "").trim()
        }));

        res.json({
            score: Math.max(0, Math.min(100, Number(parsed.score) || 0)),
            maxScore: 100,
            results: cleanedResults,
            overallFeedback: String(parsed.overallFeedback || "Keep practicing with focused improvements.").trim()
        });
    } catch (error) {
        res.json(buildFallbackQuizResult(attempts));
    }
});

app.listen(5000, () => {
    console.log("Server running on http://localhost:5000");
});