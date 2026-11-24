// Loads .env.local for CLI scripts (Next.js loads it automatically for the app).
import { existsSync } from 'node:fs';
const file = process.env.ENV_FILE ?? '.env.local';
if (existsSync(file)) process.loadEnvFile(file);
export {};
