// src/app/api/products/restore/route.ts
import { NextRequest, NextResponse } from "next/server";
import { pool } from "@/lib/db";
import { RowDataPacket } from "mysql2/promise";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { id } = body;

    if (!id) {
      return NextResponse.json(
        { error: "شناسه محصول الزامی است" },
        { status: 400 },
      );
    }

    const productId = parseInt(String(id));
    if (isNaN(productId)) {
      return NextResponse.json(
        { error: "شناسه محصول نامعتبر است" },
        { status: 400 },
      );
    }

    // بررسی وجود محصول غیرفعال
    const [existing] = await pool.query<RowDataPacket[]>(
      "SELECT id FROM products WHERE id = ? AND is_deleted = 1",
      [productId],
    );

    if (existing.length === 0) {
      return NextResponse.json(
        { error: "محصول غیرفعال یافت نشد" },
        { status: 404 },
      );
    }

    // بازفعال‌سازی
    await pool.query("UPDATE products SET is_deleted = 0 WHERE id = ?", [
      productId,
    ]);

    return NextResponse.json({
      message: "محصول با موفقیت بازفعال شد",
      id: productId,
    });
  } catch (error) {
    console.error("Error restoring product:", error);
    return NextResponse.json(
      { error: "خطا در بازفعال‌سازی محصول" },
      { status: 500 },
    );
  }
}