## Live Deployment
- **Frontend (Vercel):** https://accessflow-vert.vercel.app
- **Backend REST API (Render):** https://accessflow-b5bn.onrender.com/api/requests
- **Source Code:** https://github.com/Jeevan048/accessflow

*(Note: The Render backend runs on a free tier and may take 30–50 seconds to cold-start on the first request after 15 minutes of inactivity.)*
# AccessFlow — Internal Tool Access Request & Audit Portal
AccessFlow is a full-stack internal governance portal where employees raise access requests for company tools (**GitHub**, **AWS**, **Slack**, or **Google Workspace**), managers review and approve or reject pending requests with mandatory rejection reasons, and an immutable audit trail logs every decision for compliance review.
## 1. Tech Stack
- **Backend:** Java 21, Spring Boot 3.4.5 (Spring Web, Spring Data JPA)
- **Database:** H2 In-Memory Database (`jdbc:h2:mem:accessflowdb`)
- **Frontend:** React + Vite (`frontend/`)
- **Testing:** JUnit 5 & Spring Boot Test
## 2. Project Structure
accessflow/
├── src/main/java/com/accessflow/
│   ├── AccessflowApplication.java          # Spring Boot entry point
│   ├── AccessRequestController.java        # REST API endpoints (/api/requests)
│   ├── model/
│   │   ├── AccessRequest.java              # JPA entity for access requests
│   │   └── RequestStatus.java              # Enum: PENDING, APPROVED, REJECTED
│   ├── repository/
│   │   └── AccessRequestRepository.java    # Spring Data JPA repository
│   ├── service/
│   │   └── AccessRequestService.java       # Business logic, validation & audit logging
│   └── history/
│       ├── RequestHistory.java             # JPA entity for immutable audit trail
│       └── repository/
│           └── RequestHistoryRepository.java
├── src/main/resources/
│   └── application.properties              # Port 8081 & H2 configuration
├── src/test/java/com/accessflow/
│   └── AccessRequestServiceTest.java       # 5 automated JUnit 5 backend tests
└── frontend/
    ├── index.html
    ├── package.json
    └── src/
        ├── app.jsx                         # Employee Portal, Manager Console, AI Risk & Audit UI
        └── app.css                         # Responsive dashboard styling
```

---

## 3. How to Run the Application

### Prerequisites
- **Java 21** (or Java 17+)
- **Node.js 18+** and **npm**

### Step 1: Start the Spring Boot Backend (Port 8081)
From the root `accessflow` directory, run:
```bash
# Windows (PowerShell / CMD)
.\mvnw.cmd spring-boot:run

# macOS / Linux
./mvnw spring-boot:run
```
*(Alternatively, open the project in Eclipse or IntelliJ and run `AccessflowApplication.java`.)*

- **REST API Base URL:** `http://localhost:8081/api/requests`
- **H2 Database Console:** `http://localhost:8081/h2-console`
  - **JDBC URL:** `jdbc:h2:mem:accessflowdb`
  - **Username:** `sa` | **Password:** *(leave blank)*

### Step 2: Start the React Frontend (Port 5173)
Open a second terminal, navigate into the `frontend` folder, install dependencies, and start Vite:
```bash
cd frontend
npm install
npm run dev
```
Open **`http://localhost:5173`** in your browser. Use the **Workspace View** toggle in the top-right header to switch between **Employee Portal** and **Manager Console**.
## 4. How to Run Automated Backend Tests

Run the 5 JUnit 5 tests from the root `accessflow` directory:
```bash
# Windows
.\mvnw.cmd test

# macOS / Linux
./mvnw test
```
*(In Eclipse, right-click `AccessRequestServiceTest.java` → **Run As → JUnit Test**.)*

The automated test suite verifies:
1. **Request Creation & Audit Entry:** Submitting a valid request sets status to `PENDING` and logs a `CREATED` history record.
2. **Manager Approval:** Approving a pending request updates status to `APPROVED`, records the manager's name and timestamp, and logs an `APPROVED` history entry.
3. **Manager Rejection:** Rejecting a pending request with a valid reason updates status to `REJECTED` and logs the reason in history.
4. **Mandatory Rejection Reason:** Submitting a blank rejection reason throws an `IllegalArgumentException`.
5. **State Transition Guard:** Attempting to approve an already decided request throws an `IllegalStateException`.

## 5. REST API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/requests` | Submit a new access request (`employeeName`, `systemName`, `reason`) |
| `GET` | `/api/requests` | Retrieve all access requests |
| `POST` | `/api/requests/{id}/approve` | Approve a `PENDING` request (`managerName`) |
| `POST` | `/api/requests/{id}/reject` | Reject a `PENDING` request (`managerName`, `rejectionReason`) |
| `GET` | `/api/requests/{id}/history` | Retrieve chronological audit history for a request |
## 6. AI Tools Used & How They Were Used

- **Google Gemini:**
  - **Backend & Frontend Scaffolding:** Used to structure the layered Spring Boot packages (`Controller`, `Service`, `Repository`, `Model`, `History`) and build the React/Vite UI components.
  - **Testing & Debugging:** Used to write JUnit 5 service-layer test cases, resolve a local port conflict by moving Spring Boot from `8080` to `8081`, and configure `@CrossOrigin` so the Vite dev server (`5173`) communicates cleanly with Spring Boot (`8081`).
  - **Verification:** Every generated class, API endpoint, and UI workflow was manually reviewed, debugged, and tested end-to-end on localhost.

## 7. What I Learned & Honest Limitations (Gaps)

### Key Learnings
- **Atomic Audit Logging:** Learned how `@Transactional` in Spring Boot guarantees that a request's state change and its corresponding audit trail entry succeed or roll back together, preventing partial audit records.
- **End-to-End Integration:** Gained hands-on practice connecting a React/Vite frontend to a Spring Boot REST API, handling CORS, and writing JUnit 5 integration tests with `@SpringBootTest` and `@Transactional`.

### Current Gaps & Production Improvements
- **No Real Authentication / RBAC:** Per the assignment scope, role switching uses a UI toggle without login. In a production environment, this would be replaced with SSO/OAuth2 and Spring Security so employees cannot switch into the Manager role.
- **In-Memory Database:** Uses H2 (`jdbc:h2:mem:accessflowdb`), meaning data resets when the backend restarts. Production deployment would use PostgreSQL or MySQL with Flyway/Liquibase migrations.
- **Rule-Based AI Risk Triage:** The **AI Risk** rating currently uses deterministic keyword matching (`AWS`, `admin`, `prod`, `deploy`) rather than a live LLM API call so the app runs offline with zero API keys.
