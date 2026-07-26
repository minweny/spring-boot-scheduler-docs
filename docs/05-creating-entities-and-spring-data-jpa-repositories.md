---
sidebar_position: 5
title: "Chapter 5: Creating Entities & Spring Data JPA Repositories"
slug: /05-creating-entities-and-spring-data-jpa-repositories
---

# Chapter 5: Creating Entities & Spring Data JPA Repositories

Now that our database connection and H2 settings are configured, we need a way for Java code to interact with relational database tables.

In modern Java applications, we achieve this using **Object-Relational Mapping (ORM)** powered by **Spring Data JPA** and **Hibernate**.

In this chapter, we will:
1. **Understand ORM & JPA Concepts**: How Java objects map to SQL tables.
2. **Create Entity Classes**: Implement `TaskStatus` Enum, `ScheduledTask`, and `TaskExecutionLog`.
3. **Create Spring Data JPA Repositories**: Define data access interfaces with custom query methods.
4. **Write Repository Unit Tests**: Verify database persistence using `@DataJpaTest`.

---

## 5.1 Understanding ORM & JPA

**Object-Relational Mapping (ORM)** is a programming technique that connects Object-Oriented Programming (Java) with Relational Database Management Systems (SQL).

### Core Concepts
* **JPA (Jakarta Persistence API)**: A standard specification that defines annotations (like `@Entity`, `@Table`, `@Id`) for mapping Java classes to database tables.
* **Hibernate**: The default ORM provider implementation used by Spring Boot. It translates Java object operations into raw SQL queries (`CREATE`, `SELECT`, `INSERT`, `UPDATE`).
* **Entity**: A POJO (Plain Old Java Object) annotated with `@Entity` that represents a single table row in a database.

---

## 5.2 Creating Entity Classes

Let's create our package structure and entity classes under `com.example.scheduler.entity`.

### 1. `TaskStatus` Enum

Create `com/example/scheduler/entity/TaskStatus.java`:

```java
package com.example.scheduler.entity;

public enum TaskStatus {
    READY,
    RUNNING,
    FINISHED
}
```

---

### 2. `ScheduledTask` Entity

Create `com/example/scheduler/entity/ScheduledTask.java`:

```java
package com.example.scheduler.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "scheduled_task")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ScheduledTask {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "task_id")
    private Long taskId;

    @Column(name = "task_name", nullable = false)
    private String taskName;

    @Column(name = "start_time", nullable = false)
    private LocalDateTime startTime;

    @Column(name = "end_time", nullable = false)
    private LocalDateTime endTime;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false)
    private TaskStatus status;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now();
        }
        if (this.status == null) {
            this.status = TaskStatus.READY;
        }
    }
}
```

#### Annotation Breakdown
* **`@Entity`**: Registers the class as a JPA entity mapped to a database table.
* **`@Table(name = "scheduled_task")`**: Specifies the database table name.
* **`@Id` & `@GeneratedValue(strategy = GenerationType.IDENTITY)`**: Marks `taskId` as the primary key with auto-increment generation.
* **`@Enumerated(EnumType.STRING)`**: Stores enum values as readable string text (`"READY"`) rather than ordinal integers (`0`).
* **`@PrePersist`**: Callback method executed automatically right before saving a new record, setting default values for `createdAt` and `status`.

---

### 3. `TaskExecutionLog` Entity

Create `com/example/scheduler/entity/TaskExecutionLog.java`:

```java
package com.example.scheduler.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "task_execution_log")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TaskExecutionLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "log_id")
    private Long logId;

    @Column(name = "task_id", nullable = false)
    private Long taskId;

    @Column(name = "executed_at", nullable = false, updatable = false)
    private LocalDateTime executedAt;

    @Enumerated(EnumType.STRING)
    @Column(name = "status_at_execution", nullable = false)
    private TaskStatus statusAtExecution;

    @Column(name = "message", nullable = false)
    private String message;

    @PrePersist
    protected void onCreate() {
        if (this.executedAt == null) {
            this.executedAt = LocalDateTime.now();
        }
    }
}
```

---

## 5.3 Creating Repositories (`JpaRepository`)

Spring Data JPA eliminates the need to write boilerplate SQL queries (`SELECT * FROM ...`). By extending `JpaRepository<Entity, ID>`, Spring automatically provides built-in CRUD operations (`save()`, `findById()`, `findAll()`, `deleteById()`).

In addition, Spring Data JPA allows us to create **Derived Query Methods** simply by declaring method signatures!

### 1. `ScheduledTaskRepository`

Create `com/example/scheduler/repository/ScheduledTaskRepository.java`:

