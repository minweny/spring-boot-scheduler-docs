import {themes as prismThemes} from 'prism-react-renderer';
import type {Config} from '@docusaurus/types';
import type * as Preset from '@docusaurus/preset-classic';

const config: Config = {
  title: 'Spring Boot Task Scheduler Tutorial',
  tagline: 'A Step-by-Step Guide for Beginners',

  // GitHub Pages deployment config
  url: 'https://minweny.github.io',
  baseUrl: '/spring-boot-scheduler-docs/',
  organizationName: 'minweny',
  projectName: 'spring-boot-scheduler-docs',
  deploymentBranch: 'gh-pages',
  trailingSlash: false,

  onBrokenLinks: 'throw',

  markdown: {
    mermaid: true,
    hooks: {
      onBrokenMarkdownLinks: 'warn',
    },
  },
  themes: ['@docusaurus/theme-mermaid'],

  i18n: {
    defaultLocale: 'en',
    locales: ['en'],
  },

  presets: [
    [
      'classic',
      {
        docs: {
          sidebarPath: './sidebars.ts',
          routeBasePath: '/', // Serve docs directly at root URL
          showLastUpdateTime: false,
        },
        blog: false, // Disable blog if purely docs
        theme: {
          customCss: './src/css/custom.css',
        },
      } satisfies Preset.Options,
    ],
  ],

  themeConfig: {
    colorMode: {
      respectPrefersColorScheme: true,
    },
    tableOfContents: {
      minHeadingLevel: 2,
      maxHeadingLevel: 3,
    },
    docs: {
      sidebar: {
        hideable: true,
        autoCollapseCategories: false,
      },
    },
    navbar: {
      title: 'Task Scheduler Tutorial',
      items: [],
    },
    footer: {
      style: 'dark',
      links: [
        {
          title: 'Tutorial Book',
          items: [
            {
              label: 'Overview & Chapters',
              to: '/',
            },
          ],
        },
        {
          title: 'GitHub Repositories',
          items: [
            {
              label: 'Docs Repo',
              href: 'https://github.com/minweny/spring-boot-scheduler-docs',
            },
            {
              label: 'Backend API Repo',
              href: 'https://github.com/minweny/spring-boot-scheduler-api',
            },
          ],
        },
        {
          title: 'Tech Stack',
          items: [
            {
              label: 'Spring Boot',
              href: 'https://spring.io/projects/spring-boot',
            },
            {
              label: 'Docusaurus',
              href: 'https://docusaurus.io',
            },
          ],
        },
      ],
      copyright: `Copyright © ${new Date().getFullYear()} Spring Boot Task Scheduler Tutorial. Built with Docusaurus.`,
    },
    prism: {
      theme: prismThemes.github,
      darkTheme: prismThemes.dracula,
      additionalLanguages: ['java', 'json', 'bash', 'properties', 'yaml'],
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
