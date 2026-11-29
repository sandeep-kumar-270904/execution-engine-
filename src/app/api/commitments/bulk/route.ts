import { commitmentHandlers } from "@/server/modules/crud-registry";
export async function POST(req: Request) { return commitmentHandlers.bulk(req); }