```java
package com.example.scheduler.repository;

import com.example.scheduler.entity.ScheduledTask;
import com.example.scheduler.entity.TaskStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface ScheduledTaskRepository extends JpaRepository<ScheduledTask, Long> {

    // Find all tasks matching a specific status (e.g. READY or RUNNING)
    List<ScheduledTask> findByStatus(TaskStatus status);

    // Find READY tasks whose start time has arrived (startTime <= current_time)
    List<ScheduledTask> findByStatusAndStartTimeLessThanEqual(TaskStatus status, LocalDateTime time);

    // Find RUNNING tasks whose end time has passed (endTime <= current_time)
    List<ScheduledTask> findByStatusAndEndTimeLessThanEqual(TaskStatus status, LocalDateTime time);
}
```

#### How Derived Query Methods Work
Spring parses method names like `findByStatusAndStartTimeLessThanEqual` automatically:
* `findBy`: Signals a `SELECT` query.
* `StatusAndStartTime`: Specifies conditions on the `status` and `startTime` properties.
* `LessThanEqual`: Translates to the SQL operator `<=`.
* **Generated SQL**:
  ```sql
  SELECT * FROM scheduled_task WHERE status = ? AND start_time <= ?
  ```

---

### 2. `TaskExecutionLogRepository`

Create `com/example/scheduler/repository/TaskExecutionLogRepository.java`:

```java
package com.example.scheduler.repository;

import com.example.scheduler.entity.TaskExecutionLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TaskExecutionLogRepository extends JpaRepository<TaskExecutionLog, Long> {

    // Retrieve all execution logs for a given task ID ordered newest first
    List<TaskExecutionLog> findByTaskIdOrderByExecutedAtDesc(Long taskId);
}
```

---

## 5.4 Writing Repository Unit Tests

To verify our entity mappings and derived queries without starting the full web server, Spring Boot provides the `@DataJpaTest` annotation.

Create `src/test/java/com/example/scheduler/repository/ScheduledTaskRepositoryTest.java`:

```java
package com.example.scheduler.repository;

import com.example.scheduler.entity.ScheduledTask;
import com.example.scheduler.entity.TaskStatus;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;

import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

@DataJpaTest
class ScheduledTaskRepositoryTest {

    @Autowired
    private ScheduledTaskRepository taskRepository;

    @Test
    @DisplayName("Should save a task and retrieve it by status")
    void shouldSaveAndFindByStatus() {
        ScheduledTask task = ScheduledTask.builder()
                .taskName("Test Task")
                .startTime(LocalDateTime.now().minusMinutes(10))
                .endTime(LocalDateTime.now().plusMinutes(10))
                .status(TaskStatus.READY)
                .build();

        ScheduledTask saved = taskRepository.save(task);

        assertThat(saved.getTaskId()).isNotNull();
        assertThat(saved.getCreatedAt()).isNotNull();

        List<ScheduledTask> readyTasks = taskRepository.findByStatus(TaskStatus.READY);
        assertThat(readyTasks).hasSize(1);
        assertThat(readyTasks.get(0).getTaskName()).isEqualTo("Test Task");
    }

    @Test
    @DisplayName("Should find tasks ready to run based on start time")
    void shouldFindReadyTasksToRun() {
        LocalDateTime now = LocalDateTime.now();

        ScheduledTask readyToRun = ScheduledTask.builder()
                .taskName("Ready to Run")
                .startTime(now.minusMinutes(5))
                .endTime(now.plusMinutes(10))
                .status(TaskStatus.READY)
                .build();

        ScheduledTask futureTask = ScheduledTask.builder()
                .taskName("Future Task")
                .startTime(now.plusHours(1))
                .endTime(now.plusHours(2))
                .status(TaskStatus.READY)
                .build();

        taskRepository.save(readyToRun);
        taskRepository.save(futureTask);

        List<ScheduledTask> executableTasks = taskRepository
                .findByStatusAndStartTimeLessThanEqual(TaskStatus.READY, now);

        assertThat(executableTasks).hasSize(1);
        assertThat(executableTasks.get(0).getTaskName()).isEqualTo("Ready to Run");
    }
}
```

### Running Tests via Terminal
Execute the test suite using the Maven Wrapper:

```bash
./mvnw test
```

Expected output:
```text
[INFO] Running com.example.scheduler.repository.ScheduledTaskRepositoryTest
[INFO] Tests run: 2, Failures: 0, Errors: 0, Skipped: 0
[INFO] BUILD SUCCESS
```

---

## Summary

In this chapter, we implemented the database persistence layer:
* **Entities**: Created `TaskStatus` enum, `ScheduledTask`, and `TaskExecutionLog` mapped with JPA annotations.
* **Repositories**: Created `ScheduledTaskRepository` and `TaskExecutionLogRepository` with custom derived query methods (`findByStatusAndStartTimeLessThanEqual`).
* **Unit Testing**: Verified JPA entity mapping and database queries using `@DataJpaTest`.

Proceed to the next chapter—**Building the Business Logic Layer (`TaskService`)**—where we will implement service methods for managing task creation, status updates, and execution history!
