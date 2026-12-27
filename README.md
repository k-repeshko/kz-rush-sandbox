# KZ-Rush Sandbox

A front-end sandbox for experimenting with KZ-Rush UI features, built with React,
TypeScript, and Vite. The current application provides a localized survey and
poll management interface for the KZ-Rush Kreedz community.

This repository has no backend or database. Survey data is stored in browser
`localStorage` through the project storage modules.

## Features

- Create, edit, delete, search, filter, and paginate surveys
- Generate a random survey
- Configure survey steps and answer choices
- English and Russian interface languages
- Light and dark themes
- Responsive KZ-Rush component styles
- Client-side routing for survey pages and a not-found page

## Stack

- React 19
- TypeScript
- Vite 8
- React Router 7
- SCSS
- ESLint
- `@kz-rush/site-ui` from the vendored package in `vendor/`

## Getting started

Node.js and npm are required. Install dependencies and start the Vite development
server from the repository root:

```sh
npm install
npm run dev
```

Vite prints the local development URL in the terminal.

## Available scripts

```sh
npm run dev      # Start the Vite development server
npm run build    # Type-check and build for production
npm run lint     # Run ESLint
npm run preview  # Preview the production build locally
npm run deploy   # Build and publish dist/ to GitHub Pages
```

## Project structure

- `src/main.tsx` - application entry point
- `src/App.tsx` - provider composition root
- `src/router.tsx` - browser routes and route titles
- `src/pages/` - survey list, create, edit, and not-found pages
- `src/components/` - shared layout, routing, survey, and wizard components
- `src/logic/` - domain entities and pure feature logic
- `src/hooks/` - reusable React hooks
- `src/i18n/` - English and Russian translations and language preferences
- `src/theme/` - theme provider and persisted theme state
- `src/storage/` - versioned browser persistence and local-storage helpers
- `public/` - static public assets
- `vendor/` - vendored `@kz-rush/site-ui` package

## UI library

Reuse components from `@kz-rush/site-ui` instead of duplicating standard UI
markup or controls. The package README and exported components are available in
`node_modules/@kz-rush/site-ui/README.md`.

The dependency is installed from
`vendor/kz-rush-site-ui-0.29.0.tgz`; do not edit `node_modules` or the tarball
directly. Rebuild and repack the package using the instructions in
`vendor/README.md`.

## Localization and theming

Interface copy is maintained in `src/i18n/en.ts` and `src/i18n/ru.ts`. The active
language is stored separately from survey data. Theme state is applied through
the site's `data-rush-theme` attribute and persisted in browser storage.

## Data persistence

The application uses versioned storage keys for surveys, language, and theme:

- `kz-rush.surveys.v1`
- `kz-rush.i18n.language.v1`
- `kz-rush.theme.v1`

Domain storage access is encapsulated in `src/storage/`. Pages and components
should use these modules instead of calling `window.localStorage` directly.

## GitHub Pages

The repository is published as a project page under `/kz-rush-sandbox/`. Vite's
base path and React Router's basename both use `import.meta.env.BASE_URL`, so
assets and client-side routes resolve correctly on GitHub Pages.
