const mongoose = require("mongoose");

const CourseSchema = new mongoose.Schema({
  courseId: {
    type: Number,
  },
  title: {
    type: String,
    require: true,
    lowercase: true,
  },
  courseType: {
    type: String,
    require: true,
    enum: ["General", "Department"],
  },
  department: {
    type: String,
    enum: [
      "Customer Success & Support",
      "Technology / Digital Platforms",
      "Growth - Sales",
      "Growth - Commercial Operations",
      "Management",
    ],
  },
  description: {
    type: String,
  },
  thumbnail: {
    type: String,
    default: null,
  },
  overview: {
    type: String,
  },
  aim: [
    {
      title: {
        type: String,
      },
    },
    { _id: false },
  ],
  studentsEnrolled: {
    type: Number,
    default: 0,
  },
  duration: {
    type: String,
  },
  modules: [
    {
      moduleId: {
        type: Number,
      },
      moduleTitle: {
        type: String,
      },
      subModules: [
        {
          subModuleId: {
            type: Number,
          },
          subModuleTitle: {
            type: String,
          },
          subModuleType: {
            type: String,
            enum: ["video", "reading"],
          },
          title: {
            type: String,
          },
          videoUrl: {
            type: String,
          },
          courseContent: {
            type: String,
          },
        },
      ],
    },
  ],
  resources: [
    {
      name: {
        type: String,
      },
      meta: {
        type: String,
      },
      src: {
        type: String,
      },
      alt: {
        type: String,
      },
    },
  ],
});

CourseSchema.index({ title: 1, courseType: 1 }, { unique: true });
const CourseModel = new mongoose.model("course", CourseSchema);

module.exports = { CourseModel };
