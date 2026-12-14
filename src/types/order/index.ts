import type { Currency } from '@/lib/utils';
import type { ProductAvailability } from '../product';

export type OrderStatus =
    | 'PENDING_PAYMENT'
    | 'PAID'
    | 'CONFIRMED'
    | 'SHIPPED'
    | 'DELIVERED'
    | 'REJECTED'
    | 'EXPIRED'
    | 'CANCELLED';

export type ShippingType = 'DOMESTIC' | 'INTERNATIONAL';

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
    PENDING_PAYMENT: 'Awaiting Payment',
    PAID: 'Paid',
    CONFIRMED: 'Confirmed',
    SHIPPED: 'Shipped',
    DELIVERED: 'Delivered',
    REJECTED: 'Rejected',
    EXPIRED: 'Expired',
    CANCELLED: 'Cancelled',
};

export interface Area {
    id: string;
    name: string;
    postal_code: number;
}

export interface CourierRate {
    courier_code: string;
    courier_service_code: string;
    courier_name: string;
    courier_service_name: string;
    description: string;
    duration: string;
    /** Minor units of `currency`: IDR for Indonesia, USD cents abroad */
    price: number;
    currency: Currency;
    /** Abroad only: whole order in rupiah, the amount the payment gateway will charge */
    charge_idr?: number;
}

export interface CartItemRequest {
    product_id: string;
    size_id?: string;
    quantity: number;
}

export interface RatesRequest {
    country_code: string;
    area_id?: string;
    /** With district: the server checks an Indonesian postal code against the region */
    city?: string;
    district?: string;
    postal_code: string;
    items: CartItemRequest[];
}

export interface CheckoutRequest {
    customer_name: string;
    customer_email: string;
    customer_phone: string;
    country_code: string;
    /** IDR for Indonesia, USD everywhere else; the server rejects any other pair */
    currency: Currency;
    address: string;
    city: string;
    /** Province (ID) or state/province */
    state: string;
    /** Kecamatan (ID) or district/area */
    district: string;
    /** Kelurahan (ID) or sub-district */
    sub_district: string;
    postal_code: string;
    note?: string;
    courier_code: string;
    courier_service: string;
    items: CartItemRequest[];
}

export interface CancelOrderRequest {
    order_no: string;
    email: string;
}

export interface CancelOrderResponse {
    order_no: string;
    /** Still-available items at today's prices, ready for the cart */
    cart_items: {
        product_id: string;
        size_id?: string;
        size_label?: string;
        slug: string;
        name: string;
        image_url?: string;
        price: number;
        price_usd_cents: number;
        discount_pct: number;
        availability: ProductAvailability;
        stock?: number;
        quantity: number;
    }[];
}

export type Mode = 'manual' | 'production';

export interface CheckoutResponse {
    order_no: string;
    /** Hosted payment page (Mayar or Midtrans); null for manual transfers */
    payment_url: string | null;
    payment_mode: Mode;
}

export interface TransferAccount {
    provider: string;
    number: string;
    holder: string;
    currency: Currency;
}

export interface StoreContact {
    /** Digits with country code, ready for wa.me */
    whatsapp: string | null;
    email: string | null;
}

export interface StoreConfigResponse {
    payment_mode: Mode;
    shipping_mode: Mode;
    manual_payment: { accounts: TransferAccount[]; window_hours: number };
    contact: StoreContact;
}

/** Saved in admin settings; empty fields fall back to the backend env */
export interface StoreSettings {
    whatsapp: string | null;
    contact_email: string | null;
    notify_email: string | null;
    transfer_accounts: TransferAccount[];
}

export type ManualPaymentStatus = 'awaiting_transfer' | 'proof_submitted' | 'proof_declined' | 'approved';

export interface ManualPayment {
    status: ManualPaymentStatus | null;
    /** Accounts and amounts offered at checkout; empty once the order is no longer awaiting payment */
    accounts: (TransferAccount & { amount: number })[];
    due_at: string | null;
    proof_url: string | null;
    proof_note: string | null;
    proof_submitted_at: string | null;
    review_note: string | null;
}

export interface OrderMessage {
    id: string;
    sender: 'BUYER' | 'ADMIN';
    body: string;
    attachment_url: string | null;
    read_at: string | null;
    created_at: string;
}

