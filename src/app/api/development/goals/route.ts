import { goalHandlers } from "@/server/modules/crud-registry";

export async function GET(req: Request) { return goalHandlers.list(req); }
export async function POST(req: Request) { return goalHandlers.create(req); }
