const mongoose = require("mongoose");

const connectDB = async () => {
  console.log("Connecting To Database...");
  try {
    await mongoose.connect(process.env.DB_URL, {
      maxPoolSize: 10,
      minPoolSize: 3,
      serverSelectionTimeoutMS: 5000,
      heartbeatFrequencyMS: 10000,
    });
    console.log("Connected to Database Successfully✅");
  } catch (err) {
    throw new Error(
      `CRITICAL: Failed to connect to the database. ${err.message}`,
    );
  }
};


module.exports = connectDB