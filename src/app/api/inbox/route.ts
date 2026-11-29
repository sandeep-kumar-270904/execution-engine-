import { inboxHandlers } from "@/server/modules/crud-registry";

export async function GET(req: Request) {
  return inboxHandlers.list(req);
}

export async function POST(req: Request) {
  return inboxHandlers.create(req);
}
