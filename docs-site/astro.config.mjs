// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

// Served by GitHub Pages as a project site: https://obelaiquality.github.io/concept-forge/
export default defineConfig({
  site: 'https://obelaiquality.github.io',
  base: '/concept-forge',
  trailingSlash: 'always',
  integrations: [
    starlight({
      title: 'concept-forge',
      description: 'Agentic game pre-production: native drawings, narrative, storyboards, character and level design, creative alternatives and interactive studies.',
      logo: { src: './src/assets/logo.svg', replacesTitle: false },
      favicon: '/favicon.svg',
      social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/obelaiquality/concept-forge' }],
      editLink: { baseUrl: 'https://github.com/obelaiquality/concept-forge/edit/main/docs-site/' },
      lastUpdated: false,
      customCss: ['./src/styles/custom.css'],
      sidebar: [
        { label: 'Start here', items: [
          { label: 'Introduction', slug: 'start/introduction' },
          { label: 'Quick start', slug: 'start/quick-start' },
          { label: 'How it works', slug: 'start/how-it-works' },
        ] },
        { label: 'Examples', items: [
          { label: 'All examples', slug: 'examples' },
          { label: 'Mossy and the Rain Bell', slug: 'examples/mossy-rain-bell' },
          { label: 'Bolt & Burrow', slug: 'examples/bolt-and-burrow' },
          { label: 'Tidy Kaiju', slug: 'examples/tidy-kaiju' },
          { label: 'Saltline (realism)', slug: 'examples/saltline', badge: { text: 'test', variant: 'caution' } },
          { label: 'Creative studio studies', slug: 'examples/creative-studio' },
          { label: 'Art direction and composition', slug: 'examples/art-direction' },
          { label: 'Character, motion and interaction', slug: 'examples/workshop-studies' },
          { label: 'Narrative and systems', slug: 'examples/canal-courier' },
          { label: 'Gallery page', link: '/gallery/' },
        ] },
        { label: 'Guides', items: [
          { label: 'Write a concept', slug: 'guides/write-a-concept' },
          { label: 'Drawing scripts', slug: 'guides/drawing-scripts' },
          { label: 'Review loop (optional)', slug: 'guides/review-loop' },
          { label: 'Living design studies', slug: 'guides/design-studies' },
          { label: 'Realism track', slug: 'guides/realism-track' },
        ] },
        { label: 'Reference', items: [
          { label: 'Command line', slug: 'reference/cli' },
          { label: 'concept.json', slug: 'reference/concept-json' },
          { label: 'Image gates', slug: 'reference/image-gates' },
          { label: 'Rubrics', slug: 'reference/rubrics' },
          { label: 'Level solver', slug: 'reference/level-solver' },
          { label: 'The skill', slug: 'reference/skill' },
        ] },
        { label: 'About', items: [
          { label: 'Results and evidence', slug: 'about/results' },
          { label: 'Limits', slug: 'about/limits' },
          { label: 'Credits and licence', slug: 'about/credits' },
        ] },
      ],
    }),
  ],
});
