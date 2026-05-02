# Payment Verification Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Allow owners to upload payment proofs for settlement lines, and admins to verify or reject them with a message.

**Architecture:** New `payments` and `payment_proofs` tables with RLS. Owner uploads proof via existing image/document picker hooks. Admin reviews on a new screen. Edge function sends push + email on status change.

**Tech Stack:** Supabase (Postgres, Storage, Edge Functions), React Query, Tamagui, Expo Image/Document Picker, Expo Push Notifications.

**Design doc:** `docs/plans/2026-03-24-payment-verification-design.md`

---

### Task 1: Database Migration

**Files:**
- Create: `supabase/migrations/005_payments.sql`

**Step 1: Write migration**

```sql
-- Payment status enum
CREATE TYPE payment_status AS ENUM ('pending_review', 'verified', 'rejected');

-- Payments (one per settlement_line)
CREATE TABLE payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  settlement_line_id uuid NOT NULL REFERENCES settlement_lines(id) ON DELETE CASCADE,
  status payment_status NOT NULL DEFAULT 'pending_review',
  admin_message text,
  reviewed_by uuid REFERENCES auth.users(id),
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(settlement_line_id)
);

-- Payment proofs (multiple per payment)
CREATE TABLE payment_proofs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id uuid NOT NULL REFERENCES payments(id) ON DELETE CASCADE,
  proof_url text NOT NULL,
  proof_type text NOT NULL CHECK (proof_type IN ('image', 'pdf')),
  uploaded_at timestamptz NOT NULL DEFAULT now(),
  uploaded_by uuid NOT NULL REFERENCES auth.users(id)
);

-- Indexes
CREATE INDEX idx_payments_settlement_line ON payments(settlement_line_id);
CREATE INDEX idx_payments_status ON payments(status);
CREATE INDEX idx_payment_proofs_payment ON payment_proofs(payment_id);

-- Enable RLS
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_proofs ENABLE ROW LEVEL SECURITY;

-- RLS: payments
-- Owners can view payments for settlement_lines of their units
CREATE POLICY "Owners can view their payments"
  ON payments FOR SELECT USING (
    settlement_line_id IN (
      SELECT sl.id FROM settlement_lines sl
      JOIN units u ON u.id = sl.unit_id
      JOIN unit_owners uo ON uo.unit_id = u.id
      JOIN account_members am ON am.id = uo.member_id
      WHERE am.user_id = auth.uid()
    )
  );

-- Owners can create payments for their units
CREATE POLICY "Owners can create payments"
  ON payments FOR INSERT WITH CHECK (
    settlement_line_id IN (
      SELECT sl.id FROM settlement_lines sl
      JOIN units u ON u.id = sl.unit_id
      JOIN unit_owners uo ON uo.unit_id = u.id
      JOIN account_members am ON am.id = uo.member_id
      WHERE am.user_id = auth.uid()
    )
  );

-- Owners can update their rejected payments back to pending_review
CREATE POLICY "Owners can resubmit rejected payments"
  ON payments FOR UPDATE USING (
    settlement_line_id IN (
      SELECT sl.id FROM settlement_lines sl
      JOIN units u ON u.id = sl.unit_id
      JOIN unit_owners uo ON uo.unit_id = u.id
      JOIN account_members am ON am.id = uo.member_id
      WHERE am.user_id = auth.uid()
    )
    AND status = 'rejected'
  ) WITH CHECK (
    status = 'pending_review'
  );

-- Admins can view all payments in their account
CREATE POLICY "Admins can view all payments"
  ON payments FOR SELECT USING (
    settlement_line_id IN (
      SELECT sl.id FROM settlement_lines sl
      JOIN settlements s ON s.id = sl.settlement_id
      WHERE s.account_id IN (
        SELECT account_id FROM account_members
        WHERE user_id = auth.uid() AND role = 'admin'
      )
    )
  );

-- Admins can update payment status
CREATE POLICY "Admins can review payments"
  ON payments FOR UPDATE USING (
    settlement_line_id IN (
      SELECT sl.id FROM settlement_lines sl
      JOIN settlements s ON s.id = sl.settlement_id
      WHERE s.account_id IN (
        SELECT account_id FROM account_members
        WHERE user_id = auth.uid() AND role = 'admin'
      )
    )
  );

-- RLS: payment_proofs
-- Owners can view their proofs
CREATE POLICY "Owners can view their proofs"
  ON payment_proofs FOR SELECT USING (
    payment_id IN (
      SELECT p.id FROM payments p
      JOIN settlement_lines sl ON sl.id = p.settlement_line_id
      JOIN units u ON u.id = sl.unit_id
      JOIN unit_owners uo ON uo.unit_id = u.id
      JOIN account_members am ON am.id = uo.member_id
      WHERE am.user_id = auth.uid()
    )
  );

-- Owners can upload proofs to their payments
CREATE POLICY "Owners can upload proofs"
  ON payment_proofs FOR INSERT WITH CHECK (
    payment_id IN (
      SELECT p.id FROM payments p
      JOIN settlement_lines sl ON sl.id = p.settlement_line_id
      JOIN units u ON u.id = sl.unit_id
      JOIN unit_owners uo ON uo.unit_id = u.id
      JOIN account_members am ON am.id = uo.member_id
      WHERE am.user_id = auth.uid()
    )
  );

-- Admins can view all proofs
CREATE POLICY "Admins can view all proofs"
  ON payment_proofs FOR SELECT USING (
    payment_id IN (
      SELECT p.id FROM payments p
      JOIN settlement_lines sl ON sl.id = p.settlement_line_id
      JOIN settlements s ON s.id = sl.settlement_id
      WHERE s.account_id IN (
        SELECT account_id FROM account_members
        WHERE user_id = auth.uid() AND role = 'admin'
      )
    )
  );
```

