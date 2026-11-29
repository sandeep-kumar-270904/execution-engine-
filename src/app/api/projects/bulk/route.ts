import { projectHandlers } from "@/server/modules/crud-registry";

export async function POST(req: Request) {
  return projectHandlers.bulk(req);
}
