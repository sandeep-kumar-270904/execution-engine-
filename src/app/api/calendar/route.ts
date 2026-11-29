import { calendarHandlers } from "@/server/modules/crud-registry";

export async function GET(req: Request) {
  return calendarHandlers.list(req);
}

export async function POST(req: Request) {
  return calendarHandlers.create(req);
}
