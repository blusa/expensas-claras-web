# Expensas Claras — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a mobile+web app for transparent expense management in building consortiums, where admins upload expenses with mandatory receipts and owners audit them.

**Architecture:** Expo (React Native + Web) frontend with Supabase backend (Auth, Postgres, Storage, Edge Functions). File-based routing with Expo Router. Tamagui for UI. TanStack Query for server state. RLS for access control.

**Tech Stack:** Expo SDK 55, Expo Router, Tamagui, @supabase/supabase-js, @tanstack/react-query, victory-native, Supabase Edge Functions (Deno)

**Design doc:** `docs/plans/2026-03-21-expensas-claras-design.md`

---

## Task 1: Project Scaffolding

**Files:**
- Create: entire Expo project via `create-expo-app`
- Create: `.env.local` (gitignored)
- Modify: `package.json` (add dependencies)
- Modify: `app.json` / `app.config.ts`

**Step 1: Create Expo project**

```bash
npx create-expo-app@latest expensas-claras-app --template tabs
cd expensas-claras-app
```

Move contents to repo root or work inside `expensas-claras-app/` — decide based on preference. For simplicity, work inside the subfolder.

**Step 2: Install core dependencies**

```bash
npx expo install @supabase/supabase-js @tanstack/react-query tamagui @tamagui/config react-native-reanimated react-native-safe-area-context
npx expo install expo-image-picker expo-document-picker expo-file-system
npx expo install @tamagui/toast @tamagui/font-inter
npx expo install victory-native react-native-svg
npx expo install expo-secure-store
```

**Step 3: Create environment config**

Create `lib/supabase.ts`:

```typescript
import { createClient } from '@supabase/supabase-js'
import * as SecureStore from 'expo-secure-store'
import { Platform } from 'react-native'

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!

const storage = Platform.OS === 'web'
  ? undefined // uses localStorage by default on web
  : {
      getItem: (key: string) => SecureStore.getItemAsync(key),
      setItem: (key: string, value: string) => SecureStore.setItemAsync(key, value),
      removeItem: (key: string) => SecureStore.deleteItemAsync(key),
    }

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
})
```

Create `.env.local`:

```
EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

Add `.env.local` to `.gitignore`.

**Step 4: Configure Tamagui**

Create `tamagui.config.ts` at project root with theme config (blues, whites, green accents per design doc). Set up the TamaguiProvider in `app/_layout.tsx`.

**Step 5: Configure TanStack Query**

Wrap the app in `QueryClientProvider` in `app/_layout.tsx`.

**Step 6: Verify it runs**

```bash
npx expo start
```

Open on iOS simulator, Android emulator, and web browser. Confirm blank app renders with Tamagui theme.

**Step 7: Commit**

```bash
git add -A
git commit -m "feat: scaffold Expo project with Supabase, Tamagui, TanStack Query"
```

---

## Task 2: Supabase Project Setup & Database Schema

**Files:**
- Create: `supabase/migrations/001_initial_schema.sql`
- Create: `supabase/seed.sql` (optional dev seed data)

**Step 1: Initialize Supabase locally**

```bash
npx supabase init
npx supabase start
```

This creates `supabase/` directory with config. Update `.env.local` with local Supabase URL and anon key from `supabase status`.

**Step 2: Write the migration**

Create `supabase/migrations/001_initial_schema.sql`:

```sql
-- Enum types
CREATE TYPE member_role AS ENUM ('admin', 'owner');
CREATE TYPE settlement_status AS ENUM ('draft', 'closed');

-- Accounts (one per consortium)
CREATE TABLE accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Account members (admins and owners)
CREATE TABLE account_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role member_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(account_id, user_id)
);

-- Units (apartments, offices, etc.)
CREATE TABLE units (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  name text NOT NULL,
  coefficient decimal NOT NULL CHECK (coefficient > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Unit owners (many-to-many between units and members)
CREATE TABLE unit_owners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id uuid NOT NULL REFERENCES units(id) ON DELETE CASCADE,
  member_id uuid NOT NULL REFERENCES account_members(id) ON DELETE CASCADE,
  forward_emails text[] DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(unit_id, member_id)
);

-- Suppliers
CREATE TABLE suppliers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  name text NOT NULL,
  cuit text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Settlements (monthly liquidations)
CREATE TABLE settlements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  period text NOT NULL,
  total_amount decimal NOT NULL DEFAULT 0,
  status settlement_status NOT NULL DEFAULT 'draft',
  created_by uuid NOT NULL REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  closed_at timestamptz,
  UNIQUE(account_id, period)
);

