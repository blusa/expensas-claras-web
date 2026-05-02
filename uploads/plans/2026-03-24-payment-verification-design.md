# Payment Verification Design

## Problem

Owners have no way to submit proof of payment for settled expenses. Admins have no way to track or verify which owners have paid.

## Solution

Allow owners to upload payment proofs (image/PDF) per settlement line. Admins review and mark payments as verified or rejected with a message. Notifications inform owners of status changes.

## Data Model

### Table: `payments`

| Column | Type | Description |
|---|---|---|
| id | uuid PK | Default gen_random_uuid() |
| settlement_line_id | uuid FK UNIQUE | One payment per settlement_line |
| status | payment_status enum | `pending_review`, `verified`, `rejected` |
| admin_message | text nullable | Message from admin on verify/reject |
| reviewed_by | uuid FK auth.users nullable | Admin who reviewed |
| reviewed_at | timestamptz nullable | When reviewed |
| created_at | timestamptz | Default now() |
| updated_at | timestamptz | Default now() |

### Table: `payment_proofs`

| Column | Type | Description |
|---|---|---|
| id | uuid PK | Default gen_random_uuid() |
| payment_id | uuid FK payments | |
| proof_url | text | Path in Storage bucket |
| proof_type | text | `image` or `pdf` |
| uploaded_at | timestamptz | Default now() |
| uploaded_by | uuid FK auth.users | |

### Storage

Reuse existing `receipts` bucket. Path: `payments/{account_id}/{payment_id}/{filename}`.

### Enum

```sql
CREATE TYPE payment_status AS ENUM ('pending_review', 'verified', 'rejected');
```

## RLS Policies

### payments

- **Owner SELECT:** Can read payments for settlement_lines of their units.
- **Owner INSERT:** Can create payment for settlement_lines of their units, only with status `pending_review`.
- **Owner UPDATE:** Can change status from `rejected` back to `pending_review` (when adding new proof).
- **Admin SELECT:** Can read all payments in their account.
- **Admin UPDATE:** Can change status, admin_message, reviewed_by, reviewed_at.

### payment_proofs

- **Owner SELECT:** Can read proofs for their payments.
- **Owner INSERT:** Can add proofs to their payments.
- **Admin SELECT:** Can read all proofs in their account.

## UI Flows

### Owner: Settlement Detail

Each settlement line for the owner's units shows a payment badge:

- **No payment:** Button "Subir comprobante"
- **pending_review:** Yellow badge "En revision" + option to add more proofs
- **verified:** Green badge "Verificado" + admin message if present
- **rejected:** Red badge "Rechazado" + admin message + button "Agregar comprobante"

Upload flow: image picker (camera/gallery) or document picker (PDF) -> upload to Storage -> create payment (if first proof) + payment_proof -> set status to `pending_review`.

### Admin: Settlement Detail

Settlement lines table includes payment status badge per unit:

- **pending_review:** Yellow badge, tappable -> opens review screen
- **verified:** Green badge
- **rejected:** Red badge
- **No payment:** Gray "Pendiente"

### Admin: Payment Review Screen

New screen `app/(admin)/settlements/review-payment.tsx`:

- Shows: unit name, amount, all uploaded proofs with preview
- "Verificar" button -> optional message input -> sets `verified`
- "Rechazar" button -> required message input -> sets `rejected`

## Notifications

### Edge Function: `notify-payment-status`

Triggered when admin changes payment status to `verified` or `rejected`.

- Push notification to owner: "Tu pago de [unit] fue [verificado/rechazado]"
- Email to owner + forward_emails for that unit
- Include admin_message in notification body

## Files to Create/Modify

| File | Action |
|---|---|
| `supabase/migrations/005_payments.sql` | New tables, enum, RLS, indexes |
| `lib/database.types.ts` | Regenerate from Supabase |
| `lib/hooks/usePayments.ts` | New: queries + mutations for payments |
| `app/(owner)/settlements/[id].tsx` | Modify: add payment status + upload |
| `app/(admin)/settlements/[id].tsx` | Modify: add payment badges |
| `app/(admin)/settlements/review-payment.tsx` | New: payment review screen |
| `supabase/functions/notify-payment-status/` | New: edge function |
| Tests for all new components and hooks | |

## Decisions

- **One payment per settlement_line**, multiple proofs per payment. If rejected, owner adds more proofs and status returns to `pending_review`.
- **Mora is manual** via existing adjustments feature. No automatic late fee calculation for MVP.
- **Notifications** via push + email on status change (verified/rejected).
- **No partial payments** — payment is for the full settlement_line amount. Differences are handled via admin message + adjustments.
