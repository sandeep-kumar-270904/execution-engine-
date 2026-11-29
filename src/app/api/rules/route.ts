import { ruleHandlers } from "@/server/modules/crud-registry";

export async function GET(req: Request) { return ruleHandlers.list(req); }
export async function POST(req: Request) { return ruleHandlers.create(req); }
