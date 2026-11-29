import { taskHandlers } from "@/server/modules/crud-registry";

export async function POST(req: Request) {
  return taskHandlers.bulk(req);
}
