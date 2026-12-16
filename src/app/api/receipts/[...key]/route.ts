import { readUserId } from "@/lib/session";
import { getReceiptImage } from "@/lib/storage";
import { NextResponse } from "next/server";

export async function GET(
  _req: Request,
  context: { params: Promise<{ key: string[] }> },
) {
  const userId = await readUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { key } = await context.params;
  if (!key || key.length !== 2 || key[0] !== userId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const filename = key[1];
  if (!/^[a-zA-Z0-9._-]+$/.test(filename)) {
    return NextResponse.json({ error: "Invalid key" }, { status: 400 });
  }

  try {
    const file = await getReceiptImage(userId, filename);
    if (!file) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return new NextResponse(Buffer.from(file.bytes), {
      status: 200,
      headers: {
        "Content-Type": file.contentType,
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
}