**Step 2: Apply migration via Supabase MCP**

Run the migration using `mcp__supabase__apply_migration` with project_id `givssrtdgthuphuhgjqq`.

**Step 3: Commit**

```bash
git add supabase/migrations/005_payments.sql
git commit -m "feat: add payments and payment_proofs tables with RLS"
```

---

### Task 2: Update TypeScript Types

**Files:**
- Modify: `lib/database.types.ts`
- Modify: `lib/types.ts`

**Step 1: Regenerate database types**

Use `mcp__supabase__generate_typescript_types` with project_id `givssrtdgthuphuhgjqq`. Save output to `lib/database.types.ts`.

**Step 2: Add type aliases to `lib/types.ts`**

Add at the end of the existing exports:

```typescript
export type Payment = Tables['payments']['Row']
export type PaymentInsert = Tables['payments']['Insert']
export type PaymentUpdate = Tables['payments']['Update']

export type PaymentProof = Tables['payment_proofs']['Row']
export type PaymentProofInsert = Tables['payment_proofs']['Insert']

export type PaymentStatus = Database['public']['Enums']['payment_status']
```

**Step 3: Commit**

```bash
git add lib/database.types.ts lib/types.ts
git commit -m "feat: add payment types"
```

---

### Task 3: Payment Hooks

**Files:**
- Create: `lib/hooks/usePayments.ts`
- Create: `__tests__/hooks/usePayments.test.ts`

**Step 1: Write the test file**

