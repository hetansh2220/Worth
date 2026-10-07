import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { waitlist } from "@/db/schema";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";

    if (!email) {
      return NextResponse.json(
        {
          success: false,
          message: "Email is required",
        },
        { status: 400 },
      );
    }

    const inserted = await getDb()
      .insert(waitlist)
      .values({ email })
      .onConflictDoNothing()
      .returning({ id: waitlist.id });

    if (inserted.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "This email is already registered.",
        },
        { status: 409 },
      );
    }

    return NextResponse.json({
      success: true,
      message: "Joined waitlist",
    });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      {
        success: false,
        message: "Something went wrong",
      },
      { status: 500 },
    );
  }
}
