import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"

// Deliberate type error, to fail the build
const count: number = "not a number"

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  res.json({ count })
}