```typescript
import { renderHook, waitFor } from '@testing-library/react-native'

// Mock supabase
const mockSelect = jest.fn()
const mockInsert = jest.fn()
const mockUpdate = jest.fn()
const mockEq = jest.fn()
const mockSingle = jest.fn()
const mockUpload = jest.fn()

jest.mock('../../lib/supabase', () => ({
  supabase: {
    from: jest.fn(() => ({
      select: mockSelect,
      insert: mockInsert,
      update: mockUpdate,
    })),
    storage: {
      from: jest.fn(() => ({
        upload: mockUpload,
      })),
    },
    functions: {
      invoke: jest.fn(),
    },
  },
}))

jest.mock('../../lib/hooks/useAccount', () => ({
  useCurrentMembership: () => ({
    data: { account_id: 'acc-1', role: 'owner' },
  }),
}))

jest.mock('../../lib/hooks/useAuth', () => ({
  useAuth: () => ({
    user: { id: 'user-1' },
  }),
}))

// Mock React Query wrapper
import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
const wrapper = ({ children }: { children: React.ReactNode }) =>
  React.createElement(QueryClientProvider, { client: queryClient }, children)

import { usePaymentsForSettlement } from '../../lib/hooks/usePayments'

describe('usePaymentsForSettlement', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    queryClient.clear()
  })

  it('fetches payments for a settlement', async () => {
    const mockPayments = [
      { id: 'p1', settlement_line_id: 'sl1', status: 'pending_review', payment_proofs: [] },
    ]
    mockSelect.mockReturnValue({
      eq: jest.fn().mockReturnValue({
        data: mockPayments,
        error: null,
      }),
    })

    const { result } = renderHook(
      () => usePaymentsForSettlement('sett-1'),
      { wrapper }
    )

    await waitFor(() => expect(result.current.isSuccess).toBe(true))
  })
})
```

**Step 2: Run test to verify it fails**

Run: `npx jest __tests__/hooks/usePayments.test.ts -v`
Expected: FAIL (module not found)

**Step 3: Write the hook**

```typescript
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../supabase'
import { useCurrentMembership } from './useAccount'
import { useAuth } from './useAuth'

export function usePaymentsForSettlement(settlementId: string) {
  return useQuery({
    queryKey: ['payments', 'settlement', settlementId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('payments')
        .select('*, payment_proofs(*), settlement_lines!inner(settlement_id)')
        .eq('settlement_lines.settlement_id', settlementId)
      if (error) throw error
      return data
    },
    enabled: !!settlementId,
  })
}

export function usePaymentForLine(settlementLineId: string) {
  return useQuery({
    queryKey: ['payments', 'line', settlementLineId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('payments')
        .select('*, payment_proofs(*)')
        .eq('settlement_line_id', settlementLineId)
        .maybeSingle()
      if (error) throw error
      return data
    },
    enabled: !!settlementLineId,
  })
}

export function useCreatePaymentWithProof() {
  const { user } = useAuth()
  const { data: membership } = useCurrentMembership()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      settlementLineId,
      proofUri,
      proofType,
    }: {
      settlementLineId: string
      proofUri: string
      proofType: 'image' | 'pdf'
    }) => {
      // 1. Create payment
      const { data: payment, error: payError } = await supabase
        .from('payments')
        .insert({ settlement_line_id: settlementLineId })
        .select()
        .single()
      if (payError) throw payError

      // 2. Upload proof to storage
      const ext = proofType === 'pdf' ? 'pdf' : 'jpg'
      const path = `payments/${membership!.account_id}/${payment.id}/${Date.now()}.${ext}`
      const response = await fetch(proofUri)
      const blob = await response.blob()
      const { error: uploadError } = await supabase.storage
        .from('receipts')
        .upload(path, blob, { contentType: proofType === 'pdf' ? 'application/pdf' : 'image/jpeg' })
      if (uploadError) throw uploadError

      // 3. Create proof record
      const { error: proofError } = await supabase
        .from('payment_proofs')
        .insert({
          payment_id: payment.id,
          proof_url: path,
          proof_type: proofType,
          uploaded_by: user!.id,
        })
      if (proofError) throw proofError

      return payment
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payments'] })
    },
  })
}

export function useAddProofToPayment() {
  const { user } = useAuth()
  const { data: membership } = useCurrentMembership()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      paymentId,
      proofUri,
      proofType,
    }: {
      paymentId: string
      proofUri: string
      proofType: 'image' | 'pdf'
    }) => {
      // 1. Upload proof
      const ext = proofType === 'pdf' ? 'pdf' : 'jpg'
      const path = `payments/${membership!.account_id}/${paymentId}/${Date.now()}.${ext}`
      const response = await fetch(proofUri)
      const blob = await response.blob()
      const { error: uploadError } = await supabase.storage
        .from('receipts')
        .upload(path, blob, { contentType: proofType === 'pdf' ? 'application/pdf' : 'image/jpeg' })
      if (uploadError) throw uploadError

      // 2. Create proof record
      const { error: proofError } = await supabase
        .from('payment_proofs')
        .insert({
          payment_id: paymentId,
          proof_url: path,
          proof_type: proofType,
          uploaded_by: user!.id,
        })
      if (proofError) throw proofError

      // 3. If payment was rejected, set back to pending_review
      const { error: updateError } = await supabase
        .from('payments')
        .update({ status: 'pending_review' as const, updated_at: new Date().toISOString() })
        .eq('id', paymentId)
        .eq('status', 'rejected')
      if (updateError) throw updateError
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payments'] })
    },
  })
}

export function useReviewPayment() {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      paymentId,
      status,
      message,
    }: {
      paymentId: string
      status: 'verified' | 'rejected'
      message?: string
    }) => {
      const { error } = await supabase
        .from('payments')
        .update({
          status,
          admin_message: message ?? null,
          reviewed_by: user!.id,
          reviewed_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', paymentId)
      if (error) throw error

      // Notify owner via edge function
      try {
        await supabase.functions.invoke('notify-payment-status', {
          body: { payment_id: paymentId },
        })
      } catch {
        // Don't fail the review if notification fails
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payments'] })
    },
  })
}
```

