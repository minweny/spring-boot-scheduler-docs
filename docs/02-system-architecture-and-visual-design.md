---
sidebar_position: 2
title: "Chapter 2: System Architecture & Visual Design"
slug: /02-system-architecture-and-visual-design
---

# Chapter 2: System Architecture & Visual Design

Before writing any Java code, it is critical to visualize and design the overall architecture of our system. In software engineering, clear visual diagrams bridge the gap between abstract requirements and concrete implementations.

In this chapter, we will design our **Task Scheduler Service** using [Mermaid](https://mermaid.js.org/) diagrams. We will cover:
1. **Component Architecture**: The multi-tiered structure of our Spring Boot application.
2. **Database Schema (ERD)**: The 2-table database model.
3. **State Machine Lifecycle**: How task status transitions across time windows.
4. **Background Scanner Sequence Flow**: How periodic scanning works under the hood.

---

## 2.1 Component Architecture Overview

Our application follows the standard Spring Boot **3-Tier Layered Architecture** pattern, complemented by an asynchronous **Background Processing Component**.

### The 3 Layers
1. **Controller Layer (`TaskController`)**: Exposes REST API HTTP endpoints (`/api/v1/tasks`). Handles incoming HTTP requests, validates DTO inputs, and returns JSON HTTP responses.
2. **Service Layer (`TaskService`)**: Encapsulates core business logic (creating tasks, checking status conditions, updating task details).
3. **Repository Layer (`ScheduledTaskRepository`, `TaskExecutionLogRepository`)**: Interfaces with the in-memory H2 database via Spring Data JPA and Hibernate.

### Background Processing
* **Task Scheduler Scanner (`TaskSchedulerScanner`)**: A background service annotated with `@Scheduled(fixedRate = 5000)`. It runs every 5 seconds independently of user HTTP requests, scanning the database for tasks that need status transitions and generating execution audit logs.

### Component Architecture Diagram

```mermaid
graph TD
    Client([Client / Postman / Browser / Swagger]) -->|REST API Requests| Controller[TaskController]
    Controller -->|Delegates Business Logic| TaskService[TaskService]
    TaskService -->|CRUD Operations| Repo[(H2 Database via JPA)]
    
    subgraph Background Processing
        Scanner[TaskSchedulerScanner] -->|"@Scheduled fixedRate=5000"| Repo
        Scanner -->|Creates Audit Trail| LogRepo[TaskExecutionLogRepository]
        LogRepo --> Repo
    end
```

---

## 2.2 2-Table Entity Relationship Diagram (ERD)

To keep our application lightweight and beginner-friendly, our database design consists of only **two tables**:

1. **`SCHEDULED_TASK`**: Stores the task definitions, execution schedule time window (`start_time`, `end_time`), and current status (`READY`, `RUNNING`, `FINISHED`).
2. **`TASK_EXECUTION_LOG`**: Stores an audit history log every time the background scanner transitions a task's status or processes an execution step.

### Table Relationship
* **1-to-Many (`1 : N`)**: A single `SCHEDULED_TASK` can generate multiple `TASK_EXECUTION_LOG` entries throughout its lifecycle.

### Database ERD Diagram

```mermaid
erDiagram
    SCHEDULED_TASK ||--o{ TASK_EXECUTION_LOG : "generates logs"

    SCHEDULED_TASK {
        bigint task_id PK "Auto-increment primary key"
        string task_name "Descriptive name of the task"
        timestamp start_time "Scheduled start time"
        timestamp end_time "Scheduled end time"
        string status "Status: READY | RUNNING | FINISHED"
        timestamp created_at "Timestamp when task was created"
    }

    TASK_EXECUTION_LOG {
        bigint log_id PK "Auto-increment primary key"
        bigint task_id FK "Foreign key referencing SCHEDULED_TASK"
        timestamp executed_at "Timestamp when scan logged this event"
        string status_at_execution "Status during execution"
        string message "Descriptive log message (e.g., Task started)"
    }
```

---

## 2.3 Task Status Lifecycle (State Machine)

A task's lifecycle progresses through three distinct states based on the current system time (`now`).

### State Transition Rules
1. **`READY`**:
   * Initial state when a task is created.
   * Condition: `now < start_time`.
2. **`RUNNING`**:
   * Transitioned by the background scanner when the start time has arrived or passed.
   * Condition: `now >= start_time` AND `now < end_time`.
3. **`FINISHED`**:
   * Transitioned by the background scanner when the end time has elapsed.
   * Condition: `now >= end_time`.

### State Lifecycle Diagram

```mermaid
stateDiagram-v2
    [*] --> READY : Task Created (now < start_time)
    READY --> RUNNING : Background Scan (now >= start_time)
    RUNNING --> FINISHED : Background Scan (now >= end_time)
    FINISHED --> [*]
```

---

## 2.4 Background Scanner Sequence Flow

The background scanner service (`TaskSchedulerScanner`) runs automatically on a periodic schedule (e.g. every 5 seconds). It acts as an autonomous worker scanning the database and executing status transitions.

### Step-by-Step Sequence
1. **Timer Trigger**: The `@Scheduled` timer fires every 5 seconds.
2. **Process `READY` Tasks**:
   * Queries database for tasks with `status = 'READY'` AND `start_time <= now`.
   * Updates matching tasks to `RUNNING`.
   * Inserts an execution log entry (`"Task transitioned to RUNNING"`).
3. **Process `RUNNING` Tasks**:
   * Queries database for tasks with `status = 'RUNNING'` AND `end_time <= now`.
   * Updates matching tasks to `FINISHED`.
   * Inserts an execution log entry (`"Task transitioned to FINISHED"`).

### Sequence Flow Diagram

```mermaid
sequenceDiagram
    autonumber
    participant Timer as "@Scheduled Timer (Every 5s)"
    participant Scanner as TaskSchedulerScanner
    participant DB as H2 Database (JPA)
    participant Log as TaskExecutionLogRepository

    Timer->>Scanner: Trigger scanAndProcessTasks()
    
    rect rgb(240, 248, 255)
        Note over Scanner, DB: Step 1: Start Pending Tasks
        Scanner->>DB: Find READY tasks where start_time <= now
        DB-->>Scanner: Return matching READY tasks
        Scanner->>DB: Update task status to RUNNING
        Scanner->>Log: Save log ("Task transitioned to RUNNING")
    end

    rect rgb(255, 245, 238)
        Note over Scanner, DB: Step 2: Complete Expired Tasks
        Scanner->>DB: Find RUNNING tasks where end_time <= now
        DB-->>Scanner: Return matching RUNNING tasks
        Scanner->>DB: Update task status to FINISHED
        Scanner->>Log: Save log ("Task transitioned to FINISHED")
    end
```

---

## Summary

In this chapter, we established the visual design and architecture for our Task Scheduler application:
* **Architecture**: 3-tier Spring Boot model (Controller $\rightarrow$ Service $\rightarrow$ Repository) paired with an autonomous `@Scheduled` scanner.
* **Database**: 2-table model (`SCHEDULED_TASK` and `TASK_EXECUTION_LOG`).
* **State Machine**: Deterministic status transitions (`READY` $\rightarrow$ `RUNNING` $\rightarrow$ `FINISHED`).
* **Execution Flow**: Periodic scanning and database audit logging.

With our architecture visually mapped out, proceed to the next chapter—**REST API Design & Contracts**—where we will define the exact HTTP endpoints, request/response DTO schemas, and HTTP status code specifications!
