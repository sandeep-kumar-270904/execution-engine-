import { routineHandlers } from "@/server/modules/crud-registry";

export async function GET(req: Request) { return routineHandlers.list(req); }
export async function POST(req: Request) { return routineHandlers.create(req); }
