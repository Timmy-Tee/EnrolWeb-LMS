require("dotenv").config();
const express = require("express");
const cors = require("cors");
const PORT = process.env.PORT || 5000;

// Configurations
const app = express();

// Imports
const connectDB = require("./config/db.js");
const corsOption = require("./config/cors.js");

// Routers
const userRoutes = require("./routes/userRoute.js");
const courseRoutes = require("./routes/courseRoute.js");

// Middleware
app.use(cors(corsOption));
app.use(express.json());

app.use("/api/user", userRoutes);
app.use("/api/courses", courseRoutes);

// midddlewares

app.listen(PORT, async () => {
  try {
    await connectDB();
    console.log(`Running Server At Port ${PORT}`);
  } catch (error) {
    console.error(`ERROR!! Cannot Start Server @Port: ${PORT}. ${error}`);
  }
});
