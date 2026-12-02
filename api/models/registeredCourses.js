const mongoose = require("mongoose");

const RegisteredCourseSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "user",
    require: true,
  },
  enrolledCourse: [
    {
      _id: false,
      courseId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "course",
        require: true,
      },
      isEnrolled: {
        type: Boolean,
        require: true,
      },
      courseStatus: {
        type: String,
        enum: ["In Progress", "Completed", "Not Started"],
      },
      module: [
        {
          _id: false,
          moduleId: {
            type: Number,
          },
          subModule: [
            {
              _id: false,
              subModuleId: {
                type: Number,
              },
              isCompleted: {
                type: Boolean,
                default: false,
              },
            },
          ],
        },
      ],
    },
  ],
});

const RegisteredCourseModel = new mongoose.model(
  "registered-course",
  RegisteredCourseSchema,
);

module.exports = { RegisteredCourseModel };
