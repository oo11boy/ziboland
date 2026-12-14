// src/app/api/products/inactive/route.ts
import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
import { RowDataPacket } from "mysql2/promise";

// GET - لیست محصولات غیرفعال (حذف‌شده)
export async function GET() {
  try {
    const [productRows] = await pool.query<RowDataPacket[]>(
      `
      SELECT
        p.id,
        p.title,
        p.image,
        p.mothercatId,
        p.subcatId,
        p.itemId,
        p.rating,
        p.inStock,
        p.sales,
        b.id AS brand_id,
        b.title AS brand_title,
        c.name AS mother_category_name
      FROM products p
      LEFT JOIN brands b ON p.brand_id = b.id
      LEFT JOIN categories c ON p.mothercatId = c.id
      WHERE p.is_deleted = 1
      ORDER BY p.id DESC
      `,
    );

    return NextResponse.json(productRows);
  } catch (error) {
    console.error("Error fetching inactive products:", error);
    return NextResponse.json(
      { error: "خطا در دریافت محصولات غیرفعال" },
      { status: 500 },
    );
  }
}