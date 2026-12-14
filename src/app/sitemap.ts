// src/app/sitemap.ts
import { MetadataRoute } from "next";
import { pool } from "@/lib/db";
import { RowDataPacket } from "mysql2/promise";

const BASE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://ziboland.com";

function sanitizeSlug(slug: string | null | undefined): string | null {
  if (!slug) return null;
  let clean = String(slug).trim();

  if (clean.startsWith("http://") || clean.startsWith("https://")) {
    try {
      const u = new URL(clean);
      const parts = u.pathname.split("/").filter(Boolean);
      clean = parts[parts.length - 1] || "";
    } catch {
      return null;
    }
  }

  clean = clean.replace(/^\/+|\/+$/g, "");
  if (!clean || /[?#\s]/.test(clean)) return null;
  return clean;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const urls: MetadataRoute.Sitemap = [
    {
      url: BASE_URL,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${BASE_URL}/articles`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/products`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    },
  ];

  let conn;
  try {
    conn = await pool.getConnection();

    // ============ مقالات ============
    try {
      const [articles] = await conn.query<RowDataPacket[]>(
        "SELECT slug, updated_at, created_at FROM articles ORDER BY created_at DESC",
      );
      console.log(`[sitemap] articles count: ${articles.length}`);

      articles.forEach((article: any) => {
        const cleanSlug = sanitizeSlug(article.slug);
        if (!cleanSlug) return;

        urls.push({
          url: `${BASE_URL}/articles/${cleanSlug}`,
          lastModified: new Date(
            article.updated_at || article.created_at || Date.now(),
          ),
          changeFrequency: "monthly",
          priority: 0.7,
        });
      });
    } catch (err) {
      console.error("[sitemap] articles error:", err);
    }

    // ============ محصولات (فقط غیرحذف‌شده‌ها + تاریخ واقعی) ============
    try {
      const [products] = await conn.query<RowDataPacket[]>(
        "SELECT id, title, updated_at, created_at FROM products WHERE is_deleted = 0 ORDER BY updated_at DESC",
      );
      console.log(`[sitemap] products count: ${products.length}`);

      products.forEach((product: any) => {
        if (!product.id) return;
        urls.push({
          url: `${BASE_URL}/products/${product.id}`,
          lastModified: new Date(
            product.updated_at || product.created_at || Date.now(),
          ),
          changeFrequency: "weekly",
          priority: 0.8,
        });
      });
    } catch (err) {
      console.error("[sitemap] products error:", err);
    }

    // ============ دسته‌بندی‌ها ============
    try {
      const [categories] = await conn.query<RowDataPacket[]>(
        "SELECT id, updated_at, created_at FROM categories ORDER BY id ASC",
      );
      console.log(`[sitemap] categories count: ${categories.length}`);

      categories.forEach((cat: any) => {
        if (!cat.id) return;
        urls.push({
          url: `${BASE_URL}/category/${cat.id}`,
          lastModified: new Date(
            cat.updated_at || cat.created_at || Date.now(),
          ),
          changeFrequency: "weekly",
          priority: 0.7,
        });
      });
    } catch (err) {
      console.error("[sitemap] categories error:", err);
    }
  } catch (err) {
    console.error("[sitemap] DB connection error:", err);
  } finally {
    if (conn) conn.release();
  }

  console.log(`[sitemap] total urls: ${urls.length}`);
  return urls;
}