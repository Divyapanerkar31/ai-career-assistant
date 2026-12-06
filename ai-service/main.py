
from fastapi import FastAPI, UploadFile, File, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from pypdf import PdfReader
from io import BytesIO
from sqlalchemy.orm import Session
import re

# MySQL Database Imports
from database import engine, Base, SessionLocal
from models import InterviewHistory, User

# Authentication Imports
from auth import router as auth_router, get_current_user


app = FastAPI(
    title="AI Career Assistant",
    version="1.0"
)


# Create MySQL Database Tables
Base.metadata.create_all(bind=engine)


# Authentication Routes
app.include_router(
    auth_router,
    prefix="/auth",
    tags=["Authentication"]
)


# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# =====================================
# HOME API
# =====================================

@app.get("/")
def home():
    return {
        "message": "AI Career Assistant is Running!"
    }


# =====================================
# ANALYZE RESUME API
# =====================================

@app.post("/analyze-resume")
async def analyze_resume(file: UploadFile = File(...)):

    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=400,
            detail="Please upload a PDF file"
        )

    try:
        content = await file.read()
        reader = PdfReader(BytesIO(content))

        text = ""

        for page in reader.pages:
            text += page.extract_text() or ""

        return {
            "filename": file.filename,
            "total_pages": len(reader.pages),
            "resume_text": text
        }

    except Exception:
        raise HTTPException(
            status_code=400,
            detail="Unable to read PDF"
        )


# =====================================
# EXTRACT SKILLS API
# =====================================

@app.post("/extract-skills")
async def extract_skills(file: UploadFile = File(...)):

    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=400,
            detail="Please upload a PDF file"
        )

    content = await file.read()
    reader = PdfReader(BytesIO(content))

    resume_text = ""

    for page in reader.pages:
        resume_text += page.extract_text() or ""

    skills_list = [
        "Java", "Python", "SQL", "MySQL",
        "React", "Spring Boot", "HTML",
        "CSS", "JavaScript", "AWS",
        "Power BI", "Excel", "Machine Learning"
    ]

    found_skills = []

    for skill in skills_list:
        if skill.lower() in resume_text.lower():
            found_skills.append(skill)

    return {
        "filename": file.filename,
        "skills_found": found_skills
    }


# =====================================
# RESUME SCORE API - JWT PROTECTED
# =====================================

@app.post("/resume-score")
async def resume_score(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user)
):

    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=400,
            detail="Please upload a PDF file"
        )

    content = await file.read()
    reader = PdfReader(BytesIO(content))

    resume_text = ""

    for page in reader.pages:
        resume_text += page.extract_text() or ""

    skills_list = [
        "Java", "Python", "SQL", "MySQL",
        "React", "Spring Boot", "AWS",
        "Excel", "Power BI", "Machine Learning"
    ]

    found_skills = [
        skill for skill in skills_list
        if skill.lower() in resume_text.lower()
    ]

    score = min(len(found_skills) * 10, 100)

    return {
        "filename": file.filename,
        "total_skills_found": len(found_skills),
        "skills": found_skills,
        "resume_score": score,
        "message": "Basic Resume Score Generated Successfully"
    }


# =====================================
# JOB MATCHER API - JWT PROTECTED
# =====================================

@app.post("/match-jobs")
async def match_jobs(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user)
):

    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=400,
            detail="Please upload a PDF file"
        )

    content = await file.read()
    reader = PdfReader(BytesIO(content))

    resume_text = ""

    for page in reader.pages:
        resume_text += page.extract_text() or ""

    resume_text = resume_text.lower()

    jobs = [
        {
            "title": "Python Developer",
            "required_skills": ["Python", "SQL", "AWS"]
        },
        {
            "title": "Java Developer",
            "required_skills": ["Java", "Spring Boot", "MySQL"]
        },
        {
            "title": "Data Analyst",
            "required_skills": ["Python", "SQL", "Excel", "Power BI"]
        },
        {
            "title": "React Developer",
            "required_skills": ["React", "JavaScript", "HTML", "CSS"]
        }
    ]

    results = []

    for job in jobs:

        matched_skills = [
            skill for skill in job["required_skills"]
            if skill.lower() in resume_text
        ]

        total_skills = len(job["required_skills"])

        match_percentage = round(
            len(matched_skills) / total_skills * 100
        )

        results.append({
            "job_title": job["title"],
            "matched_skills": matched_skills,
            "missing_skills": [
                skill for skill in job["required_skills"]
                if skill not in matched_skills
            ],
            "match_percentage": match_percentage
        })

    results.sort(
        key=lambda x: x["match_percentage"],
        reverse=True
    )

    return {
        "message": "Job Matching Completed",
        "job_matches": results
    }


