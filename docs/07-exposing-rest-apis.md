---
sidebar_position: 7
title: "Chapter 7: Exposing REST APIs (TaskController)"
slug: /07-exposing-rest-apis
---

# Chapter 7: Exposing REST APIs (`TaskController`)

With our business logic layer complete, we can now expose our Task Scheduler Service over HTTP by building a **REST Controller**.

In Spring Boot, the controller layer handles incoming HTTP requests, maps JSON request payloads to DTOs, triggers validation, delegates business processing to `TaskService`, and returns JSON HTTP responses with appropriate HTTP status codes.

In this chapter, we will:
1. **Implement `TaskController`**: Exposing CRUD endpoints under `/api/v1/tasks`.
2. **Explain Spring MVC Annotations**: `@RestController`, `@RequestMapping`, `@Valid`, `@ResponseStatus`.
3. **Run the Application & Test via `curl`**: Complete hands-on testing guide using terminal commands.
4. **Write Web Layer Unit Tests**: Testing endpoints using `@WebMvcTest` and `MockMvc`.

---

## 7.1 Implementing `TaskController`

Create `com/example/scheduler/controller/TaskController.java`:

```java
package com.example.scheduler.controller;

import com.example.scheduler.dto.CreateTaskRequest;
import com.example.scheduler.dto.TaskExecutionLogResponse;
import com.example.scheduler.dto.TaskResponse;
import com.example.scheduler.dto.UpdateTaskRequest;
import com.example.scheduler.entity.TaskStatus;
import com.example.scheduler.service.TaskService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/tasks")
@RequiredArgsConstructor
public class TaskController {

    private final TaskService taskService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public TaskResponse createTask(@Valid @RequestBody CreateTaskRequest request) {
        return taskService.createTask(request);
    }

    @GetMapping
    public List<TaskResponse> getAllTasks(@RequestParam(required = false) TaskStatus status) {
        return taskService.getAllTasks(status);
    }

    @GetMapping("/{taskId}")
    public TaskResponse getTaskById(@PathVariable Long taskId) {
        return taskService.getTaskById(taskId);
    }

    @PutMapping("/{taskId}")
    public TaskResponse updateTask(@PathVariable Long taskId, @Valid @RequestBody UpdateTaskRequest request) {
        return taskService.updateTask(taskId, request);
    }

    @DeleteMapping("/{taskId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteTask(@PathVariable Long taskId) {
        taskService.deleteTask(taskId);
    }

    @GetMapping("/{taskId}/logs")
    public List<TaskExecutionLogResponse> getTaskLogs(@PathVariable Long taskId) {
        return taskService.getTaskLogs(taskId);
    }
}
```

---

## 7.2 Spring Web Annotation Breakdown

* **`@RestController`**: Combines `@Controller` and `@ResponseBody`. Tells Spring that method return values should be serialized directly into JSON HTTP response bodies.
* **`@RequestMapping("/api/v1/tasks")`**: Sets the base URL path for all endpoints in this class.
* **`@Valid`**: Triggers Jakarta Bean Validation on the request body (e.g., checking `@NotBlank` on `taskName`).
* **`@RequestBody`**: Deserializes incoming JSON HTTP request bodies into Java DTO objects.
* **`@PathVariable`**: Extracts dynamic values from URL path segments (e.g. `{taskId}`).
* **`@RequestParam`**: Extracts query parameters from the URL (e.g. `?status=RUNNING`).
* **`@ResponseStatus(HttpStatus.CREATED)`**: Explicitly sets the HTTP status code to `201 Created` for resource creation, or `204 No Content` for deletion.

---

## 7.3 Testing APIs Live with `curl` Commands

Now that our REST controller is implemented, let's start the server and test our endpoints live using `curl` commands in Git Bash or Terminal!

### Step 1: Start the Application
```bash
./mvnw spring-boot:run
```

Ensure the output shows `Tomcat initialized with port 8080 (http)`.

---

### Step 2: Create a New Scheduled Task (`POST`)
Run the following `curl` command to create a new task:

```bash
curl -X POST http://localhost:8080/api/v1/tasks \
  -H "Content-Type: application/json" \
  -d '{
    "taskName": "Process Daily Invoices",
    "startTime": "2026-07-26T10:00:00",
    "endTime": "2026-07-26T10:30:00"
  }'
```

#### Response (`HTTP 201 Created`):
```json
{
  "taskId": 1,
  "taskName": "Process Daily Invoices",
  "startTime": "2026-07-26T10:00:00",
  "endTime": "2026-07-26T10:30:00",
  "status": "READY",
  "createdAt": "2026-07-26T09:30:00.123456"
}
```

