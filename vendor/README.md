# Vendored packages

## `@kz-rush/site-ui`

`@kz-rush/site-ui` is installed from the tarball in this directory. Rebuild it
from the `../site-ui` checkout and install it here:

```sh
# 1) build site-ui (typecheck + Vite build)
cd ../site-ui
npm run build

# 2) create the tarball in this repo's vendor folder
npm pack --pack-destination ../kz-rush-sandbox/vendor

# 3) install it here (updates package.json + package-lock.json)
cd ../kz-rush-sandbox
npm install ./vendor/kz-rush-site-ui-0.29.0.tgz
```

The tarball filename comes from `version` in the site-ui `package.json`.
`npm pack` does not run `prepublishOnly`, so the explicit build step is required.
