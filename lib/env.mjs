/* Local runs only: read secrets such as ANTHROPIC_API_KEY from .env.local (never committed or
   deployed). Variables already set in the environment win. On Vercel this file is not used: set the
   variables under Settings -> Environment Variables. Imported first, before modules read process.env. */
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const file = fileURLToPath(new URL('../.env.local', import.meta.url));
if (existsSync(file)) process.loadEnvFile(file);
