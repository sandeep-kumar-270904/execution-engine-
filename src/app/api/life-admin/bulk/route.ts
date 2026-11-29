import { lifeAdminHandlers } from "@/server/modules/crud-registry";
export async function POST(req: Request) { return lifeAdminHandlers.bulk(req); }
