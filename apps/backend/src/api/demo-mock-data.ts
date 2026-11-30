import type { HttpTypes } from "@medusajs/framework/types"

const MOCK_CREATED_AT = "2024-10-10T08:38:15.000Z"

export const DEMO_MOCK_USERS: HttpTypes.AdminUser[] = [
  {
    id: "user_demo_01_alex",
    email: "alex.morgan@example.com",
    first_name: "Alex",
    last_name: "Morgan",
  },
  {
    id: "user_demo_02_priya",
    email: "priya.shah@example.com",
    first_name: "Priya",
    last_name: "Shah",
  },
  {
    id: "user_demo_03_jonas",
    email: "jonas.berg@example.com",
    first_name: "Jonas",
    last_name: "Berg",
  },
].map((user) => ({
  ...user,
  avatar_url: null,
  metadata: null,
  created_at: MOCK_CREATED_AT,
  updated_at: MOCK_CREATED_AT,
  deleted_at: null,
}))

export const mockUserFor = (id: string): HttpTypes.AdminUser =>
  DEMO_MOCK_USERS.find((user) => user.id === id) ?? {
    id,
    email: "admin@example.com",
    first_name: "Store",
    last_name: "Admin",
    avatar_url: null,
    metadata: null,
    created_at: MOCK_CREATED_AT,
    updated_at: MOCK_CREATED_AT,
    deleted_at: null,
  }

export const DEMO_MOCK_INVITES: HttpTypes.AdminInvite[] = [
  {
    id: "invite_demo_01",
    email: "sam.lee@example.com",
    accepted: false,
    token: "demo-invite-token",
    expires_at: "2099-01-01T00:00:00.000Z",
    created_at: MOCK_CREATED_AT,
    updated_at: MOCK_CREATED_AT,
  },
]

type AuditLogTemplate = Pick<
  HttpTypes.AdminAuditLog,
  | "actor_type"
  | "actor_id"
  | "action"
  | "resource_type"
  | "resource_id"
  | "outcome"
  | "request_data"
  | "response_data"
> & { method: string; route: string; path: string; status_code: number }

const [alex, priya, jonas] = DEMO_MOCK_USERS.map((user) => user.id)
const PRODUCT_ID = "prod_01J9X38AP62FKNT2EY87N3DZK3"
const ORDER_ID = "order_01JA87C7V6PR5Z4B27HACH9TE5"
const CUSTOMER_ID = "cus_01J9V2FF63HV3AS0H3RX5A8K59"
const PROMOTION_ID = "promo_01J9X6SXGP3Q61TH5SC5J7WB4P"
const PRICE_LIST_ID = "plist_01J9X7HC4E0JQ7MT2N4R5VH1VY"
const INVENTORY_ITEM_ID = "iitem_01J9X38AZC84N41Z70HNW0EM73"

