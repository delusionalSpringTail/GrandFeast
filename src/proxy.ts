import { NextRequest, NextResponse } from "next/server";

function redirectToLogin(request: NextRequest, blocked = false) {
  const loginUrl = new URL("/login", request.url);
  const returnPath = `${request.nextUrl.pathname}${request.nextUrl.search}`;
  loginUrl.searchParams.set("callbackUrl", returnPath);
  if (blocked) loginUrl.searchParams.set("blocked", "1");
  return NextResponse.redirect(loginUrl);
}

export async function proxy(request: NextRequest) {
  const cookieHeader = request.headers.get("cookie") || "";

  if (!cookieHeader) {
    return redirectToLogin(request);
  }

  try {
    const res = await fetch(new URL("/api/auth/get-session", request.url), {
      headers: { cookie: cookieHeader },
      cache: "no-store",
    });

    if (!res.ok) {
      console.error("proxy session check failed with status:", res.status);
      return redirectToLogin(request);
    }

    const session = await res.json();

    if (!session?.user) {
      return redirectToLogin(request);
    }
    // Blocked while signed in: treat as unauthorized. get-session reads
    // the database (cookie cache is off), so this is current, and no DB
    // code is imported into this file.
    if (session.user.isBlocked === true) {
      return redirectToLogin(request, true);
    }

    return NextResponse.next();
  } catch (err) {
    console.error("proxy session check error:", err);
    return redirectToLogin(request);
  }
}

export const config = {
  matcher: ["/dashboard/:path*", "/dashboard"],
};
