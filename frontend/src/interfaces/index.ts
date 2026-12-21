// Auth
export interface User {
  id: string
  email: string
  fullName: string
  role: 'ADMIN' | 'CAJERO'
  active: boolean
  createdAt: string
  updatedAt: string
}

export interface LoginResponse {
  token: string
  expiresAt: string
  userId: string
  role: 'ADMIN' | 'CAJERO'
}

// Paginación genérica — formato Spring Boot (plano)
export interface Page<T> {
  content: T[]
  totalElements: number
  totalPages: number
  number: number
  size: number
  first: boolean
  last: boolean
  empty: boolean
  numberOfElements: number
}

// Productos
export interface ProductImage {
  id: string
  imageUrl: string
  displayOrder: number
  primary: boolean
}

export interface AppliedDiscount {
  name: string
  type: 'PERCENTAGE' | 'FIXED'
  value: number
}

export interface ProductSummary {
  id: string
  name: string
  basePrice: number
  /** basePrice con el descuento vigente aplicado (igual a basePrice si no hay descuento) */
  finalPrice: number
  discount: AppliedDiscount | null
  subcategoryId: number
  subcategoryName: string
  brandId: number | null
  brandName: string | null
  active: boolean
  createdAt: string
  primaryImageUrl: string | null
  images: ProductImage[]
}

export interface ProductVariant {
  id: string
  size: string
  color: string
  sku: string
  barcode: string | null
  priceOverride: number | null
  effectivePrice: number
  /** effectivePrice con el descuento vigente aplicado (solo en el catálogo público) */
  finalPrice?: number
  active: boolean
}

/** Disponibilidad pública de una variante (sin cantidades exactas) */
export interface VariantAvailability {
  variantId: string
  available: boolean
  lowStock: boolean
}

export interface ProductDetail extends ProductSummary {
  description: string | null
  subcategoryId: number
  subcategoryName: string
  categoryId: number
  categoryName: string
  variants: ProductVariant[]
  images: ProductImage[]
  updatedAt: string
}

// Catálogo
export interface Category {
  id: number
  name: string
  description: string | null
  active: boolean
  createdAt: string
}

export interface Subcategory {
  id: number
  categoryId: number
  categoryName: string
  name: string
  description: string | null
  active: boolean
  createdAt: string
}

/** Opciones de filtros del catálogo público */
export interface CatalogFilters {
  sizes: string[]
  colors: string[]
  minPrice: number | null
  maxPrice: number | null
  subcategories: { id: number; name: string; categoryId: number }[]
}

export interface Brand {
  id: number
  name: string
  createdAt: string
}

// Variantes (admin)
export interface VariantDetail {
  variantId: string
  productId: string
  productName: string
  size: string
  color: string
  sku: string
  barcode: string | null
  effectivePrice: number
  active: boolean
}

export interface VariantSearchResult {
  id: string
  sku: string
  size: string
  color: string
  effectivePrice: number
  active: boolean
  productId: string
  productName: string
  basePrice: number
}

// Inventario
export interface StockResponse {
  id: string
  variantId: string
  quantity: number
  updatedAt: string
}

// Ventas
export type PaymentMethod = 'CASH' | 'CARD' | 'TRANSFER' | 'MIXED'
export type SaleStatus = 'DRAFT' | 'COMPLETED' | 'CANCELLED' | 'RETURNED'

export interface SaleItem {
  id: string
  variantId: string
  productName: string
  sku: string
  size: string
  color: string
  unitPrice: number
  originalPrice: number
  discountName: string | null
  quantity: number
  subtotal: number
}

export interface Sale {
  id: string
  cashierId: string
  paymentMethod: PaymentMethod
  status: SaleStatus
  totalAmount: number
  notes: string | null
  customerId: string | null
  creditAmount: number | null
  refundAmount: number | null
  items: SaleItem[]
  completedAt: string | null
  createdAt: string
}

// Descuentos
export type DiscountType = 'PERCENTAGE' | 'FIXED_AMOUNT'

export interface Discount {
  id: number
  name: string
  discountType: DiscountType
  value: number
  productId: string | null
  subcategoryId: number | null
  categoryId: number | null
  startsAt: string | null
  endsAt: string | null
  active: boolean
}

// Reportes / Dashboard
export interface DashboardStats {
  totalCompletedSales: number
  totalRevenue: number
  todaySalesCount: number
  todayRevenue: number
  topProducts: {
    productName: string
    sku: string
    unitsSold: number
    revenue: number
  }[]
}

// Clientes / Crédito ("fiado")
export interface Customer {
  id: string
  fullName: string
  documentId: string | null
  phone: string | null
  email: string | null
  active: boolean
  creditLimit: number | null
  currentBalance: number
  createdAt: string
  updatedAt: string
}

export interface CustomerPayload {
  fullName: string
  documentId?: string
  phone?: string
  email?: string
  creditLimit?: number
}

export interface CustomerBalance {
  customerId: string
  currentBalance: number
  creditLimit: number | null
  availableCredit: number | null
}

export type CreditMovementType = 'CHARGE' | 'PAYMENT' | 'ADJUSTMENT' | 'REVERSAL'

export interface CreditMovement {
  id: string
  customerId: string
  movementType: CreditMovementType
  amount: number
  saleId: string | null
  referenceNote: string | null
  createdBy: string
  createdAt: string
}