**Step 4: Run test to verify it passes**

Run: `npx jest __tests__/hooks/usePayments.test.ts -v`
Expected: PASS

**Step 5: Commit**

```bash
git add lib/hooks/usePayments.ts __tests__/hooks/usePayments.test.ts
git commit -m "feat: add payment hooks (create, upload proof, review)"
```

---

### Task 4: Owner Settlement Detail — Payment Status + Upload

**Files:**
- Modify: `app/(owner)/settlements/[id].tsx`
- Create: `components/PaymentStatusBadge.tsx`
- Create: `components/PaymentUploadButton.tsx`

**Step 1: Create PaymentStatusBadge component**

```typescript
// components/PaymentStatusBadge.tsx
import React from 'react'
import { XStack, Text } from 'tamagui'

const statusConfig = {
  pending_review: { label: 'En revision', bg: '#fef08a', color: '#854d0e' },
  verified: { label: 'Verificado', bg: '#bbf7d0', color: '#166534' },
  rejected: { label: 'Rechazado', bg: '#fecaca', color: '#991b1b' },
} as const

export type PaymentStatusBadgeProps = {
  status: 'pending_review' | 'verified' | 'rejected'
  testID?: string
}

export default function PaymentStatusBadge({ status, testID }: PaymentStatusBadgeProps) {
  const config = statusConfig[status]
  return (
    <Text
      fontSize="$2"
      backgroundColor={config.bg}
      color={config.color}
      paddingHorizontal="$2"
      paddingVertical="$1"
      borderRadius="$2"
      fontWeight="600"
      testID={testID}
    >
      {config.label}
    </Text>
  )
}
```

**Step 2: Create PaymentUploadButton component**

```typescript
// components/PaymentUploadButton.tsx
import React, { useCallback } from 'react'
import { Alert } from 'react-native'
import { Button, Spinner } from 'tamagui'
import { Upload } from 'lucide-react-native'
import { usePickImage, useTakePhoto, usePickDocument } from '../lib/hooks/useReceiptUpload'

type Props = {
  onSelect: (result: { uri: string; type: 'image' | 'pdf' }) => void
  loading?: boolean
  label?: string
  testID?: string
}

export default function PaymentUploadButton({ onSelect, loading, label, testID }: Props) {
  const pickImage = usePickImage()
  const takePhoto = useTakePhoto()
  const pickDocument = usePickDocument()

  const handlePress = useCallback(() => {
    Alert.alert('Subir comprobante', 'Selecciona el origen', [
      {
        text: 'Camara',
        onPress: async () => {
          try {
            const result = await takePhoto()
            if (result) onSelect(result)
          } catch (e: any) {
            Alert.alert('Error', e.message)
          }
        },
      },
      {
        text: 'Galeria',
        onPress: async () => {
          try {
            const result = await pickImage()
            if (result) onSelect(result)
          } catch (e: any) {
            Alert.alert('Error', e.message)
          }
        },
      },
      {
        text: 'Documento PDF',
        onPress: async () => {
          try {
            const result = await pickDocument()
            if (result) onSelect(result)
          } catch (e: any) {
            Alert.alert('Error', e.message)
          }
        },
      },
      { text: 'Cancelar', style: 'cancel' },
    ])
  }, [pickImage, takePhoto, pickDocument, onSelect])

  return (
    <Button
      size="$3"
      theme="blue"
      icon={loading ? <Spinner size="small" /> : <Upload size={16} color="white" />}
      onPress={handlePress}
      disabled={loading}
      testID={testID}
    >
      {label ?? 'Subir comprobante'}
    </Button>
  )
}
```

