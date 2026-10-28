import type { Endpoint } from 'payload'

import { isAdmin } from '../access'
import { getPicking, parseStatuses } from '../lib/picking'

// GET /api/orders/picking?date=YYYY-MM-DD&status=pending,confirmed,preparing
export const pickingEndpoint: Endpoint = {
  path: '/picking',
  method: 'get',
  handler: async (req) => {
    if (!isAdmin(req)) return Response.json({ error: 'Yetkisiz' }, { status: 401 })
    const q = (req.query ?? {}) as Record<string, unknown>
    const result = await getPicking(req.payload, { date: q.date, statuses: parseStatuses(q.status) })
    return Response.json(result)
  },
}
