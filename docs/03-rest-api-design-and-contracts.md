---
sidebar_position: 3
title: "Chapter 3: REST API Design & Contracts"
slug: /03-rest-api-design-and-contracts
---

# Chapter 3: REST API Design & Contracts

Before implementing Java controllers or writing database queries, software teams establish a **REST API Contract**. An API contract serves as a blueprint defining how clients (web frontends, mobile apps, or external callers) interact with our backend service.

In this chapter, we will design the RESTful API specification for our **Task Scheduler Service**:
1. **REST Design Principles**: Standard conventions for resource naming, HTTP verbs, and HTTP status codes.
2. **Endpoint Specification Summary**: Full table of all API endpoints.
3. **Request & Response DTO Schemas**: Concrete JSON payload structures for creating, retrieving, and updating tasks.

---

## 3.1 REST Design Principles

**REST (Representational State Transfer)** is an architectural style for designing networked applications. It relies on standard HTTP standards and stateless communication.

### 1. Resource-Oriented URL Naming
* Endpoints represent **resources** (nouns in plural form), not actions (verbs).
* **Good**: `/api/v1/tasks` (Noun representing the task collection).
* **Bad**: `/api/v1/getTasks` or `/api/v1/createTask` (Using verbs in URLs violates REST principles).

### 2. HTTP Verbs for Actions
We use standard HTTP methods to perform operations on resources:
* **`GET`**: Retrieve a resource or collection of resources (Read-only, idempotent).
* **`POST`**: Create a new resource.
* **`PUT`**: Replace or update an existing resource.
* **`DELETE`**: Remove a resource.

### 3. Meaningful HTTP Status Codes
HTTP response status codes tell the client the result of their request:

| Code Range | Category | Common Status Codes Used in Our Service |
| :--- | :--- | :--- |
| **`2xx`** | **Success** | **`200 OK`**: Request succeeded.<br/>**`201 Created`**: Resource successfully created.<br/>**`204 No Content`**: Resource deleted successfully. |
| **`4xx`** | **Client Errors** | **`400 Bad Request`**: Validation failure or invalid input.<br/>**`404 Not Found`**: Requested resource or task ID does not exist. |
| **`5xx`** | **Server Errors** | **`500 Internal Server Error`**: Unexpected server-side failure. |

---

## 3.2 Endpoint Specification Summary

Here is the complete REST API endpoint matrix for our Task Scheduler Service:

| HTTP Method | Resource Endpoint | Description | Query Parameters / Path Vars | Success Code | Error Codes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`POST`** | `/api/v1/tasks` | Create a new scheduled task | Request Body (JSON) | `201 Created` | `400 Bad Request` |
| **`GET`** | `/api/v1/tasks` | List all tasks | `?status=RUNNING` *(Optional filter)* | `200 OK` | `200 OK` (empty list) |
| **`GET`** | `/api/v1/tasks/{taskId}` | Get details of a single task | `{taskId}` *(Path variable)* | `200 OK` | `404 Not Found` |
| **`PUT`** | `/api/v1/tasks/{taskId}` | Update task schedule or name | `{taskId}` + Request Body | `200 OK` | `400 Bad Request`, `404 Not Found` |
| **`DELETE`** | `/api/v1/tasks/{taskId}` | Delete a task | `{taskId}` *(Path variable)* | `204 No Content` | `404 Not Found` |
| **`GET`** | `/api/v1/tasks/{taskId}/logs` | Get execution logs for a task | `{taskId}` *(Path variable)* | `200 OK` | `404 Not Found` |
| **`POST`** | `/api/v1/tasks/scan` | Trigger manual scan *(Testing helper)* | None | `200 OK` | `500 Server Error` |

---

## 3.3 Request & Response DTO Schemas

In Spring Boot, we do not expose database entity objects directly to API clients. Instead, we use **Data Transfer Objects (DTOs)** to decouple internal database structures from external API representations.

### 1. Create Task Request (`POST /api/v1/tasks`)

