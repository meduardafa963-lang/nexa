-- Populate the Plan catalog in production.
--
-- The Plan table is created empty by 20261206130000_plans_catalog. Previously the
-- catalog was only seeded by prisma/seed.ts, which is explicitly dev-only and
-- never runs on Render, so production had no plans and the Premium/checkout
-- pages rendered no plans or prices. This migration upserts the catalog so it
-- exists in every environment (idempotent: safe to re-run).

INSERT INTO "Plan" ("id","key","name","accountTypes","kind","priceCents","currency","period","priceOnRequest","isProvisional","isActive","features","limits","updatedAt")
VALUES (gen_random_uuid()::text,'STUDENT_FREE','NEXA Free','["STUDENT"]','FREE',0,'BRL','MONTHLY',false,true,true,'["Perfil acadêmico.","Passaporte de Competências.","Comunidades e projetos.","Acesso às oportunidades.","Currículo básico.","Acesso básico à NEXA AI."]'::text,'{"aiDailyMessages":20}'::text,NOW())
ON CONFLICT ("key") DO UPDATE SET
  "name"=EXCLUDED."name","accountTypes"=EXCLUDED."accountTypes","kind"=EXCLUDED."kind",
  "priceCents"=EXCLUDED."priceCents","currency"=EXCLUDED."currency","period"=EXCLUDED."period",
  "priceOnRequest"=EXCLUDED."priceOnRequest","isProvisional"=EXCLUDED."isProvisional",
  "isActive"=EXCLUDED."isActive","features"=EXCLUDED."features","limits"=EXCLUDED."limits",
  "updatedAt"=NOW();

INSERT INTO "Plan" ("id","key","name","accountTypes","kind","priceCents","currency","period","priceOnRequest","isProvisional","isActive","features","limits","updatedAt")
VALUES (gen_random_uuid()::text,'STUDENT_PREMIUM','NEXA Premium','["STUDENT"]','PAID',990,'BRL','MONTHLY',false,true,true,'["Tudo do plano Free.","Limite ampliado de uso da NEXA AI.","Modelos avançados de currículo.","Relatórios detalhados de desenvolvimento.","Ferramentas avançadas de planejamento.","Recursos adicionais de personalização."]'::text,'{"aiDailyMessages":200}'::text,NOW())
ON CONFLICT ("key") DO UPDATE SET
  "name"=EXCLUDED."name","accountTypes"=EXCLUDED."accountTypes","kind"=EXCLUDED."kind",
  "priceCents"=EXCLUDED."priceCents","currency"=EXCLUDED."currency","period"=EXCLUDED."period",
  "priceOnRequest"=EXCLUDED."priceOnRequest","isProvisional"=EXCLUDED."isProvisional",
  "isActive"=EXCLUDED."isActive","features"=EXCLUDED."features","limits"=EXCLUDED."limits",
  "updatedAt"=NOW();

INSERT INTO "Plan" ("id","key","name","accountTypes","kind","priceCents","currency","period","priceOnRequest","isProvisional","isActive","features","limits","updatedAt")
VALUES (gen_random_uuid()::text,'TEACHER_FREE','Professor Gratuito','["TEACHER"]','FREE',0,'BRL','MONTHLY',false,true,true,'["Perfil profissional.","Participação em comunidades.","Compartilhamento de materiais.","Orientação de estudantes.","Validação de competências quando convidados.","Participação em projetos autorizados."]'::text,'{"aiDailyMessages":20}'::text,NOW())
ON CONFLICT ("key") DO UPDATE SET
  "name"=EXCLUDED."name","accountTypes"=EXCLUDED."accountTypes","kind"=EXCLUDED."kind",
  "priceCents"=EXCLUDED."priceCents","currency"=EXCLUDED."currency","period"=EXCLUDED."period",
  "priceOnRequest"=EXCLUDED."priceOnRequest","isProvisional"=EXCLUDED."isProvisional",
  "isActive"=EXCLUDED."isActive","features"=EXCLUDED."features","limits"=EXCLUDED."limits",
  "updatedAt"=NOW();

INSERT INTO "Plan" ("id","key","name","accountTypes","kind","priceCents","currency","period","priceOnRequest","isProvisional","isActive","features","limits","updatedAt")
VALUES (gen_random_uuid()::text,'COMPANY_ESSENTIAL','Empresa Essencial','["COMPANY"]','PAID',4990,'BRL','MONTHLY',false,true,true,'["Perfil institucional.","Divulgação da empresa.","Publicação limitada de oportunidades.","Gerenciamento de oportunidades."]'::text,'{"opportunityPublications":10}'::text,NOW())
ON CONFLICT ("key") DO UPDATE SET
  "name"=EXCLUDED."name","accountTypes"=EXCLUDED."accountTypes","kind"=EXCLUDED."kind",
  "priceCents"=EXCLUDED."priceCents","currency"=EXCLUDED."currency","period"=EXCLUDED."period",
  "priceOnRequest"=EXCLUDED."priceOnRequest","isProvisional"=EXCLUDED."isProvisional",
  "isActive"=EXCLUDED."isActive","features"=EXCLUDED."features","limits"=EXCLUDED."limits",
  "updatedAt"=NOW();

