---
sidebar_position: 1
title: "Introduction & Hello World"
---

# Welcome to the Spring Boot Task Scheduler Tutorial

Hello World! Welcome to the step-by-step guide on building a production-ready **Task Scheduler** with Spring Boot.

## What You Will Build

We are building a background task scheduler that manages task state transitions (`READY` $\rightarrow$ `RUNNING` $\rightarrow$ `FINISHED`) automatically based on time execution windows.

### High-Level Task State Flow

```mermaid
stateDiagram-v2
    [*] --> READY : Task Created (now < start_time)
    READY --> RUNNING : now >= start_time
    RUNNING --> FINISHED : now >= end_time
    FINISHED --> [*]
```

## Sample Spring Boot Code Preview

Below is a preview of the `@Scheduled` scanner service method:

```java
@Service
@RequiredArgsConstructor
@Slf4j
public class TaskSchedulerScanner {

    private final ScheduledTaskRepository taskRepository;

    @Scheduled(fixedRate = 5000)
    public void scanTasks() {
        log.info("Hello World! Scanning tasks every 5 seconds...");
    }
}
```
