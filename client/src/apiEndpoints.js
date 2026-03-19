// Central API config

const API_BASE_URL = `/ptc/api`;

export const apiEndpoints = {
	API_BASE_URL: API_BASE_URL,

	// ----- User Management APIs -----
	// Get current user
	USER: `/user/me`,
	// Get all users & admins (optionally filter by department_id)
	USER_ADMIN_ALL: '/user/all',
	// Update, or delete a user by ID
	EDIT_USER: (userId) => `/user/${userId}`,
	// Get detailed info for a user (params: progress=true, levelResponses=true, subjectiveResponses=true. Default value is false, put true to get details)
	USER_DETAILS: (userId) => `/user/${userId}/details`,
	// Get all response values for a user
	USER_RESPONSE_VALUES: (userId) => `/user/${userId}/responseValues`,
	// Get overall score across all assessments
	USER_OVERALL_SCORE: (userId) => `/user/${userId}/overall-score`,
	// Generate performance report for a user
	GENERATE_REPORT: '/reports/generate',

	// ----- Company APIs -----
	// Perform GET, POST, PUT, DELETE for companies (use ?id=COMPANY_ID for single company operations)
	COMPANY: '/company',
	// Download full company assessment report as Excel (3 sheets: MCQ, Subjective, Level)
	COMPANY_EXPORT_REPORT: (companyId) => `/company/${companyId}/export-report`,

	// ----- Department APIs -----
	// Perform GET, POST, PUT, DELETE for departments (use ?id=department_id for single department operations)
	DEPARTMENTS: '/departments',

	// ----- MCQ Question APIs -----
	// Get all MCQ questions (optionally filter by active, department and company)
	GET_ALL_MCQ_QUESTIONS: '/mcq',
	// Create a new MCQ question
	ADD_MCQ_QUESTION: '/mcq/add',
	// Base endpoint for a specific MCQ question (used for GET, EDIT, and DELETE operations)
	MCQ_QUESTION: (id) => `/mcq/${id}`,
	// Bulk upload MCQ questions from Excel
	BULK_UPLOAD_MCQ_QUESTIONS: '/mcq/bulk-upload',
	// Download MCQ upload Excel template
	DOWNLOAD_MCQ_BULK_UPLOAD_TEMPLATE: '/mcq/template/download',

	// ----- MCQ Responses APIs -----
	// Submit MCQ response for assessment
	SUBMIT_MCQ_RESPONSE: '/mcqResponses/submit',
	// Get all MCQ responses for a user
	GET_USER_MCQ_RESPONSES: (userId) => `/mcqResponses/user/${userId}`,
	// Get a specific MCQ response by ID
	GET_MCQ_RESPONSE: (id) => `/mcqResponses/${id}`,
	// Get all responses for a given batch (optionally filter by categoryId via query params)
	GET_BATCH_MCQ_RESPONSES: (batchId) => `/mcqResponses/batch/${batchId}`,
	// Get category-wise summary for a given batch
	GET_BATCH_CATEGORIES: (batchId) => `/mcqResponses/batch/${batchId}/categories`,
	// Get all batch responses
	GET_ALL_BATCH: '/mcqResponses/batch',
	// Reorder MCQ questions
	REORDER_MCQ: '/mcq/reorder',

	// ----- Subjective Questions APIs -----
	// Get all subjective questions (optionally filter by active, department and company)
	GET_ALL_SUBJECTIVE_QUESTIONS: '/subjectiveQuestions',
	// Add a new subjective question
	ADD_SUBJECTIVE_QUESTION: '/subjectiveQuestions/add',
	// Base endpoint for a specific subjective question (used for GET, EDIT, and DELETE operations)
	SUBJECTIVE_QUESTION: (questionId) => `/subjectiveQuestions/${questionId}`,
	// Attach a system prompt to a question (Bulk operation also supported)
	ATTACH_SYSTEM_PROMPT_TO_QUESTIONS: '/subjectiveQuestions/attach-system-prompt',

	// ----- Subjective Responses APIs -----
	// Submit a subjective answer for assessment
	SUBMIT_SUBJECTIVE_RESPONSE: '/subjectiveResponses/submit',
	// Get all subjective responses for a user
	GET_USER_SUBJECTIVE_RESPONSES: (userId) => `/subjectiveResponses/user/${userId}`,
	// Get a specific subjective response by ID
	GET_SUBJECTIVE_RESPONSE: (id) => `/subjectiveResponses/${id}`,
	// Get number of attempts for a user on a specific question
	GET_SUBJECTIVE_ATTEMPTS: (userId, questionId) => `/subjectiveResponses/attempts/${userId}/${questionId}`,
	// Reorder subjective questions
	REORDER_SUBJECTIVE: '/subjectiveQuestions/reorder',

	// ----- Game Level APIs -----
	// Get all levels (optionally filter by active, department and company)
	GET_ALL_LEVELS: '/levels',
	// Get a specific level by ID
	GET_ALL_LEVELS_ID: `/levels/id`,
	// Create a new level (POST)
	ADD_LEVEL: '/levels/add',
	// Base endpoint for a specific level (used for GET, EDIT, and DELETE operations)
	LEVEL: (id) => `/levels/${id}`,
	// Get level image by image ID
	GET_LEVEL_IMAGE: (imageId) => `/levels/image/${imageId}`,
	// Get all level images
	GET_ALL_LEVEL_IMAGES: '/levels/images/all',
	// delete a level image by image ID
	DELETE_LEVEL_IMAGE: (imageId) => `/levels/image/${imageId}`,
	// Attach a system prompt to a level
	ATTACH_SYSTEM_PROMPT_TO_LEVELS: '/levels/attach-system-prompt',
	// Reorder levels
	REORDER_LEVEL: '/levels/reorder',

	// ----- Game Level Responses APIs -----
	// Submit level response for assessment
	SUBMIT_LEVEL_RESPONSE: '/levelResponses/submit',
	// Get all level responses for a user
	GET_USER_LEVEL_RESPONSES: (userId) => `/levelResponses/user/${userId}`,
	// Get a specific level response by ID
	GET_LEVEL_RESPONSE: (id) => `/levelResponses/${id}`,
	// Get number of attempts for a user on a specific level
	GET_LEVEL_ATTEMPTS: (userId, levelId) => `/levelResponses/attempts/${userId}/${levelId}`,

	// ----- System Prompts APIs -----
	// Perform operation on system prompts (optionally filter by folder or active state when doing GET)
	SYSTEM_PROMPTS: '/systemPrompts',
	// Base endpoint for a specific system prompt (used for GET, EDIT, and DELETE operations)
	SYSTEM_PROMPT: (id) => `/systemPrompts/${id}`,

	// ----- Folder APIs -----
	// Perform operation on folders (optionally filter by area and active when doing GET)
	FOLDERS: '/folders',
	// Base endpoint for a specific folder (used for GET, EDIT, and DELETE operations)
	FOLDER: (id) => `/folders/${id}`,

	// ----- Evaluation Metrics APIs -----
	// Get all evaluation metrics
	GET_EVALUATION_METRICS: '/evaluationMetrics',
	// Add, edit, delete evaluation metric
	ADD_EVALUATION_METRIC: '/evaluationMetrics/add',
	// Base endpoint for a specific evaluation metric (used for EDIT and DELETE operations)
	EVALUATION_METRIC: (id) => `/evaluationMetrics/${id}`,

	// ----- Diagnostic Metrics APIs -----
	// Get all diagnostic metrics
	GET_DIAGNOSTIC_METRICS: '/diagnosticMetrics',
	// Add, edit, delete diagnostic metric
	ADD_DIAGNOSTIC_METRIC: '/diagnosticMetrics/add',
	// Base endpoint for a specific diagnostic metric (used for EDIT and DELETE operations)
	DIAGNOSTIC_METRIC: (id) => `/diagnosticMetrics/${id}`,
};
