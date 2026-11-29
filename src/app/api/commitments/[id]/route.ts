import { commitmentHandlers } from "@/server/modules/crud-registry";

export async function GET(req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return commitmentHandlers.getById(req, id);
}
export async function PATCH(req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return commitmentHandlers.update(req, id);
}
export async function DELETE(req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return commitmentHandlers.remove(req, id);
}