When creating a new task, the client provides the task name and its execution time window (`startTime` and `endTime` in ISO-8601 UTC format):

```json
{
  "taskName": "Send Daily Email Summary",
  "startTime": "2026-07-26T10:00:00",
  "endTime": "2026-07-26T10:30:00"
}
```

* **Validation Constraints**:
  * `taskName`: Must not be blank (`@NotBlank`).
  * `startTime`: Required (`@NotNull`).
  * `endTime`: Required (`@NotNull`), must be after `startTime`.

---

### 2. Update Task Request (`PUT /api/v1/tasks/{taskId}`)

Allows updating an existing task's name or scheduled execution window:

```json
{
  "taskName": "Send Daily Email Summary (Updated)",
  "startTime": "2026-07-26T11:00:00",
  "endTime": "2026-07-26T11:30:00"
}
```

---

### 3. Task Response Payload (`TaskResponse`)

Returned when creating, fetching, or updating a task:

```json
{
  "taskId": 1,
  "taskName": "Send Daily Email Summary",
  "startTime": "2026-07-26T10:00:00",
  "endTime": "2026-07-26T10:30:00",
  "status": "READY",
  "createdAt": "2026-07-26T09:15:30"
}
```

* **Possible Status Values**:
  * `"READY"`: Waiting for `startTime`.
  * `"RUNNING"`: Currently active (`now >= startTime` and `now < endTime`).
  * `"FINISHED"`: Completed (`now >= endTime`).

---

### 4. Task List Response (`GET /api/v1/tasks` or `GET /api/v1/tasks?status=RUNNING`)

Returns an array of task objects:

```json
[
  {
    "taskId": 1,
    "taskName": "Send Daily Email Summary",
    "startTime": "2026-07-26T10:00:00",
    "endTime": "2026-07-26T10:30:00",
    "status": "READY",
    "createdAt": "2026-07-26T09:15:30"
  },
  {
    "taskId": 2,
    "taskName": "Cleanup Temporary Files",
    "startTime": "2026-07-26T08:00:00",
    "endTime": "2026-07-26T08:05:00",
    "status": "FINISHED",
    "createdAt": "2026-07-26T07:50:00"
  }
]
```

---

### 5. Task Execution Log Response (`GET /api/v1/tasks/{taskId}/logs`)

Returns the execution audit history generated by the background scanner for a specific task:

```json
[
  {
    "logId": 101,
    "taskId": 1,
    "executedAt": "2026-07-26T10:00:05",
    "statusAtExecution": "RUNNING",
    "message": "Task status transitioned from READY to RUNNING"
  },
  {
    "logId": 102,
    "taskId": 1,
    "executedAt": "2026-07-26T10:30:05",
    "statusAtExecution": "FINISHED",
    "message": "Task status transitioned from RUNNING to FINISHED"
  }
]
```

---

### 6. Standardized Error Response (`ErrorResponse`)

When an error occurs (such as requesting a non-existent task ID or sending invalid inputs), the backend returns a uniform JSON error payload:

```json
{
  "timestamp": "2026-07-26T09:30:00.123",
  "status": 404,
  "error": "Not Found",
  "message": "Task with ID 999 not found",
  "path": "/api/v1/tasks/999",
  "requestId": "req-a1b2c3d4-e5f6-7890"
}
```

* **Key Field**: `requestId` allows tracing the exact error in application logs.

---

## Summary

In this chapter, we defined the complete REST API contract:
* **Conventions**: `/api/v1/tasks` resource URLs and standard HTTP methods/status codes.
* **Endpoints**: 7 REST endpoints supporting task CRUD operations, execution logs, and manual scan triggers.
* **DTO Schemas**: Request payloads (`CreateTaskRequest`, `UpdateTaskRequest`), Response payloads (`TaskResponse`, `TaskExecutionLogResponse`), and standard `ErrorResponse`.

With our REST contract defined, proceed to the next chapter—**Database Configuration & H2 Setup**—where we will configure our in-memory database and connection settings in Spring Boot!
