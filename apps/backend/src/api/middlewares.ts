import type { HttpTypes, IUserModuleService } from "@medusajs/framework/types"
import {
  authenticate,
  defineMiddlewares,
  type AuthenticatedMedusaRequest,
  type MedusaNextFunction,
  type MedusaRequest,
  type MedusaResponse,
} from "@medusajs/framework/http"
import { MedusaError, Modules } from "@medusajs/framework/utils"
import {
  buildDemoMockAuditLogs,
  DEMO_MOCK_INVITES,
  DEMO_MOCK_USERS,
  mockUserFor,
} from "./demo-mock-data"

const DEMO_USER_EMAIL = "demo@medusajs.com"

const demoUserReadOnlyError = () =>
  new MedusaError(
    MedusaError.Types.NOT_ALLOWED,
    "The demo user is read-only and cannot create, update, or delete data."
  )

async function getDemoUser(req: MedusaRequest) {
  const authContext = (req as AuthenticatedMedusaRequest).auth_context
  const actorId = authContext?.actor_id

  if (!actorId || authContext?.actor_type !== "user") {
    return null
  }

  const userModule = req.scope.resolve<IUserModuleService>(Modules.USER)
  const user = await userModule.retrieveUser(actorId).catch(() => null)

  return user?.email?.toLowerCase() === DEMO_USER_EMAIL ? user : null
}

async function blockDemoUserWrites(
  req: MedusaRequest,
  _res: MedusaResponse,
  next: MedusaNextFunction
) {
  if (!(await getDemoUser(req))) {
    return next()
  }

  return next(demoUserReadOnlyError())
}

const toList = (value: unknown) =>
  value === undefined ? undefined : [value].flat().map(String)

const matchesFilter = (value: string | null, filter: unknown) => {
  const allowed = toList(filter)
  return !allowed || (value !== null && allowed.includes(value))
}

const containsText = (values: (string | null)[], q: unknown) =>
  typeof q !== "string" ||
  values.some((value) => value?.toLowerCase().includes(q.toLowerCase()))

function sendPage<T>(
  req: MedusaRequest,
  res: MedusaResponse,
  key: string,
  items: T[]
) {
  const offset = Number(req.query.offset ?? 0) || 0
  const limit = Number(req.query.limit ?? 20) || 20

  res.json({
    [key]: items.slice(offset, offset + limit),
    count: items.length,
    offset,
    limit,
  })
}

// The users the demo user sees: itself plus mock teammates, never the real ones.
async function getVisibleUsers(req: MedusaRequest) {
  const demoUser = await getDemoUser(req)
  if (!demoUser) {
    return null
  }

  return {
    demoUser,
    users: [demoUser as unknown as HttpTypes.AdminUser, ...DEMO_MOCK_USERS],
  }
}

const findUsers = (
  users: HttpTypes.AdminUser[],
  query: MedusaRequest["query"]
) => {
  const ids = toList(query.id)
  const found = ids
    ? ids.map((id) => users.find((user) => user.id === id) ?? mockUserFor(id))
    : users

  return found.filter(
    (user) =>
      matchesFilter(user.email, query.email) &&
      containsText([user.email, user.first_name, user.last_name], query.q)
  )
}

async function mockUserListForDemoUser(
  req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction
) {
  const visible = await getVisibleUsers(req)
  if (!visible) {
    return next()
  }

  sendPage(req, res, "users", findUsers(visible.users, req.query))
}

async function mockUserForDemoUser(
  req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction
) {
  const visible = await getVisibleUsers(req)
  const id = req.params.id
  if (!visible || id === "me" || id === visible.demoUser.id) {
    return next()
  }

  res.json({ user: mockUserFor(id) })
}

async function mockUsersInSearchForDemoUser(
  req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction
) {
  const visible = await getVisibleUsers(req)
  if (!visible) {
    return next()
  }

  const json = res.json.bind(res)
  res.json = (body: HttpTypes.AdminSearchResponse) => {
    for (const group of body?.results ?? []) {
      if (group?.entity === "user") {
        const users = findUsers(visible.users, { q: req.query.q }).map(
          ({ id, email, first_name, last_name }) => ({
            id,
            email,
            first_name,
            last_name,
          })
        )
        group.data = users
        group.count = users.length
      }
    }

    return json(body)
  }

  next()
}

async function mockInviteListForDemoUser(
  req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction
) {
  if (!(await getDemoUser(req))) {
    return next()
  }

  sendPage(req, res, "invites", DEMO_MOCK_INVITES)
}

async function mockInviteForDemoUser(
  req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction
) {
  if (!(await getDemoUser(req))) {
    return next()
  }

  const invite = DEMO_MOCK_INVITES.find(({ id }) => id === req.params.id)
  if (!invite) {
    return next(
      new MedusaError(MedusaError.Types.NOT_FOUND, "Invite not found")
    )
  }

  res.json({ invite })
}

const isWithinRange = (date: string, range: unknown) => {
  if (!range || typeof range !== "object") {
    return true
  }

  const time = new Date(date).getTime()
  const { $gt, $gte, $lt, $lte } = range as Record<string, string | undefined>

  return (
    (!$gt || time > new Date($gt).getTime()) &&
    (!$gte || time >= new Date($gte).getTime()) &&
    (!$lt || time < new Date($lt).getTime()) &&
    (!$lte || time <= new Date($lte).getTime())
  )
}

