# AI Agent Guidance (AGENTS.md)

Welcome! This repository hosts the interactive Docusaurus tutorial book site for the **Spring Boot Task Scheduler** tutorial series.

---

## 1. System & Environment Specifications

* **Operating System**: Windows 11 (Win11)
* **Shell Environment**: Git Bash (`bash`)
* **Java Development Kit**: OpenJDK 21 (JDK 21)
* **Node.js Environment**: Node.js v24 / `npm`

> **Git Bash Command Conventions on Windows**:
> * Always run terminal commands using Git Bash syntax.
> * Wrap paths or environment variables properly if running shell commands.
> * Use `npm run start` or `npm run build` directly in Git Bash.

---

## 2. Repository Overview & Role

* **Repository Name**: `spring-boot-scheduler-docs`
* **Role**: Documentation site generated via Docusaurus v3.
* **Hosting Target**: GitHub Pages (`https://minweny.github.io/spring-boot-scheduler-docs/`)
* **Companion Repositories**:
  * Backend REST API: [`spring-boot-scheduler-api`](https://github.com/minweny/spring-boot-scheduler-api)
  * Web UI Dashboard: `spring-boot-scheduler-ui` (Future)

---

## 3. Technology Stack & Key Libraries

* **Framework**: Docusaurus v3 (Classic Template)
* **Diagrams**: Mermaid (`@docusaurus/theme-mermaid`)
* **Styling & Syntax Highlighting**: React, Prism (Java, JSON, Bash)
* **CI/CD**: GitHub Actions (`.github/workflows/deploy.yml`) deploying to `gh-pages` branch.

---

## 4. Key Directory Structure

```text
spring-boot-scheduler-docs/
├── .github/
│   └── workflows/
│       └── deploy.yml          # GitHub Actions auto-deploy to GitHub Pages
├── docs/                       # All 14 Markdown tutorial chapters
│   ├── 01-introduction-and-setup.md
│   ├── 02-system-architecture-design.md
│   └── ...
├── src/                        # Custom React pages and CSS
├── static/                     # Static assets (images, icons)
├── docusaurus.config.js        # Site configuration (URL, baseUrl, Mermaid)
├── sidebars.js                 # Documentation sidebar navigation
├── package.json                # Node dependencies
└── AGENTS.md                   # AI Agent guidance (This file)
```

---

## 5. Development Guidelines & Core Rules for AI Agents

1. **Git Commit Control**:
   * **Never** proactively create git commits unless explicitly requested by the user. Do not run `git commit` or `git push` automatically.
2. **Privacy & Security**:
   * **Never** include personal information, local usernames, or full local machine paths from the laptop (e.g. `C:\Users\2200g\...`).
   * All documentation, code snippets, logs, and example configurations must be clean, anonymized, and safe to expose publicly on GitHub.
3. **Chapter Cross-Referencing**:
   * **Do not** reference specific chapter numbers (e.g., avoid writing "as discussed in Chapter 4").
   * Always refer to other chapters using their **descriptive chapter name** instead (e.g., "as discussed in the *Database Configuration & H2 Setup* chapter"), as chapter numbering will change frequently.
4. **Writing & Editing Chapters**:
   * Chapters are stored in `docs/` using Markdown/MDX format.
   * Diagrams must use Mermaid code fences (```mermaid ... ```).
   * Code snippets should explicitly state syntax languages (`java`, `json`, `bash`, `properties`).
5. **Local Preview Commands (in Git Bash)**:
   ```bash
   npm install          # Install dependencies
   npm run start        # Start local dev server (http://localhost:3000)
   npm run build        # Verify static build succeeds before committing
   ```
6. **GitHub Pages URL Configuration**:
   * Do not change `baseUrl: '/spring-boot-scheduler-docs/'` in `docusaurus.config.js` as it is required for GitHub Pages path routing.
