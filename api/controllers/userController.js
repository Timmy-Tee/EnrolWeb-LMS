const { UserModel } = require("../models/users");

const GetUserIdController = async (req, res) => {
  const { fullName, email, department, profilePicture } = req.query;
  if (!fullName || !email) {
    return res
      .status(400)
      .json({ message: "Full name and email are required" });
  }
  try {
    const response = await UserModel.findOne({ fullName, email })
      .select("_id")
      .lean();

    if (response === null || response === undefined) {
      const newUser = new UserModel({
        fullName,
        email,
        department,
        profilePicture,
      });
      const savedUser = await newUser.save();
      console.log(`New user created with ID: ${savedUser._id}`);
      return res
        .status(201)
        .json({ message: "User created", userId: savedUser._id });
    }

    console.log(`This is the employee id : ${response._id}`);
    return res.status(200).json({ message: "Found", userId: response._id });
  } catch (e) {
    console.log(`Error ${e.message}`);
    return res.status(500).json({ message: "Error", error: e.message });
  }
};

module.exports = { GetUserIdController };
