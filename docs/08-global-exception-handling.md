---
sidebar_position: 8
title: "Chapter 8: Global Exception Handling (@RestControllerAdvice)"
slug: /08-global-exception-handling
---

# Chapter 8: Global Exception Handling (`@RestControllerAdvice`)

When unhandled exceptions occur in a Web REST API, Spring Boot's default behavior returns generic HTML Whitelabel error pages or exposes raw server stack traces.

In production applications, exposing raw stack traces creates security risks and confuses frontend clients. Instead, REST services must intercept exceptions centrally and return clean, standardized **JSON Error Payloads**.

In this chapter, we will:
1. **Understand Why Global Exception Handling Matters**: Avoiding Whitelabel HTML error pages and unhandled stack traces.
2. **Design a Standardized `ErrorResponse` DTO**: Defining a uniform JSON error structure.
3. **Implement `@RestControllerAdvice`**: Centralizing exception interception using `@ExceptionHandler`.
4. **Test Exception Scenarios via `curl`**: Testing 404 Not Found and 400 Bad Request error responses live.

---

## 8.1 Why Global Exception Handling?

### What Happens Without Global Exception Handling?
Without custom exception handling, if a user requests a task ID that does not exist (`GET /api/v1/tasks/999`), `TaskService` throws a `TaskNotFoundException`. 

If unhandled, Spring Boot returns a default `500 Internal Server Error` with a Whitelabel HTML page or stack trace:

```html
<!-- Default Spring Whitelabel Error Page -->
<html><body><h1>Whitelabel Error Page</h1>
<p>This application has no explicit mapping for /error...</p>
<p>com.example.scheduler.exception.TaskNotFoundException: Task with ID 999 not found...</p>
</body></html>
```

### Benefits of Centralized Exception Handling
* **Consistency**: Every error—whether a missing resource, invalid validation input, or server crash—returns the exact same JSON field structure.
* **Proper HTTP Status Codes**: Maps domain exceptions to correct HTTP status codes (`404 NOT FOUND` instead of `500 INTERNAL SERVER ERROR`).
* **Security**: Hides internal Java stack traces from public API clients.

---

## 8.2 Standardized `ErrorResponse` DTO

We define a uniform JSON record structure returned whenever an exception is caught.

Create `com/example/scheduler/dto/ErrorResponse.java`:

```java
package com.example.scheduler.dto;

import java.time.LocalDateTime;

public record ErrorResponse(
        LocalDateTime timestamp,
        int status,
        String error,
        String message,
        String path
) {
    public static ErrorResponse of(int status, String error, String message, String path) {
        return new ErrorResponse(
                LocalDateTime.now(),
                status,
                error,
                message,
                path
        );
    }
}
```

### JSON Structure
When serialized, every error response looks like this:

```json
{
  "timestamp": "2026-07-26T10:15:30.123",
  "status": 404,
  "error": "Not Found",
  "message": "Task with ID 999 not found",
  "path": "/api/v1/tasks/999"
}
```

---

## 8.3 Implementing `@RestControllerAdvice`

In Spring MVC, `@RestControllerAdvice` is a specialized component that intercepts exceptions thrown by any `@RestController` across the entire application.

Create `com/example/scheduler/exception/GlobalExceptionHandler.java`:

