import { opportunityHandlers } from "@/server/modules/crud-registry";

export async function GET(req: Request) { return opportunityHandlers.list(req); }
export async function POST(req: Request) { return opportunityHandlers.create(req); }
