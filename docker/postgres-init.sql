-- Runs only when the volume is first created.
-- The development database comes from POSTGRES_DB; the E2E suite needs its own
-- database so `prisma migrate reset` never touches development data.
CREATE DATABASE nexa_test;
