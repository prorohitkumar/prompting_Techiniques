# Project Flow Diagrams

This document contains verified sequence flows and flowcharts for the **PromptCred** application.

> **Note:** All API routes in this app use the base path `/ptc`. For example: `/ptc/api/user`, `/ptc/api/mcq`, etc.

---

## 1. Backend Diagrams (Server)

### Backend Flowchart: Server Initialization & Request Handling

This flowchart illustrates how the Express server initializes, connects to MongoDB, sets up middleware, and handles incoming API requests.

```mermaid
flowchart TD
    Start([Server Start]) --> LoadEnv[Load .env Variables]
    LoadEnv --> InitExpress[Initialize Express App]
    InitExpress --> ConnectDB[Connect to MongoDB]
    
    ConnectDB -- Success --> SetupMiddleware[Setup Middleware\n(CORS, JSON Parser)]
    ConnectDB -- Failure --> Exit[Exit Process]
    
    SetupMiddleware --> DefineRoutes[Define API Routes]
    
    subgraph Routes [API Routes]
        UserRoute[/ptc/api/user]
        MCQRoute[/ptc/api/mcq]
        MCQRespRoute[/ptc/api/mcqResponses]
        SubRespRoute[/ptc/api/subjectiveResponses]
        EvalRoute[/ptc/api/evaluationMetrics]
        ReportRoute[/ptc/api/reports]
    end
    
    DefineRoutes --> UserRoute
    DefineRoutes --> MCQRoute
    DefineRoutes --> MCQRespRoute
    DefineRoutes --> SubRespRoute
    DefineRoutes --> EvalRoute
    DefineRoutes --> ReportRoute
    
    DefineRoutes --> StartListen[Start Listening on Port]
    StartListen --> Ready([Server Ready])

    Ready --> IncomingReq[/Incoming Request/]
    IncomingReq --> MiddlewareCheck{Middleware Check}
    MiddlewareCheck -- Pass --> RouteHandler[Route Controller]
    MiddlewareCheck -- Fail --> ErrorRes[Return Error Response]
```

### Backend Sequence Diagram: MCQ Submission Flow

This sequence deals with submitting Multiple Choice Questions. The scoring is deterministic and handled locally by the server.

```mermaid
sequenceDiagram
    participant Client as Frontend Client
    participant Server as Express Server
    participant Auth as Auth Middleware
    participant Controller as MCQ Controller
    participant DB as MongoDB

    Client->>Server: POST /ptc/api/mcqResponses/submit
    Server->>Auth: Verify Token
    alt Invalid Token
        Auth-->>Client: 401 Unauthorized
    else Valid Token
        Auth->>Controller: Forward Request
        Controller->>DB: Fetch Active Questions & Correct Answers
        DB-->>Controller: Return Data
        
        loop For Each Question
            Controller->>Controller: Compare User Answer vs Correct Answer
        end
        
        Controller->>DB: Save MCQResponse (Batch)
        DB-->>Controller: Confirmation
        
        Controller->>DB: Update User Progress (completedMCQs)
        DB-->>Controller: Confirmation
        
        Controller-->>Client: Return Batch ID & Success
    end
```

### Backend Sequence Diagram: Subjective Submission Flow

This sequence deals with submitting Subjective Questions. This flow involves an AI Service (Litellm) for evaluation.

```mermaid
sequenceDiagram
    participant Client as Frontend Client
    participant Server as Express Server
    participant Auth as Auth Middleware
    participant Controller as Subjective Controller
    participant AI as AI Service (Litellm)
    participant DB as MongoDB

    Client->>Server: POST /ptc/api/subjectiveResponses/submit
    Server->>Auth: Verify Token
    alt Invalid Token
        Auth-->>Client: 401 Unauthorized
    else Valid Token
        Auth->>Controller: Forward Request
        Controller->>DB: Check Max Attempts
        
        alt Attempt Limit Reached
            Controller-->>Client: 400 Bad Request
        else Allowed
            Controller->>DB: Fetch System Prompt
            
            Controller->>AI: Pre-validation Check (LLM)
            AI-->>Controller: Pass/Fail Result
            
            alt Pre-validation Passed
                Controller->>AI: Full Evaluation (LLM)
                AI-->>Controller: Score & Feedback (JSON)
            else Pre-validation Failed
                Controller->>Controller: Set Fail Result
            end
            
            Controller->>DB: Save SubjectiveResponse
            Controller->>DB: Log Token Usage
            
            Controller-->>Client: Return Assessment Result
        end
    end
```

