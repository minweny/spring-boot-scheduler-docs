import type {ReactNode} from 'react';
import clsx from 'clsx';
import Link from '@docusaurus/Link';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';

import styles from './index.module.css';

type FeatureItem = {
  title: string;
  icon: string;
  description: string;
};

const FeatureList: FeatureItem[] = [
  {
    title: '3-Tier Layered Architecture',
    icon: '🏗️',
    description: 'Learn clean separation of concerns with REST Controllers, Business Logic Services, and JPA Repositories.',
  },
  {
    title: 'Automated @Scheduled Scanner',
    icon: '⏱️',
    description: 'Build an autonomous background task scanner that transitions task states from READY to RUNNING to FINISHED.',
  },
  {
    title: 'Request Tracing & Observability',
    icon: '🔍',
    description: 'Implement distributed request tracing using SLF4J MDC (X-Request-ID) and monitor health via Actuator & Micrometer.',
  },
  {
    title: 'Interactive Swagger UI Docs',
    icon: '📖',
    description: 'Auto-generate OpenAPI 3 documentation and test REST APIs interactively in your browser with springdoc-openapi.',
  },
];

type ChapterGroup = {
  phase: string;
  badge: string;
  chapters: { title: string; link: string }[];
};

const ChapterRoadmap: ChapterGroup[] = [
  {
    phase: 'Phase 1: Setup & Architecture',
    badge: 'Chapters 1 - 3',
    chapters: [
      { title: '1. Introduction & Project Setup', link: '/intro' },
      { title: '2. System Architecture & Visual Design', link: '/02-system-architecture-and-visual-design' },
      { title: '3. REST API Design & Contracts', link: '/03-rest-api-design-and-contracts' },
    ],
  },
  {
    phase: 'Phase 2: Persistence & REST Implementation',
    badge: 'Chapters 4 - 7',
    chapters: [
      { title: '4. Database Configuration & H2 Setup', link: '/04-database-configuration-and-h2-setup' },
      { title: '5. Creating Entities & JPA Repositories', link: '/05-creating-entities-and-spring-data-jpa-repositories' },
      { title: '6. Building Business Logic (TaskService)', link: '/06-building-the-business-logic-layer' },
      { title: '7. Exposing REST APIs (TaskController)', link: '/07-exposing-rest-apis' },
    ],
  },
  {
    phase: 'Phase 3: Production Operations',
    badge: 'Chapters 8 - 12',
    chapters: [
      { title: '8. Global Exception Handling', link: '/08-global-exception-handling' },
      { title: '9. API Documentation (OpenAPI & Swagger)', link: '/09-api-documentation-with-openapi-and-swagger-ui' },
      { title: '10. Request Tracing with MDC Logging', link: '/10-request-tracing-with-request-id-and-mdc-logging' },
      { title: '11. Background Scheduling (@Scheduled)', link: '/11-implementing-background-scheduling' },
      { title: '12. Metrics & Observability (Micrometer)', link: '/12-application-metrics-and-observability' },
    ],
  },
  {
    phase: 'Phase 4: Testing & Next Steps',
    badge: 'Chapters 13 - 14',
    chapters: [
      { title: '13. Testing & Verification', link: '/13-testing-and-verification' },
      { title: '14. Conclusion & Summary', link: '/14-conclusion-and-summary' },
    ],
  },
];

function HomepageHeader() {
  const {siteConfig} = useDocusaurusContext();
  return (
    <header className={clsx('hero hero--primary', styles.heroBanner)}>
      <div className="container">
        <Heading as="h1" className="hero__title">
          {siteConfig.title}
        </Heading>
        <p className="hero__subtitle">{siteConfig.tagline}</p>
        <div className={styles.buttons}>
          <Link
            className="button button--secondary button--lg"
            to="/intro">
            Start Reading Tutorial 🚀
          </Link>
          <Link
            className="button button--outline button--secondary button--lg margin-left--md"
            href="https://github.com/minweny/spring-boot-scheduler-api">
            View Source Code 🐙
          </Link>
        </div>
      </div>
    </header>
  );
}

function FeatureSection() {
  return (
    <section className={styles.features}>
      <div className="container">
        <div className="text--center margin-bottom--lg">
          <Heading as="h2">What You Will Learn & Build</Heading>
          <p className="hero__subtitle" style={{fontSize: '1.1rem'}}>A complete, hands-on path from zero to production-grade Spring Boot service</p>
        </div>
        <div className="row">
          {FeatureList.map((props, idx) => (
            <div key={idx} className="col col--3 margin-bottom--lg">
              <div className={clsx('card', styles.featureCard)}>
                <div className="card__header">
                  <div className={styles.featureIcon}>{props.icon}</div>
                  <Heading as="h3" style={{fontSize: '1.2rem', marginTop: '0.5rem'}}>{props.title}</Heading>
                </div>
                <div className="card__body">
                  <p>{props.description}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function RoadmapSection() {
  return (
    <section className={styles.roadmap}>
      <div className="container">
        <div className="text--center margin-bottom--xl">
          <Heading as="h2">Tutorial Chapter Roadmap</Heading>
          <p className="hero__subtitle" style={{fontSize: '1.1rem'}}>14 detailed chapters structured for beginner to intermediate developers</p>
        </div>
        <div className="row">
          {ChapterRoadmap.map((group, idx) => (
            <div key={idx} className="col col--6 margin-bottom--lg">
              <div className={clsx('card', styles.roadmapCard)}>
                <div className="card__header" style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                  <Heading as="h3" style={{fontSize: '1.1rem', margin: 0}}>{group.phase}</Heading>
                  <span className="badge badge--secondary">{group.badge}</span>
                </div>
                <div className="card__body">
                  <ul style={{listStyle: 'none', paddingLeft: 0, margin: 0}}>
                    {group.chapters.map((ch, cIdx) => (
                      <li key={cIdx} style={{padding: '0.4rem 0', borderBottom: '1px solid var(--ifm-color-divider)'}}>
                        <Link to={ch.link} style={{fontWeight: 500}}>
                          {ch.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function TechStackSection() {
  return (
    <section className={styles.techStack}>
      <div className="container text--center">
        <Heading as="h2" className="margin-bottom--md">Technology Stack</Heading>
        <div className={styles.techBadges}>
          <span className="badge badge--primary margin-sm">Java 21</span>
          <span className="badge badge--primary margin-sm">Spring Boot 3.3</span>
          <span className="badge badge--primary margin-sm">Spring Data JPA</span>
          <span className="badge badge--primary margin-sm">H2 In-Memory DB</span>
          <span className="badge badge--primary margin-sm">Spring Boot Actuator</span>
          <span className="badge badge--primary margin-sm">Micrometer</span>
          <span className="badge badge--primary margin-sm">Swagger UI / OpenAPI 3</span>
          <span className="badge badge--primary margin-sm">Docusaurus v3</span>
        </div>
      </div>
    </section>
  );
}

export default function Home(): ReactNode {
  const {siteConfig} = useDocusaurusContext();
  return (
    <Layout
      title={siteConfig.title}
      description="Spring Boot Task Scheduler Tutorial - A Step-by-Step Guide for Beginners">
      <HomepageHeader />
      <main>
        <FeatureSection />
        <RoadmapSection />
        <TechStackSection />
      </main>
    </Layout>
  );
}