-- Expenses
CREATE TABLE expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  supplier_id uuid NOT NULL REFERENCES suppliers(id),
  created_by uuid NOT NULL REFERENCES auth.users(id),
  period text NOT NULL,
  amount_with_tax decimal NOT NULL,
  amount_without_tax decimal NOT NULL,
  cost_center text,
  invoice_number text,
  invoice_date date,
  description text,
  payment_method text,
  receipt_url text NOT NULL,
  receipt_type text NOT NULL CHECK (receipt_type IN ('image', 'pdf')),
  extra_fields jsonb,
  settlement_id uuid REFERENCES settlements(id),
  ocr_status text CHECK (ocr_status IN ('pending', 'processed', 'failed')),
  ocr_data jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Settlement lines (per-unit breakdown)
CREATE TABLE settlement_lines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  settlement_id uuid NOT NULL REFERENCES settlements(id) ON DELETE CASCADE,
  unit_id uuid NOT NULL REFERENCES units(id),
  coefficient_used decimal NOT NULL,
  coefficient_override decimal,
  amount decimal NOT NULL,
  UNIQUE(settlement_id, unit_id)
);

-- Adjustments (credit/debit notes)
CREATE TABLE adjustments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  settlement_id uuid NOT NULL REFERENCES settlements(id),
  applied_in_period text NOT NULL,
  unit_id uuid REFERENCES units(id),
  amount decimal NOT NULL,
  description text NOT NULL,
  created_by uuid NOT NULL REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX idx_account_members_account ON account_members(account_id);
CREATE INDEX idx_account_members_user ON account_members(user_id);
CREATE INDEX idx_units_account ON units(account_id);
CREATE INDEX idx_expenses_account_period ON expenses(account_id, period);
CREATE INDEX idx_expenses_supplier ON expenses(supplier_id);
CREATE INDEX idx_settlements_account ON settlements(account_id);
CREATE INDEX idx_suppliers_account ON suppliers(account_id);
CREATE INDEX idx_adjustments_account_period ON adjustments(account_id, applied_in_period);
```

**Step 3: Apply migration**

```bash
npx supabase db reset
```

Expected: migration applies cleanly, all tables created.

**Step 4: Commit**

```bash
git add supabase/
git commit -m "feat: add initial database schema migration"
```

---

## Task 3: Row Level Security (RLS) Policies

**Files:**
- Create: `supabase/migrations/002_rls_policies.sql`

**Step 1: Write RLS policies**

Create `supabase/migrations/002_rls_policies.sql`:

```sql
-- Enable RLS on all tables
ALTER TABLE accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE account_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE units ENABLE ROW LEVEL SECURITY;
ALTER TABLE unit_owners ENABLE ROW LEVEL SECURITY;
ALTER TABLE suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE settlements ENABLE ROW LEVEL SECURITY;
ALTER TABLE settlement_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE adjustments ENABLE ROW LEVEL SECURITY;

-- Helper function: get account IDs for current user
CREATE OR REPLACE FUNCTION get_user_account_ids()
RETURNS SETOF uuid AS $$
  SELECT account_id FROM account_members WHERE user_id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Helper function: check if user is admin of an account