**Step 3: Modify owner settlement detail screen**

In `app/(owner)/settlements/[id].tsx`, add payment state per settlement line. Key changes:

- Import `usePaymentsForSettlement`, `useCreatePaymentWithProof`, `useAddProofToPayment`
- Import `PaymentStatusBadge` and `PaymentUploadButton`
- Inside each `ownerLines.map(...)` block, look up the payment for that line
- Show badge + upload button based on status
- Show admin_message if verified/rejected
- Show proof thumbnails using `ReceiptViewer`

The modified `ownerLines.map` section should render:

```tsx
{ownerLines.map((line: any) => {
  const unit = line.units ?? ownerUnitMap.get(line.unit_id)
  const payment = payments?.find((p: any) => p.settlement_line_id === line.id)

  return (
    <YStack key={line.id} gap="$2" testID={`unit-line-${line.unit_id}`}>
      <XStack justifyContent="space-between" alignItems="center">
        <YStack>
          <Text fontWeight="600" fontSize="$4">
            {unit?.name ?? 'Unidad'}
          </Text>
          <Text fontSize="$3" color="$gray10">
            Coeficiente: {line.coefficient_used}
          </Text>
        </YStack>
        <Text fontSize="$5" fontWeight="600" color="$blue10">
          {formatCurrency(Number(line.amount))}
        </Text>
      </XStack>

      {/* Payment status */}
      <XStack alignItems="center" gap="$2" flexWrap="wrap">
        {payment ? (
          <>
            <PaymentStatusBadge
              status={payment.status}
              testID={`payment-badge-${line.id}`}
            />
            {payment.admin_message && (
              <Text fontSize="$2" color="$gray10" flex={1}>
                {payment.admin_message}
              </Text>
            )}
          </>
        ) : (
          <Text fontSize="$2" color="$gray9">Sin pago registrado</Text>
        )}
      </XStack>

      {/* Proof thumbnails */}
      {payment?.payment_proofs?.length > 0 && (
        <XStack gap="$2" flexWrap="wrap">
          {payment.payment_proofs.map((proof: any) => (
            <ReceiptViewer
              key={proof.id}
              receiptUrl={proof.proof_url}
              receiptType={proof.proof_type}
            />
          ))}
        </XStack>
      )}

      {/* Upload button: show when no payment or when rejected */}
      {isClosed && (!payment || payment.status === 'rejected') && (
        <PaymentUploadButton
          onSelect={async (result) => {
            try {
              if (payment) {
                await addProof.mutateAsync({
                  paymentId: payment.id,
                  proofUri: result.uri,
                  proofType: result.type,
                })
              } else {
                await createPayment.mutateAsync({
                  settlementLineId: line.id,
                  proofUri: result.uri,
                  proofType: result.type,
                })
              }
            } catch (e: any) {
              Alert.alert('Error', e.message)
            }
          }}
          loading={createPayment.isPending || addProof.isPending}
          label={payment?.status === 'rejected' ? 'Agregar comprobante' : 'Subir comprobante'}
          testID={`upload-btn-${line.id}`}
        />
      )}

      {/* Can add more proofs while pending_review */}
      {payment?.status === 'pending_review' && (
        <PaymentUploadButton
          onSelect={async (result) => {
            try {
              await addProof.mutateAsync({
                paymentId: payment.id,
                proofUri: result.uri,
                proofType: result.type,
              })
            } catch (e: any) {
              Alert.alert('Error', e.message)
            }
          }}
          loading={addProof.isPending}
          label="Agregar otro comprobante"
          testID={`add-proof-btn-${line.id}`}
        />
      )}
    </YStack>
  )
})}
```

