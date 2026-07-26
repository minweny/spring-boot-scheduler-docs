# Spring Boot Task Scheduler Tutorial Book 📚

[![Docusaurus v3](https://img.shields.io/badge/Built%20with-Docusaurus%20v3-blue.svg)](https://docusaurus.io/)
[![Live Tutorial Site](https://img.shields.io/badge/Live%20Book-GitHub%20Pages-brightgreen.svg)](https://minweny.github.io/spring-boot-scheduler-docs/)
[![Backend API Repo](https://img.shields.io/badge/Backend%20Code-spring--boot--scheduler--api-orange.svg)](https://github.com/minweny/spring-boot-scheduler-api)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

This repository contains the source files for the interactive **Spring Boot Task Scheduler Tutorial Book**, built with [Docusaurus v3](https://docusaurus.io/).

The tutorial is designed for Java developers looking to learn how to build production-ready backend microservices using **Spring Boot 3**, focusing on real-world patterns like background scheduling, state machine transitions, request tracing, global exception handling, and observability.

👉 **[Read the Live Tutorial Book Here](https://minweny.github.io/spring-boot-scheduler-docs/)**

---

## 📖 Tutorial Chapter Roadmap

The tutorial is divided into 14 step-by-step chapters structured across 4 logical phases:

### Phase 1: Setup & Architecture
* **Chapter 1**: [Introduction & Project Setup](https://minweny.github.io/spring-boot-scheduler-docs/intro)
* **Chapter 2**: [System Architecture & Visual Design](https://minweny.github.io/spring-boot-scheduler-docs/02-system-architecture-and-visual-design)
* **Chapter 3**: [REST API Design & Contracts](https://minweny.github.io/spring-boot-scheduler-docs/03-rest-api-design-and-contracts)

### Phase 2: Persistence & REST Implementation
* **Chapter 4**: [Database Configuration & H2 Setup](https://minweny.github.io/spring-boot-scheduler-docs/04-database-configuration-and-h2-setup)
* **Chapter 5**: [Creating Entities & Spring Data JPA Repositories](https://minweny.github.io/spring-boot-scheduler-docs/05-creating-entities-and-spring-data-jpa-repositories)
* **Chapter 6**: [Building the Business Logic Layer (TaskService)](https://minweny.github.io/spring-boot-scheduler-docs/06-building-the-business-logic-layer)
* **Chapter 7**: [Exposing REST APIs (TaskController)](https://minweny.github.io/spring-boot-scheduler-docs/07-exposing-rest-apis)

### Phase 3: Production Operations
* **Chapter 8**: [Global Exception Handling (@RestControllerAdvice)](https://minweny.github.io/spring-boot-scheduler-docs/08-global-exception-handling)
* **Chapter 9**: [API Documentation with OpenAPI & Swagger UI](https://minweny.github.io/spring-boot-scheduler-docs/09-api-documentation-with-openapi-and-swagger-ui)
* **Chapter 10**: [Request Tracing with Request ID & MDC Logging](https://minweny.github.io/spring-boot-scheduler-docs/10-request-tracing-with-request-id-and-mdc-logging)
* **Chapter 11**: [Implementing Background Scheduling (@Scheduled)](https://minweny.github.io/spring-boot-scheduler-docs/11-implementing-background-scheduling)
* **Chapter 12**: [Application Metrics & Observability](https://minweny.github.io/spring-boot-scheduler-docs/12-application-metrics-and-observability)

### Phase 4: Testing & Summary
* **Chapter 13**: [Testing & Verification](https://minweny.github.io/spring-boot-scheduler-docs/13-testing-and-verification)
* **Chapter 14**: [Conclusion & Summary](https://minweny.github.io/spring-boot-scheduler-docs/14-conclusion-and-summary)

---

## ✨ Documentation Features

* **Mermaid Integration**: Native system architecture, ERD, and sequence flow diagrams rendered using `@docusaurus/theme-mermaid`.
* **Structured Navigation**: Categorized sidebar navigation organized into logical tutorial phases.
* **Code Syntax Highlighting**: Prism syntax highlighting for `Java`, `JSON`, `Bash`, `Properties`, and `YAML`.
* **Automated CI/CD**: GitHub Actions workflow automatically builds and deploys updates to GitHub Pages on pushes to `main`.
* **Responsive Dark/Light Mode**: Full theme customization powered by Docusaurus.

---

## 🛠️ Local Development Instructions

### Prerequisites
* **Node.js**: v20 or higher (v24 recommended)
* **npm**: v10 or higher

### 1. Installation
Clone the repository and install Node dependencies:

```bash
git clone https://github.com/minweny/spring-boot-scheduler-docs.git
cd spring-boot-scheduler-docs
npm install
```

### 2. Local Preview Server
Start the local development server:

```bash
npm run start
```

This opens up `http://localhost:3000/spring-boot-scheduler-docs/` in your default browser with live reload enabled.

### 3. Production Build & Verification
Verify that the static site compiles without broken links:

```bash
npm run build
```

---

## 📁 Repository Directory Structure

```text
spring-boot-scheduler-docs/
├── .github/
│   └── workflows/
│       └── deploy.yml          # GitHub Actions deployment to GitHub Pages
├── docs/                       # 14 Markdown tutorial chapters
├── src/
│   ├── css/
│   │   └── custom.css          # Custom styling and layout overrides
│   └── pages/
│       └── index.tsx           # Custom homepage layout
├── static/                     # Static assets & images
├── docusaurus.config.ts        # Docusaurus site & deployment configuration
├── sidebars.ts                 # Sidebar category navigation configuration
└── package.json                # Project dependencies and npm scripts
```

---

## 🔗 Related Repositories

* **Backend Reference API**: [`spring-boot-scheduler-api`](https://github.com/minweny/spring-boot-scheduler-api)

---

## 📄 License

This documentation project is licensed under the [MIT License](LICENSE).
