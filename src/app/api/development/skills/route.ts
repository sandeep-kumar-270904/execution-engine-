import { skillHandlers } from "@/server/modules/crud-registry";

export async function GET(req: Request) { return skillHandlers.list(req); }
export async function POST(req: Request) { return skillHandlers.create(req); }