CREATE OR REPLACE FUNCTION is_account_admin(acc_id uuid)
RETURNS boolean AS $$
  SELECT EXISTS (
    SELECT 1 FROM account_members
    WHERE account_id = acc_id AND user_id = auth.uid() AND role = 'admin'
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- accounts: members can read, admins can update
CREATE POLICY "Members can view their accounts"
  ON accounts FOR SELECT USING (id IN (SELECT get_user_account_ids()));

CREATE POLICY "Any authenticated user can create an account"
  ON accounts FOR INSERT WITH CHECK (true);

CREATE POLICY "Admins can update their accounts"
  ON accounts FOR UPDATE USING (is_account_admin(id));

-- account_members: members can read their account's members, admins can manage
CREATE POLICY "Members can view account members"
  ON account_members FOR SELECT USING (account_id IN (SELECT get_user_account_ids()));

CREATE POLICY "Admins can insert members"
  ON account_members FOR INSERT WITH CHECK (is_account_admin(account_id));

CREATE POLICY "Admins can update members"
  ON account_members FOR UPDATE USING (is_account_admin(account_id));

CREATE POLICY "Admins can delete members"
  ON account_members FOR DELETE USING (is_account_admin(account_id));

-- units: members can read, admins can manage
CREATE POLICY "Members can view units"
  ON units FOR SELECT USING (account_id IN (SELECT get_user_account_ids()));

CREATE POLICY "Admins can insert units"
  ON units FOR INSERT WITH CHECK (is_account_admin(account_id));

CREATE POLICY "Admins can update units"
  ON units FOR UPDATE USING (is_account_admin(account_id));

CREATE POLICY "Admins can delete units"
  ON units FOR DELETE USING (is_account_admin(account_id));

-- unit_owners: members can read, admins can manage
CREATE POLICY "Members can view unit owners"
  ON unit_owners FOR SELECT USING (
    unit_id IN (SELECT id FROM units WHERE account_id IN (SELECT get_user_account_ids()))
  );

CREATE POLICY "Admins can insert unit owners"
  ON unit_owners FOR INSERT WITH CHECK (
    unit_id IN (SELECT id FROM units WHERE is_account_admin(account_id))
  );

CREATE POLICY "Admins can update unit owners"
  ON unit_owners FOR UPDATE USING (
    unit_id IN (SELECT id FROM units WHERE is_account_admin(account_id))
  );

CREATE POLICY "Admins can delete unit owners"
  ON unit_owners FOR DELETE USING (
    unit_id IN (SELECT id FROM units WHERE is_account_admin(account_id))
  );

-- Owners can update their own forward_emails
CREATE POLICY "Owners can update own forward emails"
  ON unit_owners FOR UPDATE USING (
    member_id IN (SELECT id FROM account_members WHERE user_id = auth.uid())
  );

-- suppliers: members can read, admins can manage
CREATE POLICY "Members can view suppliers"
  ON suppliers FOR SELECT USING (account_id IN (SELECT get_user_account_ids()));

CREATE POLICY "Admins can insert suppliers"
  ON suppliers FOR INSERT WITH CHECK (is_account_admin(account_id));

CREATE POLICY "Admins can update suppliers"
  ON suppliers FOR UPDATE USING (is_account_admin(account_id));

-- expenses: members can read, admins can insert/update (if not settled)
CREATE POLICY "Members can view expenses"
  ON expenses FOR SELECT USING (account_id IN (SELECT get_user_account_ids()));

CREATE POLICY "Admins can insert expenses"
  ON expenses FOR INSERT WITH CHECK (is_account_admin(account_id));

CREATE POLICY "Admins can update unsettled expenses"
  ON expenses FOR UPDATE USING (
    is_account_admin(account_id) AND settlement_id IS NULL
  );

CREATE POLICY "Admins can delete unsettled expenses"
  ON expenses FOR DELETE USING (
    is_account_admin(account_id) AND settlement_id IS NULL
  );

-- settlements: members can read, admins can manage
CREATE POLICY "Members can view settlements"
  ON settlements FOR SELECT USING (account_id IN (SELECT get_user_account_ids()));

CREATE POLICY "Admins can insert settlements"
  ON settlements FOR INSERT WITH CHECK (is_account_admin(account_id));

CREATE POLICY "Admins can update draft settlements"
  ON settlements FOR UPDATE USING (
    is_account_admin(account_id) AND status = 'draft'
  );

-- settlement_lines: members can read
CREATE POLICY "Members can view settlement lines"
  ON settlement_lines FOR SELECT USING (
    settlement_id IN (SELECT id FROM settlements WHERE account_id IN (SELECT get_user_account_ids()))
  );

CREATE POLICY "Admins can insert settlement lines"
  ON settlement_lines FOR INSERT WITH CHECK (
    settlement_id IN (SELECT id FROM settlements WHERE is_account_admin(account_id))
  );

-- adjustments: members can read, admins can manage
CREATE POLICY "Members can view adjustments"
  ON adjustments FOR SELECT USING (account_id IN (SELECT get_user_account_ids()));

CREATE POLICY "Admins can insert adjustments"
  ON adjustments FOR INSERT WITH CHECK (is_account_admin(account_id));
```

**Step 2: Apply migration**

```bash
npx supabase db reset
```

Expected: all migrations apply, RLS active on all tables.

**Step 3: Commit**

```bash
git add supabase/migrations/002_rls_policies.sql
git commit -m "feat: add RLS policies for all tables"
```

---

## Task 4: Supabase Storage Setup

**Files:**
- Create: `supabase/migrations/003_storage.sql`

**Step 1: Write storage migration**

Create `supabase/migrations/003_storage.sql`:

```sql
-- Create receipts bucket (private)
INSERT INTO storage.buckets (id, name, public)
VALUES ('receipts', 'receipts', false);

-- Admins can upload receipts to their account's folder
CREATE POLICY "Admins can upload receipts"
  ON storage.objects FOR INSERT WITH CHECK (
    bucket_id = 'receipts'
    AND (storage.foldername(name))[1] IN (
      SELECT account_id::text FROM account_members
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

-- Members can view receipts from their accounts
CREATE POLICY "Members can view receipts"
  ON storage.objects FOR SELECT USING (
    bucket_id = 'receipts'
    AND (storage.foldername(name))[1] IN (
      SELECT account_id::text FROM account_members WHERE user_id = auth.uid()
    )
  );

-- Admins can delete receipts from their accounts
CREATE POLICY "Admins can delete receipts"
  ON storage.objects FOR DELETE USING (
    bucket_id = 'receipts'
    AND (storage.foldername(name))[1] IN (
      SELECT account_id::text FROM account_members
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );
```

**Step 2: Apply and verify**

```bash
npx supabase db reset
```

**Step 3: Commit**

```bash
git add supabase/migrations/003_storage.sql
git commit -m "feat: add storage bucket and policies for receipts"
```

---

## Task 5: TypeScript Types & Supabase Hooks

**Files:**
- Create: `lib/types.ts`
- Create: `lib/database.types.ts` (auto-generated)
- Create: `lib/hooks/useAuth.ts`
- Create: `lib/hooks/useAccount.ts`
- Create: `lib/providers.tsx`

**Step 1: Generate types from Supabase**

```bash
npx supabase gen types typescript --local > lib/database.types.ts
```

**Step 2: Create app-level types**

Create `lib/types.ts` with convenience types derived from `database.types.ts`:

```typescript
import type { Database } from './database.types'

type Tables = Database['public']['Tables']

export type Account = Tables['accounts']['Row']
export type AccountMember = Tables['account_members']['Row']
export type Unit = Tables['units']['Row']
export type UnitOwner = Tables['unit_owners']['Row']
export type Supplier = Tables['suppliers']['Row']
export type Expense = Tables['expenses']['Row']
export type Settlement = Tables['settlements']['Row']
export type SettlementLine = Tables['settlement_lines']['Row']
export type Adjustment = Tables['adjustments']['Row']

export type MemberRole = AccountMember['role']
export type SettlementStatus = Settlement['status']

export type ExpenseInsert = Tables['expenses']['Insert']
export type SupplierInsert = Tables['suppliers']['Insert']
```

**Step 3: Create auth hook**

Create `lib/hooks/useAuth.ts`:

```typescript
import { useEffect, useState } from 'react'
import { Session, User } from '@supabase/supabase-js'
import { supabase } from '../supabase'

export function useAuth() {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setLoading(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })

    return () => subscription.unsubscribe()
  }, [])

  const signIn = async (email: string, password: string) => {
    return supabase.auth.signInWithPassword({ email, password })
  }

  const signUp = async (email: string, password: string) => {
    return supabase.auth.signUp({ email, password })
  }

  const signOut = async () => {
    return supabase.auth.signOut()
  }

  return {
    session,
    user: session?.user ?? null,
    loading,
    signIn,
    signUp,
    signOut,
  }
}
```

**Step 4: Create account hook**

Create `lib/hooks/useAccount.ts`:

```typescript
import { useQuery } from '@tanstack/react-query'
import { supabase } from '../supabase'
import { useAuth } from './useAuth'

export function useCurrentMembership() {
  const { user } = useAuth()

  return useQuery({
    queryKey: ['membership', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('account_members')
        .select('*, accounts(*)')
        .eq('user_id', user!.id)
        .single()
      if (error) throw error
      return data
    },
    enabled: !!user,
  })
}
```

**Step 5: Create providers wrapper**

Create `lib/providers.tsx` that wraps `TamaguiProvider` + `QueryClientProvider`.

**Step 6: Commit**

```bash
git add lib/
git commit -m "feat: add TypeScript types, auth hook, account hook, providers"
```

---

## Task 6: Authentication Screens

**Files:**
- Create: `app/(auth)/login.tsx`
- Create: `app/(auth)/register.tsx`
- Create: `app/(auth)/_layout.tsx`
- Modify: `app/_layout.tsx` (add auth guard)

**Step 1: Build login screen**

`app/(auth)/login.tsx` — Form with email + password fields (Tamagui `Input`, `Button`). Spanish labels: "Correo electronico", "Contrasena", "Iniciar sesion", "Crear cuenta" link. Calls `signIn` from `useAuth`. Shows error toast on failure.

**Step 2: Build register screen**

`app/(auth)/register.tsx` — Email + password + confirm password. "Registrarse" button. After signup, option to create a new account (consorcio) or wait for invitation.

**Step 3: Add auth guard to root layout**

`app/_layout.tsx` — Check `useAuth()`. If no session, redirect to `/(auth)/login`. If session exists, check membership role: admin → `/(admin)`, owner → `/(owner)`.

**Step 4: Test auth flow manually**

```bash
npx expo start
```

Register a user, verify they appear in Supabase Auth dashboard (`npx supabase studio`). Login, verify redirect works.

**Step 5: Commit**

```bash
git add app/
git commit -m "feat: add login and register screens with auth guard"
```

---

## Task 7: Account & Onboarding Flow

**Files:**
- Create: `app/(auth)/onboarding.tsx`
- Create: `lib/hooks/useCreateAccount.ts`

**Step 1: Build onboarding screen**

After registration, user sees onboarding: "Crear consorcio" form with name field. On submit:
1. Creates `accounts` row
2. Creates `account_members` row with role=admin and current user
3. Redirects to admin dashboard

**Step 2: Create mutation hook**

`lib/hooks/useCreateAccount.ts` — Uses `useMutation` from TanStack Query. Inserts account + member in a transaction (or sequential calls with error handling).

**Step 3: Test flow**

Register → create account → verify in Supabase Studio that account and member exist.

**Step 4: Commit**

```bash
git add app/(auth)/onboarding.tsx lib/hooks/useCreateAccount.ts
git commit -m "feat: add account creation onboarding flow"
```

---

## Task 8: Admin — Supplier Management

**Files:**
- Create: `app/(admin)/suppliers/index.tsx`
- Create: `app/(admin)/suppliers/new.tsx`
- Create: `lib/hooks/useSuppliers.ts`

**Step 1: Create suppliers hooks**

`lib/hooks/useSuppliers.ts`:
- `useSuppliers()` — `useQuery` to list suppliers for current account
- `useCreateSupplier()` — `useMutation` to insert supplier
- `useSearchSuppliers(query)` — debounced search by name or CUIT for autocomplete

**Step 2: Build supplier list screen**

`app/(admin)/suppliers/index.tsx` — FlatList of suppliers with name + CUIT. FAB button to add new. Search bar at top.

**Step 3: Build new supplier form**

`app/(admin)/suppliers/new.tsx` — Name + CUIT fields, both required. Save button.

**Step 4: Test CRUD**

Add 2-3 suppliers, verify list shows them, verify search works.

**Step 5: Commit**

```bash
git add app/(admin)/suppliers/ lib/hooks/useSuppliers.ts
git commit -m "feat: add supplier management screens"
```

---

## Task 9: Admin — Unit & Member Management

**Files:**
- Create: `app/(admin)/members/index.tsx`
- Create: `app/(admin)/members/invite.tsx`
- Create: `app/(admin)/members/units.tsx`
- Create: `lib/hooks/useUnits.ts`
- Create: `lib/hooks/useMembers.ts`

**Step 1: Create hooks**

`lib/hooks/useUnits.ts`:
- `useUnits()` — list units with their owners
- `useCreateUnit()` — insert unit
- `useUpdateUnit()` — update name/coefficient

`lib/hooks/useMembers.ts`:
- `useMembers()` — list account members
- `useInviteMember()` — create member (admin invites by email, creates account_member when user registers)

**Step 2: Build units screen**

`app/(admin)/members/units.tsx` — List of units with name + coefficient. Add/edit inline or via modal.

**Step 3: Build members screen**

`app/(admin)/members/index.tsx` — List of members with role badges. Button to invite. Button to manage units.

**Step 4: Build invite screen**

`app/(admin)/members/invite.tsx` — Email + role selector (admin/owner). If owner: assign to unit(s).

**Step 5: Test flow**

Create units → invite a member → assign to unit → verify in DB.

**Step 6: Commit**

```bash
git add app/(admin)/members/ lib/hooks/useUnits.ts lib/hooks/useMembers.ts
git commit -m "feat: add unit and member management"
```

---

## Task 10: Admin — Expense Form with Receipt Upload

**Files:**
- Create: `app/(admin)/expenses/new.tsx`
- Create: `lib/hooks/useExpenses.ts`
- Create: `lib/hooks/useReceiptUpload.ts`
- Create: `components/SupplierAutocomplete.tsx`

**Step 1: Create receipt upload hook**

`lib/hooks/useReceiptUpload.ts`:
- Uses `expo-image-picker` for camera/gallery
- Uses `expo-document-picker` for PDFs
- Uploads to `receipts/{account_id}/{period}/{expense_id}.{ext}` in Supabase Storage
- Returns the uploaded path

**Step 2: Create supplier autocomplete component**

`components/SupplierAutocomplete.tsx`:
- Text input that searches suppliers as user types (debounced)
- Dropdown with matches
- Option to "Crear proveedor nuevo" at bottom if no match
- When selected, fills in CUIT automatically
- Remembers last used suppliers (sorted by frequency)

**Step 3: Create expense mutation hook**

`lib/hooks/useExpenses.ts`:
- `useExpenses(period)` — list expenses for a period
- `useCreateExpense()` — insert expense (validates required fields in app)
- `useUpdateExpense()` — update (only if not settled)
- `useDeleteExpense()` — delete (only if not settled)

**Step 4: Build expense form**

`app/(admin)/expenses/new.tsx`:
- Supplier autocomplete (obligatorio)
- CUIT (auto-filled from supplier, obligatorio)
- Monto con IVA (obligatorio)
- Monto sin IVA (obligatorio)
- Comprobante: buttons for "Tomar foto" / "Elegir imagen" / "Elegir PDF" (obligatorio)
- Preview del comprobante subido
- Centro de costo (opcional, dropdown/text)
- Numero de factura (opcional)
- Fecha de factura (opcional, date picker)
- Descripcion (opcional)
- Metodo de pago (opcional)
- Periodo auto-filled (current YYYY-MM, editable)
- Button "Guardar gasto"
- Validation: no submit without required fields + receipt

**Step 5: Test the full flow**

Create supplier → fill form → upload receipt → save → verify expense and receipt in Supabase.

**Step 6: Commit**

```bash
git add app/(admin)/expenses/new.tsx lib/hooks/useExpenses.ts lib/hooks/useReceiptUpload.ts components/
git commit -m "feat: add expense form with receipt upload and supplier autocomplete"
```

---

## Task 11: Admin — Expense List

**Files:**
- Create: `app/(admin)/expenses/index.tsx`
- Create: `app/(admin)/expenses/[id].tsx`
- Create: `components/ExpenseCard.tsx`
- Create: `components/ReceiptViewer.tsx`

**Step 1: Create ExpenseCard component**

`components/ExpenseCard.tsx` — Card with supplier name, amount, date, receipt thumbnail, settlement status badge. Tap to view detail.

**Step 2: Create ReceiptViewer component**

`components/ReceiptViewer.tsx` — Inline preview (image thumbnail or PDF icon). On tap, full-screen modal with zoom for images or PDF viewer.

**Step 3: Build expense list**

`app/(admin)/expenses/index.tsx`:
- Period selector at top (month/year picker)
- FlatList of ExpenseCards
- Total amount at bottom
- FAB to add new expense
- Badge showing "Liquidado" / "Pendiente" per expense

**Step 4: Build expense detail**

`app/(admin)/expenses/[id].tsx` — Full detail with all fields + receipt viewer. Edit/delete buttons (disabled if settled). Shows who uploaded it (`created_by`).

**Step 5: Commit**

```bash
git add app/(admin)/expenses/ components/ExpenseCard.tsx components/ReceiptViewer.tsx
git commit -m "feat: add expense list and detail screens with receipt viewer"
```

---

## Task 12: Admin — Settlement Flow

**Files:**
- Create: `app/(admin)/settlements/index.tsx`
- Create: `app/(admin)/settlements/[id].tsx`
- Create: `app/(admin)/settlements/new.tsx`
- Create: `lib/hooks/useSettlements.ts`

**Step 1: Create settlement hooks**

`lib/hooks/useSettlements.ts`:
- `useSettlements()` — list settlements
- `useSettlement(id)` — detail with lines
- `useCreateSettlement(period)` — creates draft: sums expenses, calculates per-unit amounts by coefficient, includes adjustments from previous periods
- `useCloseSettlement(id)` — marks as closed, stamps `settlement_id` on expenses, sets `closed_at`

**Step 2: Build new settlement screen**

`app/(admin)/settlements/new.tsx`:
- Period selector
- Shows total expenses for that period
- Preview of per-unit breakdown (coefficient, amount)
- Override inputs per unit (optional)
- "Generar borrador" button

**Step 3: Build settlement detail**

`app/(admin)/settlements/[id].tsx`:
- Status badge (Borrador / Cerrada)
- Total amount, period
- Table: Unit | Coeficiente | Monto | Override
- List of included expenses
- If draft: "Cerrar liquidacion" button (with confirmation dialog)
- If closed: "Crear ajuste" button

**Step 4: Build settlement list**

`app/(admin)/settlements/index.tsx`:
- List of settlements by period, with status badge
- Tap to view detail

**Step 5: Test full flow**

Load expenses for a month → create settlement → review draft → close → verify expenses are now immutable.

**Step 6: Commit**

```bash
git add app/(admin)/settlements/ lib/hooks/useSettlements.ts
git commit -m "feat: add settlement creation and management flow"
```

---

## Task 13: Admin — Adjustments

**Files:**
- Create: `app/(admin)/settlements/adjustment.tsx`
- Create: `lib/hooks/useAdjustments.ts`

**Step 1: Create adjustments hook**

`lib/hooks/useAdjustments.ts`:
- `useAdjustments(period)` — list adjustments applied in a period
- `useCreateAdjustment()` — insert adjustment linked to original settlement

**Step 2: Build adjustment form**

`app/(admin)/settlements/adjustment.tsx`:
- Source settlement (dropdown of closed settlements)
- Unit (optional — dropdown, or "Todas las unidades")
- Amount (positive = cargo adicional, negative = credito)
- Description (required)
- Period to apply in (defaults to next open period)

**Step 3: Test**

Close a settlement → create adjustment → verify it appears in next settlement calculation.

**Step 4: Commit**

```bash
git add app/(admin)/settlements/adjustment.tsx lib/hooks/useAdjustments.ts
git commit -m "feat: add post-settlement adjustments"
```

---

## Task 14: Admin Tab Navigation

**Files:**
- Create: `app/(admin)/_layout.tsx`

**Step 1: Set up tab navigator**

`app/(admin)/_layout.tsx` — Bottom tabs with Tamagui styling:
- "Gastos" (expenses icon) → `expenses/`
- "Liquidaciones" (document icon) → `settlements/`
- "Proveedores" (building icon) → `suppliers/`
- "Miembros" (people icon) → `members/`

Use icons from `@tamagui/lucide-icons` or `expo-vector-icons`.

**Step 2: Verify navigation**

All tabs navigate correctly, back navigation works.

**Step 3: Commit**

```bash
git add app/(admin)/_layout.tsx
git commit -m "feat: add admin tab navigation"
```

---

## Task 15: Owner — Expense List (Read-Only)

**Files:**
- Create: `app/(owner)/expenses.tsx`
- Create: `app/(owner)/_layout.tsx`

**Step 1: Set up owner tab layout**

`app/(owner)/_layout.tsx` — Bottom tabs:
- "Inicio" (home icon) → `dashboard`
- "Gastos" (list icon) → `expenses`
- "Liquidaciones" (document icon) → `settlements/`

**Step 2: Build owner expense list**

`app/(owner)/expenses.tsx`:
- Period selector
- Reuses `ExpenseCard` component (read-only, no edit/delete)
- Reuses `ReceiptViewer` — owner can tap to see full receipt
- Filter by cost center

**Step 3: Commit**

```bash
git add app/(owner)/
git commit -m "feat: add owner expense list (read-only)"
```

---

## Task 16: Owner — Settlement View

**Files:**
- Create: `app/(owner)/settlements/index.tsx`
- Create: `app/(owner)/settlements/[id].tsx`

**Step 1: Build owner settlement list**

`app/(owner)/settlements/index.tsx`:
- List of past settlements with period + amount for their unit(s)
- Status badge

**Step 2: Build owner settlement detail**

`app/(owner)/settlements/[id].tsx`:
- Shows only the owner's unit(s) breakdown
- Total a pagar, coefficient used, override if any
- List of expenses in that period (with receipt links)
- Any adjustments applied

**Step 3: Commit**

```bash
git add app/(owner)/settlements/
git commit -m "feat: add owner settlement view"
```

---

## Task 17: Owner — Dashboard with Charts

**Files:**
- Create: `app/(owner)/dashboard.tsx`
- Create: `lib/hooks/useDashboardData.ts`
- Create: `components/charts/ExpenseEvolution.tsx`
- Create: `components/charts/CostCenterPie.tsx`
- Create: `components/charts/TopSuppliers.tsx`

**Step 1: Create dashboard data hook**

`lib/hooks/useDashboardData.ts`:
- Fetches last 12 months of settlement data for owner's units
- Aggregates by cost center
- Calculates top suppliers by amount and frequency
- Returns structured data for each chart

**Step 2: Build expense evolution chart**

`components/charts/ExpenseEvolution.tsx` — Bar chart (victory-native) showing monthly expense totals for last 12 months. Spanish month labels.

**Step 3: Build cost center pie chart**

`components/charts/CostCenterPie.tsx` — Pie/donut chart showing expense distribution by cost center for the current or selected period.

**Step 4: Build top suppliers table**

`components/charts/TopSuppliers.tsx` — Ranked list: supplier name, total amount, number of invoices. Top 5.

**Step 5: Build dashboard screen**

`app/(owner)/dashboard.tsx`:
- Header: "Resumen" + current period
- Card: "Total a pagar este mes: $X.XXX"
- Card: expenses count, receipt count
- `ExpenseEvolution` chart
- `CostCenterPie` chart
- `TopSuppliers` table
- Quick links: "Ver ultima liquidacion", "Ver comprobantes"

**Step 6: Commit**

```bash
git add app/(owner)/dashboard.tsx lib/hooks/useDashboardData.ts components/charts/
git commit -m "feat: add owner dashboard with charts"
```

---

## Task 18: Edge Function — Settlement Notification Emails

**Files:**
- Create: `supabase/functions/notify-settlement/index.ts`

**Step 1: Create the Edge Function**

`supabase/functions/notify-settlement/index.ts` (Deno):
- Triggered by admin when closing a settlement (called from the app after `useCloseSettlement`)
- Receives `settlement_id` in the request body
- Fetches settlement + lines + unit_owners + forward_emails
- For each unit owner: sends email with settlement summary via Supabase's built-in email (or Resend/SendGrid integration)
- For each `forward_email`: sends the same summary
- Email content: period, unit name, coefficient, total amount, list of expenses with amounts, link to view in app

**Step 2: Deploy locally**

```bash
npx supabase functions serve notify-settlement
```

**Step 3: Test with curl**

```bash
curl -X POST http://localhost:54321/functions/v1/notify-settlement \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{"settlement_id": "<uuid>"}'
```

**Step 4: Commit**

```bash
git add supabase/functions/
git commit -m "feat: add settlement notification Edge Function"
```

---

## Task 19: Push Notifications Setup

**Files:**
- Create: `lib/hooks/usePushNotifications.ts`
- Create: `supabase/migrations/004_push_tokens.sql`

**Step 1: Create push tokens table**

```sql
CREATE TABLE push_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  token text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, token)
);

