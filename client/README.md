Phaser types note

This project uses Phaser 3 installed as `phaser` (see package.json). There is no official `@types/phaser` package for recent Phaser 3 versions — Phaser ships its own TypeScript declarations inside the `phaser` package. The devDependency `@types/phaser` was removed because npm returned E404 for `@types/phaser@^3.60.0` and TypeScript works with the bundled types.

If you see type errors referencing Node globals (like `process`), you can add `@types/node` as a devDependency or configure `types` in `tsconfig.json` as needed.
