const SystemPrompt = require('../models/SystemPrompt');
const EvaluationMetric = require('../models/EvaluationMetric');
const SubjectiveQuestion = require('../models/SubjectiveQuestion');
const Level = require('../models/Level');
const { systemPromptTail } = require('./systemPromptTail');

/**
 * Prepare the final system prompt dynamically.
 * Replaces {question} / {evalmetrics} placeholders and adds tail instructions.
 *
 * @param {string} type - "subjective" or "level"
 * @param {string|ObjectId} targetId - questionId or levelId
 * @param {string|ObjectId} systemPromptId - system prompt reference
 * @returns {Promise<{ systemPrompt: string, allMetrics: Array }>}
 */
async function prepareSystemPrompt(type, targetId, systemPromptId) {
  let systemPrompt = '';
  let allMetrics = [];

  // Fetch base system prompt
  const sysPromptObj = await SystemPrompt.findById(systemPromptId);
  if (!sysPromptObj || !sysPromptObj.content) {
    throw new Error('No system prompt attached');
  }

  // Fetch target content based on type
  let targetText = '';
  if (type === 'subjective') {
    const question = await SubjectiveQuestion.findById(targetId);
    if (!question || !question.question) {
      throw new Error('Question not found for this ID');
    }
    targetText = question.question + (question.expectedPoints ? `\n------------------------\nExpected points that the user must include in their answer given below: ${question.expectedPoints}` : '');
  } else if (type === 'level') {
    const level = await Level.findById(targetId);
    if (!level) {
      throw new Error('Level not found for this ID');
    }
    targetText = level.description + (level.task ? `\n------------------------\nTask for user to acoomplish is as given below: ${level.task}` : '');
  } else {
    throw new Error('Invalid type provided to prepareSystemPrompt');
  }

  // Fetch metrics
  allMetrics = await EvaluationMetric.find().sort({ category: 1, createdAt: 1 });
  const metricsText = allMetrics
    .map((m, i) => `${i + 1}. ${m.name} — ${m.description}`)
    .join('\n');

  // Replace placeholders
  systemPrompt = sysPromptObj.content
    .replace(/{question}/g, targetText)
    .replace(/{evalmetrics}/g, metricsText);

  // Append dynamic scoring instructions
  const dynamicTail = systemPromptTail(allMetrics);
  systemPrompt += `\n=================<End of question>================\n${dynamicTail}`;

  return { systemPrompt, allMetrics };
}

async function preparePrevalidationSystemPrompt(type, targetId, systemPromptId) {
  let systemPrompt = '';
  // Fetch base system prompt
  const sysPromptObj = await SystemPrompt.findById(systemPromptId);
  if (!sysPromptObj || !sysPromptObj.prevalidationContent) {
    throw new Error('No prevalidation system prompt attached');
  }

  // Fetch target content based on type
  let targetText = '';
  if (type === 'subjective') {
    const question = await SubjectiveQuestion.findById(targetId);
    if (!question || !question.question) {
      throw new Error('Question not found for this ID');
    }
    targetText = question.question + (question.expectedPoints ? `\n------------------------\nExpected points that the user must include in their answer given below: ${question.expectedPoints}` : '');
  } else if (type === 'level') {
    const level = await Level.findById(targetId);
    if (!level) {
      throw new Error('Level not found for this ID');
    }
    targetText = level.description + (level.task ? `\n------------------------\nTask for user to acoomplish is as given below: ${level.task}` : '');
  } else {
    throw new Error('Invalid type provided to prepareSystemPrompt');
  }

  // Replace placeholders
  systemPrompt = sysPromptObj.prevalidationContent
    .replace(/{question}/g, targetText)

  // Append dynamic scoring instructions
  const dynamicTail = `
If pre-validation passes, then write the status as pass.
return JSON only in this format:

{
  "status": pass | fail,
  "preValidationFailResponse": "<Clear explanation describing why the learner's answer failed.>"
}`;

  systemPrompt += `\n=================<End of question>================\n${dynamicTail}`;

  return { systemPrompt };
}

module.exports = { prepareSystemPrompt, preparePrevalidationSystemPrompt };
