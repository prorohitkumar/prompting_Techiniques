# Backend Detailed Flows & Architecture

This document provides a deep dive into the backend architecture of **PromptCred**, including data models, specific API workflows, and structural diagrams.

---

## 1. Data Model (ER Diagram)

This diagram represents the core entities in the MongoDB database and their relationships.

```mermaid
erDiagram
    User ||--o{ MCQResponse : "submits"
    User ||--o{ SubjectiveResponse : "submits"
    User ||--o{ LevelResponse : "submits"
    
    MCQQuestion ||--o{ MCQResponse : "referenced in"
    SubjectiveQuestion ||--o{ SubjectiveResponse : "referenced in"
    
    Folder ||--o{ MCQQuestion : "contains"
    Folder ||--o{ SubjectiveQuestion : "contains"
    
    EvaluationMetric ||--|{ SubjectiveQuestion : "used by"
    
    User {
        string user_id
        string username
        string role "user|admin|superadmin"
        string company_id
        string department_id
        string org_id
        object progress "completedMCQs, etc"
    }
    
    MCQResponse {
        ObjectId userId
        ObjectId questionId
        string batchId
        boolean isCorrect
        array selectedOptions
    }
    
    SubjectiveResponse {
        ObjectId userId
        ObjectId questionId
        string userAnswer
        object assessment "score, feedback"
        int attempt
    }
    
    EvaluationMetric {
        string name
        string description
        string category "required|optional"
    }
```

### Additional Models (in codebase)

- **Level** / **LevelResponse** — Gamified levels and user level attempts (similar pattern to subjective).
- **SystemPrompt** — AI evaluation prompt templates; referenced by SubjectiveQuestion and Level.
- **Folder** — Groups questions/levels/prompts by `area` (mcq | subjectivequestion | level | prompt); has attachments (company/department).
- **Company** / **Department** — Resolved from JWT during auth; linked to User.

---

## 2. Evaluation Metrics Workflow

Focusing on the `evaluationMetrics` module, this section details how metrics are managed by administrators.

### Flowchart: Metric Management

```mermaid
flowchart TD
    Start([Admin Request]) --> AuthCheck{Is Admin?}
    
    AuthCheck -- No --> Deny[403 Forbidden]
    AuthCheck -- Yes --> Action{Action Type}
    
    Action -- Create --> ValidateInput{Validate Name/Desc}
    ValidateInput -- Invalid --> Error[400 Bad Request]
    ValidateInput -- Valid --> CheckDup{Duplicate Name?}
    CheckDup -- Yes --> Conflict[409 Conflict]
    CheckDup -- No --> SaveMetric[Save to DB]
    SaveMetric --> Success([201 Created])
    
    Action -- Read --> FetchDB[Find All Metrics]
    FetchDB --> Filter{Has Category Filter?}
    Filter -- Yes --> ApplyFilter[Apply Filter]
    Filter -- No --> ReturnAll[Return All]
    ApplyFilter --> ReturnList([200 OK JSON])
    ReturnAll --> ReturnList
    
    Action -- Update --> FindMetric[Find by ID]
    FindMetric -- Not Found --> NotFound[404 Not Found]
    FindMetric -- Found --> UpdateFields[Update Fields]
    UpdateFields --> SaveUpdate[Save Changes]
    SaveUpdate --> ReturnUpdated([200 OK])
    
    Action -- Delete --> FindDel[Find & Delete]
    FindDel -- Not Found --> NotFound
    FindDel -- Found --> ConfirmDel([200 OK])
```

### Sequence Diagram: Adding a New Metric

```mermaid
sequenceDiagram
    participant Admin as Admin User
    participant StandardAPI as API Route
    participant Model as EvaluationMetric Model
    participant DB as MongoDB

    Admin->>StandardAPI: POST /ptc/api/evaluationMetrics/add
    Note right of Admin: { name, description, category }

    StandardAPI->>StandardAPI: Validate Input
    alt Invalid Input
        StandardAPI-->>Admin: 400 Bad Request
    else Valid Input
        StandardAPI->>Model: findOne({ name })
        Model->>DB: Query Name
        DB-->>Model: Result
        
        alt Exists
            Model-->>StandardAPI: Metric Found
            StandardAPI-->>Admin: 409 Conflict
        else New
            Model-->>StandardAPI: Null
            StandardAPI->>Model: new EvaluationMetric(...)
            Model->>DB: save()
            DB-->>Model: Success
            Model-->>StandardAPI: Returned Object
            StandardAPI-->>Admin: 201 Created
        end
    end
```

---

## 3. Detailed Server Architecture

This diagram expands on the high-level view to include middleware and helper utilities.

```mermaid
graph TD
    subgraph Server_Layer [Express Server]
        EntryPoint(server.js)
        
        subgraph Middleware
            CORS(CORS)
            BodyParser(JSON/URL Encoded)
            AuthMiddleware(Auth Check)
        end
        
        subgraph Routes
            UserR(User Routes)
            MCQR(MCQ Routes)
            SubjR(Subjective Routes)
            EvalR(Evaluation Metrics Routes)
        end
        
        subgraph Utils_Helpers
            GenKey(generateUserKey)
            LLMInference(inferenceUtil)
            SystemPromptUtil(promptUtil)
        end
    end
    
    subgraph Data_Layer [MongoDB]
        UsersCol[(Users)]
        MetricsCol[(EvaluationMetrics)]
        QuestionsCol[(Questions)]
        ResponsesCol[(Responses)]
    end
    
    subgraph External_Services
        Litellm(Litellm AI Provider)
        Keycloak(Keycloak Auth)
    end
    
    EntryPoint --> CORS
    CORS --> BodyParser
    BodyParser --> Routes
    
    Routes --> AuthMiddleware
    
    UserR --> UsersCol
    UserR --> GenKey
    
    MCQR --> QuestionsCol
    MCQR --> ResponsesCol
    
    SubjR --> LLMInference
    LLMInference --> Litellm
    SubjR --> ResponsesCol
    
    EvalR --> MetricsCol
    
    UserR -.-> Keycloak
```

### Implementation notes

- **Auth:** `verifyAndCreateUser` is used on `GET /ptc/api/user/me`. Other APIs typically receive `userId` in body/query and do not use this middleware.
- **LiteLLM:** Used for subjective and level evaluation; per-user API keys are generated via `generateUserKey` and stored on the User model. Token usage is logged on the user.
- **Base path:** All API routes are mounted under `/ptc` (e.g. `/ptc/api/user`, `/ptc/api/evaluationMetrics`).

---

## Related Documents

- [01-Project-Flow-Diagrams.md](./01-Project-Flow-Diagrams.md) — Server init, MCQ/subjective submission, frontend auth and assessment flows
- [03-Application-Overview.md](./03-Application-Overview.md) — Application overview and quick reference
