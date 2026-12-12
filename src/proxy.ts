// src/middleware.ts
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import * as jose from "jose";

const SECRET_KEY =
  process.env.JWT_SECRET ||
  "5b139e5c95598b17e8a6064a7f972f4f2b5970801f4cd4118a35cd7d782fa370";

export async function proxy(request: NextRequest) {
  const token = request.cookies.get("authToken")?.value;
  const pathname = request.nextUrl.pathname;

  // مسیرهایی که نیازی به احراز هویت ندارند
  if (
    pathname.startsWith("/api") ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/static") ||
    pathname.includes("favicon.ico") ||
    pathname === "/"
  ) {
    return NextResponse.next();
  }

  let user = null;

  if (token) {
    try {
      const secret = new TextEncoder().encode(SECRET_KEY);
      const { payload } = await jose.jwtVerify(token, secret);

      user = {
        id: payload.userId as number,
        phone: payload.phone as string,
        role: payload.role as "admin" | "customer",
      };
    } catch (err) {
      console.error("Invalid or expired token → deleting cookie");
      const response = NextResponse.redirect(
        new URL("/myaccount", request.url),
      );
      response.cookies.delete("authToken");
      return response;
    }
  }

  // 1. صفحه myaccount (ورود/ثبت‌نام)
  if (pathname === "/myaccount" || pathname === "/myaccount/") {
    // فقط کاربر عادی لاگین‌کرده ریدایرکت بشه — ادمین آزاد باشه
    if (user && user.role !== "admin") {
      return NextResponse.redirect(new URL("/userdashboard", request.url));
    }
    return NextResponse.next();
  }
  // 2. مسیرهای نیازمند لاگین
  const protectedPaths = [
    "/checkout",
    "/userdashboard",
    "/cartlist",
    "/orders",
  ];

  if (protectedPaths.some((p) => pathname.startsWith(p))) {
    if (!user) {
      const loginUrl = new URL("/myaccount", request.url);
      loginUrl.searchParams.set("redirect", pathname + request.nextUrl.search);
      return NextResponse.redirect(loginUrl);
    }

    // ✅ ادمین هم دسترسی کامل به userdashboard دارد (ریدایرکت حذف شد)
    return NextResponse.next();
  }

  // 3. پنل مدیریت فقط برای ادمین
  if (pathname.startsWith("/admindashboard")) {
    if (!user || user.role !== "admin") {
      return NextResponse.redirect(new URL("/myaccount", request.url));
    }

    // دسترسی به مدیریت کاربران فقط برای ادمین اصلی
    if (pathname.startsWith("/admindashboard/users")) {
      if (user.phone !== "09015142553") {
        return NextResponse.redirect(new URL("/admindashboard", request.url));
      }
    }

    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|static).*)"],
};