INSERT INTO "Plan" ("id","key","name","accountTypes","kind","priceCents","currency","period","priceOnRequest","isProvisional","isActive","features","limits","updatedAt")
VALUES (gen_random_uuid()::text,'COMPANY_PRO','Empresa Pro','["COMPANY"]','PAID',9990,'BRL','MONTHLY',false,true,true,'["Tudo do Essencial.","Maior limite de publicações.","Painel de gerenciamento.","Acesso a portfólios públicos conforme permissões.","Estatísticas de visualização e interesse."]'::text,'{"opportunityPublications":50}'::text,NOW())
ON CONFLICT ("key") DO UPDATE SET
  "name"=EXCLUDED."name","accountTypes"=EXCLUDED."accountTypes","kind"=EXCLUDED."kind",
  "priceCents"=EXCLUDED."priceCents","currency"=EXCLUDED."currency","period"=EXCLUDED."period",
  "priceOnRequest"=EXCLUDED."priceOnRequest","isProvisional"=EXCLUDED."isProvisional",
  "isActive"=EXCLUDED."isActive","features"=EXCLUDED."features","limits"=EXCLUDED."limits",
  "updatedAt"=NOW();

INSERT INTO "Plan" ("id","key","name","accountTypes","kind","priceCents","currency","period","priceOnRequest","isProvisional","isActive","features","limits","updatedAt")
VALUES (gen_random_uuid()::text,'UNIVERSITY_ESSENTIAL','Universidade Essencial','["UNIVERSITY"]','PAID',9990,'BRL','MONTHLY',false,true,true,'["Perfil institucional.","Divulgação de cursos e eventos.","Publicação de bolsas e oportunidades.","Painel institucional."]'::text,'{"opportunityPublications":20}'::text,NOW())
ON CONFLICT ("key") DO UPDATE SET
  "name"=EXCLUDED."name","accountTypes"=EXCLUDED."accountTypes","kind"=EXCLUDED."kind",
  "priceCents"=EXCLUDED."priceCents","currency"=EXCLUDED."currency","period"=EXCLUDED."period",
  "priceOnRequest"=EXCLUDED."priceOnRequest","isProvisional"=EXCLUDED."isProvisional",
  "isActive"=EXCLUDED."isActive","features"=EXCLUDED."features","limits"=EXCLUDED."limits",
  "updatedAt"=NOW();

INSERT INTO "Plan" ("id","key","name","accountTypes","kind","priceCents","currency","period","priceOnRequest","isProvisional","isActive","features","limits","updatedAt")
VALUES (gen_random_uuid()::text,'UNIVERSITY_PRO','Universidade Pro','["UNIVERSITY"]','PAID',19990,'BRL','MONTHLY',false,true,true,'["Tudo do Essencial.","Maior limite de publicações.","Divulgação de programas acadêmicos.","Divulgação de pesquisas e bolsas.","Estatísticas de alcance.","Ferramentas institucionais avançadas."]'::text,'{"opportunityPublications":100}'::text,NOW())
ON CONFLICT ("key") DO UPDATE SET
  "name"=EXCLUDED."name","accountTypes"=EXCLUDED."accountTypes","kind"=EXCLUDED."kind",
  "priceCents"=EXCLUDED."priceCents","currency"=EXCLUDED."currency","period"=EXCLUDED."period",
  "priceOnRequest"=EXCLUDED."priceOnRequest","isProvisional"=EXCLUDED."isProvisional",
  "isActive"=EXCLUDED."isActive","features"=EXCLUDED."features","limits"=EXCLUDED."limits",
  "updatedAt"=NOW();

INSERT INTO "Plan" ("id","key","name","accountTypes","kind","priceCents","currency","period","priceOnRequest","isProvisional","isActive","features","limits","updatedAt")
VALUES (gen_random_uuid()::text,'UNIVERSITY_ENTERPRISE','Universidade Enterprise','["UNIVERSITY"]','CUSTOM',0,'BRL','CUSTOM',true,true,true,'["Soluções para grandes instituições.","Recursos e integrações personalizados.","Condições comerciais negociadas."]'::text,'{"opportunityPublications":null}'::text,NOW())
ON CONFLICT ("key") DO UPDATE SET
  "name"=EXCLUDED."name","accountTypes"=EXCLUDED."accountTypes","kind"=EXCLUDED."kind",
  "priceCents"=EXCLUDED."priceCents","currency"=EXCLUDED."currency","period"=EXCLUDED."period",
  "priceOnRequest"=EXCLUDED."priceOnRequest","isProvisional"=EXCLUDED."isProvisional",
  "isActive"=EXCLUDED."isActive","features"=EXCLUDED."features","limits"=EXCLUDED."limits",
  "updatedAt"=NOW();
