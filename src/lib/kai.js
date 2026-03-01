export const API_BASE = "http://localhost:5000";

export const roleResources = {
  SDE: [
    { title: "DSA Practice", url: "https://leetcode.com/problemset/" },
    { title: "System Design Basics", url: "https://www.geeksforgeeks.org/system-design-tutorial/" },
    { title: "JavaScript Interview Prep", url: "https://www.interviewbit.com/javascript-interview-questions/" }
  ],
  "Data Analyst": [
    { title: "SQL Practice", url: "https://www.hackerrank.com/domains/sql" },
    { title: "Power BI Learning", url: "https://learn.microsoft.com/en-us/training/powerplatform/power-bi/" },
    { title: "Statistics Refresher", url: "https://www.khanacademy.org/math/statistics-probability" }
  ],
  Marketing: [
    { title: "Digital Marketing Basics", url: "https://www.coursera.org/learn/fundamentals-of-digital-marketing" },
    { title: "Case Study Bank", url: "https://www.marketing91.com/case-studies/" },
    { title: "SEO Starter Guide", url: "https://developers.google.com/search/docs/fundamentals/seo-starter-guide" }
  ],
  Product: [
    { title: "Product Sense Practice", url: "https://www.tryexponent.com/blog/product-manager-interview-questions" },
    { title: "Roadmapping Basics", url: "https://www.atlassian.com/agile/product-management/roadmaps" },
    { title: "Metrics Handbook", url: "https://mixpanel.com/blog/product-metrics/" }
  ],
  "Core Engineer": [
    { title: "Core Concepts", url: "https://www.nptel.ac.in/" },
    { title: "Aptitude Practice", url: "https://www.indiabix.com/" },
    { title: "Technical Interview Q&A", url: "https://www.geeksforgeeks.org/technical-interview-questions/" }
  ]
};

export const questionBank = {
  SDE: [
    "Explain difference between array and linked list with use cases.",
    "Design a URL shortener for high traffic.",
    "Write logic for finding the first non-repeating character.",
    "How do you optimize API response time in a web app?",
    "Describe a bug you debugged end-to-end."
  ],
  "Data Analyst": [
    "How do you handle missing values in a dataset?",
    "Write an SQL query to find top 3 products by revenue.",
    "Difference between correlation and causation?",
    "How do you explain insights to non-technical stakeholders?",
    "When would you choose median over mean?"
  ],
  Marketing: [
    "How would you launch a new product on campus with low budget?",
    "Which metrics matter most for a social media campaign?",
    "How do you define target audience for a B2C app?",
    "Tell me about a campaign that failed and what you learned.",
    "How would you improve conversion on a landing page?"
  ],
  Product: [
    "How do you prioritize features in a crowded backlog?",
    "How would you improve WhatsApp for college students?",
    "Define success metrics for a job-prep dashboard.",
    "Describe trade-offs between speed and quality.",
    "How do you handle conflicting stakeholder requests?"
  ],
  "Core Engineer": [
    "Explain one core concept from your branch in simple terms.",
    "How do you approach troubleshooting in lab/project setups?",
    "What standards or safety practices are critical in your field?",
    "Describe one mini project and your technical contribution.",
    "How do you stay updated with core domain developments?"
  ]
};

export const defaultTasks = [
  { title: "Solve 5 role-based practice questions", done: false },
  { title: "Aptitude Practice - 10 Questions", done: false },
  { title: "Update Resume with ATS keywords", done: false }
];

const roleKeywordsMap = {
  SDE: ["api", "backend", "frontend", "javascript", "python", "java", "project", "git"],
  "Data Analyst": ["sql", "excel", "power bi", "tableau", "python", "analysis", "dashboard", "statistics"],
  Marketing: ["campaign", "seo", "content", "engagement", "conversion", "analytics", "branding"],
  Product: ["roadmap", "metrics", "user", "experiment", "a/b", "requirement", "stakeholder"],
  "Core Engineer": ["design", "maintenance", "quality", "safety", "testing", "project", "standards"]
};

export function mapUserToLocalProfile(user) {
  return {
    name: user?.fullname || "",
    role: user?.preferredRole || "",
    dept: user?.department || "",
    year: user?.year || "",
    image: user?.profileImage || "",
    linkedin: user?.linkedin || "",
    github: user?.github || "",
    leetcode: user?.leetcode || "",
    resumeSummary: user?.resumeSummary || "",
    resumeName: user?.resumeName || ""
  };
}

