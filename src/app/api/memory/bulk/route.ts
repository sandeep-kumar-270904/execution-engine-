import { memoryHandlers } from "@/server/modules/crud-registry";

export async function POST(req: Request) {
  return memoryHandlers.bulk(req);
}
