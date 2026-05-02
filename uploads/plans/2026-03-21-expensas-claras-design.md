# Expensas Claras — Documento de Diseno

**Fecha:** 2026-03-21
**Estado:** Aprobado

## Vision General

Aplicacion movil (y web) para el control transparente de gastos de expensas en consorcios. Los administradores cargan gastos con comprobante obligatorio, los propietarios auditan y verifican. Todo gasto sin factura no se computa.

## Decisiones Clave

| Aspecto | Decision |
|---|---|
| Roles | Admin (multiples por consorcio) + Propietario |
| Cuenta | 1 cuenta = 1 consorcio |
| Unidades | Tabla separada, propietario puede tener varias |
| Liquidacion | Por coeficiente con override, inmutable, ajustes en periodo siguiente |
| Comprobante | Obligatorio, foto/PDF, OCR preparado para futuro |
| Schema | Columnas fijas + JSONB flexible, validacion en app |
| Stack | Expo (Router + EAS) + Supabase (Auth, DB, Storage, Edge Functions) |
| UI | Tamagui, todo en espanol, dashboards con graficos |
| Notificaciones | Push (Expo) + Email, reenvio automatico a inquilinos |
| Web | react-native-web via Expo |

## Stack Tecnologico

- **Frontend:** Expo (SDK 52+), Expo Router, react-native-web
- **Backend:** Supabase (Auth, Postgres, Storage, Edge Functions, Realtime)
- **UI Library:** Tamagui
- **Charts:** victory-native
- **State/Cache:** TanStack Query (React Query)
- **Notificaciones push:** Expo Push Notifications
- **Deploy:** EAS (Expo Application Services)

## Modelo de Datos

### `accounts`
Representa un consorcio/edificio.
- `id` (uuid, PK)
- `name` (text) — nombre del edificio/consorcio
- `created_at` (timestamptz)

### `account_members`
Usuarios asociados a una cuenta con un rol.
- `id` (uuid, PK)
- `account_id` (uuid, FK → accounts)
- `user_id` (uuid, FK → auth.users)
- `role` (enum: `admin` | `owner`)
- `created_at` (timestamptz)

### `units`
Unidades funcionales (departamentos, locales, etc.)
- `id` (uuid, PK)
- `account_id` (uuid, FK → accounts)
- `name` (text) — ej: "3ro B", "Local 2"
- `coefficient` (decimal) — porcentaje de participacion
- `created_at` (timestamptz)

### `unit_owners`
Relacion entre unidades y propietarios (many-to-many).
- `id` (uuid, PK)
- `unit_id` (uuid, FK → units)
- `member_id` (uuid, FK → account_members)
- `forward_emails` (text[]) — emails para reenvio automatico
- `created_at` (timestamptz)

### `suppliers`
Proveedores (para autocomplete).
- `id` (uuid, PK)
- `account_id` (uuid, FK → accounts)
- `name` (text)
- `cuit` (text)
- `created_at` (timestamptz)

### `expenses`
Gastos cargados por el administrador.
- `id` (uuid, PK)
- `account_id` (uuid, FK → accounts)
- `supplier_id` (uuid, FK → suppliers)
- `created_by` (uuid, FK → auth.users) — trazabilidad de quien cargo
- `period` (text, YYYY-MM)
- `amount_with_tax` (decimal)
- `amount_without_tax` (decimal)
- `cost_center` (text, nullable)
- `invoice_number` (text, nullable)
- `invoice_date` (date, nullable)
- `description` (text, nullable)
- `payment_method` (text, nullable)
- `receipt_url` (text) — path en Supabase Storage
- `receipt_type` (text) — 'image' | 'pdf'
- `extra_fields` (jsonb, nullable) — campos flexibles
- `settlement_id` (uuid, FK → settlements, nullable) — null si no liquidado
- `ocr_status` (text, nullable) — 'pending' | 'processed' | 'failed' | null (futuro)
- `ocr_data` (jsonb, nullable) — resultado de extraccion OCR (futuro)
- `created_at` (timestamptz)

### `settlements`
Liquidaciones mensuales. Inmutables una vez cerradas.
- `id` (uuid, PK)
- `account_id` (uuid, FK → accounts)
- `period` (text, YYYY-MM)
- `total_amount` (decimal)
- `status` (enum: `draft` | `closed`)
- `created_by` (uuid, FK → auth.users)
- `created_at` (timestamptz)
- `closed_at` (timestamptz, nullable)

### `settlement_lines`
Desglose por unidad en una liquidacion.
- `id` (uuid, PK)
- `settlement_id` (uuid, FK → settlements)
- `unit_id` (uuid, FK → units)
- `coefficient_used` (decimal) — snapshot del coeficiente al momento de liquidar
- `coefficient_override` (decimal, nullable) — override manual del admin
- `amount` (decimal)

