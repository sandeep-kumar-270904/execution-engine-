import { calendarHandlers } from "@/server/modules/crud-registry";

export async function GET(req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return calendarHandlers.getById(req, id);
}

export async function PATCH(req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return calendarHandlers.update(req, id);
}

export async function DELETE(req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  return calendarHandlers.remove(req, id);
}
