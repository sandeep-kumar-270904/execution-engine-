import { projectHandlers } from "@/server/modules/crud-registry";

export async function GET(req: Request) {
  return projectHandlers.list(req);
}

export async function POST(req: Request) {
  return projectHandlers.create(req);
}