# =====================================
# INTERVIEW REQUEST MODEL
# =====================================

class InterviewRequest(BaseModel):
    role: str


# =====================================
# ROLE-SPECIFIC TECHNICAL TOPICS
# =====================================

role_topics = {

    "Java Developer": [
        ("Java", "Java is an object-oriented, platform-independent programming language."),
        ("OOP", "OOP has four main principles: Encapsulation, Inheritance, Polymorphism and Abstraction."),
        ("Collections", "Java Collections provide data structures such as List, Set, Queue and Map."),
        ("Exception Handling", "Exception handling manages runtime errors using try, catch, finally, throw and throws."),
        ("Spring Boot", "Spring Boot simplifies Java application development using auto-configuration and starter dependencies.")
    ],

    "Python Developer": [
        ("Python", "Python is a high-level, interpreted programming language."),
        ("List and Tuple", "A list is mutable, while a tuple is immutable."),
        ("Dictionary", "A dictionary stores data as key-value pairs."),
        ("OOP in Python", "Python supports classes, objects, inheritance, encapsulation and polymorphism."),
        ("Exception Handling", "Python handles errors using try, except, else and finally.")
    ],

    "React Developer": [
        ("React", "React is a JavaScript library for building user interfaces."),
        ("Components", "Components are reusable building blocks of a React application."),
        ("Props", "Props are used to pass data from parent components to child components."),
        ("State", "State stores component data that can change over time."),
        ("React Hooks", "Hooks allow functional components to use React features such as state and effects.")
    ],

    "Full Stack Developer": [
        ("Frontend", "Frontend is the user-facing part of an application."),
        ("Backend", "Backend handles business logic, APIs and server-side operations."),
        ("REST API", "REST APIs allow applications to communicate using HTTP methods."),
        ("Database", "A database stores and manages application data."),
        ("Authentication", "Authentication verifies the identity of a user.")
    ],

    "Software Developer": [
        ("SDLC", "SDLC includes planning, analysis, design, development, testing and maintenance."),
        ("OOP", "OOP organizes software around classes and objects."),
        ("Data Structures", "Data structures organize data for efficient access and modification."),
        ("Algorithms", "Algorithms are step-by-step procedures to solve problems."),
        ("Debugging", "Debugging is the process of finding and fixing software errors.")
    ],

    "Data Analyst": [
        ("Data Analysis", "Data Analysis means collecting, cleaning and examining data to find insights."),
        ("SQL", "SQL is used to retrieve and manage data in relational databases."),
        ("Excel", "Excel supports data analysis using formulas, PivotTables and charts."),
        ("Power BI", "Power BI is used to create interactive reports and dashboards."),
        ("Python Pandas", "Pandas is a Python library used for data manipulation and analysis.")
    ],

    "SQL Developer": [
        ("SQL", "SQL is a language used to manage relational databases."),
        ("Joins", "Joins combine rows from two or more tables."),
        ("Stored Procedures", "Stored procedures are reusable SQL programs stored in a database."),
        ("Indexes", "Indexes improve the speed of data retrieval."),
        ("Normalization", "Normalization organizes database tables to reduce data redundancy.")
    ],

    "Software Tester": [
        ("Software Testing", "Software testing checks whether an application meets requirements."),
        ("Manual Testing", "Manual testing involves testing software without automation scripts."),
        ("Test Cases", "Test cases define steps, inputs and expected results for testing."),
        ("Bug Life Cycle", "The bug life cycle tracks a defect from reporting to closure."),
        ("Regression Testing", "Regression testing checks whether changes have affected existing functionality.")
    ],

    "QA Engineer": [
        ("Quality Assurance", "QA focuses on improving processes to prevent software defects."),
        ("Test Automation", "Test automation uses scripts and tools to execute tests."),
        ("Selenium", "Selenium is a tool used to automate web browser testing."),
        ("API Testing", "API testing checks the functionality, reliability and performance of APIs."),
        ("Test Strategy", "A test strategy defines the overall approach to software testing.")
    ],

    "Business Analyst": [
        ("Business Analysis", "Business analysis identifies business needs and recommends solutions."),
        ("BRD", "A Business Requirements Document describes business requirements."),
        ("FRD", "A Functional Requirements Document explains how a system should behave."),
        ("Use Cases", "Use cases describe how users interact with a system."),
        ("Stakeholder Management", "Stakeholder management involves communicating with people affected by a project.")
    ],

    "Application Support Engineer": [
        ("Application Support", "Application support maintains and troubleshoots software applications."),
        ("Incident Management", "Incident management restores normal service after an interruption."),
        ("Logs", "Application logs record events that help identify errors."),
        ("SQL Troubleshooting", "SQL queries can help investigate application data issues."),
        ("SLA", "A Service Level Agreement defines expected service standards.")
    ],

    "Service Desk Analyst": [
        ("Service Desk", "A service desk provides technical assistance to users."),
        ("Troubleshooting", "Troubleshooting identifies and resolves technical problems."),
        ("Networking", "Networking connects computers and devices to share information."),
        ("Active Directory", "Active Directory manages users, computers and permissions in Windows environments."),
        ("Ticket Management", "Ticket management records, tracks and resolves user issues.")
    ]
}


