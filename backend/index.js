const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
// Mongoose auth/children/meals routes removed since we use Firebase
app.use('/api/ai', require('./routes/ai'));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'HEPS AI Backend is running completely statelessly' });
});

const PORT = process.env.PORT || 5000;

const startServer = () => {
  if (!process.env.GEMINI_API_KEY) {
    console.warn("WARNING: GEMINI_API_KEY is not set in backend/.env! AI logic will crash on request.");
  }
  
  app.listen(PORT, () => {
    console.log(`HEPS AI Server is running flawlessly on port ${PORT}`);
  });
};

startServer();
