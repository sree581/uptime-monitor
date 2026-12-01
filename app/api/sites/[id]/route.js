import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function DELETE(request, { params }) {
  const { id } = await params;
  const sql = await getDb();
  await sql`DELETE FROM sites WHERE id = ${Number(id)}`;
  return NextResponse.json({ ok: true });
}