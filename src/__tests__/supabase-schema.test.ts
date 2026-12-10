import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { RECIPES_CATALOG } from "@/mocks/listoboxData";

const ROOT_DIR = process.cwd();
const MIGRATION_PATH = path.join(
  ROOT_DIR,
  "supabase",
  "migrations",
  "202612100001_initial_listobox_schema.sql"
);
const SEED_PATH = path.join(ROOT_DIR, "supabase", "seed.sql");
const ENV_EXAMPLE_PATH = path.join(ROOT_DIR, ".env.example");

const REQUIRED_TABLES = [
  "users_profile",
  "dietary_profiles",
  "recipes_catalog",
  "subscriptions",
  "weekly_boxes",
  "weekly_box_slots",
  "payment_transactions",
] as const;

describe("T-07.1: Esquema Supabase PostgreSQL, Políticas RLS y Seed de Catálogo", () => {
  it("debe declarar las 7 tablas relacionales y activar Row Level Security en todas", () => {
    expect(fs.existsSync(MIGRATION_PATH)).toBe(true);
    const sql = fs.readFileSync(MIGRATION_PATH, "utf8");

    for (const table of REQUIRED_TABLES) {
      expect(sql).toContain(`create table if not exists public.${table}`);
      expect(sql).toContain(`alter table public.${table} enable row level security;`);
    }
  });

  it("debe proteger las políticas RLS con (select auth.uid()) y restringir escrituras en payment_transactions", () => {
    const sql = fs.readFileSync(MIGRATION_PATH, "utf8");

    expect(sql).toContain("(select auth.uid()) = id");
    expect(sql).toContain("(select auth.uid()) = user_id");
    expect(sql).toContain("on public.recipes_catalog for select");
    expect(sql).toContain("on public.payment_transactions for select");
    // El cliente autenticado no puede insertar ni modificar transacciones directamente
    expect(sql).not.toContain("on public.payment_transactions for insert");
    expect(sql).not.toContain("on public.payment_transactions for update");
  });

  it("debe reforzar en DB las reglas de negocio de cuota, pagos COP e idempotencia Wompi", () => {
    const sql = fs.readFileSync(MIGRATION_PATH, "utf8");

    expect(sql).toContain("check (people_count in (1, 2, 4, 6))");
    expect(sql).toContain("check (meals_per_week in (3, 4, 5))");
    expect(sql).toContain("check (extra_cost_cop >= 0)");
    expect(sql).toContain("reference text not null unique");
    expect(sql).toContain("wompi_tx_id text unique");
    expect(sql).toContain("check (currency = 'COP')");
    expect(sql).toContain("check (payment_method in ('tarjeta', 'pse', 'nequi', 'daviplata'))");
  });

  it("debe mantener supabase/seed.sql sincronizado al 100% con RECIPES_CATALOG", () => {
    expect(fs.existsSync(SEED_PATH)).toBe(true);
    const seedSql = fs.readFileSync(SEED_PATH, "utf8");

    expect(seedSql).toContain("on conflict (id) do update set");
    for (const recipe of RECIPES_CATALOG) {
      expect(seedSql).toContain(`'${recipe.id}'`);
    }
  });

  it("debe proveer .env.example con placeholders de Supabase y Wompi sin secretos reales", () => {
    expect(fs.existsSync(ENV_EXAMPLE_PATH)).toBe(true);
    const envExample = fs.readFileSync(ENV_EXAMPLE_PATH, "utf8");

    expect(envExample).toContain("NEXT_PUBLIC_SUPABASE_URL=");
    expect(envExample).toContain("NEXT_PUBLIC_SUPABASE_ANON_KEY=");
    expect(envExample).toContain("SUPABASE_SERVICE_ROLE_KEY=");
    expect(envExample).toContain("WOMPI_INTEGRITY_SECRET=");
    expect(envExample).not.toContain("prv_prod_");
    expect(envExample).not.toContain("eyJhbGciOi");
  });
});
