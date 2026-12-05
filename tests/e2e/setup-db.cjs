/**
 * Prepara o banco exclusivo dos testes E2E.
 *
 * Usa um PostgreSQL separado do banco de desenvolvimento
 * (`TEST_DATABASE_URL`, padrão `nexa_test` na máquina local), recriado do zero a
 * cada execução. Nunca aponte para o banco de desenvolvimento ou produção.
 */
const { execSync } = require("node:child_process");
const path = require("node:path");

const root = path.resolve(__dirname, "../..");
const databaseUrl =
  process.env.TEST_DATABASE_URL ??
  "postgresql://nexa:nexa@localhost:5432/nexa_test?schema=public";

process.env.DATABASE_URL = databaseUrl;

const options = { cwd: root, env: process.env, stdio: "inherit" };
// Recria o schema do zero: apaga e aplica todas as migrações.
execSync("npx prisma migrate reset --force --skip-seed", options);
execSync("npx tsx prisma/seed.ts", options);

console.log(`Banco de teste pronto (${databaseUrl.replace(/:\/\/[^@]+@/, "://***@")}).`);