export function mapProfileToDbPayload(profileData, fallbackName) {
  return {
    fullname: profileData?.name || fallbackName || "",
    department: profileData?.dept || "",
    year: profileData?.year || "",
    preferredRole: profileData?.role || "",
    profileImage: profileData?.image || "",
    linkedin: profileData?.linkedin || "",
    github: profileData?.github || "",
    leetcode: profileData?.leetcode || "",
    resumeSummary: profileData?.resumeSummary || "",
    resumeName: profileData?.resumeName || ""
  };
}

export function getStoredUser() {
  return JSON.parse(localStorage.getItem("kaiUser") || "null");
}

export function setStoredUser(user) {
  localStorage.setItem("kaiUser", JSON.stringify(user));
}

export function getStoredProfile() {
  return JSON.parse(localStorage.getItem("kaiProfile") || "null");
}

export function setStoredProfile(profile) {
  localStorage.setItem("kaiProfile", JSON.stringify(profile));
}

export function clearSession() {
  localStorage.removeItem("kaiUser");
  localStorage.removeItem("kaiProfile");
  localStorage.removeItem("kaiSmartProfile");
}

export function parseSkills(skillsText) {
  return (skillsText || "")
    .split(",")
    .map((skill) => skill.trim())
    .filter(Boolean);
}

export function getSmartProfileFromSavedData() {
  const storedUser = getStoredUser();
  const savedSmart = JSON.parse(localStorage.getItem("kaiSmartProfile") || "null");
  const savedProfile = getStoredProfile();
  const userProfileFromDb = storedUser ? mapUserToLocalProfile(storedUser) : null;
  const profileSource = savedProfile || userProfileFromDb;

  if (!profileSource) {
    return null;
  }

  return {
    year: profileSource.year || "",
    branch: profileSource.dept || "",
    role: profileSource.role || "",
    skills: profileSource.resumeSummary || (savedSmart ? savedSmart.skills : ""),
    hours: Number(savedSmart ? savedSmart.hours : 7),
    linkedin: profileSource.linkedin || "",
    github: profileSource.github || "",
    leetcode: profileSource.leetcode || "",
    resumeName: profileSource.resumeName || "",
    resumeSummary: profileSource.resumeSummary || "",
    studentName: profileSource.name || (storedUser ? storedUser.fullname : "Student")
  };
}

export function isProfileComplete(profile) {
  if (!profile) {
    return { complete: false, missing: ["Profile details"] };
  }

  const missing = [];
  if (!profile.studentName) missing.push("Full Name");
  if (!profile.year) missing.push("Year");
  if (!profile.branch) missing.push("Branch");
  if (!profile.role) missing.push("Target Role");

  return { complete: missing.length === 0, missing };
}

export function calculateReadinessScore(profile, atsScore) {
  const skillsCount = parseSkills(profile.skills).length;
  const hoursScore = Math.min(20, profile.hours * 1.5);
  const skillScore = Math.min(25, skillsCount * 5);
  const yearScoreMap = { "1st Year": 10, "2nd Year": 15, "3rd Year": 22, "4th Year": 30 };
  const roleScore = profile.role ? 10 : 0;
  const linkScore = (profile.linkedin ? 5 : 0) + (profile.github ? 5 : 0) + (profile.leetcode ? 5 : 0);
  return Math.min(100, Math.round(hoursScore + skillScore + (yearScoreMap[profile.year] || 0) + roleScore + linkScore + atsScore * 0.25));
}

