// Zero-dependency stand-in for the Express/Mongo API, so the FE can run without a database.
// It mirrors api/controllers/courseController.js: same routes, status codes, payload shapes and quirks.
//   node tools/mock-api.mjs        (listens on :5000, or PORT)
import http from "node:http";
import { randomBytes } from "node:crypto";

const PORT = process.env.PORT || 5000;
const oid = () => randomBytes(12).toString("hex");
const DEV_USER = "6b044d1fae3742a29f0eac8c";
const users = { [DEV_USER]: { _id: DEV_USER, fullName: "Demo Learner", department: "Technology / Digital Platforms" } };

const lesson = (i, title, type, extra = {}) => ({ subModuleId: i, subModuleTitle: title, title, subModuleType: type, ...extra });
const vid = (i, t) => lesson(i, t, "video", { videoUrl: "https://www.youtube.com/watch?v=aqz-KE-bpKQ" });
const read = (i, t, html) => lesson(i, t, "reading", { courseContent: html });

const mk = (title, courseType, department, description, duration, modules, extra = {}) => ({
  _id: oid(), title: title.toLowerCase(), courseType, department, description, duration,
  overview: `${description}\n\nThis course walks you through the essentials step by step, with short lessons you can finish in one sitting.`,
  aim: [{ title: "Understand the core ideas" }, { title: "Apply them in your daily work" }, { title: "Know where to find help" }],
  studentsEnrolled: 0, thumbnail: null, modules, resources: [{ name: "Course handbook", meta: "PDF, 1.2 MB", src: "https://example.com/handbook.pdf", alt: "handbook" }], ...extra,
});

let courses = [
  mk("Welcome to EnrolWeb", "General", undefined, "Meet the company, our values and how we work.", "45 min", [
    { moduleId: 1, moduleTitle: "Getting started", subModules: [vid(1, "A message from the CEO"), read(2, "Our values", "<h2>What we stand for</h2><p>We put <strong>customers first</strong>.</p><ul><li>Be curious</li><li>Own the outcome</li><li>Keep it simple</li></ul>")] },
    { moduleId: 2, moduleTitle: "Ways of working", subModules: [read(1, "Meetings and messaging", "Short meetings.\n\nWrite things down.\n\nAsk early."), vid(2, "Tour of our tools")] },
  ]),
  mk("Data Protection Basics", "General", undefined, "How we keep customer and employee data safe.", "1 hour", [
    { moduleId: 1, moduleTitle: "Principles", subModules: [vid(1, "Why data protection matters"), read(2, "The five rules", "<p>Collect less. Store safely. Share carefully.</p>")] },
  ]),
  mk("Customer Service Essentials", "Department", "Customer Success & Support", "Handle every conversation with calm and clarity.", "2 hours", [
    { moduleId: 1, moduleTitle: "Listening", subModules: [vid(1, "Active listening"), read(2, "Mirroring and summarising", "<p>Repeat back what you heard.</p>")] },
    { moduleId: 2, moduleTitle: "Resolving", subModules: [vid(1, "De-escalation"), vid(2, "Closing the loop")] },
  ]),
  mk("API Design Fundamentals", "Department", "Technology / Digital Platforms", "Design APIs other developers enjoy using.", "3 hours", [
    { moduleId: 1, moduleTitle: "Foundations", subModules: [vid(1, "REST in practice"), read(2, "Naming things", "<p>Nouns for resources, verbs for actions.</p>"), vid(3, "Status codes")] },
    { moduleId: 2, moduleTitle: "Quality", subModules: [read(1, "Versioning", "<p>Never break clients.</p>"), vid(2, "Testing your API")] },
  ]),
  mk("Secure Coding Habits", "Department", "Technology / Digital Platforms", "Small habits that prevent big incidents.", "90 min", [
    { moduleId: 1, moduleTitle: "Habits", subModules: [vid(1, "Input validation"), read(2, "Secrets", "<p>Never commit secrets.</p>")] },
  ]),
  mk("Consultative Selling", "Department", "Growth - Sales", "Win trust by solving real problems.", "2 hours", [
    { moduleId: 1, moduleTitle: "Discovery", subModules: [vid(1, "Asking better questions")] },
  ]),
  mk("Pricing and Margins", "Department", "Growth - Commercial Operations", "Read a price sheet like a pro.", "1 hour", [
    { moduleId: 1, moduleTitle: "Basics", subModules: [read(1, "Margin vs markup", "<p>They are not the same.</p>")] },
  ]),
  mk("Leading Small Teams", "Department", "Management", "Your first year as a manager.", "3 hours", [
    { moduleId: 1, moduleTitle: "People", subModules: [vid(1, "One to ones"), vid(2, "Feedback")] },
  ]),
  ...Array.from({ length: 6 }, (_, i) => mk(`Workplace Skills ${i + 1}`, "General", undefined, "Short practical skills for everyone.", "30 min", [
    { moduleId: 1, moduleTitle: "Skills", subModules: [vid(1, "Lesson one"), read(2, "Lesson two", "<p>Practice makes progress.</p>")] },
  ])),
];

