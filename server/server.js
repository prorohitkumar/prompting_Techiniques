const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const generateUserKey = require('./utils/generateUserKey');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 7001;
const basePath = '/ptc';

/* -------------------- Middleware -------------------- */
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

/* -------------------- Cache-Control Middleware -------------------- */
app.use((req, res, next) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.set('Pragma', 'no-cache');
  res.set('Expires', '0');
  next();
});

/* -------------------- Routes -------------------- */

// User routes
app.use(`${basePath}/api/user`, require('./routes/users'));

// MCQ routes
app.use(`${basePath}/api/mcq`, require('./routes/mcqQuestions'));

// MCQ Responses routes
app.use(`${basePath}/api/mcqResponses`, require('./routes/mcqResponses'));

// Subjective Question routes
app.use(`${basePath}/api/subjectiveQuestions`, require('./routes/subjectiveQuestions'));

// Subjective Responses routes
app.use(`${basePath}/api/subjectiveResponses`, require('./routes/subjectiveResponses'));

// Level routes
app.use(`${basePath}/api/levels`, require('./routes/levels'));

// Level Responses routes
app.use(`${basePath}/api/levelResponses`, require('./routes/levelResponses'));

// System Prompts routes
app.use(`${basePath}/api/systemPrompts`, require('./routes/systemPrompts'));

// Folder routes
app.use(`${basePath}/api/folders`, require('./routes/folders'));

// Evaluation Metrics routes
app.use(`${basePath}/api/evaluationMetrics`, require('./routes/evaluationMetrics'));

// Diagnostic Metrics routes
app.use(`${basePath}/api/diagnosticMetrics`, require('./routes/diagnosticMetrics'));

// Reports routes
app.use(`${basePath}/api/reports`, require('./routes/reports'));

// Company routes
app.use(`${basePath}/api/company`, require('./routes/companies'));

// Department routes
app.use(`${basePath}/api/department`, require('./routes/departments'));

/* -------------------- Health Check -------------------- */
app.get(`${basePath}/api/health`, (req, res) => {
  res.json({
    status: 'OK',
    db: mongoose.connection.readyState === 1 ? 'CONNECTED' : 'DISCONNECTED'
  });
});

/* -------------------- Generate API Key -------------------- */
app.post(`${basePath}/api/generate-key`, async (req, res) => {
  try {
    const { userObjectId } = req.body;

    await generateUserKey(
      userObjectId,
      process.env.MAX_BUDGET,
      process.env.LITELLM_BASE_URL,
      process.env.LITELLM_API_KEY
    );

    res.json({ status: 'OK' });
  } catch (error) {
    console.error('Generate key error:', error);
    res.status(500).json({ error: error.message });
  }
});

/* -------------------- MongoDB Connection -------------------- */
mongoose.connect(process.env.MONGO_URI, {
  serverSelectionTimeoutMS: 10000,
  connectTimeoutMS: 10000
})
  .then(() => {
    console.log('Connected to MongoDB');

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch(error => {
    console.error('MongoDB connection error:', error);
    process.exit(1); // Mandatory for stable container behavior
  });

/* -------------------- MongoDB Event Logs -------------------- */
mongoose.connection.on('error', error => {
  console.error('MongoDB runtime error:', error);
});

mongoose.connection.on('disconnected', () => {
  console.warn('MongoDB disconnected');
});