# =====================================
# PRACTICAL INTERVIEW QUESTIONS
# =====================================

practical_templates = [

    ("How would you solve a problem when a task is not working?",
     "I would reproduce the issue, investigate the cause, check available logs or information, apply a fix and test the result."),

    ("How do you handle an urgent task?",
     "I understand the priority, identify the impact, plan the work and communicate progress."),

    ("How would you handle an unexpected error?",
     "I would collect error details, investigate the root cause, test a solution and document the resolution."),

    ("How do you work with a team?",
     "I communicate clearly, share updates, respect team members and collaborate to complete tasks."),

    ("How would you handle incomplete requirements?",
     "I would clarify the requirements with the concerned person before proceeding."),

    ("How do you ensure quality in your work?",
     "I follow standards, review my work, test important cases and fix identified issues."),

    ("What would you do if a task was delayed?",
     "I would identify the reason, communicate the delay and prepare a revised plan."),

    ("How do you learn a new technology?",
     "I study the fundamentals, follow documentation, build small examples and practice."),

    ("How would you handle a production issue?",
     "I would assess the impact, follow the incident process, investigate safely and communicate updates."),

    ("How do you document your work?",
     "I record the objective, steps, changes, test results and important observations.")
]


# =====================================
# HR INTERVIEW QUESTIONS
# =====================================

hr_templates = [

    ("Tell me about yourself.",
     "I have a background in Computer Science and Engineering. I have learned relevant technical skills and enjoy solving problems. I am looking for an opportunity to learn and contribute."),

    ("Why should we hire you?",
     "I am a quick learner, responsible and willing to improve my skills. I will work sincerely and contribute to the team."),

    ("What are your strengths?",
     "My strengths are willingness to learn, problem-solving, adaptability and teamwork."),

    ("What is your weakness?",
     "Sometimes I spend extra time checking my work. I am improving my time management and prioritization."),

    ("Where do you see yourself in five years?",
     "I want to become an experienced professional, improve my technical skills and take greater responsibilities."),

    ("Why do you want this job?",
     "This role matches my interests and gives me an opportunity to apply my knowledge and learn professionally."),

    ("How do you handle pressure?",
     "I stay calm, organize my tasks and focus on completing the most important work first."),

    ("Are you comfortable working in a team?",
     "Yes. I enjoy sharing ideas, learning from others and working towards common goals."),

    ("How do you handle feedback?",
     "I listen carefully, understand the feedback and use it to improve my performance."),

    ("Do you have any questions for us?",
     "Yes. I would like to know about the team, training process and expectations for this role.")
]


