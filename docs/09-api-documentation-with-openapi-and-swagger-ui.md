---
sidebar_position: 9
title: "Chapter 9: API Documentation with OpenAPI & Swagger UI"
slug: /09-api-documentation-with-openapi-and-swagger-ui
---

# Chapter 9: API Documentation with OpenAPI & Swagger UI

In software development, API documentation that is written manually in separate static documents (like Word documents or Confluence pages) quickly becomes outdated as code evolves.

Modern REST services use **OpenAPI 3 Specifications** and **Swagger UI** to generate interactive, self-documenting API interfaces directly from Java source code.

In this chapter, we will:
1. **Understand OpenAPI & Swagger UI**: Why automatic code-first documentation is essential.
2. **Configure `springdoc-openapi`**: Setting up openapi configurations in Spring Boot.
3. **Enhance Controllers with OpenAPI Annotations**: Adding `@Tag`, `@Operation`, `@ApiResponse`, and `@Parameter`.
4. **Access & Test via Swagger UI**: Exploring endpoints interactively at `http://localhost:8080/swagger-ui.html`.

---

## 9.1 Understanding OpenAPI & Swagger UI

### What is OpenAPI?
The **OpenAPI Specification (OAS)** is a standard, machine-readable format (JSON or YAML) for describing RESTful APIs. It defines endpoints, HTTP methods, request parameters, request body schemas, response payloads, and HTTP status codes.

### What is Swagger UI?
**Swagger UI** takes an OpenAPI JSON specification and renders it as an interactive web page in your browser. It allows developers and frontend teams to read API contracts, inspect JSON schemas, and test live HTTP requests directly without writing `curl` commands or using Postman.

### Introducing `springdoc-openapi`
In Spring Boot 3, we use the `springdoc-openapi-starter-webmvc-ui` library (included in our `pom.xml`):

```xml
<dependency>
    <groupId>org.springdoc</groupId>
    <artifactId>springdoc-openapi-starter-webmvc-ui</artifactId>
    <version>2.6.0</version>
</dependency>
```

`springdoc-openapi` automatically inspects Spring MVC controllers (`@RestController`, `@GetMapping`, `@PostMapping`, `@Valid`) at runtime and generates OpenAPI documentation automatically!

---

## 9.2 Customizing OpenAPI Info (`OpenApiConfig`)

We can customize the title, description, version, and license information shown on the Swagger UI header by creating a configuration class.

Create `com/example/scheduler/config/OpenApiConfig.java`:

```java
package com.example.scheduler.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI taskSchedulerOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("Task Scheduler REST API")
                        .description("Spring Boot REST API service for managing and executing scheduled background tasks.")
                        .version("v1.0.0")
                        .contact(new Contact()
                                .name("API Support")
                                .url("https://github.com/minweny/spring-boot-scheduler-api"))
                        .license(new License()
                                .name("MIT License")
                                .url("https://opensource.org/licenses/MIT")));
    }
}
```

---

## 9.3 Adding OpenAPI Annotations to `TaskController`

While `springdoc-openapi` auto-detects endpoints out of the box, adding OpenAPI annotations provides richer human-readable descriptions, parameter summaries, and response status descriptions.

Open `com/example/scheduler/controller/TaskController.java`:

