// src/app/api/admin/users/route.ts
import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import * as jose from "jose";

const SUPER_ADMIN_PHONE = "09015142553";

// تابع کمکی برای بررسی اینکه درخواست‌دهنده ادمین اصلی است
async function verifySuperAdmin(request: Request) {
  const token = request.headers.get("Authorization")?.replace("Bearer ", "");
  if (!token) {
    return { ok: false, status: 401, error: "لطفاً توکن را ارائه دهید" };
  }

  const secretKey = process.env.JWT_SECRET;
  if (!secretKey) {
    return { ok: false, status: 500, error: "خطای سرور: تنظیمات نادرست" };
  }

  try {
    const secret = new TextEncoder().encode(secretKey);
    const { payload } = await jose.jwtVerify(token, secret);

    if (payload.role !== "admin") {
      return { ok: false, status: 403, error: "دسترسی غیرمجاز" };
    }

    // بررسی اینکه شماره توکن همان ادمین اصلی است
    if (payload.phone !== SUPER_ADMIN_PHONE) {
      return {
        ok: false,
        status: 403,
        error: "فقط ادمین اصلی به این بخش دسترسی دارد",
      };
    }

    return {
      ok: true,
      userId: payload.userId as number,
      phone: payload.phone as string,
    };
  } catch (error: any) {
    console.error("JWT verification error:", error.message);
    return { ok: false, status: 401, error: "توکن نامعتبر است" };
  }
}

// GET - دریافت لیست تمام کاربران
export async function GET(request: Request) {
  const auth = await verifySuperAdmin(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search")?.trim() || "";
  const role = searchParams.get("role") || "all";

  try {
    const conn = await pool.getConnection();

    let query = `
      SELECT 
        id,
        first_name,
        last_name,
        phone_number,
        email,
        username,
        role,
        created_at
      FROM users
      WHERE 1=1
    `;
    const params: any[] = [];

    if (search) {
      query += ` AND (
        phone_number LIKE ? OR
        email LIKE ? OR
        first_name LIKE ? OR
        last_name LIKE ? OR
        username LIKE ?
      )`;
      const like = `%${search}%`;
      params.push(like, like, like, like, like);
    }

    if (role === "admin" || role === "customer" || role === "user") {
      query += ` AND role = ?`;
      params.push(role === "user" ? "customer" : role);
    }

    query += ` ORDER BY created_at DESC`;

    const [rows]: any = await conn.query(query, params);
    conn.release();

    return NextResponse.json({ users: rows });
  } catch (error: any) {
    console.error("Error fetching users:", error);
    return NextResponse.json(
      { error: "خطا در دریافت لیست کاربران" },
      { status: 500 },
    );
  }
}

// PATCH - تغییر نقش کاربر
export async function PATCH(request: Request) {
  const auth = await verifySuperAdmin(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await request.json();
    const { userId, role } = body;

    if (!userId || !role) {
      return NextResponse.json(
        { error: "شناسه کاربر و نقش الزامی است" },
        { status: 400 },
      );
    }

    if (role !== "admin" && role !== "customer" && role !== "user") {
      return NextResponse.json({ error: "نقش نامعتبر است" }, { status: 400 });
    }

    const normalizedRole = role === "user" ? "customer" : role;

    const conn = await pool.getConnection();

    // جلوگیری از تغییر نقش خود ادمین اصلی
    const [targetRows]: any = await conn.query(
      "SELECT phone_number FROM users WHERE id = ?",
      [userId],
    );

    if (targetRows.length === 0) {
      conn.release();
      return NextResponse.json({ error: "کاربر یافت نشد" }, { status: 404 });
    }

    if (targetRows[0].phone_number === SUPER_ADMIN_PHONE) {
      conn.release();
      return NextResponse.json(
        { error: "امکان تغییر نقش ادمین اصلی وجود ندارد" },
        { status: 403 },
      );
    }

    await conn.query("UPDATE users SET role = ? WHERE id = ?", [
      normalizedRole,
      userId,
    ]);
    conn.release();

    return NextResponse.json({
      message: "نقش کاربر با موفقیت تغییر کرد",
      role: normalizedRole,
    });
  } catch (error: any) {
    console.error("Error updating user role:", error);
    return NextResponse.json(
      { error: "خطا در تغییر نقش کاربر" },
      { status: 500 },
    );
  }
}
