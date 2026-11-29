import { opportunityHandlers } from "@/server/modules/crud-registry";
export async function POST(req: Request) { return opportunityHandlers.bulk(req); }