---

### Step 3: Fetch All Tasks (`GET`)
To retrieve all tasks:

```bash
curl -X GET http://localhost:8080/api/v1/tasks
```

To filter tasks by status (e.g. `?status=READY`):

```bash
curl -X GET "http://localhost:8080/api/v1/tasks?status=READY"
```

#### Response (`HTTP 200 OK`):
```json
[
  {
    "taskId": 1,
    "taskName": "Process Daily Invoices",
    "startTime": "2026-07-26T10:00:00",
    "endTime": "2026-07-26T10:30:00",
    "status": "READY",
    "createdAt": "2026-07-26T09:30:00.123456"
  }
]
```

---

### Step 4: Fetch Single Task by ID (`GET`)
```bash
curl -X GET http://localhost:8080/api/v1/tasks/1
```

---

### Step 5: Update a Task Schedule (`PUT`)
```bash
curl -X PUT http://localhost:8080/api/v1/tasks/1 \
  -H "Content-Type: application/json" \
  -d '{
    "taskName": "Process Daily Invoices (Updated)",
    "startTime": "2026-07-26T11:00:00",
    "endTime": "2026-07-26T11:30:00"
  }'
```

---

### Step 6: Delete a Task (`DELETE`)
```bash
curl -i -X DELETE http://localhost:8080/api/v1/tasks/1
```

#### Response (`HTTP 204 No Content`):
```text
HTTP/1.1 204 No Content
Date: Sun, 26 Jul 2026 09:35:00 GMT
```

---

## 7.4 Writing Web Layer Unit Tests (`@WebMvcTest`)

To verify controller HTTP mappings without starting the full Spring Boot application server or database connection, we use `@WebMvcTest`.

Create `src/test/java/com/example/scheduler/controller/TaskControllerTest.java`:

```java
package com.example.scheduler.controller;

import com.example.scheduler.dto.CreateTaskRequest;
import com.example.scheduler.dto.TaskResponse;
import com.example.scheduler.entity.TaskStatus;
import com.example.scheduler.service.TaskService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDateTime;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(TaskController.class)
class TaskControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private TaskService taskService;

    @Test
    @DisplayName("POST /api/v1/tasks should return 201 Created and task details")
    void shouldCreateTaskAndReturn201() throws Exception {
        LocalDateTime now = LocalDateTime.now();
        CreateTaskRequest request = new CreateTaskRequest(
                "Process Invoices",
                now.plusMinutes(5),
                now.plusMinutes(25)
        );

        TaskResponse response = new TaskResponse(
                1L,
                "Process Invoices",
                request.startTime(),
                request.endTime(),
                TaskStatus.READY,
                now
        );

        when(taskService.createTask(any(CreateTaskRequest.class))).thenReturn(response);

        mockMvc.perform(post("/api/v1/tasks")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.taskId").value(1))
                .andExpect(jsonPath("$.taskName").value("Process Invoices"))
                .andExpect(jsonPath("$.status").value("READY"));
    }

    @Test
    @DisplayName("GET /api/v1/tasks should return task list and 200 OK")
    void shouldReturnTaskListAnd200() throws Exception {
        LocalDateTime now = LocalDateTime.now();
        TaskResponse response = new TaskResponse(
                1L,
                "Process Invoices",
                now.plusMinutes(5),
                now.plusMinutes(25),
                TaskStatus.READY,
                now
        );

        when(taskService.getAllTasks(null)).thenReturn(List.of(response));

        mockMvc.perform(get("/api/v1/tasks"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].taskId").value(1))
                .andExpect(jsonPath("$[0].taskName").value("Process Invoices"));
    }

    @Test
    @DisplayName("DELETE /api/v1/tasks/{id} should return 204 No Content")
    void shouldDeleteTaskAndReturn204() throws Exception {
        mockMvc.perform(delete("/api/v1/tasks/1"))
                .andExpect(status().isNoContent());
    }
}
```

---

## Summary

In this chapter, we exposed our application over HTTP:
* **`TaskController`**: Exposing REST endpoints for task CRUD operations and logs under `/api/v1/tasks`.
* **Testing via `curl`**: Complete hands-on examples to test task creation, retrieval, updates, and deletion.
* **Web Layer Unit Testing**: Testing HTTP status codes and JSON responses using `@WebMvcTest` and `MockMvc`.

Proceed to the next chapter—**Global Exception Handling (`@RestControllerAdvice`)**—where we will replace default Spring error pages with clean, standardized JSON error payloads!