---

## 2. Frontend Diagrams (Client)

### Frontend Flowchart: Application Routing & Auth State

This flowchart shows the structure of the React application, focusing on the OAuth-based authentication flow.

```mermaid
flowchart TD
    Start([User Opens App]) --> AppInit[App Component Init]
    AppInit --> ContextProviders[Load AuthProvider]
    
    ContextProviders --> CheckToken{Has Access Token?}
    
    CheckToken -- No --> LoginRequired[Show Login Page]
    LoginRequired --> UserClick[User Clicks Login]
    UserClick --> RedirectOAuth[Redirect to Keycloak/OAuth]
    
    RedirectOAuth --> ExtAuth[User Authenticates Externally]
    ExtAuth --> Callback[/Redirect Back to App/]
    Callback --> ExtractCode[Extract Auth Code]
    ExtractCode --> ExchangeToken[POST /oauth/v1/login]
    ExchangeToken -- Success --> SetToken[Store Token in LocalStorage]
    SetToken --> SetUser[Fetch User Profile]
    SetUser --> RedirectHome[Redirect to Home]
    
    CheckToken -- Yes --> FetchProfile[Fetch User Profile]
    FetchProfile --> MainApp[Render Protected Routes]
    
    subgraph Dashboard [Dashboard Area]
        MainApp --> CheckRole{Check Role}
        CheckRole -- Admin --> AdminDash[Admin Dashboard]
        CheckRole -- User --> UserDash[User Dashboard]
    end
```

> **Note:** In the current implementation, the access token is kept in memory (via the API service), not in localStorage. User profile is fetched with `GET /ptc/api/user/me` (Bearer token). OAuth redirect and login endpoints may be served by a separate auth service/origin.

### Frontend Sequence Diagram: Login to Assessment Flow

This sequence diagram details the user journey from login (via OAuth) to taking an assessment.

```mermaid
sequenceDiagram
    actor User
    participant App as App Component
    participant Auth as Auth Context
    participant Browser as Browser Window
    participant Keycloak as OAuth Provider
    participant API as Backend API

    User->>App: Opens Application
    App->>Auth: Check for Token
    
    alt Not Authenticated
        App-->>User: Show Login Page
        User->>App: Click "Login"
        App->>Browser: Redirect to Keycloak
        Browser->>Keycloak: Auth Request
        User->>Keycloak: Enter Credentials
        Keycloak->>Browser: Redirect with Code
        Browser->>App: Handle Callback
        App->>API: POST /oauth/v1/login (Code)
        API-->>App: Return Access Token
        App->>App: Set Logged In State
    end

    User->>App: Navigate to Dashboard
    App->>API: GET /ptc/api/user/me (Fetch Profile)
    API-->>App: Return User Data
    
    par Load Dashboard Data
        App->>API: GET /ptc/api/mcq (Fetch Questions)
    end
    
    User->>App: Start Assessment
    App-->>User: Display Questions
    User->>App: Submit Answers
    App->>API: POST /ptc/api/mcqResponses/submit
    API-->>App: Return Results
    App-->>User: Show Score
```

---

## Related Documents

- [02-Backend-Detailed-Flows-Architecture.md](./02-Backend-Detailed-Flows-Architecture.md) — Data models, evaluation metrics workflow, server architecture
- [03-Application-Overview.md](./03-Application-Overview.md) — High-level summary of PromptCred