**Step 4: Run tests**

Run: `npx jest __tests__/ -v`

**Step 5: Commit**

```bash
git add components/PaymentStatusBadge.tsx components/PaymentUploadButton.tsx "app/(owner)/settlements/[id].tsx"
git commit -m "feat: owner can upload payment proofs for settlement lines"
```

---

### Task 5: Admin Settlement Detail — Payment Badges

**Files:**
- Modify: `app/(admin)/settlements/[id].tsx`

**Step 1: Add payment badges to admin settlement detail**

In the lines table, add a 4th column showing payment status. Import `usePaymentsForSettlement` and `PaymentStatusBadge`.

In each line row, add:

```tsx
<Text fontSize="$3" flex={1} textAlign="right">
  {(() => {
    const payment = payments?.find((p: any) => p.settlement_line_id === line.id)
    if (!payment) return <Text color="$gray9" fontSize="$2">Pendiente</Text>
    return (
      <Pressable onPress={() => router.push(`/(admin)/settlements/review-payment?paymentId=${payment.id}`)}>
        <PaymentStatusBadge status={payment.status} testID={`payment-badge-${line.id}`} />
      </Pressable>
    )
  })()}
</Text>
```

Update the table header to include "Pago" column.

**Step 2: Run tests**

Run: `npx jest __tests__/ -v`

**Step 3: Commit**

```bash
git add "app/(admin)/settlements/[id].tsx"
git commit -m "feat: show payment status badges in admin settlement detail"
```

---

### Task 6: Admin Payment Review Screen

**Files:**
- Create: `app/(admin)/settlements/review-payment.tsx`

**Step 1: Create the review screen**

