---
sidebar_position: 13
title: "Chapter 13: Testing & Verification"
slug: /13-testing-and-verification
---

# Chapter 13: Testing & Verification

With our Task Scheduler Service fully implemented—including REST APIs, JPA persistence, `@Scheduled` background processing, MDC request tracing, and Micrometer observability—it is time for **End-to-End System Testing & Verification**.

In this chapter, we will walk through a structured, hands-on testing suite using `curl` commands, the H2 Database Console, and application logs.

We will cover:
1. **End-to-End `curl` Command Test Plan**: Designing step-by-step API test scenarios.
2. **Automated Test Script (`test-api.sh`)**: Running all `curl` tests automatically.
3. **Inspecting In-Memory SQL Tables via H2 Console**: Verifying database state directly.
4. **Verifying MDC Tracing Logs**: Tracing `[req-xxxx]` vs `[scan-yyyy]` in console logs.
5. **Verifying Custom Metrics**: Checking Micrometer task execution counters.

---

## 13.1 End-to-End `curl` Command Test Suite

Launch your Spring Boot application in Terminal 1:

```bash
./mvnw spring-boot:run
```

Then open Terminal 2 and execute the following test scenarios in sequence.

---

### Test 1: Check System Health
Verify that the service and in-memory H2 database are online and healthy.

```bash
curl -i -X GET http://localhost:8080/actuator/health
```

#### Expected Response (`HTTP 200 OK`):
```json
{
  "status": "UP",
  "components": {
    "db": {
      "status": "UP",
      "details": {
        "database": "H2"
      }
    }
  }
}
```

---

### Test 2: Create a Task Set to Run Immediately (`READY` State)
Create a task whose `startTime` was 1 minute ago and `endTime` is in 10 minutes:

```bash
curl -i -X POST http://localhost:8080/api/v1/tasks \
  -H "Content-Type: application/json" \
  -H "X-Request-ID: test-req-001" \
  -d '{
    "taskName": "Process Welcome Email Queue",
    "startTime": "2026-07-26T10:00:00",
    "endTime": "2026-07-26T10:30:00"
  }'
```

#### Expected Response (`HTTP 201 Created`):
```json
{
  "taskId": 1,
  "taskName": "Process Welcome Email Queue",
  "startTime": "2026-07-26T10:00:00",
  "endTime": "2026-07-26T10:30:00",
  "status": "READY",
  "createdAt": "2026-07-26T10:01:00"
}
```

---

### Test 3: Trigger Background Scan & Verify State Transition (`RUNNING`)
Trigger the background scanner manually or wait 5 seconds for `@Scheduled` to execute:

```bash
curl -i -X POST http://localhost:8080/api/v1/tasks/scan
```

Now fetch Task ID 1 to verify its status transitioned to `RUNNING`:

```bash
curl -i -X GET http://localhost:8080/api/v1/tasks/1
```

#### Expected Response (`HTTP 200 OK`):
```json
{
  "taskId": 1,
  "taskName": "Process Welcome Email Queue",
  "status": "RUNNING"
}
```

---

### Test 4: Inspect Task Execution Audit Logs
Fetch the execution audit history for Task ID 1:

```bash
curl -i -X GET http://localhost:8080/api/v1/tasks/1/logs
```

#### Expected Response (`HTTP 200 OK`):
```json
[
  {
    "logId": 1,
    "taskId": 1,
    "executedAt": "2026-07-26T10:01:05",
    "statusAtExecution": "RUNNING",
    "message": "Task status transitioned from READY to RUNNING"
  }
]
```

---

### Test 5: Verify Error Handling (404 Not Found & 400 Bad Request)

#### A. Test Non-Existent Task ID (404 Not Found):
```bash
curl -i -X GET http://localhost:8080/api/v1/tasks/999
```

#### Response (`HTTP 404 Not Found`):
```json
{
  "status": 404,
  "error": "Not Found",
  "message": "Task with ID 999 not found",
  "path": "/api/v1/tasks/999",
  "requestId": "req-xxxx"
}
```

#### B. Test Invalid Payload Validation (400 Bad Request):
```bash
curl -i -X POST http://localhost:8080/api/v1/tasks \
  -H "Content-Type: application/json" \
  -d '{
    "taskName": "",
    "startTime": "2026-07-26T10:00:00",
    "endTime": "2026-07-26T10:30:00"
  }'
```

#### Response (`HTTP 400 Bad Request`):
```json
{
  "status": 400,
  "error": "Bad Request",
  "message": "Task name is required",
  "path": "/api/v1/tasks"
}
```

---

## 13.2 Running the Automated `test-api.sh` Script

To execute all the above `curl` test scenarios in a single command, run the included `test-api.sh` script in Git Bash:

```bash
chmod +x test-api.sh
./test-api.sh
```

---

## 13.3 Inspecting Tables via H2 Database Console

1. Open your web browser to [http://localhost:8080/h2-console](http://localhost:8080/h2-console).
2. Enter JDBC URL: `jdbc:h2:mem:tasksdb` | Username: `sa` | Password: *(blank)*.
3. Click **Connect**.
4. Run SQL Query:
   ```sql
   SELECT * FROM SCHEDULED_TASK;
   SELECT * FROM TASK_EXECUTION_LOG;
   ```

You will see rows populated directly by your `curl` requests and updated by the background scanner!

---

## 13.4 Verifying MDC Tracing Logs

Observe Terminal 1 running your application. You will see formatted logs cleanly distinguishing client requests from background scanning threads:

```text
# Client HTTP Request Log:
2026-07-26 10:01:00.123 [http-nio-8080-exec-1] [test-req-001] INFO  c.e.s.c.TaskController - Creating new task...

# Background Scanner Job Log:
2026-07-26 10:01:05.002 [scheduling-1] [scan-a1b2c3d4] INFO  c.e.s.s.TaskSchedulerScanner - Task ID 1 ('Process Welcome Email Queue') transitioned to RUNNING
```

---

## 13.5 Verifying Custom Micrometer Metrics

Fetch the custom processing counter metric:

```bash
curl -s http://localhost:8080/actuator/metrics/tasks.processed.total
```

#### Response:
```json
{
  "name": "tasks.processed.total",
  "measurements": [
    {
      "statistic": "COUNT",
      "value": 1.0
    }
  ],
  "availableTags": [
    {
      "tag": "status",
      "values": ["RUNNING"]
    }
  ]
}
```

---

## Summary

In this chapter, we performed end-to-end testing and verification:
* **`curl` Test Plan**: Verified health checks, task creation, manual scans, audit logs, and error responses.
* **`test-api.sh`**: Ran automated bash test script against local REST endpoints.
* **Database & Log Verification**: Inspected H2 SQL tables and verified `[req-xxxx]` vs `[scan-yyyy]` MDC trace logs.
* **Observability Verification**: Confirmed custom Micrometer counters in `/actuator/metrics`.

Proceed to the final chapter—**Conclusion & Summary**—for a complete recap of everything we built!