async function mockAuditLogListForDemoUser(
  req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction
) {
  if (!(await getDemoUser(req))) {
    return next()
  }

  const { query } = req
  const auditLogs = buildDemoMockAuditLogs().filter(
    (log) =>
      matchesFilter(log.id, query.id) &&
      matchesFilter(log.actor_type, query.actor_type) &&
      matchesFilter(log.actor_id, query.actor_id) &&
      matchesFilter(log.action, query.action) &&
      matchesFilter(log.resource_type, query.resource_type) &&
      matchesFilter(log.resource_id, query.resource_id) &&
      matchesFilter(log.outcome, query.outcome) &&
      isWithinRange(log.started_at, query.started_at) &&
      containsText(
        [log.action, log.actor_id, log.resource_type, log.resource_id],
        query.q
      )
  )

  if (query.order === "started_at") {
    auditLogs.reverse()
  }

  sendPage(req, res, "audit_logs", auditLogs)
}

async function mockAuditLogForDemoUser(
  req: MedusaRequest,
  res: MedusaResponse,
  next: MedusaNextFunction
) {
  if (!(await getDemoUser(req))) {
    return next()
  }

  const auditLog = buildDemoMockAuditLogs().find(
    ({ id }) => id === req.params.id
  )
  if (!auditLog) {
    return next(
      new MedusaError(MedusaError.Types.NOT_FOUND, "Audit log not found")
    )
  }

  res.json({ audit_log: auditLog })
}

// Password reset is unauthenticated, so the demo user is identified by the
// identifier in the request body rather than the auth context.
function blockDemoUserPasswordReset(
  req: MedusaRequest<{ identifier?: string }>,
  _res: MedusaResponse,
  next: MedusaNextFunction
) {
  const identifier = req.body?.identifier

  if (
    req.params.actor_type !== "user" ||
    typeof identifier !== "string" ||
    identifier.toLowerCase() !== DEMO_USER_EMAIL
  ) {
    return next()
  }

  return next(demoUserReadOnlyError())
}

// Routes under /auth have no global auth middleware, so populate the auth
// context ourselves (without rejecting anonymous requests) to make the demo
// user check independent of the order in which core middlewares run.
const blockDemoUserAuthWrites = [
  authenticate("*", ["session", "bearer"], {
    allowUnregistered: true,
    allowUnauthenticated: true,
    requireMfa: false,
  }),
  blockDemoUserWrites,
]

export default defineMiddlewares({
  routes: [
    {
      // Express matches routes case-insensitively, so this must too.
      matcher: /^\/admin(\/.*)?$/i,
      method: ["POST", "PUT", "PATCH", "DELETE"],
      middlewares: [blockDemoUserWrites],
    },
    // The demo user is shared publicly, so reads that would expose real
    // people (team members, invitees, IP addresses) return mock data instead.
    {
      matcher: "/admin/users",
      method: ["GET"],
      middlewares: [mockUserListForDemoUser],
    },
    {
      matcher: "/admin/users/:id",
      method: ["GET"],
      middlewares: [mockUserForDemoUser],
    },
    {
      matcher: "/admin/search",
      method: ["GET"],
      middlewares: [mockUsersInSearchForDemoUser],
    },
    {
      matcher: "/admin/invites",
      method: ["GET"],
      middlewares: [mockInviteListForDemoUser],
    },
    {
      matcher: "/admin/invites/:id",
      method: ["GET"],
      middlewares: [mockInviteForDemoUser],
    },
    {
      matcher: "/admin/audit-logs",
      method: ["GET"],
      middlewares: [mockAuditLogListForDemoUser],
    },
    {
      matcher: "/admin/audit-logs/:id",
      method: ["GET"],
      middlewares: [mockAuditLogForDemoUser],
    },
    // Enrolling, verifying, or disabling MFA factors and generating recovery
    // codes would lock other visitors out of the shared demo account.
    {
      matcher: "/auth/mfa/factors",
      method: ["POST"],
      middlewares: blockDemoUserAuthWrites,
    },
    {
      matcher: "/auth/mfa/factors/:id",
      method: ["DELETE"],
      middlewares: blockDemoUserAuthWrites,
    },
    {
      matcher: "/auth/mfa/factors/:id/verify",
      method: ["POST"],
      middlewares: blockDemoUserAuthWrites,
    },
    {
      matcher: "/auth/mfa/recovery-codes",
      method: ["POST"],
      middlewares: blockDemoUserAuthWrites,
    },
    {
      matcher: "/auth/verification/request",
      method: ["POST"],
      middlewares: blockDemoUserAuthWrites,
    },
    {
      matcher: "/auth/verification/confirm",
      method: ["POST"],
      middlewares: blockDemoUserAuthWrites,
    },
    {
      matcher: "/auth/:actor_type/:auth_provider/reset-password",
      method: ["POST"],
      middlewares: [blockDemoUserPasswordReset],
    },
  ],
})
