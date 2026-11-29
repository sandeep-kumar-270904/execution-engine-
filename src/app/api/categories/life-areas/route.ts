import { lifeAreaHandlers } from "@/server/modules/crud-registry";

export async function GET(req: Request) {
  return lifeAreaHandlers.list(req);
}

export async function POST(req: Request) {
  return lifeAreaHandlers.create(req);
}