const AUDIT_LOG_TEMPLATES: AuditLogTemplate[] = [
  {
    actor_type: "anonymous",
    actor_id: null,
    action: "auth.authenticate",
    resource_type: "auth",
    resource_id: "emailpass",
    outcome: "succeeded",
    method: "POST",
    route: "/auth/:actor_type/:auth_provider",
    path: "/auth/user/emailpass",
    status_code: 200,
    request_data: null,
    response_data: null,
  },
  {
    actor_type: "user",
    actor_id: alex,
    action: "product.update",
    resource_type: "product",
    resource_id: PRODUCT_ID,
    outcome: "succeeded",
    method: "POST",
    route: "/admin/products/:id",
    path: `/admin/products/${PRODUCT_ID}`,
    status_code: 200,
    request_data: { title: "ThinkPad", status: "published" },
    response_data: null,
  },
  {
    actor_type: "user",
    actor_id: priya,
    action: "order.fulfillments",
    resource_type: "order",
    resource_id: ORDER_ID,
    outcome: "succeeded",
    method: "POST",
    route: "/admin/orders/:id/fulfillments",
    path: `/admin/orders/${ORDER_ID}/fulfillments`,
    status_code: 200,
    request_data: null,
    response_data: null,
  },
  {
    actor_type: "user",
    actor_id: jonas,
    action: "promotion.update",
    resource_type: "promotion",
    resource_id: PROMOTION_ID,
    outcome: "succeeded",
    method: "POST",
    route: "/admin/promotions/:id",
    path: `/admin/promotions/${PROMOTION_ID}`,
    status_code: 200,
    request_data: { status: "active" },
    response_data: null,
  },
  {
    actor_type: "customer",
    actor_id: CUSTOMER_ID,
    action: "customer.update",
    resource_type: "customer",
    resource_id: CUSTOMER_ID,
    outcome: "succeeded",
    method: "POST",
    route: "/store/customers/me",
    path: "/store/customers/me",
    status_code: 200,
    request_data: null,
    response_data: null,
  },
  {
    actor_type: "user",
    actor_id: alex,
    action: "inventory_item.location_levels",
    resource_type: "inventory_item",
    resource_id: INVENTORY_ITEM_ID,
    outcome: "succeeded",
    method: "POST",
    route: "/admin/inventory-items/:id/location-levels",
    path: `/admin/inventory-items/${INVENTORY_ITEM_ID}/location-levels`,
    status_code: 200,
    request_data: null,
    response_data: null,
  },
  {
    actor_type: "user",
    actor_id: priya,
    action: "price_list.update",
    resource_type: "price_list",
    resource_id: PRICE_LIST_ID,
    outcome: "failed",
    method: "POST",
    route: "/admin/price-lists/:id",
    path: `/admin/price-lists/${PRICE_LIST_ID}`,
    status_code: 400,
    request_data: null,
    response_data: null,
  },
  {
    actor_type: "anonymous",
    actor_id: null,
    action: "auth.authenticate",
    resource_type: "auth",
    resource_id: "emailpass",
    outcome: "denied",
    method: "POST",
    route: "/auth/:actor_type/:auth_provider",
    path: "/auth/user/emailpass",
    status_code: 401,
    request_data: null,
    response_data: null,
  },
  {
    actor_type: "user",
    actor_id: jonas,
    action: "product.create",
    resource_type: "product",
    resource_id: null,
    outcome: "succeeded",
    method: "POST",
    route: "/admin/products",
    path: "/admin/products",
    status_code: 200,
    request_data: { title: "Wireless Charger" },
    response_data: null,
  },
  {
    actor_type: "user",
    actor_id: alex,
    action: "order.cancel",
    resource_type: "order",
    resource_id: ORDER_ID,
    outcome: "failed",
    method: "POST",
    route: "/admin/orders/:id/cancel",
    path: `/admin/orders/${ORDER_ID}/cancel`,
    status_code: 400,
    request_data: null,
    response_data: null,
  },
]

const MOCK_IP_ADDRESSES = ["203.0.113.24", "198.51.100.7", "192.0.2.150"]
const MOCK_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36"
const AUDIT_LOG_COUNT = 60
const HOUR = 60 * 60 * 1000

// Anchored to the current hour so the list and detail pages agree on timestamps.
export const buildDemoMockAuditLogs = (): HttpTypes.AdminAuditLog[] => {
  const anchor = Math.floor(Date.now() / HOUR) * HOUR

  return Array.from({ length: AUDIT_LOG_COUNT }, (_, index) => {
    const { method, route, path, status_code, ...template } =
      AUDIT_LOG_TEMPLATES[index % AUDIT_LOG_TEMPLATES.length]
    const startedAt = new Date(anchor - index * 47 * 60 * 1000)

    return {
      ...template,
      id: `audlog_demo_${String(index + 1).padStart(3, "0")}`,
      started_at: startedAt.toISOString(),
      ended_at: new Date(startedAt.getTime() + 120).toISOString(),
      impersonator_id: null,
      request: {
        method,
        route,
        path,
        status_code,
        request_id: `00000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
        ip_address: MOCK_IP_ADDRESSES[index % MOCK_IP_ADDRESSES.length],
        user_agent: MOCK_USER_AGENT,
      },
      metadata: null,
    }
  })
}
