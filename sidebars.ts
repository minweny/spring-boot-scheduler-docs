import type {SidebarsConfig} from '@docusaurus/plugin-content-docs';

/**
 * Categorized Sidebar for Spring Boot Task Scheduler Tutorial
 */
const sidebars: SidebarsConfig = {
  tutorialSidebar: [
    {
      type: 'category',
      label: 'Phase 1: Setup & Architecture',
      collapsible: true,
      collapsed: false,
      items: [
        'introduction-and-project-setup',
        'system-architecture-and-visual-design',
        'rest-api-design-and-contracts',
      ],
    },
    {
      type: 'category',
      label: 'Phase 2: Persistence & REST APIs',
      collapsible: true,
      collapsed: false,
      items: [
        'database-configuration-and-h2-setup',
        'creating-entities-and-spring-data-jpa-repositories',
        'building-the-business-logic-layer',
        'exposing-rest-apis',
      ],
    },
    {
      type: 'category',
      label: 'Phase 3: Production Operations',
      collapsible: true,
      collapsed: false,
      items: [
        'global-exception-handling',
        'api-documentation-with-openapi-and-swagger-ui',
        'request-tracing-with-request-id-and-mdc-logging',
        'implementing-background-scheduling',
        'application-metrics-and-observability',
      ],
    },
    {
      type: 'category',
      label: 'Phase 4: Testing & Summary',
      collapsible: true,
      collapsed: false,
      items: [
        'testing-and-verification',
        'conclusion-and-summary',
      ],
    },
  ],
};

export default sidebars;