# =====================================
# ADVANCED INTERVIEW QUESTIONS
# =====================================

advanced_templates = [

    ("How do you identify the root cause of a complex problem?",
     "I collect evidence, reproduce the issue, investigate possible causes and verify the root cause before applying a fix."),

    ("How would you improve an existing process?",
     "I would understand the current process, identify bottlenecks, suggest improvements and measure the results."),

    ("How do you manage multiple priorities?",
     "I compare urgency and impact, create a task list and communicate priority conflicts."),

    ("How would you approach a problem you have never faced?",
     "I break it into smaller parts, research reliable information, test possible solutions and ask for guidance when needed."),

    ("How do you ensure data or work accuracy?",
     "I validate inputs, check results, use appropriate testing methods and review important details."),

    ("How would you explain a technical issue to a non-technical person?",
     "I avoid unnecessary technical terms and explain the issue, impact and solution in simple language."),

    ("How do you handle a disagreement with a colleague?",
     "I listen to their perspective, discuss facts respectfully and work towards a practical solution."),

    ("What would you do if your first solution failed?",
     "I would review the evidence, reconsider possible causes and test another safe solution."),

    ("How do you keep your knowledge updated?",
     "I follow technical documentation, courses, tutorials and practical projects."),

    ("How do you measure successful completion of a task?",
     "I compare the result with the requirements, test the outcome and confirm that the expected objective is achieved.")
]


# =====================================
# SCENARIO-BASED INTERVIEW QUESTIONS
# =====================================

scenario_templates = [

    ("A user reports that something is not working. What would you do?",
     "I would understand the issue, collect relevant details, reproduce it if possible and work towards a verified solution."),

    ("You receive two urgent tasks at the same time. What would you do?",
     "I would assess their impact and deadlines, confirm priorities with my manager and communicate the plan."),

    ("You discover a mistake in your work. What would you do?",
     "I would report it honestly, correct it, verify the result and learn how to prevent it again."),

    ("A customer or stakeholder is unhappy. How would you respond?",
     "I would listen patiently, understand the concern, explain the next steps and provide updates."),

    ("You are unable to complete a task independently. What would you do?",
     "I would investigate first, document what I tried and ask an experienced team member for guidance."),

    ("A change causes an unexpected issue. What would you do?",
     "I would assess the impact, inform the relevant team and follow the rollback or correction process."),

    ("You have to complete a task with a short deadline. What would you do?",
     "I would identify essential requirements, plan the work and communicate any risks early."),

    ("You notice a repeated problem. What would you do?",
     "I would investigate the common cause and suggest a permanent improvement instead of only fixing symptoms."),

    ("You receive unclear instructions. What would you do?",
     "I would ask focused questions and confirm the expected result before starting."),

    ("You need to learn a tool quickly for a project. What would you do?",
     "I would study its basic documentation, practice the important features and apply them to a small task.")
]


# =====================================
# INTERVIEW QUESTIONS API - JWT PROTECTED
# =====================================

@app.post("/interview-questions")
async def interview_questions(
    request: InterviewRequest,
    current_user: User = Depends(get_current_user)
):

    role = request.role.strip()

    if role not in role_topics:
        raise HTTPException(
            status_code=400,
            detail="Role not supported"
        )

    questions = []

    for topic, explanation in role_topics[role]:

        questions.append({
            "category": "Technical",
            "question": f"What is {topic}?",
            "answer": explanation
        })

        questions.append({
            "category": "Technical",
            "question": f"Why is {topic} important in a {role} role?",
            "answer": (
                f"{topic} is important because it helps a {role} "
                f"understand and perform the responsibilities of the "
                f"role effectively. {explanation}"
            )
        })

    for question, answer in practical_templates:
        questions.append({
            "category": "Practical",
            "question": question,
            "answer": answer
        })

    for question, answer in hr_templates:
        questions.append({
            "category": "HR",
            "question": question,
            "answer": answer
        })

    for question, answer in advanced_templates:
        questions.append({
            "category": "Advanced",
            "question": question,
            "answer": answer
        })

    for question, answer in scenario_templates:
        questions.append({
            "category": "Scenario-Based",
            "question": question,
            "answer": answer
        })

    return {
        "role": role,
        "total_questions": len(questions),
        "questions": questions
    }


