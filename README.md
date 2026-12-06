# Insurance Policy Management System

A Node.js and MongoDB-based backend for importing insurance policy data, managing policy records, searching policies by user, aggregating policies by user, scheduling messages, and monitoring application CPU usage.

This project was built as a modular monolith. The API, import orchestration, data persistence, background workers, scheduled jobs, and monitoring run as parts of one application, with CPU-intensive row transformation delegated to Node.js Worker Threads.

## Table of Contents

- [Features](#features)
- [Technology Stack](#technology-stack)
- [Architecture](#architecture)
- [Prerequisites](#prerequisites)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Running the Application](#running-the-application)
- [API Documentation](#api-documentation)
- [API Endpoints](#api-endpoints)
- [Insurance Data Import](#insurance-data-import)
- [Data Model](#data-model)
- [Scheduled Messages](#scheduled-messages)
- [CPU Monitoring and Process Restart](#cpu-monitoring-and-process-restart)
- [Automated Tests](#automated-tests)
- [Project Structure](#project-structure)
- [Implementation Notes and Design Decisions](#implementation-notes-and-design-decisions)

## Features

### Insurance policy data management

- Import insurance policy data from CSV and XLSX files.
- Validate uploaded file type, size, structure, and required CSV headers.
- Transform and validate rows in parallel using Node.js Worker Threads.
- Persist transformed data to MongoDB from the main application thread.
- Track import jobs and retain row-level import errors.
- Support partial success: invalid rows do not prevent valid rows from being imported.
- Reuse master records such as agents, users, accounts, lines of business, and carriers.
- Update an existing policy when an imported row has a policy number that already exists.

### Policy search and aggregation

- Search policies using a user's email address.
- Return populated policy information, including related agent, account, line of business, and carrier details.
- Retrieve policy information grouped by user, with an optional email filter.

### Scheduled messages

- Accept a message and a future date/time through an API.
- Schedule execution using Agenda with MongoDB-backed job persistence.
- Interpret the requested date/time in a supplied IANA timezone; default to `Asia/Kolkata`.
- Save the message to MongoDB when the scheduled job runs.

### CPU monitoring

- Monitor CPU usage by the Node.js process.
- Check usage at a configurable interval.
- Require consecutive threshold breaches before requesting a PM2 restart, reducing reactions to short spikes.

### API documentation and tests

- Interactive Swagger UI documentation.
- Automated Jest tests for routes, services, transformations, file validation, and worker behavior.

## Technology Stack

| Area                            | Technology                           |
| ------------------------------- | ------------------------------------ |
| Runtime                         | Node.js                              |
| Language                        | JavaScript (ES Modules)              |
| API                             | Express 5                            |
| Database                        | MongoDB                              |
| ODM                             | Mongoose                             |
| File upload                     | Multer                               |
| CSV parsing                     | csv-parser                           |
| Excel processing                | xlsx                                 |
| Background processing           | Node.js Worker Threads               |
| Scheduled jobs                  | Agenda with MongoDB backend          |
| Date/time and timezone handling | date-fns, date-fns-tz                |
| Request/data validation         | Zod and application-level validation |
| API documentation               | swagger-jsdoc, swagger-ui-express    |
| Process management              | PM2                                  |
| Automated testing               | Jest, Supertest                      |

## Architecture

The application follows a modular-monolith structure. Responsibilities are separated into routes, services, models, middleware, configuration, and worker modules.

### Import flow

1. A client uploads a CSV or XLSX file to the import endpoint.
2. Multer receives the file in memory and enforces upload limits and accepted extension/MIME-type combinations.
3. File validation checks that a file was supplied, validates the file format, and checks required CSV headers or basic XLSX workbook validity.
4. The import service stores/processes the uploaded file and creates an import job.
5. CSV/XLSX rows are read and transformed into the application's expected data shape.
6. Row transformation and validation are performed by Worker Threads. Workers do not connect to MongoDB.
7. The main application thread receives transformed rows and persists master data and policies.
8. Import job counters and row-level errors are updated as batches finish.
9. The import status and error endpoints allow clients to inspect the result.

### Worker processing

- The worker pool uses two workers by default.
- The CSV import service uses a default batch size of 500 rows.
- Up to two batches are kept in flight by the CSV import orchestration.
- Workers handle transformation/validation only; MongoDB writes remain in the main thread.
- This separation keeps database access centralized and avoids opening independent database connections from worker threads.

### Scheduled-message flow

1. The client submits a message, date, time, and optional timezone.
2. The service validates the input and converts the requested local date/time to a UTC `Date`.
3. An Agenda job is created and persisted in MongoDB.
4. When the job becomes due, the registered job handler inserts a document into the `messages` collection.

### CPU-monitoring flow

1. The CPU monitor samples `process.cpuUsage()` and elapsed high-resolution time.
2. It calculates CPU usage for the Node.js process between samples.
3. It compares the result with the configured threshold.
4. After the configured number of consecutive breaches, it asks PM2 to restart the application.

> **CPU metric clarification:** this monitor measures CPU consumed by the Node.js process relative to one logical CPU core. It is not a measurement of total machine CPU utilization.

## Prerequisites

Install the following before running the project:

- Node.js (use a current LTS release compatible with the installed dependencies).
- npm.
- MongoDB database, either a local MongoDB instance or MongoDB Atlas.
- PM2 for process-managed execution and CPU-triggered restarts.

A MongoDB Atlas connection string can be used in the same way as a local MongoDB connection string.

## Getting Started

### 1. Clone the repository

```bash
git clone <repository-url>
cd insurance-policy-management-system
```

Replace `<repository-url>` with the repository URL.

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the project root. At minimum, configure the MongoDB connection string:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/insurance-policy-management
PORT=3000
NODE_ENV=development
```

For MongoDB Atlas, replace the local URI with the connection string supplied by Atlas.

Do not commit `.env` or credentials to source control.

### 4. Start the application

Development mode:

```bash
npm run dev
```

Start mode:

```bash
npm start
```

The application entry point is `src/index.js`.

When startup succeeds, the application connects to MongoDB, initializes Agenda, registers the scheduled-message job, and starts the HTTP server.

Health check:

```text
GET http://localhost:3000/api/health
```

## Environment Variables

| Variable      | Required | Description                                                                       |
| ------------- | -------: | --------------------------------------------------------------------------------- |
| `MONGODB_URI` |      Yes | MongoDB connection string.                                                        |
| `PORT`        |       No | HTTP port. Defaults to `3000`.                                                    |
| `NODE_ENV`    |       No | Runtime environment. Controls settings such as automatic Mongoose index creation. |

The CPU monitor and worker-pool settings are currently defined in application code. See the relevant service files before changing their values.

## Running the Application

### Development

```bash
npm run dev
```

Nodemon restarts the application when watched source files change.

### Production-style process management with PM2

The repository includes an `ecosystem.config.cjs` PM2 configuration.

The PM2 configuration uses the application's actual entry point, `./src/index.js`, and defines the process name as `insurance-policy-api`.

Start the application:

```bash
npx pm2 start ecosystem.config.cjs
```

Stop the application:

```bash
npx pm2 stop insurance-policy-api
```

Restart the application:

```bash
npx pm2 restart insurance-policy-api
```

Check application status:

```bash
npx pm2 status
```

View application logs:

```bash
npx pm2 logs insurance-policy-api
```

View the most recent 100 log lines:

```bash
npx pm2 logs insurance-policy-api --lines 100
```

The CPU monitor invokes PM2 to restart `insurance-policy-api` after repeated threshold breaches. Run the application under PM2 with this exact process name for automatic restarts to work.

## API Documentation

Swagger UI is available while the application is running:

```text
http://localhost:3000/api-docs
```

The OpenAPI specification is generated from the route documentation in the source code.

## API Endpoints

All endpoints use the `/api` base path.

| Method | Endpoint                                | Purpose                                           |
| ------ | --------------------------------------- | ------------------------------------------------- |
| `GET`  | `/api/health`                           | Check API health.                                 |
| `POST` | `/api/imports`                          | Upload and start an insurance data import.        |
| `GET`  | `/api/imports/:jobId`                   | Retrieve import job status and counters.          |
| `GET`  | `/api/imports/:jobId/errors`            | Retrieve row-level errors for an import job.      |
| `GET`  | `/api/policies/search?username=<email>` | Find a user's policies using their email address. |
| `GET`  | `/api/users/policies`                   | Retrieve users and their policies.                |
| `GET`  | `/api/users/policies?email=<email>`     | Retrieve policy aggregation for a specific email. |
| `POST` | `/api/messages/schedule`                | Schedule a message for a future date and time.    |

### Upload an import file

**Request**

```http
POST /api/imports
Content-Type: multipart/form-data
```

Form-data field:

| Field  | Type | Description                 |
| ------ | ---- | --------------------------- |
| `file` | File | CSV or XLSX file to import. |

The upload middleware accepts one file and enforces a 10 MB file-size limit.

A successful request returns HTTP `202 Accepted` with the import information. File validation errors return HTTP `400`. Unexpected upload or service failures return HTTP `500`.

### Check import status

```http
GET /api/imports/<jobId>
```

Use the job ID returned by the upload endpoint.

The status response includes the import state and available row counters, such as total, processed, successful, and failed rows.

### Retrieve import errors

```http
GET /api/imports/<jobId>/errors
```

Returns the row-level errors recorded for the specified import job.

### Search policies by user email

```http
GET /api/policies/search?username=user@example.com
```

The `username` query parameter represents the user's email address. The response includes the matching user and their policies with related agent, account, line-of-business, and carrier information populated.

### Retrieve user policy aggregation

All users:

```http
GET /api/users/policies
```

A single user's aggregation:

```http
GET /api/users/policies?email=user@example.com
```

The aggregation groups policy information by user and includes a policy count. The email filter is optional.

### Schedule a message

**Request**

```http
POST /api/messages/schedule
Content-Type: application/json
```

Example body:

```json
{
  "message": "Your insurance policy renewal is due",
  "day": "2027-01-15",
  "time": "10:00",
  "timezone": "Asia/Kolkata"
}
```

| Field      | Type   | Required | Description                                                            |
| ---------- | ------ | -------: | ---------------------------------------------------------------------- |
| `message`  | String |      Yes | Message to save when the scheduled job executes.                       |
| `day`      | String |      Yes | Date in `YYYY-MM-DD` format.                                           |
| `time`     | String |      Yes | Time in 24-hour `HH:mm` format.                                        |
| `timezone` | String |       No | IANA timezone, for example `Asia/Kolkata`. Defaults to `Asia/Kolkata`. |

The scheduled date/time must be in the future. The response includes the Agenda job ID, scheduled timestamp, timezone, and scheduled status.

The timestamp returned by the API is represented as an ISO 8601 UTC timestamp. The supplied timezone is used to interpret the requested local time.

## Insurance Data Import

### Supported file formats

- `.csv`
- `.xlsx`

Upload constraints:

- One file per request.
- Maximum file size: 10 MB.
- CSV files must contain the required headers.
- XLSX files must be valid workbooks containing at least one worksheet.

The upload middleware checks the file extension and MIME type. These values are supplied by the client, so they are treated as an initial filter rather than proof that the file content is safe or valid. The file-validation service performs additional content checks.

### Required CSV headers

The CSV validator checks for the following headers:

```text
agent
policy_number
firstname
dob
phone
account_name
account_type
company_name
category_name
email
```

The import transformation layer validates row values and normalizes supported date formats.

### Import behavior

- Each row is transformed and validated independently.
- Invalid rows are recorded as import errors.
- Valid rows continue through persistence even when other rows fail.
- The same user email identifies the same user.
- Email addresses are trimmed and normalized to lowercase.
- Repeated rows with the same email and matching user details reuse the existing user.
- If an email already belongs to a user with conflicting identity details, that row fails rather than silently overwriting the user's identity.
- Policies are identified by policy number. Importing an existing policy number updates the existing policy record.
- Master data records are reused through normalized lookup fields and unique indexes.

### Import job statuses

Import jobs track their processing lifecycle. The statuses used by the import job model are:

- `pending`
- `processing`
- `completed`
- `failed`

The job record stores row counters and timestamps. Row-level failures are stored separately so that clients can inspect the errors for a particular import.

## Data Model

The application uses separate MongoDB collections for the main insurance entities.

| Model / Collection | Purpose                                                                              |
| ------------------ | ------------------------------------------------------------------------------------ |
| `Agent`            | Stores agent information and normalized agent names.                                 |
| `User`             | Stores policyholder/customer details. Email is the unique user identity.             |
| `Account`          | Stores account details, including account name/type and its normalized identity key. |
| `LOB`              | Stores lines of business (policy categories).                                        |
| `Carrier`          | Stores insurance company/carrier details.                                            |
| `Policy`           | Stores policy information and references the related master records.                 |
| `ImportJob`        | Tracks the state and counters for each import.                                       |
| `ImportError`      | Stores row-level errors associated with an import job.                               |
| `Message`          | Stores messages after their scheduled jobs execute.                                  |
| `agendaJobs`       | Stores Agenda's persistent scheduled-job records.                                    |

### Policy relationships

A policy references the related records using MongoDB ObjectIds:

- `agentId` → Agent
- `userId` → User
- `accountId` → Account
- `lobId` → LOB
- `carrierId` → Carrier

The policy number has a unique index so that importing the same policy number updates the existing policy instead of creating a duplicate.

Normalized fields and unique indexes are used for master-data matching and to reduce duplicate master records.

## Scheduled Messages

Agenda is initialized after the MongoDB connection is established. The application registers the `save-scheduled-message` job handler and starts the scheduler during startup.

The job data includes the message, scheduled timestamp, and timezone. When the job runs, the handler creates a message document in the `messages` collection.

The Agenda job collection is configured as `agendaJobs`. Because jobs are stored in MongoDB, scheduled work can survive an application process restart, subject to the database remaining available and the scheduler being started again.

Default timezone:

```text
Asia/Kolkata
```

Clients can provide another valid IANA timezone in the request.

## CPU Monitoring and Process Restart

The CPU monitor uses Node.js process CPU-time measurements:

- `process.cpuUsage()` to measure CPU time consumed by the process.
- `process.hrtime.bigint()` to measure elapsed wall-clock time between samples.

The monitor calculates process CPU usage over each sampling interval. When usage is above the configured threshold for the required number of consecutive checks, it executes a PM2 restart command for the configured application name.

Current implementation defaults:

| Setting                       |                  Value |
| ----------------------------- | ---------------------: |
| CPU threshold                 |                    70% |
| Check interval                |              5 seconds |
| Consecutive breaches required |                      3 |
| PM2 process name              | `insurance-policy-api` |

These values are defined in `src/services/cpu-monitor.service.js`.

**Operational requirements:**

- Run the application under PM2 using the process name expected by the monitor.
- Ensure the PM2 executable is available in the runtime environment.
- Ensure the PM2 ecosystem configuration points to `src/index.js`.
- Review the threshold and restart behavior against the target deployment environment before production use.

This is process-level CPU monitoring, not host-wide CPU monitoring.

## Automated Tests

The project uses Jest for unit/integration-style tests and Supertest for HTTP route testing.

Run the complete test suite:

```bash
npm test
```

To run tests serially and ask Jest to detect open handles:

```bash
npm test -- --runInBand --detectOpenHandles
```

The test suite covers areas including:

- Health endpoint.
- Import and upload routes.
- Import job status and error retrieval.
- Policy search and user policy aggregation.
- Master-data persistence behavior.
- Policy upsert behavior.
- Row transformation and validation.
- CSV import orchestration.
- Worker behavior.
- File validation for CSV and XLSX.
- Scheduled-message route behavior.

Tests mock external service/model dependencies where appropriate so route and service behavior can be tested without requiring a live MongoDB database.

## Project Structure

The main source layout is organized by responsibility:

```text
insurance-policy-management-system/
├── src/
│   ├── __tests__/                 # Jest test suites
│   ├── config/
│   │   ├── agenda.js              # Agenda scheduler setup
│   │   ├── database.js            # MongoDB connection
│   │   └── swagger.js             # OpenAPI/Swagger configuration
│   ├── middleware/
│   │   └── upload.middleware.js   # Multer upload configuration
│   ├── models/                    # Mongoose models
│   ├── routes/                    # Express API routes
│   ├── services/
│   │   ├── import/                # Import, transformation, persistence,
│   │   │                          # query, aggregation and validation services
│   │   ├── worker/                # Worker Thread entry point
│   │   ├── cpu-monitor.service.js
│   │   ├── message-scheduler.service.js
│   │   ├── scheduled-message.service.js
│   │   └── worker-pool.service.js
│   ├── app.js                     # Express application configuration
│   └── index.js                   # Application entry point
├── ecosystem.config.cjs           # PM2 configuration
├── package.json
└── README.md
```

The exact set of files may evolve as the project is extended.

## Implementation Notes and Design Decisions

### User identity

Email is the primary and unique identity for a user. It is normalized before lookup and persistence. This matches the supplied import dataset, which contains email addresses rather than a separate username field.

If a repeated email is associated with conflicting user identity details, the row is rejected and recorded as an import error. This avoids silently merging different people into one user record.

### Separation of transformation and persistence

Worker Threads are responsible for CPU-side row transformation and validation. Database writes are performed by the main application thread. This keeps worker code independent of Mongoose connection state and centralizes persistence behavior.

### Partial-success imports

An import is not treated as all-or-nothing. A row that fails validation or persistence is recorded as an error, while other valid rows can still be processed. Import job counters provide a summary of the outcome.

### Scheduled job persistence

Agenda uses MongoDB as its job backend. Scheduled jobs are therefore persisted rather than relying only on in-memory timers.

### Configuration and production readiness

Before deploying to production, verify:

- `MONGODB_URI` is configured securely.
- The PM2 ecosystem script points to `src/index.js`.
- The PM2 process name matches the name used by the CPU monitor.
- The deployment environment has PM2 available to the application process.
- Upload limits are appropriate for expected file sizes and available memory.
- Database indexes are created as part of deployment/migration procedures.
- Secrets and production configuration are managed outside source control.
- Logs, monitoring, and operational restart behavior are suitable for the hosting environment.

---

## License

No license has been specified for this project.
