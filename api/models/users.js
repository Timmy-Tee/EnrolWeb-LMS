const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  fullName: {
    type: String,
    require: true,
  },
  email: {
    type: String,
    require: true,
  },
  department: {
    type: String,
    require: true,
    // enum: ['']
  },
  profilePicture: {
    type: String,
    require: true,
  },
});

const UserModel = new mongoose.model("user", UserSchema);

module.exports = { UserModel };