# =====================================
# ANSWER EVALUATION REQUEST MODEL
# =====================================

class AnswerEvaluationRequest(BaseModel):
    question: str
    answer: str
    sample_answer: str


# =====================================
# EVALUATE ANSWER API - JWT PROTECTED
# =====================================

@app.post("/evaluate-answer")
async def evaluate_answer(
    request: AnswerEvaluationRequest,
    current_user: User = Depends(get_current_user)
):

    if not request.answer.strip():
        raise HTTPException(
            status_code=400,
            detail="Please write your answer first"
        )

    stop_words = {
        "the", "is", "are", "was", "were", "a", "an",
        "and", "or", "to", "of", "in", "for", "with",
        "on", "it", "this", "that", "by", "as", "be",
        "used", "use", "which", "what", "how", "when",
        "can", "will", "their", "they", "from"
    }

    def get_keywords(text):
        words = re.findall(
            r"[a-zA-Z0-9+#]+",
            text.lower()
        )

        return {
            word for word in words
            if len(word) > 1 and word not in stop_words
        }

    user_keywords = get_keywords(request.answer)
    expected_keywords = get_keywords(request.sample_answer)

    matched_keywords = sorted(
        user_keywords.intersection(expected_keywords)
    )

    missing_keywords = sorted(
        expected_keywords - user_keywords
    )

    if not expected_keywords:
        score = 0
    else:
        score = round(
            (len(matched_keywords) / len(expected_keywords)) * 10,
            1
        )

    if score >= 8:
        feedback = "Excellent answer! You covered most important points."

    elif score >= 5:
        feedback = "Good attempt. Add more important technical points."

    else:
        feedback = "Your answer needs improvement. Study the missing concepts."

    suggestions = [
        f"Try to include: {word}"
        for word in missing_keywords[:5]
    ]

    return {
        "score": score,
        "total_marks": 10,
        "matched_keywords": matched_keywords,
        "missing_keywords": missing_keywords,
        "feedback": feedback,
        "improvement_suggestions": suggestions,
        "sample_answer": request.sample_answer
    }


# =====================================
# MYSQL INTERVIEW HISTORY APIs
# =====================================

class InterviewHistoryCreate(BaseModel):
    role: str
    total_questions: int
    answered_questions: int
    total_score: float
    total_marks: float


# =====================================
# SAVE INTERVIEW API - JWT PROTECTED
# =====================================

@app.post("/save-interview")
async def save_interview(
    request: InterviewHistoryCreate,
    current_user: User = Depends(get_current_user)
):

    db = SessionLocal()

    try:
        new_interview = InterviewHistory(
            user_id=current_user.id,
            role=request.role,
            total_questions=request.total_questions,
            answered_questions=request.answered_questions,
            total_score=request.total_score,
            total_marks=request.total_marks
        )

        db.add(new_interview)
        db.commit()
        db.refresh(new_interview)

        return {
            "message": "Interview Result Saved Successfully!",
            "interview_id": new_interview.id,
            "role": new_interview.role,
            "total_questions": new_interview.total_questions,
            "answered_questions": new_interview.answered_questions,
            "total_score": new_interview.total_score,
            "total_marks": new_interview.total_marks
        }

    except Exception:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Unable to save interview result"
        )

    finally:
        db.close()


# =====================================
# GET INTERVIEW HISTORY - JWT PROTECTED
# =====================================

@app.get("/interview-history")
async def get_interview_history(
    current_user: User = Depends(get_current_user)
):

    db = SessionLocal()

    try:
        interviews = (
            db.query(InterviewHistory)
            .filter(
                InterviewHistory.user_id == current_user.id
            )
            .order_by(InterviewHistory.id.desc())
            .all()
        )

        return [
            {
                "id": item.id,
                "role": item.role,
                "total_questions": item.total_questions,
                "answered_questions": item.answered_questions,
                "total_score": item.total_score,
                "total_marks": item.total_marks,
                "created_at": item.created_at
            }
            for item in interviews
        ]

    finally:
        db.close()
