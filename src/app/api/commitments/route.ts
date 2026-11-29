import { commitmentHandlers } from "@/server/modules/crud-registry";

export async function GET(req: Request) { return commitmentHandlers.list(req); }
export async function POST(req: Request) { return commitmentHandlers.create(req); }
