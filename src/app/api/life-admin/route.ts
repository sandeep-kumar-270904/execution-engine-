import { lifeAdminHandlers } from "@/server/modules/crud-registry";

export async function GET(req: Request) { return lifeAdminHandlers.list(req); }
export async function POST(req: Request) { return lifeAdminHandlers.create(req); }
