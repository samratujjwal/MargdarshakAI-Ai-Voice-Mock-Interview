const dotenv = require('dotenv');
dotenv.config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./db/connection');
const healthRouter = require('./routes/health');
const sessionsRouter = require('./routes/sessions');
const app = express();
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json());
app.use('/health', healthRouter);
app.use('/api/sessions', sessionsRouter);
app.get('/', (req, res) => {
  res.send('AI Voice Mock Interview API is running');
});
const PORT = process.env.PORT || 5000;
connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to start server', err.message);
    process.exit(1);
  });
