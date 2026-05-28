import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

export const dynamic = "force-dynamic";

// Returns { unverified: true } only when the email+password are correct but emailVerified is null.
// Any other case (wrong credentials, user not found) returns { unverified: false } to avoid leaking info.
export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json();
    if (!email || !password) return NextResponse.json({ unverified: false });

    const user = await prisma.user.findUnique({
      where: { email: String(email) },
      select: { password: true, emailVerified: true },
    });

    if (!user || !user.password) return NextResponse.json({ unverified: false });

    const ok = await bcrypt.compare(String(password), user.password);
    if (!ok) return NextResponse.json({ unverified: false });

    return NextResponse.json({ unverified: !user.emailVerified });
  } catch {
    return NextResponse.json({ unverified: false });
  }
}
