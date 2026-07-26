---
sidebar_position: 12
title: "Chapter 12: Application Metrics & Observability"
slug: /12-application-metrics-and-observability
---

# Chapter 12: Application Metrics & Observability

In production environments, engineering teams must monitor application health, resource consumption, and business performance metrics in real-time.

Spring Boot provides production-ready observability features out of the box through **Spring Boot Actuator** and **Micrometer**.

In this chapter, we will:
1. **Understand Spring Boot Actuator**: Exposing health, info, and metrics HTTP endpoints.
2. **Configure Actuator Endpoints**: Enabling endpoints in `application.properties`.
3. **Register Custom Business Metrics with Micrometer**: Injecting `MeterRegistry` to record task execution counts (`tasks.processed.total`).
4. **Inspect Metrics via `curl`**: Fetching JVM metrics and custom business metrics live.

---

## 12.1 Understanding Actuator & Micrometer

### What is Spring Boot Actuator?
**Spring Boot Actuator** adds production-ready monitoring endpoints to your application. It provides built-in insights into JVM memory usage, garbage collection, CPU utilization, thread dumps, database connectivity, and HTTP request statistics.

### What is Micrometer?
**Micrometer** is the vendor-neutral metrics facade for JVM-based applications (similar to how SLF4J is a facade for logging). It allows developers to record metrics using standard primitives (Counters, Gauges, Timers) and exports them seamlessly to monitoring platforms like Prometheus, Datadog, or Grafana.

---

## 12.2 Actuator Endpoint Configuration

We configure Actuator endpoints in `src/main/resources/application.properties`:

```properties
# Actuator Endpoints Configuration
management.endpoints.web.exposure.include=health,info,metrics
management.endpoint.health.show-details=always
```

### Endpoints Exposed
* **`/actuator/health`**: Shows application health status (`UP` or `DOWN`) and H2 database disk/connection state.
* **`/actuator/info`**: Displays custom application build or version info.
* **`/actuator/metrics`**: Lists all available JVM and custom metric names.
* **`/actuator/metrics/{metricName}`**: Returns detailed sample values and tags for a specific metric.

---

## 12.3 Registering Custom Metrics (`tasks.processed.total`)

While Actuator tracks standard JVM and HTTP request metrics automatically, business applications need custom metrics to track domain events—such as how many background tasks were processed by our scheduler!

We inject `MeterRegistry` into `TaskSchedulerScanner` and increment a custom **Counter** whenever a task status transitions:

```java
package com.example.scheduler.scheduler;

import com.example.scheduler.entity.ScheduledTask;
import com.example.scheduler.entity.TaskExecutionLog;
import com.example.scheduler.entity.TaskStatus;
import com.example.scheduler.repository.ScheduledTaskRepository;
import com.example.scheduler.repository.TaskExecutionLogRepository;
import io.micrometer.core.instrument.MeterRegistry;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
public class TaskSchedulerScanner {

    private final ScheduledTaskRepository taskRepository;
    private final TaskExecutionLogRepository logRepository;
    private final MeterRegistry meterRegistry; // Inject Micrometer MeterRegistry

    @Scheduled(fixedRate = 5000)
    @Transactional
    public void scanAndProcessTasks() {
        LocalDateTime now = LocalDateTime.now();

        // 1. Process READY tasks -> RUNNING
        List<ScheduledTask> readyTasks = taskRepository
                .findByStatusAndStartTimeLessThanEqual(TaskStatus.READY, now);

        for (ScheduledTask task : readyTasks) {
            task.setStatus(TaskStatus.RUNNING);
            taskRepository.save(task);

            // Increment custom counter with tag status=RUNNING
            meterRegistry.counter("tasks.processed.total", "status", "RUNNING").increment();
            log.info("Task ID {} transitioned to RUNNING", task.getTaskId());
        }

        // 2. Process RUNNING tasks -> FINISHED
        List<ScheduledTask> runningTasks = taskRepository
                .findByStatusAndEndTimeLessThanEqual(TaskStatus.RUNNING, now);

        for (ScheduledTask task : runningTasks) {
            task.setStatus(TaskStatus.FINISHED);
            taskRepository.save(task);

            // Increment custom counter with tag status=FINISHED
            meterRegistry.counter("tasks.processed.total", "status", "FINISHED").increment();
            log.info("Task ID {} transitioned to FINISHED", task.getTaskId());
        }
    }
}
```

### Counter Metric Dimensions (Tags)
* **Metric Name**: `tasks.processed.total`
* **Tag Key**: `status`
* **Tag Values**: `"RUNNING"` or `"FINISHED"`

---

## 12.4 Inspecting Actuator Metrics Live via `curl`

Let's test Actuator endpoints using `curl`!

### 1. Check Application Health
```bash
curl -X GET http://localhost:8080/actuator/health
```

#### Response (`HTTP 200 OK`):
```json
{
  "status": "UP",
  "components": {
    "db": {
      "status": "UP",
      "details": {
        "database": "H2",
        "validationQuery": "isValid()"
      }
    },
    "diskSpace": {
      "status": "UP"
    }
  }
}
```

---

### 2. List All Available Metrics
```bash
curl -X GET http://localhost:8080/actuator/metrics
```

#### Response:
```json
{
  "names": [
    "jvm.memory.used",
    "jvm.gc.memory.allocated",
    "process.cpu.usage",
    "http.server.requests",
    "tasks.processed.total"
  ]
}
```

---

### 3. Fetch Custom Task Processing Metrics
Query our custom `tasks.processed.total` metric:

```bash
curl -X GET http://localhost:8080/actuator/metrics/tasks.processed.total
```

#### Response:
```json
{
  "name": "tasks.processed.total",
  "description": null,
  "baseUnit": null,
  "measurements": [
    {
      "statistic": "COUNT",
      "value": 5.0
    }
  ],
  "availableTags": [
    {
      "tag": "status",
      "values": [
        "FINISHED",
        "RUNNING"
      ]
    }
  ]
}
```

To filter metrics by tag (e.g. tasks transitioned to `FINISHED`):

```bash
curl -X GET "http://localhost:8080/actuator/metrics/tasks.processed.total?tag=status:FINISHED"
```

---

## Summary

In this chapter, we enabled application observability:
* **Spring Boot Actuator**: Configured `/actuator/health` and `/actuator/metrics` endpoints in `application.properties`.
* **Micrometer Metrics**: Injected `MeterRegistry` to record custom business metrics (`tasks.processed.total`) tagged by transition status.
* **`curl` Inspection**: Fetched real-time JVM health and task execution metric counts via terminal requests.

Proceed to the next chapter—**Testing & Verification**—where we will run through a complete end-to-end test suite using `curl` scripts, H2 console, and MDC log verification!
