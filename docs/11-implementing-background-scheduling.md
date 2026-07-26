---
sidebar_position: 11
title: "Chapter 11: Implementing Background Scheduling (@Scheduled)"
slug: /11-implementing-background-scheduling
---

# Chapter 11: Implementing Background Scheduling (`@Scheduled`)

In enterprise applications, background job processing is a core requirement for automated workflows, daily report generation, data cleanups, and task status transitions without human intervention.

In this chapter, we will implement our autonomous background worker using **Spring Task Scheduling (`@Scheduled`)**. We will cover:
1. **Understanding Spring Task Scheduling**: Enabling scheduling with `@EnableScheduling`.
2. **Implementing `TaskSchedulerScanner`**: Writing periodic database scanning logic with `@Scheduled(fixedRate = 5000)`.
3. **Integrating MDC Scan Tracing**: Attaching `scan-xxxx` trace IDs to background logs.
4. **Exposing a Manual Trigger Endpoint**: Adding `POST /api/v1/tasks/scan` for testing.
5. **Writing Unit Tests**: Verifying status transitions with Mockito.

---

## 11.1 Understanding Spring Task Scheduling

Spring Boot provides built-in task scheduling capabilities without requiring heavy third-party job scheduling libraries (such as Quartz) for simple periodic tasks.

### Core Annotations
* **`@EnableScheduling`**: Placed on the main application class (`TaskSchedulerApplication`) to activate background task execution.
* **`@Scheduled`**: Placed on a method to define execution frequency.

### `@Scheduled` Execution Options
1. **`fixedRate = 5000`**: Invokes the method every 5,000 milliseconds (5 seconds), measured from the start time of the previous invocation.
2. **`fixedDelay = 5000`**: Invokes the method 5 seconds after the previous invocation finishes.
3. **`cron = "0 0 12 * * ?"`**: Uses Unix Cron expressions for calendar-based scheduling (e.g., every day at 12:00 PM).

For our Task Scheduler Service, we use `@Scheduled(fixedRate = 5000)` to scan the database every 5 seconds.

---

## 11.2 Implementing `TaskSchedulerScanner`

The `TaskSchedulerScanner` acts as an autonomous background worker. Every 5 seconds, it scans the database for:
1. Tasks in `READY` status whose `startTime <= current_time`, transitioning them to `RUNNING`.
2. Tasks in `RUNNING` status whose `endTime <= current_time`, transitioning them to `FINISHED`.
3. Writing `TaskExecutionLog` audit entries for every state transition.

Create `com/example/scheduler/scheduler/TaskSchedulerScanner.java`:

```java
package com.example.scheduler.scheduler;

import com.example.scheduler.entity.ScheduledTask;
import com.example.scheduler.entity.TaskExecutionLog;
import com.example.scheduler.entity.TaskStatus;
import com.example.scheduler.repository.ScheduledTaskRepository;
import com.example.scheduler.repository.TaskExecutionLogRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.slf4j.MDC;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Slf4j
@Component
@RequiredArgsConstructor
public class TaskSchedulerScanner {

    private final ScheduledTaskRepository taskRepository;
    private final TaskExecutionLogRepository logRepository;

    @Scheduled(fixedRate = 5000)
    @Transactional
    public void scanAndProcessTasks() {
        String scanId = "scan-" + UUID.randomUUID().toString().substring(0, 8);
        try {
            MDC.put("requestId", scanId);
            LocalDateTime now = LocalDateTime.now();

            // 1. Process READY tasks whose start time has arrived -> RUNNING
            List<ScheduledTask> readyTasks = taskRepository
                    .findByStatusAndStartTimeLessThanEqual(TaskStatus.READY, now);

            for (ScheduledTask task : readyTasks) {
                task.setStatus(TaskStatus.RUNNING);
                taskRepository.save(task);

                TaskExecutionLog executionLog = TaskExecutionLog.builder()
                        .taskId(task.getTaskId())
                        .statusAtExecution(TaskStatus.RUNNING)
                        .message("Task status transitioned from READY to RUNNING")
                        .build();
                logRepository.save(executionLog);

                log.info("Task ID {} ('{}') transitioned to RUNNING", task.getTaskId(), task.getTaskName());
            }

            // 2. Process RUNNING tasks whose end time has passed -> FINISHED
            List<ScheduledTask> runningTasks = taskRepository
                    .findByStatusAndEndTimeLessThanEqual(TaskStatus.RUNNING, now);

            for (ScheduledTask task : runningTasks) {
                task.setStatus(TaskStatus.FINISHED);
                taskRepository.save(task);

                TaskExecutionLog executionLog = TaskExecutionLog.builder()
                        .taskId(task.getTaskId())
                        .statusAtExecution(TaskStatus.FINISHED)
                        .message("Task status transitioned from RUNNING to FINISHED")
                        .build();
                logRepository.save(executionLog);

                log.info("Task ID {} ('{}') transitioned to FINISHED", task.getTaskId(), task.getTaskName());
            }

        } finally {
            MDC.remove("requestId");
        }
    }
}
```