```java
package com.example.scheduler.exception;

import com.example.scheduler.dto.ErrorResponse;
import jakarta.servlet.http.HttpServletRequest;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.stream.Collectors;

@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

    // 1. Handle TaskNotFoundException -> 404 NOT FOUND
    @ExceptionHandler(TaskNotFoundException.class)
    public ResponseEntity<ErrorResponse> handleTaskNotFoundException(
            TaskNotFoundException ex,
            HttpServletRequest request
    ) {
        log.warn("Task not found: {}", ex.getMessage());
        ErrorResponse errorResponse = ErrorResponse.of(
                HttpStatus.NOT_FOUND.value(),
                HttpStatus.NOT_FOUND.getReasonPhrase(),
                ex.getMessage(),
                request.getRequestURI()
        );
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(errorResponse);
    }

    // 2. Handle InvalidTaskScheduleException -> 400 BAD REQUEST
    @ExceptionHandler(InvalidTaskScheduleException.class)
    public ResponseEntity<ErrorResponse> handleInvalidTaskScheduleException(
            InvalidTaskScheduleException ex,
            HttpServletRequest request
    ) {
        log.warn("Invalid task schedule: {}", ex.getMessage());
        ErrorResponse errorResponse = ErrorResponse.of(
                HttpStatus.BAD_REQUEST.value(),
                HttpStatus.BAD_REQUEST.getReasonPhrase(),
                ex.getMessage(),
                request.getRequestURI()
        );
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(errorResponse);
    }

    // 3. Handle @Valid DTO Validation Errors -> 400 BAD REQUEST
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponse> handleValidationException(
            MethodArgumentNotValidException ex,
            HttpServletRequest request
    ) {
        String validationErrors = ex.getBindingResult().getFieldErrors().stream()
                .map(FieldError::getDefaultMessage)
                .collect(Collectors.joining("; "));

        log.warn("Validation error: {}", validationErrors);
        ErrorResponse errorResponse = ErrorResponse.of(
                HttpStatus.BAD_REQUEST.value(),
                HttpStatus.BAD_REQUEST.getReasonPhrase(),
                validationErrors,
                request.getRequestURI()
        );
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(errorResponse);
    }

    // 4. Fallback Handler for unexpected exceptions -> 500 INTERNAL SERVER ERROR
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> handleGenericException(
            Exception ex,
            HttpServletRequest request
    ) {
        log.error("Unhandled exception occurred", ex);
        ErrorResponse errorResponse = ErrorResponse.of(
                HttpStatus.INTERNAL_SERVER_ERROR.value(),
                HttpStatus.INTERNAL_SERVER_ERROR.getReasonPhrase(),
                "An unexpected error occurred",
                request.getRequestURI()
        );
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(errorResponse);
    }
}
```

### Annotations Explained
* **`@RestControllerAdvice`**: Applies exception handling globally across all REST controllers and automatically serializes returned objects into JSON response bodies.
* **`@ExceptionHandler(TaskNotFoundException.class)`**: Declares the specific exception class that the annotated method handles.
* **`MethodArgumentNotValidException`**: Caught automatically when Spring `@Valid` annotation checks fail on incoming `@RequestBody` DTOs.

---

## 8.4 Testing Exception Handling Live via `curl`

Let's test our error handling live!

### Scenario 1: Testing 404 Not Found
Request a task ID that does not exist:

```bash
curl -i -X GET http://localhost:8080/api/v1/tasks/999
```

#### Output (`HTTP 404 Not Found`):
```text
HTTP/1.1 404 Not Found
Content-Type: application/json

{
  "timestamp": "2026-07-26T10:15:30.456",
  "status": 404,
  "error": "Not Found",
  "message": "Task with ID 999 not found",
  "path": "/api/v1/tasks/999"
}
```

---

### Scenario 2: Testing 400 Bad Request (Validation Failure)
Send an invalid payload with a blank task name:

```bash
curl -i -X POST http://localhost:8080/api/v1/tasks \
  -H "Content-Type: application/json" \
  -d '{
    "taskName": "",
    "startTime": "2026-07-26T10:00:00",
    "endTime": "2026-07-26T10:30:00"
  }'
```

#### Output (`HTTP 400 Bad Request`):
```text
HTTP/1.1 400 Bad Request
Content-Type: application/json

{
  "timestamp": "2026-07-26T10:16:00.789",
  "status": 400,
  "error": "Bad Request",
  "message": "Task name is required",
  "path": "/api/v1/tasks"
}
```

---

### Scenario 3: Testing 400 Bad Request (Invalid Time Schedule)
Send a request where `endTime` is before `startTime`:

```bash
curl -i -X POST http://localhost:8080/api/v1/tasks \
  -H "Content-Type: application/json" \
  -d '{
    "taskName": "Invalid Time Window",
    "startTime": "2026-07-26T12:00:00",
    "endTime": "2026-07-26T10:00:00"
  }'
```

#### Output (`HTTP 400 Bad Request`):
```text
HTTP/1.1 400 Bad Request
Content-Type: application/json

{
  "timestamp": "2026-07-26T10:17:00.123",
  "status": 400,
  "error": "Bad Request",
  "message": "End time must be strictly after start time",
  "path": "/api/v1/tasks"
}
```

---

## Summary

In this chapter, we implemented global exception handling:
* **`ErrorResponse`**: Created a standardized DTO for error responses (`timestamp`, `status`, `error`, `message`, `path`).
* **`@RestControllerAdvice`**: Implemented `GlobalExceptionHandler` with `@ExceptionHandler` methods.
* **Handled Errors**: Mapped custom exceptions to `404 NOT FOUND` and `400 BAD REQUEST`, plus fallback for unexpected `500 INTERNAL SERVER ERROR`.
* **Tested via `curl`**: Verified live error payloads for missing resources and invalid validation inputs.

Proceed to the next chapter—**API Documentation with OpenAPI & Swagger UI**—where we will configure interactive browser-based API documentation using `springdoc-openapi`!
