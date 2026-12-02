const express = require("express");
const router = express.Router();
const {
  GetDashboardStats,
  GetCourseController,
  CreateCourseController,
  UserRegisterForCourseController,
  MarkCompleteAndNextController,
} = require("../controllers/courseController");

router.get("/dashboard-stats", GetDashboardStats);
router.get("/all-courses", GetCourseController);
router.post("/create-course", CreateCourseController);
router.post("/enroll-course", UserRegisterForCourseController);
router.patch("/mark-module", MarkCompleteAndNextController);

module.exports = router;