export function analyzeResumeATS(profile) {
  const findings = [];
  let score = 50;
  const lowerResume = (profile.resumeSummary || "").toLowerCase();

  const roleKeywords = roleKeywordsMap[profile.role] || roleKeywordsMap.SDE;
  const matchedKeywords = roleKeywords.filter((keyword) => lowerResume.includes(keyword));

  if ((profile.resumeSummary || "").length > 120) {
    score += 10;
    findings.push("Resume summary has enough detail for ATS parsing.");
  } else {
    findings.push("Add more role-specific bullet points to improve ATS match.");
  }

  if (matchedKeywords.length >= 4) {
    score += 15;
    findings.push(`Strong keyword alignment with target role: ${profile.role}.`);
  } else {
    findings.push(`Add role keywords: ${roleKeywords.slice(0, 5).join(", ")}.`);
  }

  if (/\d+%|\d+\s*(users|projects|clients|days|hrs|hours|records|bugs|sales)/i.test(profile.resumeSummary || "")) {
    score += 10;
    findings.push("Quantified achievements detected, which improves ATS strength.");
  } else {
    findings.push("Include measurable impact (numbers/percentages) in resume bullets.");
  }

  if (profile.linkedin || profile.github || profile.leetcode) {
    score += 8;
    findings.push("Profile links available for recruiter verification.");
  } else {
    findings.push("Add at least one strong profile link (LinkedIn/GitHub/LeetCode).");
  }

  if (profile.resumeName) {
    score += 7;
    findings.push(`Resume upload present: ${profile.resumeName}.`);
  } else {
    findings.push("Upload your resume PDF in Profile for completeness.");
  }

  return { score: Math.min(100, score), findings };
}

export function analyzeResumeImprovements(profile) {
  const resumeText = (profile.resumeSummary || "").trim();
  const lowerResume = resumeText.toLowerCase();
  const roleKeywords = roleKeywordsMap[profile.role] || roleKeywordsMap.SDE;
  const improvementAreas = [];
  const strengths = [];

  if (!resumeText) {
    return {
      strengths: [],
      improvementAreas: [
        "Add a resume summary with 4-6 role-specific bullet points so AI recommendations can be personalized.",
        `Include keywords for ${profile.role || "your target role"}: ${roleKeywords.slice(0, 5).join(", ")}.`,
        "Use one bullet format per line: Action + Skill + Impact (with numbers)."
      ]
    };
  }

  const lines = resumeText
    .split(/\n|\.|;/)
    .map((line) => line.trim())
    .filter(Boolean);

  const actionVerbRegex = /^(built|developed|designed|implemented|led|optimized|analyzed|automated|deployed|improved|created|managed|delivered)/i;
  const quantifiedRegex = /\d+%|\d+\s*(users|projects|clients|days|hrs|hours|records|bugs|sales|features)/i;
  const sectionRegex = /(project|experience|intern|skills|education|certification)/i;

  const matchedKeywords = roleKeywords.filter((keyword) => lowerResume.includes(keyword));
  const actionLineCount = lines.filter((line) => actionVerbRegex.test(line)).length;
  const quantifiedLineCount = lines.filter((line) => quantifiedRegex.test(line)).length;

  if (lines.length >= 4) {
    strengths.push("Resume summary has enough content depth for recruiter screening.");
  } else {
    improvementAreas.push("Add at least 4 concise bullets under projects/internships to improve resume depth.");
  }

  if (matchedKeywords.length >= 4) {
    strengths.push(`Good role alignment with keywords for ${profile.role}.`);
  } else {
    improvementAreas.push(`Add missing role keywords: ${roleKeywords.filter((keyword) => !lowerResume.includes(keyword)).slice(0, 4).join(", ")}.`);
  }

  if (quantifiedLineCount > 0) {
    strengths.push("Quantified impact is present, which improves credibility.");
  } else {
    improvementAreas.push("Add measurable impact in at least 2 bullets (for example: reduced time by 30%, served 500+ users)." );
  }

  if (actionLineCount >= Math.max(2, Math.floor(lines.length / 2))) {
    strengths.push("Most bullets start with strong action verbs.");
  } else {
    improvementAreas.push("Rewrite bullets to start with action verbs like Built, Optimized, Automated, Led.");
  }

  if (!sectionRegex.test(lowerResume)) {
    improvementAreas.push("Explicitly mention section labels like Projects, Experience, Skills for ATS parsing.");
  }

  if (!profile.github && profile.role === "SDE") {
    improvementAreas.push("Add GitHub project links beside key projects to strengthen technical proof.");
  }
  if (!profile.linkedin) {
    improvementAreas.push("Add a LinkedIn headline matching your target role and top skills.");
  }

  if (improvementAreas.length === 0) {
    improvementAreas.push("Resume quality is strong; next improvement is tailoring one version per company/job description.");
  }

  return { strengths, improvementAreas };
}

