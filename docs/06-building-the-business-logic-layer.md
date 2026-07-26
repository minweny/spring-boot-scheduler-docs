---
sidebar_position: 6
title: "Chapter 6: Building the Business Logic Layer (TaskService)"
slug: /06-building-the-business-logic-layer
---

# Chapter 6: Building the Business Logic Layer (`TaskService`)

With our database entities and repositories established, we now implement the **Business Logic Layer**. 

In Spring Boot architecture, the business logic layer sits between the web controllers and database repositories. It enforces domain validation rules, orchestrates transaction boundaries, maps entities to DTOs, and handles business exceptions.

In this chapter, we will:
1. **Understand Service Layer Responsibilities**: Why we separate business logic from REST controllers.
2. **Create DTOs & Custom Exceptions**: Defining records for API payloads and custom runtime exceptions.
3. **Implement `TaskService`**: Writing core CRUD operations and time-window validation.
4. **Write Unit Tests with Mockito**: Testing service logic in isolation using `@ExtendWith(MockitoExtension.class)`.

---

## 6.1 Understanding the Service Layer

### Why Separate Service Logic from Controllers?
Beginners often place business logic directly inside `@RestController` methods. However, separating business logic into dedicated `@Service` classes provides major software engineering benefits:
* **Single Responsibility Principle (SRP)**: Controllers focus strictly on HTTP request/response handling, while services handle business rules.
* **Reusability**: Business methods can be invoked by REST controllers, background `@Scheduled` jobs, or message queues without duplicating code.
* **Declarative Transaction Management**: The `@Transactional` annotation allows Spring to manage database transactions automatically.
* **Isolated Testability**: Services can be unit-tested cleanly using Mockito without launching an embedded HTTP web server.

---

## 6.2 Creating Custom Exceptions & DTOs

Before writing `TaskService`, we create custom exceptions and Data Transfer Objects (DTOs) under `com.example.scheduler.exception` and `com.example.scheduler.dto`.

### 1. Custom Exceptions
Creating domain-specific exceptions ensures clean error handling across the application:

* **`TaskNotFoundException`**: Thrown when a requested task ID does not exist.
  ```java
  package com.example.scheduler.exception;

  public class TaskNotFoundException extends RuntimeException {
      public TaskNotFoundException(Long taskId) {
          super("Task with ID " + taskId + " not found");
      }
  }
  ```

* **`InvalidTaskScheduleException`**: Thrown when a client provides an invalid time window (e.g., `endTime` before `startTime`).
  ```java
  package com.example.scheduler.exception;

  public class InvalidTaskScheduleException extends RuntimeException {
      public InvalidTaskScheduleException(String message) {
          super(message);
      }
  }
  ```

---

### 2. Request & Response DTOs (Java Records)
Java `record` classes provide compact, immutable data carriers ideally suited for DTOs.

* **`CreateTaskRequest`**:
  ```java
  package com.example.scheduler.dto;

  import jakarta.validation.constraints.NotBlank;
  import jakarta.validation.constraints.NotNull;
  import java.time.LocalDateTime;

  public record CreateTaskRequest(
          @NotBlank(message = "Task name is required")
          String taskName,

          @NotNull(message = "Start time is required")
          LocalDateTime startTime,

          @NotNull(message = "End time is required")
          LocalDateTime endTime
  ) {}
  ```

* **`TaskResponse`**:
  ```java
  package com.example.scheduler.dto;

  import com.example.scheduler.entity.ScheduledTask;
  import com.example.scheduler.entity.TaskStatus;
  import java.time.LocalDateTime;

  public record TaskResponse(
          Long taskId,
          String taskName,
          LocalDateTime startTime,
          LocalDateTime endTime,
          TaskStatus status,
          LocalDateTime createdAt
  ) {
      public static TaskResponse fromEntity(ScheduledTask task) {
          return new TaskResponse(
                  task.getTaskId(),
                  task.getTaskName(),
                  task.getStartTime(),
                  task.getEndTime(),
                  task.getStatus(),
                  task.getCreatedAt()
          );
      }
  }
  ```