ALTER TABLE push_tokens ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own tokens"
  ON push_tokens FOR ALL USING (user_id = auth.uid());
```

**Step 2: Create push notifications hook**

`lib/hooks/usePushNotifications.ts`:
- Registers for Expo push notifications on app launch
- Saves token to `push_tokens` table
- Handles permission requests

**Step 3: Update Edge Function to send push**

Add push notification sending to `notify-settlement` function using Expo Push API.

**Step 4: Commit**

```bash
git add lib/hooks/usePushNotifications.ts supabase/migrations/004_push_tokens.sql
git commit -m "feat: add push notification registration and delivery"
```

---

## Task 20: Owner — Forward Emails Configuration

**Files:**
- Create: `app/(owner)/settings.tsx`

**Step 1: Build settings screen**

`app/(owner)/settings.tsx`:
- Section: "Reenvio automatico de liquidaciones"
- For each unit the owner has: show unit name + editable list of forward emails
- Add/remove email inputs
- Save button → updates `unit_owners.forward_emails`

**Step 2: Add settings tab**

Add "Ajustes" (gear icon) tab to owner layout.

**Step 3: Commit**

```bash
git add app/(owner)/settings.tsx
git commit -m "feat: add owner settings with email forwarding config"
```

---

## Task 21: UI Polish & Theme

**Files:**
- Modify: `tamagui.config.ts`
- Create: `components/ui/Card.tsx`
- Create: `components/ui/Badge.tsx`
- Create: `components/ui/EmptyState.tsx`

**Step 1: Refine Tamagui theme**

Define color tokens:
- Primary: blues (#1e40af, #3b82f6, #dbeafe)
- Accent: green (#16a34a, #bbf7d0)
- Background: white/light gray
- Text: dark gray
- Shadows for cards

**Step 2: Create shared UI components**

- `Card` — Tamagui card with consistent shadow and padding
- `Badge` — Status badges ("Borrador", "Cerrada", "Pendiente")
- `EmptyState` — Illustration + message when lists are empty

**Step 3: Apply theme across all screens**

Review all screens, replace inline styles with theme tokens. Ensure consistent spacing, typography, colors.

**Step 4: Commit**

```bash
git add tamagui.config.ts components/ui/
git commit -m "feat: polish UI theme and shared components"
```

---

## Task 22: Web Compatibility Check

**Step 1: Run web build**

```bash
npx expo start --web
```

**Step 2: Test all flows on web**

Navigate through all screens. Check:
- Tamagui renders correctly on web
- File upload works (uses browser file picker instead of camera)
- Charts render
- Navigation works
- Auth flow works

**Step 3: Fix any web-specific issues**

Platform-specific code where needed (`Platform.OS === 'web'`).

**Step 4: Commit**

```bash
git commit -am "fix: web compatibility fixes"
```

---

## Task 23: Seed Data & Manual QA

**Files:**
- Create: `supabase/seed.sql`

**Step 1: Write seed data**

`supabase/seed.sql`:
- 1 account ("Edificio San Martin")
- 2 admin users
- 3 owner users
- 5 units with coefficients (summing to 100%)
- 3 suppliers
- 10 expenses across 2 periods with receipts
- 1 closed settlement + 1 draft

**Step 2: Reset and seed**

```bash
npx supabase db reset
```

**Step 3: Manual QA**

Walk through every flow:
1. Login as admin → see expenses → add expense → add supplier → create settlement → close → verify notifications
2. Login as owner → see dashboard → see expenses → see settlement → view receipts → configure forward emails

**Step 4: Commit**

```bash
git add supabase/seed.sql
git commit -m "feat: add seed data for development and QA"
```

---

## Execution Order Summary

| Task | Dependency | Description |
|------|-----------|-------------|
| 1 | - | Project scaffolding |
| 2 | 1 | Database schema |
| 3 | 2 | RLS policies |
| 4 | 2 | Storage setup |
| 5 | 2 | TypeScript types & hooks |
| 6 | 5 | Auth screens |
| 7 | 6 | Account onboarding |
| 8 | 7 | Supplier management |
| 9 | 7 | Unit & member management |
| 10 | 8 | Expense form + receipt upload |
| 11 | 10 | Expense list |
| 12 | 11, 9 | Settlement flow |
| 13 | 12 | Adjustments |
| 14 | 11 | Admin tab navigation |
| 15 | 11 | Owner expense list |
| 16 | 12, 15 | Owner settlement view |
| 17 | 16 | Owner dashboard + charts |
| 18 | 12 | Notification Edge Function |
| 19 | 18 | Push notifications |
| 20 | 15 | Owner forward emails config |
| 21 | 17 | UI polish |
| 22 | 21 | Web compatibility |
| 23 | 22 | Seed data & QA |

**Parallelizable groups:**
- Tasks 3, 4, 5 can run in parallel (all depend only on Task 2)
- Tasks 8, 9 can run in parallel (both depend on Task 7)
- Tasks 14, 15, 18 can run in parallel (after Task 11/12)