```java
package com.example.scheduler.controller;

import com.example.scheduler.dto.CreateTaskRequest;
import com.example.scheduler.dto.TaskExecutionLogResponse;
import com.example.scheduler.dto.TaskResponse;
import com.example.scheduler.dto.UpdateTaskRequest;
import com.example.scheduler.entity.TaskStatus;
import com.example.scheduler.service.TaskService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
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
@Tag(name = "Task Management", description = "APIs for creating, retrieving, updating, and deleting scheduled tasks")
public class TaskController {

    private final TaskService taskService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Create a new scheduled task", description = "Creates a new task with a specified name and execution time window.")
    @ApiResponses({
            @ApiResponse(responseCode = "201", description = "Task created successfully"),
            @ApiResponse(responseCode = "400", description = "Invalid input or end time is before start time")
    })
    public TaskResponse createTask(@Valid @RequestBody CreateTaskRequest request) {
        return taskService.createTask(request);
    }

    @GetMapping
    @Operation(summary = "List all scheduled tasks", description = "Retrieves all tasks with an optional filter for task status.")
    @ApiResponse(responseCode = "200", description = "Tasks retrieved successfully")
    public List<TaskResponse> getAllTasks(
            @Parameter(description = "Optional status filter (READY, RUNNING, FINISHED)")
            @RequestParam(required = false) TaskStatus status
    ) {
        return taskService.getAllTasks(status);
    }

    @GetMapping("/{taskId}")
    @Operation(summary = "Get task by ID", description = "Retrieves details of a single task by its unique ID.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Task found"),
            @ApiResponse(responseCode = "404", description = "Task ID not found")
    })
    public TaskResponse getTaskById(
            @Parameter(description = "Unique ID of the task", example = "1")
            @PathVariable Long taskId
    ) {
        return taskService.getTaskById(taskId);
    }

    @PutMapping("/{taskId}")
    @Operation(summary = "Update task details", description = "Updates the task name or execution schedule time window for an existing task.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Task updated successfully"),
            @ApiResponse(responseCode = "400", description = "Invalid request payload or time window"),
            @ApiResponse(responseCode = "404", description = "Task ID not found")
    })
    public TaskResponse updateTask(
            @Parameter(description = "Unique ID of the task to update", example = "1")
            @PathVariable Long taskId,
            @Valid @RequestBody UpdateTaskRequest request
    ) {
        return taskService.updateTask(taskId, request);
    }

    @DeleteMapping("/{taskId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Delete a task", description = "Deletes a task by its unique ID.")
    @ApiResponses({
            @ApiResponse(responseCode = "204", description = "Task deleted successfully"),
            @ApiResponse(responseCode = "404", description = "Task ID not found")
    })
    public void deleteTask(
            @Parameter(description = "Unique ID of the task to delete", example = "1")
            @PathVariable Long taskId
    ) {
        taskService.deleteTask(taskId);
    }

    @GetMapping("/{taskId}/logs")
    @Operation(summary = "Get task execution logs", description = "Retrieves execution audit logs generated by the background scanner for a specific task.")
    @ApiResponses({
            @ApiResponse(responseCode = "200", description = "Logs retrieved successfully"),
            @ApiResponse(responseCode = "404", description = "Task ID not found")
    })
    public List<TaskExecutionLogResponse> getTaskLogs(
            @Parameter(description = "Unique ID of the task", example = "1")
            @PathVariable Long taskId
    ) {
        return taskService.getTaskLogs(taskId);
    }
}
```

### Key OpenAPI Annotations
* **`@Tag(name = "...", description = "...")`**: Groups endpoints under a logical section in Swagger UI.
* **`@Operation(summary = "...", description = "...")`**: Describes the purpose of a specific HTTP operation.
* **`@ApiResponses` / `@ApiResponse`**: Documents possible HTTP response codes and descriptions.
* **`@Parameter`**: Describes path variables or query parameters.

---

## 9.4 Accessing Swagger UI & OpenAPI Specification

### 1. Interactive Swagger UI
1. Launch the application:
   ```bash
   ./mvnw spring-boot:run
   ```
2. Open your browser and navigate to:
   [http://localhost:8080/swagger-ui.html](http://localhost:8080/swagger-ui.html)

You will see an interactive web page listing all `/api/v1/tasks` endpoints. Click on any endpoint, click **Try it out**, fill in the parameters or JSON body, and click **Execute** to send real HTTP requests to your local server!

### 2. OpenAPI 3 Raw JSON Specification
To fetch the raw OpenAPI 3 JSON document (useful for generating client SDKs or importing into Postman):
* **URL**: [http://localhost:8080/v3/api-docs](http://localhost:8080/v3/api-docs)

---

## Summary

In this chapter, we enabled interactive API documentation:
* **`springdoc-openapi`**: Integrated automatic OpenAPI 3 specification generation.
* **`OpenApiConfig`**: Customized global API metadata (title, version, license).
* **OpenAPI Annotations**: Annotated `TaskController` with `@Tag`, `@Operation`, `@ApiResponse`, and `@Parameter`.
* **Swagger UI**: Explored interactive API testing at `http://localhost:8080/swagger-ui.html`.

Proceed to the next chapter—**Request Tracing with Request ID & MDC Logging**—where we will implement distributed request tracing using SLF4J MDC and Servlet Filters!