* **`TaskExecutionLogResponse`**:
  ```java
  package com.example.scheduler.dto;

  import com.example.scheduler.entity.TaskExecutionLog;
  import com.example.scheduler.entity.TaskStatus;
  import java.time.LocalDateTime;

  public record TaskExecutionLogResponse(
          Long logId,
          Long taskId,
          LocalDateTime executedAt,
          TaskStatus statusAtExecution,
          String message
  ) {
      public static TaskExecutionLogResponse fromEntity(TaskExecutionLog log) {
          return new TaskExecutionLogResponse(
                  log.getLogId(),
                  log.getTaskId(),
                  log.getExecutedAt(),
                  log.getStatusAtExecution(),
                  log.getMessage()
          );
      }
  }
  ```

---

## 6.3 Implementing `TaskService`

Create `com/example/scheduler/service/TaskService.java`:

```java
package com.example.scheduler.service;

import com.example.scheduler.dto.CreateTaskRequest;
import com.example.scheduler.dto.TaskExecutionLogResponse;
import com.example.scheduler.dto.TaskResponse;
import com.example.scheduler.dto.UpdateTaskRequest;
import com.example.scheduler.entity.ScheduledTask;
import com.example.scheduler.entity.TaskStatus;
import com.example.scheduler.exception.InvalidTaskScheduleException;
import com.example.scheduler.exception.TaskNotFoundException;
import com.example.scheduler.repository.ScheduledTaskRepository;
import com.example.scheduler.repository.TaskExecutionLogRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class TaskService {

    private final ScheduledTaskRepository taskRepository;
    private final TaskExecutionLogRepository logRepository;

    public TaskResponse createTask(CreateTaskRequest request) {
        validateTimeWindow(request.startTime(), request.endTime());

        LocalDateTime now = LocalDateTime.now();
        TaskStatus initialStatus = determineInitialStatus(request.startTime(), request.endTime(), now);

        ScheduledTask task = ScheduledTask.builder()
                .taskName(request.taskName())
                .startTime(request.startTime())
                .endTime(request.endTime())
                .status(initialStatus)
                .build();

        ScheduledTask savedTask = taskRepository.save(task);
        return TaskResponse.fromEntity(savedTask);
    }

    @Transactional(readOnly = true)
    public List<TaskResponse> getAllTasks(TaskStatus status) {
        List<ScheduledTask> tasks = (status != null)
                ? taskRepository.findByStatus(status)
                : taskRepository.findAll();

        return tasks.stream()
                .map(TaskResponse::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public TaskResponse getTaskById(Long taskId) {
        ScheduledTask task = findTaskOrThrow(taskId);
        return TaskResponse.fromEntity(task);
    }

    public TaskResponse updateTask(Long taskId, UpdateTaskRequest request) {
        validateTimeWindow(request.startTime(), request.endTime());

        ScheduledTask task = findTaskOrThrow(taskId);
        task.setTaskName(request.taskName());
        task.setStartTime(request.startTime());
        task.setEndTime(request.endTime());

        LocalDateTime now = LocalDateTime.now();
        task.setStatus(determineInitialStatus(request.startTime(), request.endTime(), now));

        ScheduledTask updated = taskRepository.save(task);
        return TaskResponse.fromEntity(updated);
    }

    public void deleteTask(Long taskId) {
        if (!taskRepository.existsById(taskId)) {
            throw new TaskNotFoundException(taskId);
        }
        taskRepository.deleteById(taskId);
    }

    @Transactional(readOnly = true)
    public List<TaskExecutionLogResponse> getTaskLogs(Long taskId) {
        if (!taskRepository.existsById(taskId)) {
            throw new TaskNotFoundException(taskId);
        }
        return logRepository.findByTaskIdOrderByExecutedAtDesc(taskId).stream()
                .map(TaskExecutionLogResponse::fromEntity)
                .toList();
    }

    private ScheduledTask findTaskOrThrow(Long taskId) {
        return taskRepository.findById(taskId)
                .orElseThrow(() -> new TaskNotFoundException(taskId));
    }

    private void validateTimeWindow(LocalDateTime startTime, LocalDateTime endTime) {
        if (endTime.isBefore(startTime) || endTime.isEqual(startTime)) {
            throw new InvalidTaskScheduleException("End time must be strictly after start time");
        }
    }

    private TaskStatus determineInitialStatus(LocalDateTime startTime, LocalDateTime endTime, LocalDateTime now) {
        if (now.isBefore(startTime)) {
            return TaskStatus.READY;
        } else if (now.isBefore(endTime)) {
            return TaskStatus.RUNNING;
        } else {
            return TaskStatus.FINISHED;
        }
    }
}
```

