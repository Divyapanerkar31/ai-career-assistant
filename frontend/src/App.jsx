
import { useState, useEffect } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from "recharts";
import "./App.css";

const API = "http://127.0.0.1:8000";

// JWT Token helper
const getToken = () => localStorage.getItem("careerAIToken");

const authHeaders = (headers = {}) => ({
  ...headers,
  Authorization: `Bearer ${getToken()}`
});

function App() {
  // Authentication States
  const [authMode, setAuthMode] = useState("login");

  const [user, setUser] = useState(() => {
    try {
      const savedUser = JSON.parse(localStorage.getItem("careerAIUser"));
      const token = localStorage.getItem("careerAIToken");
      return token && savedUser ? savedUser : null;
    } catch {
      return null;
    }
  });

  const [authName, setAuthName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authMessage, setAuthMessage] = useState("");
  const [authError, setAuthError] = useState("");

  const [resume, setResume] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const [jobMatches, setJobMatches] = useState(null);
  const [jobLoading, setJobLoading] = useState(false);

  const [role, setRole] = useState("Java Developer");
  const [questions, setQuestions] = useState(null);
  const [interviewLoading, setInterviewLoading] = useState(false);

  // Interview Practice States
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState({});
  const [showSampleAnswer, setShowSampleAnswer] = useState(false);
  const [interviewFinished, setInterviewFinished] = useState(false);

  // Answer Evaluation States
  const [evaluationResults, setEvaluationResults] = useState({});
  const [evaluationLoading, setEvaluationLoading] = useState(false);
  const [interviewHistory, setInterviewHistory] = useState({});

  // MySQL Interview History States
  const [savedInterviews, setSavedInterviews] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [savingInterview, setSavingInterview] = useState(false);
  const [interviewSaved, setInterviewSaved] = useState(false);

  // Login and Register API
  const handleAuthSubmit = async (event) => {
    event.preventDefault();

    setAuthLoading(true);
    setAuthMessage("");
    setAuthError("");

    const isRegister = authMode === "register";

    const endpoint = isRegister
      ? `${API}/auth/register`
      : `${API}/auth/login`;

    const requestBody = isRegister
      ? {
          name: authName.trim(),
          email: authEmail.trim(),
          password: authPassword
        }
      : {
          email: authEmail.trim(),
          password: authPassword
        };

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(requestBody)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Authentication failed. Please try again."
        );
      }

      if (isRegister) {
        setAuthMode("login");
        setAuthName("");
        setAuthPassword("");
        setAuthMessage(
          "Registration successful! Please login with your email and password."
        );
      } else {
        if (!data.access_token) {
          throw new Error("Login successful but access token was not received.");
        }

        const loggedInUser = {
          id: data.user_id,
          name: data.name,
          email: authEmail.trim()
        };

        // Save JWT token and user details
        localStorage.setItem("careerAIToken", data.access_token);
        localStorage.setItem(
          "careerAIUser",
          JSON.stringify(loggedInUser)
        );

        setUser(loggedInUser);
        setAuthPassword("");
        setAuthMessage("");
        setAuthError("");
      }
    } catch (error) {
      setAuthError(error.message);
    } finally {
      setAuthLoading(false);
    }
  };

  // Logout
  const handleLogout = () => {
    localStorage.removeItem("careerAIUser");
    localStorage.removeItem("careerAIToken");

    setUser(null);

    setResume(null);
    setResult(null);
    setJobMatches(null);
    setQuestions(null);
    setSavedInterviews([]);

    setAuthMode("login");
    setAuthEmail("");
    setAuthPassword("");
    setAuthMessage("You have been logged out successfully.");
  };

  // Fetch Interview History from MySQL
  const fetchInterviewHistory = async () => {
    setHistoryLoading(true);

    try {
      const response = await fetch(`${API}/interview-history`, {
        headers: authHeaders()
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to fetch interview history");
      }

      setSavedInterviews(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Interview history error:", error);
    } finally {
      setHistoryLoading(false);
    }
  };

  // Load MySQL history after login
  useEffect(() => {
    if (user && getToken()) {
      fetchInterviewHistory();
    } else {
      setSavedInterviews([]);
    }
  }, [user]);

  // Resume Upload
  const handleResume = (event) => {
    const file = event.target.files[0];

    if (file && file.type !== "application/pdf") {
      alert("Please upload a PDF file");
      event.target.value = "";
      setResume(null);
      setResult(null);
      setJobMatches(null);
      return;
    }

    if (file) {
      setResume(file);
      setResult(null);
      setJobMatches(null);
      setQuestions(null);
      alert("Resume uploaded successfully!");
    }
  };

  // Resume Analysis API
  const analyzeResume = async () => {
    if (!resume) {
      alert("Please upload your PDF resume first!");
      return;
    }

    const formData = new FormData();
    formData.append("file", resume);

    setLoading(true);
    setResult(null);

    try {
      const response = await fetch(`${API}/resume-score`, {
        method: "POST",
        headers: authHeaders(),
        body: formData
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Resume analysis failed");
      }

      setResult(data);
    } catch (error) {
      alert(error.message);
    } finally {
      setLoading(false);
    }
  };

  // Job Matcher API
  const findJobs = async () => {
    if (!resume) {
      alert("Please upload your PDF resume first!");
      return;
    }

    const formData = new FormData();
    formData.append("file", resume);

    setJobLoading(true);
    setJobMatches(null);

    try {
      const response = await fetch(`${API}/match-jobs`, {
        method: "POST",
        headers: authHeaders(),
        body: formData
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Job matching failed");
      }

      setJobMatches(data.job_matches);
    } catch (error) {
      alert(error.message);
    } finally {
      setJobLoading(false);
    }
  };

  // Start Interview API
  const startInterview = async () => {
    setInterviewLoading(true);
    setQuestions(null);

    setCurrentQuestionIndex(0);
    setUserAnswers({});
    setShowSampleAnswer(false);
    setInterviewFinished(false);
    setEvaluationResults({});
    setInterviewHistory({});
    setInterviewSaved(false);

    try {
      const response = await fetch(`${API}/interview-questions`, {
        method: "POST",
        headers: authHeaders({
          "Content-Type": "application/json"
        }),
        body: JSON.stringify({ role: role })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to get questions");
      }

      setQuestions(data.questions);
    } catch (error) {
      alert(error.message);
    } finally {
      setInterviewLoading(false);
    }
  };

  // Evaluate Answer API
  const evaluateAnswer = async () => {
    const currentQuestion = questions?.[currentQuestionIndex];
    const answer = userAnswers[currentQuestionIndex] || "";

    if (!answer.trim()) {
      alert("Please write your answer first!");
      return;
    }

    if (!currentQuestion?.answer) {
      alert("Sample answer is not available for this question.");
      return;
    }

    setEvaluationLoading(true);

    try {
      const response = await fetch(`${API}/evaluate-answer`, {
        method: "POST",
        headers: authHeaders({
          "Content-Type": "application/json"
        }),
        body: JSON.stringify({
          question: currentQuestion.question,
          answer: answer,
          sample_answer: currentQuestion.answer
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Answer evaluation failed");
      }

      setEvaluationResults((previous) => ({
        ...previous,
        [currentQuestionIndex]: data
      }));

      setInterviewHistory((previous) => ({
        ...previous,
        [currentQuestionIndex]: {
          question: currentQuestion.question,
          score: data.score,
          total_marks: data.total_marks
        }
      }));
    } catch (error) {
      alert(error.message);
    } finally {
      setEvaluationLoading(false);
    }
  };

  const currentQuestion = questions?.[currentQuestionIndex];
  const currentEvaluation = evaluationResults[currentQuestionIndex];

  // Count Answered Questions
  const answeredCount = Object.values(userAnswers).filter(
    (answer) => answer.trim().length > 0
  ).length;

  // Current Interview Statistics
  const evaluatedQuestions = Object.values(interviewHistory);

  const totalScore = evaluatedQuestions.reduce(
    (sum, item) => sum + Number(item.score || 0),
    0
  );

  const totalMarks = evaluatedQuestions.reduce(
    (sum, item) => sum + Number(item.total_marks || 0),
    0
  );

  const averageScore = totalMarks > 0
    ? Math.round((totalScore / totalMarks) * 100)
    : 0;

  // Dashboard Statistics from MySQL
  const totalInterviews = savedInterviews.length;

  const totalQuestionsAnswered = savedInterviews.reduce(
    (sum, item) => sum + Number(item.answered_questions || 0),
    0
  );

  const interviewPercentages = savedInterviews.map((item) => {
    const marks = Number(item.total_marks || 0);
    const score = Number(item.total_score || 0);

    return marks > 0 ? (score / marks) * 100 : 0;
  });

  const overallAverage = interviewPercentages.length > 0
    ? Math.round(
        interviewPercentages.reduce((sum, score) => sum + score, 0) /
        interviewPercentages.length
      )
    : 0;

  const bestScore = interviewPercentages.length > 0
    ? Math.round(Math.max(...interviewPercentages))
    : 0;

  // Performance Graph Data
  const performanceData = [...savedInterviews]
    .reverse()
    .map((item, index) => {
      const marks = Number(item.total_marks || 0);
      const score = Number(item.total_score || 0);

      return {
        interview: `Interview ${index + 1}`,
        role: item.role,
        score: marks > 0
          ? Number(((score / marks) * 100).toFixed(1))
          : 0,
        date: item.created_at
          ? new Date(item.created_at).toLocaleDateString()
          : "Date unavailable"
      };
    });

  // Role-wise Performance Analysis
  const rolePerformance = Object.values(
    savedInterviews.reduce((acc, item) => {
      const roleName = item.role;
      const marks = Number(item.total_marks || 0);
      const score = Number(item.total_score || 0);

      if (!acc[roleName]) {
        acc[roleName] = {
          role: roleName,
          totalScore: 0,
          totalMarks: 0,
          interviews: 0
        };
      }

      acc[roleName].totalScore += score;
      acc[roleName].totalMarks += marks;
      acc[roleName].interviews += 1;

      return acc;
    }, {})
  ).map((item) => ({
    ...item,
    averageScore: item.totalMarks > 0
      ? Number(((item.totalScore / item.totalMarks) * 100).toFixed(1))
      : 0
  }));

  // Finish Interview and Save to MySQL
  const finishInterview = async () => {
    if (interviewSaved) {
      setInterviewFinished(true);
      return;
    }

    if (!questions || questions.length === 0) {
      alert("No interview questions available.");
      return;
    }

    setSavingInterview(true);

    try {
      const response = await fetch(`${API}/save-interview`, {
        method: "POST",
        headers: authHeaders({
          "Content-Type": "application/json"
        }),
        body: JSON.stringify({
          role: role,
          total_questions: questions.length,
          answered_questions: answeredCount,
          total_score: totalScore,
          total_marks: totalMarks
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to save interview");
      }

      setInterviewSaved(true);
      setInterviewFinished(true);

      await fetchInterviewHistory();

      alert("Interview saved successfully in MySQL!");
    } catch (error) {
      alert(error.message);
    } finally {
      setSavingInterview(false);
    }
  };

  // Login / Register Screen
  if (!user) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <div className="auth-brand">
            <h1>🚀 CareerAI</h1>
            <p>Your AI-powered career partner</p>
          </div>

          <div className="auth-tabs">
            <button
              type="button"
              className={authMode === "login" ? "auth-tab active" : "auth-tab"}
              onClick={() => {
                setAuthMode("login");
                setAuthError("");
                setAuthMessage("");
              }}
            >
              Login
            </button>

            <button
              type="button"
              className={authMode === "register" ? "auth-tab active" : "auth-tab"}
              onClick={() => {
                setAuthMode("register");
                setAuthError("");
                setAuthMessage("");
              }}
            >
              Register
            </button>
          </div>

          <h2>
            {authMode === "login" ? "Welcome Back!" : "Create Your Account"}
          </h2>

          <p className="auth-subtitle">
            {authMode === "login"
              ? "Login to continue to your dashboard."
              : "Register to start your career journey."}
          </p>

          {authMessage && (
            <div className="auth-success">{authMessage}</div>
          )}

          {authError && (
            <div className="auth-error">{authError}</div>
          )}

          <form onSubmit={handleAuthSubmit}>
            {authMode === "register" && (
              <div className="auth-field">
                <label>Full Name</label>
                <input
                  type="text"
                  placeholder="Enter your full name"
                  value={authName}
                  onChange={(event) => setAuthName(event.target.value)}
                  required
                />
              </div>
            )}

            <div className="auth-field">
              <label>Email Address</label>
              <input
                type="email"
                placeholder="Enter your email"
                value={authEmail}
                onChange={(event) => setAuthEmail(event.target.value)}
                required
              />
            </div>

            <div className="auth-field">
              <label>Password</label>
              <input
                type="password"
                placeholder="Enter your password"
                value={authPassword}
                onChange={(event) => setAuthPassword(event.target.value)}
                minLength={6}
                required
              />
            </div>

            <button
              type="submit"
              className="auth-submit"
              disabled={authLoading}
            >
              {authLoading
                ? "Please wait..."
                : authMode === "login"
                  ? "Login"
                  : "Create Account"}
            </button>
          </form>

          <p className="auth-switch">
            {authMode === "login"
              ? "Don't have an account? "
              : "Already have an account? "}

            <button
              type="button"
              onClick={() => {
                setAuthMode(authMode === "login" ? "register" : "login");
                setAuthError("");
                setAuthMessage("");
              }}
            >
              {authMode === "login" ? "Register here" : "Login here"}
            </button>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard">
      {/* Sidebar */}
      <aside className="sidebar">
        <h2>🚀 CareerAI</h2>

        <nav>
          <p>🏠 Dashboard</p>
          <p>📄 Resume Analyzer</p>
          <p>💼 Find Jobs</p>
          <p>🤖 AI Interview</p>
          <p>📊 My Progress</p>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        <header className="navbar">
          <h2>Dashboard</h2>

          <div className="navbar-user">
            <span>Welcome, {user.name} 👋</span>
            <button className="logout-button" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </header>

        <section className="welcome">
          <h1>Welcome to AI Career Assistant</h1>
          <p>Your personal AI-powered career partner.</p>
        </section>

        {/* Dashboard Statistics */}
        <section className="cards">
          <div className="card">
            <h3>🎯 Total Interviews</h3>
            <h2>{totalInterviews}</h2>
          </div>

          <div className="card">
            <h3>📝 Questions Answered</h3>
            <h2>{totalQuestionsAnswered}</h2>
          </div>

          <div className="card">
            <h3>📊 Average Score</h3>
            <h2>{overallAverage}%</h2>
          </div>

          <div className="card">
            <h3>🏆 Best Score</h3>
            <h2>{bestScore}%</h2>
          </div>
        </section>

        {/* Interview Performance Graph */}
        <section className="cards">
          <div className="card performance-chart">
            <h3>📈 Interview Performance Analytics</h3>
            <p>Your interview score progress over time.</p>

            {historyLoading ? (
              <p>Loading performance data...</p>
            ) : performanceData.length === 0 ? (
              <p>
                No performance data available.
                Complete and save an interview to view your graph.
              </p>
            ) : (
              <div style={{ width: "100%", height: 320 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={performanceData}
                    margin={{
                      top: 20,
                      right: 25,
                      left: 5,
                      bottom: 10
                    }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="interview" tick={{ fontSize: 12 }} />
                    <YAxis
                      domain={[0, 100]}
                      tickFormatter={(value) => `${value}%`}
                    />
                    <Tooltip
                      formatter={(value) => [`${value}%`, "Score"]}
                      labelFormatter={(label) => label}
                    />
                    <Line
                      type="monotone"
                      dataKey="score"
                      stroke="#6366f1"
                      strokeWidth={3}
                      activeDot={{ r: 7 }}
                      dot={{ r: 5 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}

            {performanceData.length > 0 && (
              <div>
                <h4>Interview Details</h4>
                {performanceData.map((item, index) => (
                  <p key={index}>
                    <b>{item.interview}:</b> {item.role} — {item.score}%
                    <span> ({item.date})</span>
                  </p>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Role-wise Performance Analysis */}
        <section className="cards">
          <div className="card performance-chart">
            <h3>🎯 Role-wise Performance Analysis</h3>
            <p>Your average interview scores for each job role.</p>

            {historyLoading ? (
              <p>Loading role performance data...</p>
            ) : rolePerformance.length === 0 ? (
              <p>No role performance data available yet.</p>
            ) : (
              <div className="role-performance-list">
                {rolePerformance.map((item) => (
                  <div className="role-performance-item" key={item.role}>
                    <div className="role-performance-info">
                      <b>{item.role}</b>
                      <span>{item.averageScore}%</span>
                    </div>

                    <div className="role-progress-track">
                      <div
                        className="role-progress-fill"
                        style={{ width: `${item.averageScore}%` }}
                      />
                    </div>

                    <small>{item.interviews} Interview(s)</small>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="cards">
          {/* Resume Analyzer */}
          <div className="card">
            <h3>📄 Resume Analyzer</h3>
            <p>Upload your PDF resume to get started.</p>

            <input
              type="file"
              accept=".pdf,application/pdf"
              onChange={handleResume}
            />

            {resume && <p>Uploaded: {resume.name}</p>}

            <button onClick={analyzeResume} disabled={loading}>
              {loading ? "Analyzing..." : "Analyze Resume"}
            </button>

            {result && (
              <div className="result">
                <h3>Resume Analysis Result</h3>
                <h2>Resume Score: {result.resume_score}/100</h2>
                <p>Total Skills Found: {result.total_skills_found}</p>

                <h4>Skills Found:</h4>
                <ul>
                  {result.skills.map((skill) => (
                    <li key={skill}>{skill}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Job Matcher */}
          <div className="card">
            <h3>💼 Job Matcher</h3>
            <p>Find jobs matching your skills.</p>

            <button onClick={findJobs} disabled={jobLoading}>
              {jobLoading ? "Finding Jobs..." : "Find Jobs"}
            </button>

            {jobMatches && (
              <div className="job-results">
                <h3>Job Matching Results</h3>

                {jobMatches.map((job) => (
                  <div className="job-item" key={job.job_title}>
                    <h4>{job.job_title}</h4>
                    <h2>{job.match_percentage}% Match</h2>
                    <p>
                      Matched Skills: {job.matched_skills.join(", ") || "None"}
                    </p>
                    <p>
                      Missing Skills: {job.missing_skills.join(", ") || "None"}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Interview Preparation */}
          <div className="card">
            <h3>🤖 Interview Preparation</h3>
            <p>Select your job role and practice interview questions.</p>

            <select
              value={role}
              onChange={(event) => {
                setRole(event.target.value);
                setQuestions(null);
                setCurrentQuestionIndex(0);
                setUserAnswers({});
                setShowSampleAnswer(false);
                setInterviewFinished(false);
                setEvaluationResults({});
                setInterviewHistory({});
                setInterviewSaved(false);
              }}
            >
              <option>Java Developer</option>
              <option>Python Developer</option>
              <option>React Developer</option>
              <option>Full Stack Developer</option>
              <option>Software Developer</option>
              <option>Data Analyst</option>
              <option>SQL Developer</option>
              <option>Software Tester</option>
              <option>QA Engineer</option>
              <option>Business Analyst</option>
              <option>Application Support Engineer</option>
              <option>Service Desk Analyst</option>
            </select>

            <button onClick={startInterview} disabled={interviewLoading}>
              {interviewLoading ? "Loading Questions..." : "Start Practice"}
            </button>

            {/* Single Question Practice */}
            {questions && !interviewFinished && currentQuestion && (
              <div className="interview-results">
                <h3>Interview Practice</h3>

                <p>
                  Question {currentQuestionIndex + 1} of {questions.length}
                </p>

                <progress
                  value={currentQuestionIndex + 1}
                  max={questions.length}
                />

                {currentQuestion.category && (
                  <p>
                    <b>Category:</b> {currentQuestion.category}
                  </p>
                )}

                <h4>
                  Q{currentQuestionIndex + 1}. {currentQuestion.question}
                </h4>

                <textarea
                  value={userAnswers[currentQuestionIndex] || ""}
                  onChange={(event) => {
                    const newAnswer = event.target.value;

                    setUserAnswers((previous) => ({
                      ...previous,
                      [currentQuestionIndex]: newAnswer
                    }));

                    setEvaluationResults((previous) => {
                      const updated = { ...previous };
                      delete updated[currentQuestionIndex];
                      return updated;
                    });

                    setInterviewHistory((previous) => {
                      const updated = { ...previous };
                      delete updated[currentQuestionIndex];
                      return updated;
                    });
                  }}
                  placeholder="Write your answer here..."
                  rows={5}
                />

                <button
                  onClick={evaluateAnswer}
                  disabled={evaluationLoading}
                >
                  {evaluationLoading
                    ? "Evaluating Answer..."
                    : "Check My Answer"}
                </button>

                {/* Evaluation Result */}
                {currentEvaluation && (
                  <div className="evaluation-result">
                    <h3>📊 Answer Evaluation</h3>

                    <h2>
                      Score: {currentEvaluation.score}/
                      {currentEvaluation.total_marks}
                    </h2>

                    <p>
                      <b>Feedback:</b> {currentEvaluation.feedback}
                    </p>

                    <div className="evaluation-section">
                      <h4>✅ Matched Keywords</h4>
                      <p>
                        {currentEvaluation.matched_keywords?.join(", ") || "None"}
                      </p>
                    </div>

                    <div className="evaluation-section">
                      <h4>❌ Missing Keywords</h4>
                      <p>
                        {currentEvaluation.missing_keywords?.join(", ") || "None"}
                      </p>
                    </div>

                    <div className="evaluation-section">
                      <h4>💡 How to Improve</h4>

                      {currentEvaluation.improvement_suggestions?.length > 0 ? (
                        <ul>
                          {currentEvaluation.improvement_suggestions.map(
                            (suggestion, index) => (
                              <li key={index}>{suggestion}</li>
                            )
                          )}
                        </ul>
                      ) : (
                        <p>Great! No major missing keywords.</p>
                      )}
                    </div>
                  </div>
                )}

                {/* Sample Answer */}
                <button
                  onClick={() =>
                    setShowSampleAnswer((previous) => !previous)
                  }
                >
                  {showSampleAnswer
                    ? "Hide Sample Answer"
                    : "Show Sample Answer"}
                </button>

                {showSampleAnswer && (
                  <div className="job-item">
                    <p>
                      <b>Sample Answer:</b> {currentQuestion.answer}
                    </p>
                  </div>
                )}

                {/* Navigation */}
                <div className="interview-navigation">
                  <button
                    disabled={currentQuestionIndex === 0}
                    onClick={() => {
                      setCurrentQuestionIndex((index) => index - 1);
                      setShowSampleAnswer(false);
                    }}
                  >
                    Previous
                  </button>

                  {currentQuestionIndex < questions.length - 1 ? (
                    <button
                      onClick={() => {
                        setCurrentQuestionIndex((index) => index + 1);
                        setShowSampleAnswer(false);
                      }}
                    >
                      Next
                    </button>
                  ) : (
                    <button
                      onClick={finishInterview}
                      disabled={savingInterview}
                    >
                      {savingInterview
                        ? "Saving Interview..."
                        : "Finish Interview"}
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Interview Report */}
            {questions && interviewFinished && (
              <div className="interview-results">
                <h3>🎉 Interview Completed!</h3>

                <p>Total Questions: {questions.length}</p>
                <p>Answers Written: {answeredCount}</p>
                <p>Unanswered Questions: {questions.length - answeredCount}</p>
                <p>Role: {role}</p>

                <div className="evaluation-result">
                  <h3>📊 Interview Performance Report</h3>
                  <h2>{averageScore}% Overall Score</h2>
                  <p>Evaluated Questions: {evaluatedQuestions.length}</p>
                  <p>Total Score: {totalScore}/{totalMarks}</p>

                  <h4>Question-wise Evaluation</h4>

                  {evaluatedQuestions.length > 0 ? (
                    evaluatedQuestions.map((item, index) => (
                      <div className="evaluation-section" key={index}>
                        <p><b>{item.question}</b></p>
                        <p>Score: {item.score}/{item.total_marks}</p>
                      </div>
                    ))
                  ) : (
                    <p>No answers evaluated yet.</p>
                  )}

                  <p>
                    {interviewSaved
                      ? "✅ Interview saved successfully in MySQL."
                      : "Interview is not saved yet."}
                  </p>
                </div>

                <button
                  onClick={() => {
                    setCurrentQuestionIndex(0);
                    setInterviewFinished(false);
                    setShowSampleAnswer(false);
                  }}
                >
                  Review Answers
                </button>

                <button
                  onClick={startInterview}
                  disabled={interviewLoading}
                >
                  Practice Again
                </button>
              </div>
            )}
          </div>
        </section>

        {/* MySQL Interview History */}
        <section className="cards">
          <div className="card">
            <h3>📚 MySQL Interview History</h3>
            <p>Saved interview records from your database.</p>

            <button
              onClick={fetchInterviewHistory}
              disabled={historyLoading}
            >
              {historyLoading ? "Loading..." : "Refresh History"}
            </button>

            {historyLoading ? (
              <p>Loading interview records...</p>
            ) : savedInterviews.length === 0 ? (
              <p>No interview records found.</p>
            ) : (
              <div className="job-results">
                {savedInterviews.map((item) => {
                  const marks = Number(item.total_marks || 0);
                  const score = Number(item.total_score || 0);

                  const percentage = marks > 0
                    ? ((score / marks) * 100).toFixed(1)
                    : "0.0";

                  return (
                    <div className="job-item" key={item.id}>
                      <h4>{item.role}</h4>

                      <p><b>Interview ID:</b> {item.id}</p>
                      <p><b>Total Questions:</b> {item.total_questions}</p>
                      <p><b>Answered Questions:</b> {item.answered_questions}</p>
                      <p>
                        <b>Score:</b> {score}/{marks} ({percentage}%)
                      </p>
                      <p>
                        <b>Date:</b>{" "}
                        {item.created_at
                          ? new Date(item.created_at).toLocaleString()
                          : "Not available"}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;
