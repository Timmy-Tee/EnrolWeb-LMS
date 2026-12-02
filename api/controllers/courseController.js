const mongoose = require("mongoose");
const { CourseModel } = require("../models/courses");
const { RegisteredCourseModel } = require("../models/registeredCourses");
const { UserModel } = require("../models/users");

const GetDashboardStats = async (req, res) => {
  try {
    const { userId } = req.query;
    const [inProgress, completed] = await Promise.all([
      RegisteredCourseModel.aggregate([
        { $match: { userId: new mongoose.Types.ObjectId(userId) } },
        { $unwind: "$enrolledCourse" },
        { $match: { "enrolledCourse.courseStatus": "In Progress" } },
        {
          $group: {
            _id: "$userId",
            inProgressCourses: { $push: "$enrolledCourse" }, // Collects matching courses into an array
            count: { $sum: 1 }, // Optional: counts how many matched
          },
        },
        {
          $project: {
            _id: 0,
            count: 1,
          },
        },
      ]),

      RegisteredCourseModel.aggregate([
        { $match: { userId: new mongoose.Types.ObjectId(userId) } },
        { $unwind: "$enrolledCourse" },
        { $match: { "enrolledCourse.courseStatus": "Completed" } },
        {
          $group: {
            _id: "$userId",
            inProgressCourses: { $push: "$enrolledCourse" }, // Collects matching courses into an array
            count: { $sum: 1 }, // Optional: counts how many matched
          },
        },
        {
          $project: {
            _id: 0,
            count: 1,
          },
        },
      ]),
    ]);

    console.log(
      `Dashboard Stats: ${inProgress[0]?.count}, ${completed[0]?.count}`,
    );

    const userCourseInProgress = inProgress[0]?.count || 0;
    const userCompletedCourse = completed[0]?.count || 0;

    return res.status(200).json({
      message: `Dashboard Stats`,
      inProgress: userCourseInProgress,
      completed: userCompletedCourse,
    });
  } catch (error) {
    console.error(`There was an error getting Stats ${error}`);
    return res.status(500).json({ error: "There was an error getting stats" });
  }
};

// ################ Fetch All Courses ################
const GetCourseController = async (req, res) => {
  try {
    const { search, department, page, limit } = req.query;

    let query = {};

    if (search) {
      const escapeRegex = (text) =>
        text.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, "\\$&");
      const safeSearch = escapeRegex(search);
      query.title = { $regex: safeSearch, $options: "i" };
    }

    if (department) {
      const cleanDepartment = department.replace(/^"|"$/g, "").trim();
      query = {
        $or: [{ courseType: "General" }, { department: cleanDepartment }],
      };
    }

    console.log("Deparmtne", query);
    const skip = (Number(page) - 1) * Number(limit);

    const [courses, totalCourses] = await Promise.all([
      CourseModel.find(query)
        .lean()
        .skip(skip)
        .limit(Number(limit))
        .sort({ createdAt: -1 }),

      CourseModel.countDocuments(query),
    ]);

    return res.status(200).json({
      message: "Courses Found",
      courses: courses,
      currentPage: Number(page),
      totalPages: Math.ceil(totalCourses / Number(limit)),
      totalCourse: totalCourses,
    });
  } catch (error) {
    console.error(`There was an error getting the courses ${error}`);
    return res
      .status(500)
      .json({ error: "There was an error getting the courses" });
  }
};

// ################ Create Courses ################
const CreateCourseController = async (req, res) => {
  const {
    title,
    courseType,
    department,
    description,
    overview,
    aim,
    duration,
    module,
    resources,
  } = req.body;
  try {
    if (!title || !courseType) {
      return res
        .status(400)
        .json({ error: "Title and course type are required" });
    }

    //     Check if the same course has been registerd before
    const existingCourse = await CourseModel.findOne({
      title: title,
      courseType: courseType,
    }).lean();
    console.log(
      "Existing Course: ",
      existingCourse?.title,
      existingCourse?.courseType,
    );

    if (existingCourse) {
      console.error("This Course Already Exist");
      return res.status(403).json({ error: "This Course Already Exist" });
    }

    const incomingDetails = {
      title,
      courseType,
      department,
      description,
      overview,
      aim,
      duration,
      modules: module,
      resources: resources,
    };
    const course = new CourseModel(incomingDetails);
    await course.save();
    console.info({
      message: "Course created successfully",
      course: course.title,
    });
    return res
      .status(201)
      .json({ message: "Course created successfully", course: course.title });
  } catch (error) {
    console.error("Error Trying To Create Course", error.message);
    return res
      .status(400)
      .json({ message: `Error Trying to Create Course`, error: error.message });
  }
};

// ######################## Register For A Course ###################

