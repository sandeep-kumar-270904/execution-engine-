import { memoryHandlers } from "@/server/modules/crud-registry";

export async function GET(req: Request) {
  return memoryHandlers.list(req);
}

export async function POST(req: Request) {
  return memoryHandlers.create(req);
}