```typescript
import React, { useState } from 'react'
import { ScrollView, Alert } from 'react-native'
import { YStack, XStack, Text, Button, TextArea, Spinner, H2 } from 'tamagui'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { usePaymentForLine, useReviewPayment } from '../../../lib/hooks/usePayments'
import PaymentStatusBadge from '../../../components/PaymentStatusBadge'
import ReceiptViewer from '../../../components/ReceiptViewer'

function formatCurrency(amount: number): string {
  return '$' + amount.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

export default function ReviewPaymentScreen() {
  const { paymentId } = useLocalSearchParams<{ paymentId: string }>()
  const { data: payment, isLoading } = usePaymentForLine(paymentId!) // Will need a usePaymentById hook instead
  const reviewPayment = useReviewPayment()
  const router = useRouter()
  const [message, setMessage] = useState('')

  const handleReview = (status: 'verified' | 'rejected') => {
    if (status === 'rejected' && !message.trim()) {
      Alert.alert('Mensaje requerido', 'Indica el motivo del rechazo.')
      return
    }
    Alert.alert(
      status === 'verified' ? 'Verificar pago' : 'Rechazar pago',
      `¿Confirmas ${status === 'verified' ? 'verificar' : 'rechazar'} este pago?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Confirmar',
          onPress: async () => {
            try {
              await reviewPayment.mutateAsync({
                paymentId: paymentId!,
                status,
                message: message.trim() || undefined,
              })
              router.back()
            } catch (e: any) {
              Alert.alert('Error', e.message)
            }
          },
        },
      ]
    )
  }

  if (isLoading) {
    return (
      <YStack flex={1} justifyContent="center" alignItems="center">
        <Spinner size="large" />
      </YStack>
    )
  }

  if (!payment) {
    return (
      <YStack flex={1} justifyContent="center" alignItems="center">
        <Text color="$gray10">Pago no encontrado</Text>
      </YStack>
    )
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: '#f5f5f5' }}>
      <YStack padding="$4" gap="$4">
        <XStack justifyContent="space-between" alignItems="center">
          <H2>Revisar pago</H2>
          <PaymentStatusBadge status={payment.status} />
        </XStack>

        {/* Proofs */}
        <YStack gap="$2">
          <Text fontWeight="bold" fontSize="$4">
            Comprobantes ({payment.payment_proofs?.length ?? 0})
          </Text>
          <XStack gap="$3" flexWrap="wrap">
            {(payment.payment_proofs ?? []).map((proof: any) => (
              <ReceiptViewer
                key={proof.id}
                receiptUrl={proof.proof_url}
                receiptType={proof.proof_type}
              />
            ))}
          </XStack>
        </YStack>

        {/* Message input */}
        <YStack gap="$2">
          <Text fontWeight="bold" fontSize="$4">Mensaje para el propietario</Text>
          <TextArea
            placeholder="Ej: Transferencia verificada. / No se encontro la transferencia asociada."
            value={message}
            onChangeText={setMessage}
            numberOfLines={3}
            testID="admin-message-input"
          />
        </YStack>

        {/* Action buttons */}
        {payment.status === 'pending_review' && (
          <XStack gap="$3">
            <Button
              flex={1}
              size="$5"
              theme="red"
              onPress={() => handleReview('rejected')}
              disabled={reviewPayment.isPending}
              testID="reject-btn"
            >
              Rechazar
            </Button>
            <Button
              flex={1}
              size="$5"
              theme="green"
              onPress={() => handleReview('verified')}
              disabled={reviewPayment.isPending}
              testID="verify-btn"
            >
              Verificar
            </Button>
          </XStack>
        )}
      </YStack>
    </ScrollView>
  )
}
```

Note: We need a `usePaymentById` hook. Add to `usePayments.ts`:

```typescript
export function usePaymentById(paymentId: string) {
  return useQuery({
    queryKey: ['payments', paymentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('payments')
        .select('*, payment_proofs(*), settlement_lines(*, units(*))')
        .eq('id', paymentId)
        .single()
      if (error) throw error
      return data
    },
    enabled: !!paymentId,
  })
}
```

**Step 2: Run tests**

Run: `npx jest __tests__/ -v`

**Step 3: Commit**

```bash
git add "app/(admin)/settlements/review-payment.tsx" lib/hooks/usePayments.ts
git commit -m "feat: admin payment review screen with verify/reject actions"
```

---

### Task 7: Edge Function — Payment Status Notifications

**Files:**
- Create: `supabase/functions/notify-payment-status/index.ts`

**Step 1: Write the edge function**

Follow the same pattern as `notify-settlement/index.ts`:

```typescript
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'No autorizado' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const { payment_id } = await req.json()
    if (!payment_id) {
      return new Response(JSON.stringify({ error: 'payment_id requerido' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } }
    )

    // Fetch payment with related data
    const { data: payment, error: payError } = await supabase
      .from('payments')
      .select(`
        *,
        settlement_lines(
          *,
          units(
            name,
            unit_owners(
              forward_emails,
              account_members(user_id)
            )
          ),
          settlements(period, accounts(name))
        )
      `)
      .eq('id', payment_id)
      .single()

    if (payError) throw payError

    const line = payment.settlement_lines
    const unit = line.units
    const settlement = line.settlements
    const accountName = settlement.accounts?.name || 'Consorcio'
    const period = settlement.period
    const statusLabel = payment.status === 'verified' ? 'verificado' : 'rechazado'

    // Collect owner user_ids and emails
    const userIds: string[] = []
    const forwardEmails: string[] = []

    for (const owner of unit.unit_owners ?? []) {
      if (owner.account_members?.user_id) {
        userIds.push(owner.account_members.user_id)
      }
      if (owner.forward_emails) {
        forwardEmails.push(...owner.forward_emails)
      }
    }

    // Push notifications
    if (userIds.length > 0) {
      const { data: pushTokens } = await supabase
        .from('push_tokens')
        .select('token')
        .in('user_id', userIds)

      if (pushTokens && pushTokens.length > 0) {
        const body = payment.admin_message
          ? `${unit.name} - ${period}: ${payment.admin_message}`
          : `Tu pago de ${unit.name} (${period}) fue ${statusLabel}`

        const messages = pushTokens.map((t: { token: string }) => ({
          to: t.token,
          title: `Pago ${statusLabel}`,
          body,
          data: { payment_id, settlement_id: line.settlement_id },
        }))

        await fetch('https://exp.host/--/api/v2/push/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(messages),
        })
      }
    }

    // Email notifications (placeholder for Resend/SendGrid)
    const emailResults = []
    for (const userId of userIds) {
      const { data: userData } = await supabase.auth.admin.getUserById(userId)
      if (userData?.user?.email) {
        emailResults.push({ email: userData.user.email, status: 'pending_integration' })
      }
    }
    for (const email of forwardEmails) {
      emailResults.push({ email, status: 'pending_integration' })
    }

    return new Response(
      JSON.stringify({ success: true, notifications: emailResults.length }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    return new Response(
      JSON.stringify({ error: (error as Error).message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
```

**Step 2: Commit**

```bash
git add supabase/functions/notify-payment-status/index.ts
git commit -m "feat: add notify-payment-status edge function"
```

---

### Task 8: Seed Data Update

**Files:**
- Modify: `supabase/seed.sql`

**Step 1: Add sample payments to seed**

At the end of the existing seed (inside the DO block, before `END $$;`), add:

```sql
  -- Sample payment for closed settlement (Feb, unit 2do A, owner2)
  DECLARE payment1_id uuid;
  BEGIN
    INSERT INTO payments (settlement_line_id, status, admin_message, reviewed_by, reviewed_at)
    SELECT sl.id, 'verified', 'Transferencia recibida correctamente', admin1_id, now()
    FROM settlement_lines sl
    WHERE sl.settlement_id = settlement1_id AND sl.unit_id = unit3_id
    RETURNING id INTO payment1_id;

    INSERT INTO payment_proofs (payment_id, proof_url, proof_type, uploaded_by)
    VALUES (payment1_id, 'payments/placeholder/proof1.jpg', 'image', owner2_id);
  END;
```

**Step 2: Commit**

```bash
git add supabase/seed.sql
git commit -m "feat: add sample payment data to seed"
```

---

### Task 9: Tests for New Components

**Files:**
- Create: `__tests__/components/PaymentStatusBadge.test.tsx`
- Create: `__tests__/components/PaymentUploadButton.test.tsx`
- Create: `__tests__/screens/review-payment.test.tsx`

**Step 1: Write PaymentStatusBadge tests**

```typescript
import React from 'react'
import { render } from '@testing-library/react-native'
import PaymentStatusBadge from '../../components/PaymentStatusBadge'

describe('PaymentStatusBadge', () => {
  it('renders pending_review badge', () => {
    const { getByText } = render(<PaymentStatusBadge status="pending_review" />)
    expect(getByText('En revision')).toBeTruthy()
  })

  it('renders verified badge', () => {
    const { getByText } = render(<PaymentStatusBadge status="verified" />)
    expect(getByText('Verificado')).toBeTruthy()
  })

  it('renders rejected badge', () => {
    const { getByText } = render(<PaymentStatusBadge status="rejected" />)
    expect(getByText('Rechazado')).toBeTruthy()
  })
})
```

**Step 2: Run all tests**

Run: `npx jest --verbose`

**Step 3: Commit**

```bash
git add __tests__/
git commit -m "test: add payment component tests"
```

---

### Task 10: Deploy Edge Function + Final Verification

**Step 1: Deploy edge function via Supabase MCP**

Use `mcp__supabase__deploy_edge_function` for `notify-payment-status`.

**Step 2: Run full test suite**

Run: `npx jest --verbose`
Expected: All tests pass.

**Step 3: Build web to verify no compilation errors**

Run: `npx expo export --platform web`

**Step 4: Final commit and push**

```bash
git push
```
