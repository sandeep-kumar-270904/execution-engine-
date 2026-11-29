import { taskHandlers } from "@/server/modules/crud-registry";

export async function GET(req: Request) {
  return taskHandlers.list(req);
}

export async function POST(req: Request) {
  return taskHandlers.create(req);
}