/** registered-courses collection: one document per enrolment, as in the real controller */
let registered = [];

const send = (res, status, body) => {
  res.writeHead(status, { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Content-Type, Authorization", "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS" });
  res.end(JSON.stringify(body));
};
const body = (req) => new Promise((r) => { let d = ""; req.on("data", (c) => (d += c)); req.on("end", () => { try { r(JSON.parse(d || "{}")); } catch { r({}); } }); });
const isOid = (v) => /^[a-f\d]{24}$/i.test(v || "");
const esc = (t) => t.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, "\\$&");
const total = (c) => c.modules.reduce((n, m) => n + m.subModules.length, 0);

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  const q = Object.fromEntries(url.searchParams);
  const p = url.pathname;
  if (req.method === "OPTIONS") return send(res, 204, {});
  if (process.env.MOCK_LATENCY) await new Promise((r) => setTimeout(r, Number(process.env.MOCK_LATENCY)));
  console.log(req.method, req.url);

  // GET /api/courses/dashboard-stats
  if (req.method === "GET" && p === "/api/courses/dashboard-stats") {
    if (!isOid(q.userId)) return send(res, 500, { error: "There was an error getting stats" });
    const mine = registered.filter((r) => r.userId === q.userId).flatMap((r) => r.enrolledCourse);
    return send(res, 200, { message: "Dashboard Stats", inProgress: mine.filter((c) => c.courseStatus === "In Progress").length, completed: mine.filter((c) => c.courseStatus === "Completed").length });
  }

  // GET /api/courses/all-courses  (page & limit are mandatory in the real API: skip(NaN) throws)
  if (req.method === "GET" && p === "/api/courses/all-courses") {
    const page = Number(q.page), limit = Number(q.limit);
    if (!Number.isFinite(page) || !Number.isFinite(limit)) return send(res, 500, { error: "There was an error getting the courses" });
    let list = courses;
    if (q.search) list = list.filter((c) => new RegExp(esc(q.search), "i").test(c.title));
    if (q.department) {
      // quirk: `query = {$or: ...}` REPLACES the search filter
      const d = q.department.replace(/^"|"$/g, "").trim();
      list = courses.filter((c) => c.courseType === "General" || c.department === d);
    }
    const skip = (page - 1) * limit;
    return send(res, 200, { message: "Courses Found", courses: list.slice(skip, skip + limit), currentPage: page, totalPages: Math.ceil(list.length / limit), totalCourse: list.length });
  }

  // POST /api/courses/create-course
  if (req.method === "POST" && p === "/api/courses/create-course") {
    const b = await body(req);
    if (!b.title || !b.courseType) return send(res, 400, { error: "Title and course type are required" });
    if (courses.some((c) => c.title === b.title && c.courseType === b.courseType)) return send(res, 403, { error: "This Course Already Exist" });
    // real API: the findOne check above is case-sensitive, but titles are stored lower-cased, so a different
    // casing reaches the unique index and fails there with a 400 + E11000 message
    if (courses.some((c) => c.title === b.title.toLowerCase() && c.courseType === b.courseType)) return send(res, 400, { message: "Error Trying to Create Course", error: "E11000 duplicate key error collection: lms.courses index: title_1_courseType_1" });
    courses.unshift({ _id: oid(), title: b.title.toLowerCase(), courseType: b.courseType, department: b.department, description: b.description, overview: b.overview, aim: b.aim, duration: b.duration, modules: b.module ?? [], resources: b.resources ?? [], studentsEnrolled: 0, thumbnail: null });
    return send(res, 201, { message: "Course created successfully", course: b.title.toLowerCase() });
  }

  // POST /api/courses/enroll-course
  if (req.method === "POST" && p === "/api/courses/enroll-course") {
    const { userId, courseId } = await body(req);
    if (!userId || !courseId) return send(res, 400, { error: "Invalid Parameters" });
    const course = courses.find((c) => c._id === courseId);
    const user = users[userId];
    if (!course) return send(res, 400, { error: "Error Trying To Register For The Course" });
    if (course.courseType !== "General" && course.department !== user?.department) return send(res, 500, { message: "Can't enrol for this course", error: "Wrong Department" });
    const dup = registered.some((r) => r.userId === userId && r.enrolledCourse.some((c) => c.courseId === courseId && c.isEnrolled));
    if (dup) return send(res, 400, { message: "ALready Enrolled" });
    const doc = { userId, enrolledCourse: [{ courseId, isEnrolled: true, courseStatus: "In Progress", module: course.modules.map((m) => ({ moduleId: m.moduleId, subModule: [] })) }] };
    registered.push(doc);
    return send(res, 201, { data: doc });
  }

  // PATCH /api/courses/mark-module
  if (req.method === "PATCH" && p === "/api/courses/mark-module") {
    const { userId, courseId, moduleId, subModuleId } = await body(req);
    if (!userId || !courseId || !moduleId || !subModuleId) return send(res, 400, { error: "Invalid Parameters" });
    // quirk kept on purpose: ANY completed course of this user blocks updates (query has no courseId)
    const anyDone = registered.some((r) => r.userId === userId && r.enrolledCourse.some((c) => c.isEnrolled && c.courseStatus === "Completed"));
    if (anyDone) return send(res, 400, { message: "You have completed this course" });
    const doc = registered.find((r) => r.userId === userId && r.enrolledCourse.some((c) => c.courseId === courseId && c.module.some((m) => m.moduleId === moduleId)));
    if (doc) {
      const ec = doc.enrolledCourse.find((c) => c.courseId === courseId);
      const mod = ec.module.find((m) => m.moduleId === moduleId);
      if (!mod.subModule.some((s) => s.subModuleId === subModuleId)) mod.subModule.push({ subModuleId, isCompleted: true });
    }
    const course = courses.find((c) => c._id === courseId);
    const doneN = registered.filter((r) => r.userId === userId).flatMap((r) => r.enrolledCourse).filter((c) => c.courseId === courseId).flatMap((c) => c.module).flatMap((m) => m.subModule).filter((s) => s.isCompleted).length;
    if (course && doneN > 0 && doneN === total(course)) {
      doc.enrolledCourse.find((c) => c.courseId === courseId).courseStatus = "Completed";
      return send(res, 200, { message: "Course Completed Successfully" });
    }
    return send(res, 201, { userProgress: doc ?? null });
  }

  send(res, 404, { error: "Not found" });
});

server.listen(PORT, () => console.log(`Mock LMS API on http://localhost:${PORT}/api  (dev learner id: ${DEV_USER})`));
