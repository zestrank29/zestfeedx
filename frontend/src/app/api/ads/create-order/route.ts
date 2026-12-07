import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function POST() {
  return NextResponse.json(
    {
      error: "Online checkout is currently disabled. Please contact news@zestfeedx.com for sponsorship or advertising inquiries.",
      contact: "news@zestfeedx.com",
    },
    { status: 503 }
  );
}
