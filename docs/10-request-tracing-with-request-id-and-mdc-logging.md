---
sidebar_position: 10
title: "Chapter 10: Request Tracing with Request ID & MDC Logging"
slug: /10-request-tracing-with-request-id-and-mdc-logging
---

# Chapter 10: Request Tracing with Request ID & MDC Logging

In production microservices and high-concurrency web applications, hundreds of HTTP requests and background threads run simultaneously. When investigating errors in log files, it becomes almost impossible to distinguish which log statements belong to which specific HTTP request.

To solve this problem, software engineers use **Request Tracing** via **SLF4J MDC (Mapped Diagnostic Context)** and **`X-Request-ID` Headers**.

In this chapter, we will:
1. **Understand MDC & Request Tracing**: How `ThreadLocal` context binds unique Request IDs to log lines.
2. **Implement `RequestIdFilter`**: Intercepting incoming requests and populating MDC context.
3. **Configure Console Log Patterns**: Adding `[%X{requestId}]` to application logs.
4. **Include Request ID in Error Responses**: Updating `ErrorResponse` to pass `requestId` back to clients.

---

## 10.1 Understanding MDC & Request Tracing

### What is a Request ID / Correlation ID?
A **Request ID** (or Correlation ID) is a unique string (typically a UUID or short hash, e.g. `req-a1b2c3d4`) assigned to every incoming HTTP request as soon as it arrives at the backend server.

### What is SLF4J MDC (Mapped Diagnostic Context)?
**MDC** is a feature provided by SLF4J (backed by Logback) that allows developers to store key-value pairs per thread using `ThreadLocal` storage.

When a log statement is printed (`log.info("Processing request...")`), Logback automatically includes any contextual key-value pairs stored in MDC for the current thread!

```text
# Without MDC Logging:
2026-07-26 10:00:01.123 [http-nio-8080-exec-1] INFO  c.e.s.service.TaskService - Creating new task...
2026-07-26 10:00:01.125 [http-nio-8080-exec-2] INFO  c.e.s.service.TaskService - Fetching task list...
2026-07-26 10:00:01.128 [http-nio-8080-exec-1] ERROR c.e.s.service.TaskService - Task validation failed!

# With MDC Request Tracing:
2026-07-26 10:00:01.123 [http-nio-8080-exec-1] [req-a1b2c3d4] INFO  c.e.s.service.TaskService - Creating new task...
2026-07-26 10:00:01.125 [http-nio-8080-exec-2] [req-e5f6g7h8] INFO  c.e.s.service.TaskService - Fetching task list...
2026-07-26 10:00:01.128 [http-nio-8080-exec-1] [req-a1b2c3d4] ERROR c.e.s.service.TaskService - Task validation failed!
```

Notice how filtering logs by `[req-a1b2c3d4]` instantly isolates all log statements associated with that specific execution path!

---

## 10.2 Implementing `RequestIdFilter` (`OncePerRequestFilter`)

To attach a Request ID to every incoming request, we create a Servlet Filter extending Spring's `OncePerRequestFilter`.

Create `com/example/scheduler/filter/RequestIdFilter.java`:

```java
package com.example.scheduler.filter;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.MDC;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.UUID;

@Component
public class RequestIdFilter extends OncePerRequestFilter {

    public static final String REQUEST_ID_HEADER = "X-Request-ID";
    public static final String MDC_REQUEST_ID_KEY = "requestId";

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {

        // 1. Check if client or API Gateway supplied an existing X-Request-ID
        String requestId = request.getHeader(REQUEST_ID_HEADER);
        if (!StringUtils.hasText(requestId)) {
            // 2. Generate a new unique request ID if missing
            requestId = "req-" + UUID.randomUUID().toString().substring(0, 8);
        }

        try {
            // 3. Put requestId into SLF4J MDC
            MDC.put(MDC_REQUEST_ID_KEY, requestId);

            // 4. Set X-Request-ID header in the HTTP response
            response.setHeader(REQUEST_ID_HEADER, requestId);

            // 5. Continue filter execution chain
            filterChain.doFilter(request, response);
        } finally {
            // 6. CRITICAL: Clear MDC context to prevent thread-pool memory leaks
            MDC.remove(MDC_REQUEST_ID_KEY);
        }
    }
}
```