### Key Service Highlights
* **`@Service`**: Registers `TaskService` as a Spring-managed bean in the ApplicationContext.
* **`@RequiredArgsConstructor`**: Generates a constructor injecting final dependencies (`taskRepository` and `logRepository`).
* **`@Transactional`**: Wraps service methods in database transactions automatically.
* **`@Transactional(readOnly = true)`**: Optimizes database read operations for getter methods.

---

## 6.4 Writing Unit Tests with Mockito

We write fast unit tests for `TaskService` using `@ExtendWith(MockitoExtension.class)`.

Create `src/test/java/com/example/scheduler/service/TaskServiceTest.java`:

```java
package com.example.scheduler.service;

import com.example.scheduler.dto.CreateTaskRequest;
import com.example.scheduler.dto.TaskResponse;
import com.example.scheduler.entity.ScheduledTask;
import com.example.scheduler.entity.TaskStatus;
import com.example.scheduler.exception.InvalidTaskScheduleException;
import com.example.scheduler.exception.TaskNotFoundException;
import com.example.scheduler.repository.ScheduledTaskRepository;
import com.example.scheduler.repository.TaskExecutionLogRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TaskServiceTest {

    @Mock
    private ScheduledTaskRepository taskRepository;

    @Mock
    private TaskExecutionLogRepository logRepository;

    @InjectMocks
    private TaskService taskService;

    @Test
    @DisplayName("Should create task successfully when valid request is provided")
    void shouldCreateTaskSuccessfully() {
        LocalDateTime now = LocalDateTime.now();
        CreateTaskRequest request = new CreateTaskRequest(
                "Send Email",
                now.plusMinutes(10),
                now.plusMinutes(30)
        );

        ScheduledTask savedTask = ScheduledTask.builder()
                .taskId(1L)
                .taskName("Send Email")
                .startTime(request.startTime())
                .endTime(request.endTime())
                .status(TaskStatus.READY)
                .createdAt(now)
                .build();

        when(taskRepository.save(any(ScheduledTask.class))).thenReturn(savedTask);

        TaskResponse response = taskService.createTask(request);

        assertThat(response.taskId()).isEqualTo(1L);
        assertThat(response.taskName()).isEqualTo("Send Email");
        assertThat(response.status()).isEqualTo(TaskStatus.READY);
        verify(taskRepository).save(any(ScheduledTask.class));
    }

    @Test
    @DisplayName("Should throw InvalidTaskScheduleException when end time is before start time")
    void shouldThrowExceptionWhenEndTimeBeforeStartTime() {
        LocalDateTime now = LocalDateTime.now();
        CreateTaskRequest request = new CreateTaskRequest(
                "Invalid Task",
                now.plusMinutes(30),
                now.plusMinutes(10)
        );

        assertThatThrownBy(() -> taskService.createTask(request))
                .isInstanceOf(InvalidTaskScheduleException.class)
                .hasMessageContaining("End time must be strictly after start time");
    }

    @Test
    @DisplayName("Should throw TaskNotFoundException when task ID does not exist")
    void shouldThrowExceptionWhenTaskNotFound() {
        when(taskRepository.findById(999L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> taskService.getTaskById(999L))
                .isInstanceOf(TaskNotFoundException.class)
                .hasMessageContaining("Task with ID 999 not found");
    }

    @Test
    @DisplayName("Should delete task when ID exists")
    void shouldDeleteTaskWhenIdExists() {
        when(taskRepository.existsById(1L)).thenReturn(true);

        taskService.deleteTask(1L);

        verify(taskRepository).deleteById(1L);
    }
}
```

### Running Tests via Terminal
```bash
./mvnw test
```

Output:
```text
[INFO] Results:
[INFO] Tests run: 7, Failures: 0, Errors: 0, Skipped: 0
[INFO] BUILD SUCCESS
```

---

## Summary

In this chapter, we built the core business logic layer:
* **Custom Exceptions**: Defined `TaskNotFoundException` and `InvalidTaskScheduleException`.
* **DTO Records**: Implemented immutable Java records (`CreateTaskRequest`, `UpdateTaskRequest`, `TaskResponse`, `TaskExecutionLogResponse`).
* **Service Layer**: Created `TaskService` handling CRUD operations, initial status calculation, time-window validation, and transaction boundaries.
* **Unit Testing**: Written isolated service unit tests using Mockito.

Now proceed to the next chapter—**Exposing REST APIs (`TaskController`)**—where we will expose these service methods via HTTP endpoints so you can test them directly using `curl`!
