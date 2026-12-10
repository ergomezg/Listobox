# ADR 007 — Arquitectura Fase LATER (P2): Supabase, Auth Híbrido y Adaptador Wompi

**Fecha:** 2026-12-10  
**Estado:** Aprobada  

## 1. Contexto
Tras completar las fases NOW (P0) y NEXT (P1) —testing automatizado, optimización LCP, accesibilidad WCAG AA, instalabilidad PWA y ESLint 9— el siguiente paso de evolución de ListoBox PWA consiste en habilitar persistencia real en la nube, autenticación *Guest-to-User* y pasarela de pagos colombiana (Tarjeta, PSE, Nequi, Daviplata).

## 2. Decisiones Aprobadas
1. **Secuenciación (`T-07` antes de `T-06`):** Se construye primero la fundación de base de datos, autenticación y Route Handlers BFF (`T-07`) como prerequisito obligatorio de la pasarela real (`T-06`), ya que Wompi exige firma SHA-256 en servidor, recálculo autoritativo en COP y webhooks idempotentes persistidos en DB.
2. **Stack Backend & Base de Datos (`Supabase`):** PostgreSQL relacional + Supabase Auth + Row Level Security (RLS) como fuente de verdad para 7 entidades (`users_profile`, `dietary_profiles`, `recipes_catalog`, `subscriptions`, `weekly_boxes`, `weekly_box_slots`, `payment_transactions`).
3. **Autenticación MVP (`Google OAuth + Email / Magic Link`):** Se inicia con proveedores sin costo por mensaje SMS, manteniendo el flujo WhatsApp/OTP desacoplado detrás de un adaptador extensible.
4. **Modo *Guest-First* con Degradación Segura:** Home Guest y Wizard Pasos 1–3 continúan operando en `localStorage` (`listobox_mvp_state_v2`) sin *login wall*. Si el entorno no cuenta todavía con credenciales Supabase en `.env.local`, el cliente degrada de forma segura al modo local.
5. **Seguridad Financiera y PCI-DSS (`T-06`):** En la fase de pagos se implementará un adaptador completo de Wompi con simulador Sandbox local hasta cargar credenciales reales (`pub_test_*` / `prv_test_*`), eliminando cualquier persistencia de CVC o número de tarjeta en `localStorage` o base de datos.

## 3. Consecuencias
- **Positivas:** Arquitectura relacional auditable, seguridad por fila en Postgres (`(select auth.uid())`), doble barrera anti-alérgenos (cliente + servidor HTTP 422) y costo operativo \$0 USD/mes en desarrollo/sandbox.
- **Gobernanza:** Se actualiza la Regla #20 en `contexto/reglas.md` para habilitar exclusivamente Route Handlers internos `/api/*` y adaptadores aprobados por este ADR.
