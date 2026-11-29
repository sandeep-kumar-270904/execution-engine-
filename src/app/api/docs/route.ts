import { NextResponse } from "next/server";
import { ANCHOR_OPENAPI_SPEC } from "@/server/docs/openapi";

export async function GET() {
  return NextResponse.json(ANCHOR_OPENAPI_SPEC);
}
