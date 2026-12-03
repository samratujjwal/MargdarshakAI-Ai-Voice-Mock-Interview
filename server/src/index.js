const dotenv = require("dotenv");
dotenv.config();
const express = require("express");
const cors = require("cors");
const connectDB = require("./db/connection");
const healthRouter = require("./routes/health");
const questionsRouter = require("./routes/questions");
const sessionsRouter = require("./routes/sessions");
const app = express();
const allowedOrigins = [
  "https://margdarshak-ai-ai-voice-mock-interv.vercel.app",
  "http://localhost:5174",
  "http://localhost:5175",
];
if (
  process.env.CLIENT_URL &&
  !allowedOrigins.includes(process.env.CLIENT_URL)
) {
  allowedOrigins.push(process.env.CLIENT_URL);
}
app.use(cors({ origin: allowedOrigins }));
app.use(express.json());
app.use("/health", healthRouter);
app.use("/api/questions", questionsRouter);
app.use("/api/sessions", sessionsRouter);
app.get("/", (req, res) => {
  res.send("AI Voice Mock Interview API is running");
});
const PORT = process.env.PORT || 5000;
connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error("Failed to start server", err.message);
    process.exit(1);
  });