const UserRegisterForCourseController = async (req, res) => {
  const { userId, courseId } = req.body;
  try {
    if (!userId || !courseId) {
      return res.status(400).json({ error: `Invalid Parameters` });
    }

    const course = await CourseModel.findOne({ _id: courseId }).lean();

    const courseModuleStructure = course?.modules.map((item) => ({
      moduleId: item?.moduleId,
      subModule: [],
    }));

    // Limiting Access to Only Student Department
    const user = await UserModel.findById(userId).lean();

    if (
      course?.courseType !== "General" &&
      course?.department !== user?.department
    ) {
      return res.status(500).json({
        message: "Can't enrol for this course",
        error: "Wrong Department",
      });
    }

    const enrolledCourse = {
      userId,
      enrolledCourse: [
        {
          courseId: course?._id,
          isEnrolled: true,
          courseStatus: "In Progress",
          module: courseModuleStructure,
        },
      ],
    };
    const existingEnrollment = await RegisteredCourseModel.findOne({
      userId,
      enrolledCourse: {
        $elemMatch: { courseId: course?._id, isEnrolled: true },
      },
    });
    if (existingEnrollment) {
      console.log({ message: "ALready Enrolled" });
      return res.status(400).json({ message: "ALready Enrolled" });
    }

    const enrolledData = new RegisteredCourseModel(enrolledCourse);
    await enrolledData.save();

    return res.status(201).json({ data: enrolledCourse });
  } catch (error) {
    console.log("Error: ", error);
    return res
      .status(400)
      .json({ error: "Error Trying To Register For The Course" });
  }
};

const MarkCompleteAndNextController = async (req, res) => {
  const { userId, courseId, moduleId, subModuleId } = req.body;
  try {
    if (!userId || !courseId || !moduleId || !subModuleId) {
      return res.status(400).json({ error: `Invalid Parameters` });
    }

    const isCompleted = await RegisteredCourseModel.findOne({
      userId,
      enrolledCourse: {
        $elemMatch: { isEnrolled: true, courseStatus: "Completed" },
      },
    });

    if (isCompleted) {
      return res
        .status(400)
        .json({ message: "You have completed this course" });
    }

    const userProgress = await RegisteredCourseModel.findOneAndUpdate(
      {
        userId: userId,
        enrolledCourse: {
          $elemMatch: {
            courseId: courseId,
            "module.moduleId": moduleId,
          },
        },
      },
      {
        $addToSet: {
          "enrolledCourse.$[c].module.$[m].subModule": {
            subModuleId: subModuleId,
            isCompleted: true,
          },
        },
      },
      {
        arrayFilters: [{ "c.courseId": courseId }, { "m.moduleId": moduleId }],
        new: true,
      },
    ).lean();

    const totalCourseContent = await CourseModel.aggregate([
      { $match: { _id: new mongoose.Types.ObjectId(courseId) } },
      { $unwind: "$modules" },
      { $unwind: "$modules.subModules" },
      { $count: "totalCourseContent" },
    ]);

    const result = await RegisteredCourseModel.aggregate([
      { $match: { userId: new mongoose.Types.ObjectId(userId) } },
      { $unwind: "$enrolledCourse" },
      {
        $match: {
          "enrolledCourse.courseId": new mongoose.Types.ObjectId(courseId),
        },
      },
      { $unwind: "$enrolledCourse.module" },
      { $unwind: "$enrolledCourse.module.subModule" },
      { $match: { "enrolledCourse.module.subModule.isCompleted": true } },
      { $count: "completedCourse" },
    ]);

    const totalCourse = totalCourseContent[0]?.totalCourseContent;
    const totalCompletedCourse = result[0]?.completedCourse;
    //
    console.log(
      `Total Course: ${totalCourse}, Completed Course: ${totalCompletedCourse}`,
    );

    if (totalCompletedCourse === totalCourse) {
      await RegisteredCourseModel.findOneAndUpdate(
        {
          userId: userId,
          enrolledCourse: {
            $elemMatch: {
              courseId: courseId,
            },
          },
        },

        {
          $set: { "enrolledCourse.$.courseStatus": "Completed" },
        },
      );

      return res.status(200).json({ message: "Course Completed Successfully" });
    }

    //     const progressAggregate

    //    const userCourseProgress = userProgress?.enrolledCourse.find(
    //      (cid) => cid.courseId == courseId,
    //    );

    //     const userModule = userCourseProgress?.module?.moduleId;
    //     //     const userSubModuleLength = userModule?.subModule.length;

    return res.status(201).json({
      userProgress,
      //  numberofCourseModule,
      //  numberofCourseSubModule,
    });
  } catch (error) {
    console.log("Error: ", error);
    return res
      .status(400)
      .json({ error: `Error Updating Course Progress ${error.message}` });
  }
};

module.exports = {
  GetDashboardStats,
  GetCourseController,
  CreateCourseController,
  UserRegisterForCourseController,
  MarkCompleteAndNextController,
};