export function getResumeTips(profile) {
  return [
    "Keep resume to 1 page with clear section headings.",
    `Use role-specific keywords: ${profile.role}, ${profile.branch}, projects, impact.`,
    "Write achievements with numbers (e.g., improved speed by 20%).",
    "Start bullet points with action verbs like Built, Analyzed, Led.",
    "Place top 3 relevant skills in the top half of resume.",
    "Save and share as PDF with file name: FullName_Resume.pdf."
  ];
}

export function getActionPlan(profile) {
  const resources = roleResources[profile.role] || roleResources.SDE;
  const focusHours = Math.max(1, Math.floor(profile.hours / 7));
  const tasks = [
    `Day 1: Audit current skills and set target companies (${focusHours} hrs).`,
    `Day 2: Strengthen core concept for ${profile.role} and solve practice tasks (${focusHours} hrs).`,
    `Day 3: Build or polish one mini project relevant to ${profile.role} (${focusHours} hrs).`,
    `Day 4: Prepare ATS resume bullets from your project outcomes (${focusHours} hrs).`,
    `Day 5: Practice mock interview questions and record answers (${focusHours} hrs).`,
    `Day 6: Attempt timed aptitude/technical test and review mistakes (${focusHours} hrs).`,
    `Day 7: Final revision, LinkedIn update, and referral outreach message draft (${focusHours} hrs).`
  ];

  return tasks.map((task, index) => ({
    task,
    resource: resources[index % resources.length]
  }));
}

export function getQuestions(role) {
  return questionBank[role] || questionBank.SDE;
}

export function buildAIRecommendations(profile, ats, readinessScore) {
  const recs = [];
  const resumeAnalysis = analyzeResumeImprovements(profile);

  if (resumeAnalysis.improvementAreas[0]) {
    recs.push(`AI Resume Fix: ${resumeAnalysis.improvementAreas[0]}`);
  }
  if (ats.score < 70) recs.push(`Improve ATS alignment by adding more ${profile.role} keywords in project bullets.`);
  if (!profile.github && profile.role === "SDE") recs.push("Publish at least 2 project repositories on GitHub with clear README files.");
  if (!profile.linkedin) recs.push("Update LinkedIn headline to include target role and top 3 skills.");
  if (profile.hours < 8) recs.push("Increase weekly prep time to at least 8-10 hours for faster readiness growth.");
  if (readinessScore >= 80) {
    recs.push("You are interview-ready. Focus on mock rounds and referral outreach this week.");
  } else {
    recs.push("Prioritize one resume improvement + one mock interview daily for the next 7 days.");
  }
  return recs;
}

export function buildShareText(profile, atsScore, readinessScore) {
  return [
    "Kai Placement Readiness Card",
    `Name: ${profile.studentName}`,
    `Role: ${profile.role}`,
    `Score: ${readinessScore}%`,
    `Year/Branch: ${profile.year} / ${profile.branch}`,
    `ATS Score: ${atsScore}%`,
    `Skills/Resume: ${profile.skills}`,
    `Weekly Effort: ${profile.hours} hrs`,
    "#KaiPlacementCopilot"
  ].join("\n");
}

export async function fetchAiResumeInsights(profile) {
  const response = await fetch(`${API_BASE}/ai/resume-insights`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ profile })
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || "AI insights unavailable");
  }

  return {
    atsScore: Number(data.atsScore) || 0,
    strengths: Array.isArray(data.strengths) ? data.strengths : [],
    improvements: Array.isArray(data.improvements) ? data.improvements : [],
    recommendations: Array.isArray(data.recommendations) ? data.recommendations : [],
    sevenDayPlan: Array.isArray(data.sevenDayPlan) ? data.sevenDayPlan : []
  };
}

export async function fetchAiResumeQuiz(profile) {
  const response = await fetch(`${API_BASE}/ai/resume-quiz`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ profile })
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || "AI quiz unavailable");
  }

  return {
    questions: Array.isArray(data.questions) ? data.questions : [],
    mode: String(data.mode || "ai")
  };
}

export async function fetchAiResumeQuizResult(profile, attempts) {
  const response = await fetch(`${API_BASE}/ai/resume-quiz/result`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ profile, attempts })
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || "AI quiz evaluation unavailable");
  }

  return {
    score: Number(data.score) || 0,
    maxScore: Number(data.maxScore) || 100,
    results: Array.isArray(data.results) ? data.results : [],
    overallFeedback: String(data.overallFeedback || ""),
    mode: String(data.mode || "ai")
  };
}
