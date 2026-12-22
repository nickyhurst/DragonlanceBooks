# Dragonlance Collection

A React app that catalogs Dragonlance novels, comics, and modules.

## Features

- React and Bootstrap UI
- Mobile cards with infinite scrolling
- Desktop data table
- Cover image caching with Workbox
- Full-size cover viewer
- Search and filtering
- Owner login to update collection status, edition, and version

## Development

Configure MySQL in `server/.env`, then run from the project root.

```bash
npm run setup
npm run dev:server
```

In a second terminal, start the React app.

```bash
npm run dev:client
```

## Build

```bash
npm run build
```

For PHP hosting with owner editing, use `npm run build:php` to generate `deploy/`.
