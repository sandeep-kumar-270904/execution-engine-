import { calendarHandlers } from "@/server/modules/crud-registry";

export async function POST(req: Request) {
  return calendarHandlers.bulk(req);
}
