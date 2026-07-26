---
sidebar_position: 1
title: "Chapter 1: Introduction & Project Setup"
slug: /intro
---

# Chapter 1: Introduction & Project Setup

Welcome to the **Spring Boot Task Scheduler** tutorial! This step-by-step guide is designed specifically for developers who have basic Java knowledge and want to learn how to build production-ready backend services using **Spring Boot 3**.

---

## 1.1 What Are We Building?

In modern software architecture, background job scheduling is a fundamental pattern used for processing recurring tasks, periodic data synchronization, generating daily reports, or expiring timed sessions.

In this tutorial, we will build a **Task Scheduler Service** from scratch. The core concept is simple yet powerful:

1. Users create scheduled tasks via REST APIs with a specified **start time** and **end time**.
2. A periodic **background scanner** running inside Spring Boot inspects the database every few seconds.
3. The scanner automatically transitions each task's status based on execution time windows:
   * **`READY`**: The task is created and waiting for its start time (`current_time < start_time`).
   * **`RUNNING`**: The start time has arrived and the task is active (`current_time >= start_time` and `current_time < end_time`).
   * **`FINISHED`**: The task duration has elapsed (`current_time >= end_time`).

### Task State Lifecycle

```mermaid
stateDiagram-v2
    [*] --> READY : Task Created (now < start_time)
    READY --> RUNNING : now >= start_time
    RUNNING --> FINISHED : now >= end_time
    FINISHED --> [*]
```

### What You Will Learn
Throughout this tutorial series, you will learn how to build a complete backend service with best practices:
* **REST API Design**: CRUD operations for task management.
* **Spring Data JPA & H2**: In-memory SQL database persistence with repository interfaces.
* **Background Processing**: `@Scheduled` tasks and thread execution.
* **Global Exception Handling**: Custom exceptions and clean, standard JSON error responses.
* **Interactive API Documentation**: Auto-generated Swagger UI using `springdoc-openapi`.
* **Request Tracing & MDC Logging**: Unique Request IDs (`X-Request-ID`) tracked across threads using SLF4J MDC.
* **Observability & Metrics**: Monitoring application health and task execution counts using Spring Boot Actuator and Micrometer.

---

## 1.2 Prerequisites & Tools

To follow along with this tutorial, you should have basic knowledge of Java (classes, methods, interfaces, and basic object-oriented programming concepts). No prior Spring Boot experience is required!

### Required Software
* **Java Development Kit (JDK)**: JDK 21 (or JDK 17+).
* **Build Tool**: Apache Maven (included automatically via the Maven Wrapper `./mvnw`).
* **Integrated Development Environment (IDE)**: IntelliJ IDEA, Eclipse, VS Code, or Cursor.
* **API Testing Tool**: Postman, cURL, or a web browser.

---

## 1.3 Creating the Project with Spring Initializr