---

## 11.3 MDC Scan Tracing in Background Threads

Notice how we assign a `scanId` prefixed with `scan-` to `MDC.put("requestId", scanId)` inside the scanner:

```text
2026-07-26 10:45:00.005 [scheduling-1] [scan-a1b2c3d4] INFO  c.e.s.s.TaskSchedulerScanner - Task ID 1 ('Process Invoices') transitioned to RUNNING
2026-07-26 10:45:05.005 [scheduling-1] [scan-e5f6g7h8] INFO  c.e.s.s.TaskSchedulerScanner - Task ID 1 ('Process Invoices') transitioned to FINISHED
```

This clearly separates background scanning logs (`[scan-xxxx]`) from client HTTP request logs (`[req-yyyy]`) in your terminal output!

---

## 11.4 Exposing Manual Trigger Endpoint (`POST /api/v1/tasks/scan`)

During local testing or automated integration tests, waiting 5 seconds for the `@Scheduled` timer can slow down manual test cycles. 

To solve this, we exposed a manual trigger helper endpoint in `TaskController`:

```java
@PostMapping("/scan")
@Operation(summary = "Trigger manual task scan", description = "Manually triggers the background scanner to process task status transitions immediately.")
public void triggerManualScan() {
    schedulerScanner.scanAndProcessTasks();
}
```

### Manual Trigger `curl` Command
```bash
curl -X POST http://localhost:8080/api/v1/tasks/scan
```

*(Note: For a complete end-to-end testing walkthrough covering task creation, background scanning verification, and audit logs, refer to the **Testing & Verification** chapter.)*

---

## 11.5 Writing Unit Tests for `TaskSchedulerScanner`

Create `src/test/java/com/example/scheduler/scheduler/TaskSchedulerScannerTest.java`:

```java
package com.example.scheduler.scheduler;

import com.example.scheduler.entity.ScheduledTask;
import com.example.scheduler.entity.TaskExecutionLog;
import com.example.scheduler.entity.TaskStatus;
import com.example.scheduler.repository.ScheduledTaskRepository;
import com.example.scheduler.repository.TaskExecutionLogRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TaskSchedulerScannerTest {

    @Mock
    private ScheduledTaskRepository taskRepository;

    @Mock
    private TaskExecutionLogRepository logRepository;

    @InjectMocks
    private TaskSchedulerScanner schedulerScanner;

    @Test
    @DisplayName("Should transition READY tasks to RUNNING and RUNNING tasks to FINISHED")
    void shouldTransitionTaskStatuses() {
        LocalDateTime now = LocalDateTime.now();

        ScheduledTask readyTask = ScheduledTask.builder()
                .taskId(1L)
                .taskName("Ready Task")
                .startTime(now.minusMinutes(5))
                .endTime(now.plusMinutes(10))
                .status(TaskStatus.READY)
                .build();

        ScheduledTask runningTask = ScheduledTask.builder()
                .taskId(2L)
                .taskName("Running Task")
                .startTime(now.minusMinutes(30))
                .endTime(now.minusMinutes(5))
                .status(TaskStatus.RUNNING)
                .build();

        when(taskRepository.findByStatusAndStartTimeLessThanEqual(eq(TaskStatus.READY), any(LocalDateTime.class)))
                .thenReturn(List.of(readyTask));

        when(taskRepository.findByStatusAndEndTimeLessThanEqual(eq(TaskStatus.RUNNING), any(LocalDateTime.class)))
                .thenReturn(List.of(runningTask));

        schedulerScanner.scanAndProcessTasks();

        assertThat(readyTask.getStatus()).isEqualTo(TaskStatus.RUNNING);
        assertThat(runningTask.getStatus()).isEqualTo(TaskStatus.FINISHED);

        verify(taskRepository, times(2)).save(any(ScheduledTask.class));
        verify(logRepository, times(2)).save(any(TaskExecutionLog.class));
    }
}
```

---

## Summary

In this chapter, we implemented the automated background processing worker:
* **`@Scheduled(fixedRate = 5000)`**: Activated periodic background scanning using Spring Task Scheduling.
* **`TaskSchedulerScanner`**: Implemented automatic state transitions (`READY` $\rightarrow$ `RUNNING` $\rightarrow$ `FINISHED`) and `TaskExecutionLog` audit recording.
* **MDC Trace Isolation**: Used `scan-xxxx` trace IDs for background scan logs.
* **Manual Trigger**: Exposed `POST /api/v1/tasks/scan` endpoint for instant manual testing.

Proceed to the next chapter—**Application Metrics & Observability (Actuator & Micrometer)**—where we will expose JVM health and create custom Micrometer counters for processed tasks!