### `adjustments`
Notas de credito/debito para corregir periodos cerrados.
- `id` (uuid, PK)
- `account_id` (uuid, FK → accounts)
- `settlement_id` (uuid, FK → settlements) — periodo original
- `applied_in_period` (text, YYYY-MM) — periodo donde se aplica
- `unit_id` (uuid, FK → units, nullable) — si aplica a una unidad especifica
- `amount` (decimal) — positivo o negativo
- `description` (text)
- `created_by` (uuid, FK → auth.users)
- `created_at` (timestamptz)

## Estructura de Navegacion (Expo Router)

```
app/
├── (auth)/              # Screens sin autenticar
│   ├── login.tsx
│   └── register.tsx
├── (admin)/             # Tabs del administrador
│   ├── expenses/        # CRUD de gastos
│   │   ├── index.tsx    # Lista de gastos del periodo
│   │   └── new.tsx      # Formulario de carga
│   ├── suppliers/       # ABM proveedores
│   ├── settlements/     # Liquidaciones
│   │   ├── index.tsx    # Lista de periodos
│   │   └── [id].tsx     # Detalle/generar liquidacion
│   └── members/         # Gestion de propietarios y admins
├── (owner)/             # Tabs del propietario
│   ├── dashboard.tsx    # Graficos y resumen
│   ├── expenses.tsx     # Lista de gastos (solo lectura)
│   ├── settlements/     # Liquidaciones historicas
│   │   ├── index.tsx
│   │   └── [id].tsx     # Detalle con desglose
│   └── receipts/        # Ver comprobantes
└── _layout.tsx          # Root layout con auth guard
```

## Seguridad (RLS)

- Cada query filtrada por `account_id` del usuario autenticado
- Admins: SELECT, INSERT, UPDATE en su cuenta
- Owners: solo SELECT en su cuenta
- Expenses de periodos liquidados (con `settlement_id` != null y settlement status=closed): no UPDATE/DELETE

## Logica de Liquidacion

1. Admin dispara liquidacion para un periodo (YYYY-MM)
2. Se suman todos los gastos del periodo para esa cuenta
3. Para cada unidad: `monto_unidad = total * (coefficient / sum_coefficients)`
4. Se chequean overrides manuales
5. Se crea `settlement` (status=draft) + `settlement_lines` con snapshot del coeficiente
6. Admin revisa el draft → confirma → status=closed
7. Al cerrar: se disparan emails + push notifications
8. Los gastos del periodo quedan marcados con `settlement_id` → inmutables

## Ajustes Post-Liquidacion

- Error en periodo cerrado → admin crea `adjustment` que se aplica en periodo siguiente
- El propietario ve el ajuste con descripcion y referencia al periodo original
- En la liquidacion siguiente, los ajustes se suman/restan al total de cada unidad afectada

## Formulario de Carga de Gastos

- Autocomplete de proveedor: busca en `suppliers` mientras tipea
- Proveedor nuevo: se crea on-the-fly (nombre + CUIT)
- Campos obligatorios (validados en app): proveedor, CUIT, monto con IVA, monto sin IVA, comprobante
- Campos opcionales: centro de costo, numero de factura, fecha de factura, descripcion, metodo de pago
- Upload: camara/galeria (foto) o file picker (PDF)

## Notificaciones y Reenvio

- **Push:** Expo Push Notifications — liquidacion disponible, invitacion, ajuste aplicado
- **Email:** al cerrar liquidacion, se envia resumen a propietarios
- **Reenvio automatico:** propietario configura `forward_emails` en `unit_owners`, al liquidar se reenvia el resumen a esos emails
- **Email contiene:** total de la unidad, desglose de gastos, link con token temporal para ver comprobantes

## Dashboard del Propietario

- Resumen del mes: total a pagar, cantidad de gastos, periodo
- Grafico de barras: evolucion ultimos 12 meses
- Grafico de torta: distribucion por centro de costo
- Top proveedores: frecuencia y monto
- Acceso rapido: ultima liquidacion, comprobantes del mes

## UI/UX

- Tamagui como libreria UI (cross-platform, sistema de temas)
- Todo en espanol
- Diseno limpio y moderno: azules, blancos, acentos verdes
- Cards con sombras suaves
- Preview de comprobantes inline con full screen al tap
- Animaciones sutiles

## Preparacion para OCR/LLM (Futuro)

- Comprobantes almacenados en formato original (sin compresion)
- Campos `ocr_status` y `ocr_data` en expenses (nullable, inactivos por ahora)
- Flujo futuro: upload → Edge Function con vision API → pre-completa formulario → admin confirma
- Posible verificacion de CAE de factura