### Critical Filter Steps Explained
1. **`request.getHeader("X-Request-ID")`**: Reuses existing Request IDs if upstream clients, frontends, or API Gateways provided one.
2. **`UUID.randomUUID()`**: Generates a fallback UUID prefixed with `req-` if none was supplied.
3. **`MDC.put("requestId", requestId)`**: Stores the ID in the current thread's MDC context.
4. **`response.setHeader("X-Request-ID", requestId)`**: Passes the Request ID back to the client in response HTTP headers.
5. **`finally { MDC.remove("requestId"); }`**: **CRITICAL** step! Because Tomcat reuses thread pool workers, failing to remove MDC keys will cause stale Request IDs to leak into future requests handled by the same thread.

---

## 10.3 Custom Log Pattern in `application.properties`

To instruct SLF4J and Logback to print the `requestId` stored in MDC, update `src/main/resources/application.properties`:

```properties
# Console Logging Pattern with Request ID (%X{requestId})
logging.pattern.console=%d{yyyy-MM-dd HH:mm:ss.SSS} [%thread] [%X{requestId}] %-5level %logger{36} - %msg%n
```

### Pattern Specifiers
* **`%d{yyyy-MM-dd HH:mm:ss.SSS}`**: Timestamp.
* **`[%thread]`**: Name of the execution thread.
* **`[%X{requestId}]`**: Pulls the `requestId` key from SLF4J MDC context.
* **`%-5level`**: Log level (`INFO`, `WARN`, `ERROR`).
* **`%logger{36}`**: Logger name.
* **`%msg%n`**: Log message and newline.

---

## 10.4 Including Request ID in Error Responses

We also update `ErrorResponse` so that when errors occur, clients receive the `requestId` in the JSON response payload. Frontend developers can quote this `requestId` when submitting bug reports to backend developers!

Update `com/example/scheduler/dto/ErrorResponse.java`:

```java
package com.example.scheduler.dto;

import org.slf4j.MDC;
import java.time.LocalDateTime;

public record ErrorResponse(
        LocalDateTime timestamp,
        int status,
        String error,
        String message,
        String path,
        String requestId
) {
    public static ErrorResponse of(int status, String error, String message, String path) {
        return new ErrorResponse(
                LocalDateTime.now(),
                status,
                error,
                message,
                path,
                MDC.get("requestId") // Automatically retrieves current thread's Request ID from MDC
        );
    }
}
```

---

## 10.5 Testing Request Tracing Live via `curl`

Let's test request tracing live!

### Scenario 1: Server-Generated Request ID
Run a `curl` request without providing an `X-Request-ID` header:

```bash
curl -i -X GET http://localhost:8080/api/v1/tasks/999
```

#### HTTP Response Headers & Body:
```text
HTTP/1.1 404 Not Found
X-Request-ID: req-b2c3d4e5
Content-Type: application/json

{
  "timestamp": "2026-07-26T10:30:00.123",
  "status": 404,
  "error": "Not Found",
  "message": "Task with ID 999 not found",
  "path": "/api/v1/tasks/999",
  "requestId": "req-b2c3d4e5"
}
```

#### Application Console Log:
```text
2026-07-26 10:30:00.123 [http-nio-8080-exec-1] [req-b2c3d4e5] WARN  c.e.s.e.GlobalExceptionHandler - Task not found: Task with ID 999 not found
```

---

### Scenario 2: Custom Client-Provided Request ID
Pass a custom `X-Request-ID` header from the client:

```bash
curl -i -X GET http://localhost:8080/api/v1/tasks/999 \
  -H "X-Request-ID: my-custom-trace-12345"
```

#### HTTP Response Headers & Body:
```text
HTTP/1.1 404 Not Found
X-Request-ID: my-custom-trace-12345
Content-Type: application/json

{
  "timestamp": "2026-07-26T10:31:00.456",
  "status": 404,
  "error": "Not Found",
  "message": "Task with ID 999 not found",
  "path": "/api/v1/tasks/999",
  "requestId": "my-custom-trace-12345"
}
```

---

## Summary

In this chapter, we implemented request tracing and diagnostic logging:
* **MDC Context**: Stored `requestId` in SLF4J MDC using `ThreadLocal` context.
* **`RequestIdFilter`**: Automatically generated or propagated `X-Request-ID` headers across request execution chains.
* **Log Pattern**: Configured `[%X{requestId}]` in `application.properties` console logging pattern.
* **Observability**: Returned `requestId` in HTTP response headers and `ErrorResponse` payloads for end-to-end tracing.

Proceed to the next chapter—**Implementing Background Scheduling (`@Scheduled`)**—where we will build the periodic background scanner that transitions tasks automatically!