export interface TrackingHistory {
    note: string;
    status: string;
    updated_at: string;
}

export interface StoreInfo {
    name: string;
    tagline: string;
    address: string;
    phone: string;
    email: string;
    website: string;
}

export interface TrackOrderResponse {
    order_no: string;
    customer_email: string;
    customer_phone: string;
    paid_at: string | null;
    payment_method: string | null;
    exchange_rate: string;
    store: StoreInfo;
    status: OrderStatus;
    status_label: string;
    shipping_type: ShippingType;
    customer_name: string;
    address: string;
    city: string;
    state: string | null;
    district: string | null;
    sub_district: string | null;
    area_name: string | null;
    postal_code: string;
    country_code: string;
    country_name: string;
    courier_name: string;
    waybill: string | null;
    tracking_url: string | null;
    subtotal: number;
    shipping_cost: number;
    total: number;
    /** subtotal/shipping/total/item prices are in this currency */
    currency: Currency;
    discount_total: number;
    /** IDR amount actually charged by the payment gateway */
    charge_total: number;
    reject_reason: string | null;
    created_at: string;
    items: {
        name: string;
        size_label: string | null;
        image_url: string | null;
        /** Discounted unit price */
        price: number;
        original_price: number;
        discount_pct: number;
        quantity: number;
        availability: ProductAvailability;
    }[];
    logs: { status: OrderStatus; note: string | null; created_at: string }[];
    payment: { payment_url: string } | null;
    payment_mode: Mode;
    manual_payment: ManualPayment | null;
    contact: StoreContact;
    tracking: {
        status: string;
        waybill_id: string;
        courier: { company: string; driver_name?: string; driver_phone?: string };
        history: TrackingHistory[];
    } | null;
}

export interface OrderItem {
    id: string;
    productId: string | null;
    sizeLabel: string | null;
    name: string;
    imageUrl: string | null;
    /** Discounted unit price */
    price: number;
    originalPrice: number;
    discountPct: number;
    quantity: number;
    weightGram: number;
    availability: ProductAvailability;
}

export interface Order {
    id: string;
    orderNo: string;
    status: OrderStatus;
    shippingType: ShippingType;
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    countryCode: string;
    address: string;
    city: string;
    state: string | null;
    district: string | null;
    subDistrict: string | null;
    areaName: string | null;
    postalCode: string;
    note: string | null;
    courierName: string;
    subtotal: number;
    shippingCost: number;
    total: number;
    discountTotal: number;
    currency: Currency;
    exchangeRate: string;
    chargeTotal: number;
    chargeShipping: number;
    rejectReason: string | null;
    waybill: string | null;
    trackingUrl: string | null;
    /** AWB / customs paperwork for manual international shipments */
    shippingDocumentUrl: string | null;
    paidAt: string | null;
    createdAt: string;
    items: OrderItem[];
    payment: {
        gateway?: string;
        paymentType: string | null;
        transactionStatus?: string | null;
        transactionId?: string | null;
        paidAt?: string | null;
        proofUrl?: string | null;
        proofNote?: string | null;
        proofSubmittedAt?: string | null;
        reviewNote?: string | null;
        instructions?: { accounts: (TransferAccount & { amount: number })[] } | null;
    } | null;
    paymentDueAt?: string | null;
    /** List only: buyer messages the admins have not read */
    _count?: { messages: number };
    logs?: { id: string; status: OrderStatus; note: string | null; actor: string | null; createdAt: string }[];
}

export interface ShippingZone {
    id: string;
    name: string;
    countries: string[];
    /** USD cents */
    baseRateCents: number;
    perKgRateCents: number;
    etaText: string;
    isActive: boolean;
}

export interface UpsertShippingZoneRequest {
    name: string;
    countries: string[];
    base_rate_cents: number;
    per_kg_rate_cents: number;
    eta_text: string;
    is_active?: boolean;
}

export interface ManualShipRequest {
    courier_name?: string;
    tracking_number?: string;
    tracking_url?: string;
    shipping_document_url?: string;
}

/** Sender address used by Biteship; international orders ship manually. */
export interface ShippingOrigin {
    contactName: string;
    phone: string;
    address: string;
    postalCode: string;
}

export interface UpdateShippingOriginRequest {
    contact_name: string;
    phone: string;
    address: string;
    postal_code: string;
}