The fastest way to bootstrap a new Spring Boot application is using [Spring Initializr](https://start.spring.io).

### Project Configuration Settings
Navigate to [start.spring.io](https://start.spring.io) and configure the project parameters as follows:

* **Project**: Maven
* **Language**: Java
* **Spring Boot**: `3.3.x` (or the latest stable 3.x version)
* **Group**: `com.example`
* **Artifact**: `task-scheduler-api`
* **Name**: `task-scheduler-api`
* **Description**: Spring Boot Task Scheduler API Service
* **Package Name**: `com.example.scheduler`
* **Packaging**: Jar
* **Java Version**: 21

```
+-----------------------------------------------------------------------+
|                         Spring Initializr                             |
+-----------------------------------------------------------------------+
| Project: Maven                       Language: Java                   |
| Spring Boot: 3.3.x                   Packaging: Jar                   |
| Java: 21                              Group: com.example              |
| Artifact: task-scheduler-api          Package: com.example.scheduler   |
+-----------------------------------------------------------------------+
```

### Adding Project Dependencies
Click **Add Dependencies** and select the following 6 key libraries:

1. **Spring Web** (`spring-boot-starter-web`): Includes embedded Apache Tomcat web server and Spring MVC for building REST APIs.
2. **Spring Data JPA** (`spring-boot-starter-data-jpa`): Provides Object-Relational Mapping (ORM) and data repositories powered by Hibernate.
3. **H2 Database** (`h2`): A lightweight, fast in-memory SQL database—ideal for local development and testing without installing external database servers.
4. **Spring Boot Actuator** (`spring-boot-starter-actuator`): Provides production-ready monitoring endpoints (`/actuator/health`, `/actuator/metrics`).
5. **Springdoc OpenAPI UI** (`springdoc-openapi-starter-webmvc-ui`): Generates interactive OpenAPI 3 documentation and Swagger UI at `/swagger-ui.html`.
6. **Lombok** (`lombok`): A Java library that automatically reduces boilerplate code such as getters, setters, constructors, and loggers via annotations.

Click **GENERATE** to download the project `.zip` archive, extract it to your workspace folder, and open it in your IDE.

---

## 1.4 Complete `pom.xml` Reference

For reference, here is the complete `pom.xml` build file for the project:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0" 
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>
    
    <parent>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-parent</artifactId>
        <version>3.3.2</version>
        <relativePath/> <!-- lookup parent from repository -->
    </parent>
    
    <groupId>com.example</groupId>
    <artifactId>task-scheduler-api</artifactId>
    <version>0.0.1-SNAPSHOT</version>
    <name>task-scheduler-api</name>
    <description>Spring Boot Task Scheduler API Service</description>
    
    <properties>
        <java.version>21</java.version>
        <springdoc.version>2.6.0</springdoc.version>
    </properties>
    
    <dependencies>
        <!-- Spring Web for REST APIs -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-web</artifactId>
        </dependency>
        
        <!-- Spring Data JPA for Database Persistence -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-data-jpa</artifactId>
        </dependency>
        
        <!-- In-Memory H2 Database -->
        <dependency>
            <groupId>com.h2database</groupId>
            <artifactId>h2</artifactId>
            <scope>runtime</scope>
        </dependency>
        
        <!-- Spring Boot Actuator for Health & Metrics -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-actuator</artifactId>
        </dependency>
        
        <!-- Springdoc OpenAPI for Swagger UI Documentation -->
        <dependency>
            <groupId>org.springdoc</groupId>
            <artifactId>springdoc-openapi-starter-webmvc-ui</artifactId>
            <version>${springdoc.version}</version>
        </dependency>
        
        <!-- Lombok to reduce boilerplate Java code -->
        <dependency>
            <groupId>org.projectlombok</groupId>
            <artifactId>lombok</artifactId>
            <optional>true</optional>
        </dependency>
        
        <!-- Spring Boot Test Starter -->
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-test</artifactId>
            <scope>test</scope>
        </dependency>
    </dependencies>

    <build>
        <plugins>
            <plugin>
                <groupId>org.springframework.boot</groupId>
                <artifactId>spring-boot-maven-plugin</artifactId>
                <configuration>
                    <excludes>
                        <exclude>
                            <groupId>org.projectlombok</groupId>
                            <artifactId>lombok</artifactId>
                        </exclude>
                    </excludes>
                </configuration>
            </plugin>
        </plugins>
    </build>
</project>
```

---

## 1.5 Project Directory Structure Walkthrough

Once extracted and imported into your IDE, the standard Spring Boot project layout looks like this:

```
task-scheduler-api/
├── .mvn/
├── src/
│   ├── main/
│   │   ├── java/
│   │   │   └── com/
│   │   │       └── example/
│   │   │           └── scheduler/
│   │   │               └── TaskSchedulerApplication.java
│   │   └── resources/
│   │       ├── static/
│   │       ├── templates/
│   │       └── application.properties
│   └── test/
│       └── java/
│           └── com/
│               └── example/
│                   └── scheduler/
│                       └── TaskSchedulerApplicationTests.java
├── mvnw
├── mvnw.cmd
└── pom.xml
```

* **`src/main/java`**: Contains all Java source code packages and classes.
* **`src/main/resources/application.properties`**: Configuration file for environment properties, database settings, server port, and logging levels.
* **`mvnw` / `mvnw.cmd`**: Maven Wrapper scripts allowing you to build and run the project without installing Maven globally.

---

## 1.6 Application Configuration & Main Entry Point

### 1. Application Properties (`src/main/resources/application.properties`)

Before running the application, configure key settings such as the server port, in-memory H2 database, H2 web console, Swagger UI path, and Actuator endpoints:

```properties
# Server Port Configuration
server.port=8080

# Spring Application Name
spring.application.name=task-scheduler-api

# H2 Database Configuration
spring.datasource.url=jdbc:h2:mem:tasksdb;DB_CLOSE_DELAY=-1;DB_CLOSE_ON_EXIT=FALSE
spring.datasource.driverClassName=org.h2.Driver
spring.datasource.username=sa
spring.datasource.password=

# H2 Web Console (/h2-console)
spring.h2.console.enabled=true
spring.h2.console.path=/h2-console
spring.h2.console.settings.web-allow-others=false

# JPA / Hibernate Configuration
spring.jpa.database-platform=org.hibernate.dialect.H2Dialect
spring.jpa.hibernate.ddl-auto=update
spring.jpa.show-sql=true
spring.jpa.properties.hibernate.format_sql=true

# Springdoc OpenAPI & Swagger UI
springdoc.swagger-ui.path=/swagger-ui.html
springdoc.api-docs.path=/v3/api-docs

# Actuator Endpoints Configuration
management.endpoints.web.exposure.include=health,info,metrics
management.endpoint.health.show-details=always

# Console Logging Pattern with Request ID (MDC)
logging.pattern.console=%d{yyyy-MM-dd HH:mm:ss.SSS} [%thread] [%X{requestId}] %-5level %logger{36} - %msg%n
```

### 2. Main Entry Point (`TaskSchedulerApplication.java`)

Spring Boot applications use a single entry point class annotated with `@SpringBootApplication` and `@EnableScheduling` (which enables background scheduled tasks). 

Open `src/main/java/com/example/scheduler/TaskSchedulerApplication.java`:

```java
package com.example.scheduler;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class TaskSchedulerApplication {

    public static void main(String[] args) {
        SpringApplication.run(TaskSchedulerApplication.class, args);
    }
}
```

### What does `@SpringBootApplication` do?
`@SpringBootApplication` is a convenience meta-annotation that combines three core Spring features:
1. **`@SpringBootConfiguration`**: Marks the class as a configuration source for Spring beans.
2. **`@EnableAutoConfiguration`**: Tells Spring Boot to automatically configure beans based on classpath dependencies (e.g., configuring embedded Tomcat because `spring-boot-starter-web` is present).
3. **`@ComponentScan`**: Enables Spring to automatically discover and register components (`@Service`, `@RestController`, `@Repository`, `@Component`) inside the `com.example.scheduler` package and its sub-packages.

---

## 1.7 Verifying & Accessing Endpoints

Let's verify that the application starts successfully and access the developer endpoints!

### Running via Terminal
Open your terminal inside the project root directory and run:

```bash
./mvnw spring-boot:run
```

*(On Windows PowerShell, use `.\mvnw.cmd spring-boot:run`)*

### Accessing Default Developer Endpoints

Once the application is running, open your web browser to access the following built-in developer endpoints:

1. **Swagger UI (Interactive API Docs)**:
   * **URL**: [http://localhost:8080/swagger-ui.html](http://localhost:8080/swagger-ui.html)
   * **Description**: Explore and test REST APIs interactively in the browser.

2. **H2 Database Web Console**:
   * **URL**: [http://localhost:8080/h2-console](http://localhost:8080/h2-console)
   * **JDBC URL**: `jdbc:h2:mem:tasksdb`
   * **User Name**: `sa` | **Password**: *(leave blank)*
   * **Description**: Query and inspect the in-memory H2 database tables.

3. **Spring Boot Actuator Health**:
   * **URL**: [http://localhost:8080/actuator/health](http://localhost:8080/actuator/health)
   * **Description**: Check application health, status, and component details.

4. **Spring Boot Actuator Metrics**:
   * **URL**: [http://localhost:8080/actuator/metrics](http://localhost:8080/actuator/metrics)
   * **Description**: Inspect operational metrics (JVM memory, CPU usage, HTTP request statistics).

---

## Next Steps

Now that our project environment is bootstrapped and running, proceed to the next chapter—**System Architecture & Visual Design**—where we will design the database ERD, status transition state machine, and component sequence flows visually using Mermaid diagrams!
