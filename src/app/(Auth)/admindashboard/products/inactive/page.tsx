"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { Card } from "@/Components/ui/card";
import { Button } from "@/Components/ui/button";
import { Input } from "@/Components/ui/input";
import {
  Search,
  RotateCcw,
  Package,
  ShoppingBag,
  ArrowRight,
  AlertCircle,
} from "lucide-react";
import { toast } from "react-toastify";

type InactiveProduct = {
  id: number;
  title: string;
  image: string;
  mothercatId: number;
  subcatId: number;
  itemId: number | null;
  rating: number;
  inStock: boolean;
  sales: number;
  brand_id: number | null;
  brand_title: string | null;
  mother_category_name: string | null;
};

export default function InactiveProductsPage() {
  const [products, setProducts] = useState<InactiveProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [restoringId, setRestoringId] = useState<number | null>(null);

  const fetchInactive = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/products/inactive");
      if (!res.ok) throw new Error("خطا در دریافت محصولات غیرفعال");
      const data = await res.json();
      setProducts(Array.isArray(data) ? data : []);
    } catch (err) {
      toast.error("خطا در بارگذاری محصولات غیرفعال");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInactive();
  }, []);

  const filtered = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    if (!q) return products;

    return products.filter((p) => {
      const idMatch = String(p.id).includes(q);
      const titleMatch = (p.title || "").toLowerCase().includes(q);
      const brandMatch = (p.brand_title || "").toLowerCase().includes(q);
      const catMatch = (p.mother_category_name || "").toLowerCase().includes(q);
      return idMatch || titleMatch || brandMatch || catMatch;
    });
  }, [products, searchTerm]);

  const handleRestore = async (id: number, title: string) => {
    if (!confirm(`آیا از بازفعال‌سازی محصول «${title}» مطمئن هستید؟`)) {
      return;
    }

    try {
      setRestoringId(id);
      const res = await fetch("/api/products/restore", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });

      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error || "خطا در بازفعال‌سازی");
        return;
      }

      setProducts((prev) => prev.filter((p) => p.id !== id));
      toast.success("محصول با موفقیت بازفعال شد");
    } catch (err) {
      toast.error("خطا در بازفعال‌سازی محصول");
    } finally {
      setRestoringId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="flex flex-col items-center gap-4">
          <div className="animate-spin rounded-full h-12 w-12 border-t-4 border-b-4 border-purple-600"></div>
          <p className="text-gray-500 text-sm">در حال بارگذاری...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-3 sm:px-4 py-6 sm:py-8 max-w-7xl yekan">
      {/* هدر */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 sm:mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-800 flex items-center gap-2">
            <ShoppingBag className="w-7 h-7 sm:w-8 sm:h-8 text-red-600" />
            محصولات غیرفعال
          </h1>
          <p className="text-sm sm:text-base text-gray-500 mt-1">
            {products.length} محصول غیرفعال در سیستم
          </p>
        </div>
        <Link href="/admindashboard/products">
          <Button
            variant="outline"
            className="rounded-xl h-11 px-4 sm:px-6 shadow-sm"
          >
            <ArrowRight className="ml-2" size={18} />
            بازگشت به محصولات
          </Button>
        </Link>
      </div>

      {/* توضیح */}
      <div className="mb-6 bg-blue-50 border border-blue-200 rounded-2xl p-4 flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
        <div className="text-sm text-blue-800">
          محصولات زیر حذف شده‌اند اما اطلاعاتشان در سفارشات قبلی حفظ شده است.
          در صورت نیاز می‌توانید آن‌ها را بازفعال کنید تا دوباره در فروشگاه
          نمایش داده شوند.
        </div>
      </div>

      {/* جستجو */}
      <div className="mb-6">
        <div className="relative">
          <Search
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
            size={18}
          />
          <Input
            placeholder="جستجو در محصولات غیرفعال (نام، برند، دسته‌بندی یا آیدی)..."
            className="pr-10 py-5 sm:py-6 rounded-xl border-gray-200 text-sm sm:text-base"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* جدول */}
      <Card className="rounded-2xl sm:rounded-3xl border-none shadow-xl bg-white overflow-hidden">
        {/* موبایل */}
        <div className="block lg:hidden">
          {filtered.length === 0 ? (
            <div className="text-center py-12">
              <Package className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">محصول غیرفعالی یافت نشد</p>
            </div>
          ) : (
            <div className="p-4 space-y-4">
              {filtered.map((product) => (
                <div
                  key={product.id}
                  className="bg-white rounded-xl border border-red-200 p-4 shadow-sm"
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-gray-400">#{product.id}</p>
                      <p className="font-semibold text-gray-800 text-sm truncate">
                        {product.title}
                      </p>
                      <p className="text-xs text-gray-500">
                        {product.brand_title || "-"}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        دسته‌بندی: {product.mother_category_name || "-"}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-red-100 text-red-700 border border-red-200">
                      غیرفعال
                    </span>
                  </div>

                  <div className="flex justify-end gap-2 mt-3 pt-3 border-t border-gray-100">
                    <Button
                      size="sm"
                      onClick={() => handleRestore(product.id, product.title)}
                      disabled={restoringId === product.id}
                      className="bg-green-600 hover:bg-green-700 text-white rounded-xl"
                    >
                      {restoringId === product.id ? (
                        <span className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white" />
                      ) : (
                        <>
                          <RotateCcw size={14} className="ml-1" />
                          بازفعال‌سازی
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* دسکتاپ */}
        <div className="hidden lg:block overflow-x-auto">
          <table className="w-full text-right">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="px-6 py-4 text-sm font-bold text-gray-600">
                  شناسه
                </th>
                <th className="px-6 py-4 text-sm font-bold text-gray-600">
                  نام محصول
                </th>
                <th className="px-6 py-4 text-sm font-bold text-gray-600">
                  برند
                </th>
                <th className="px-6 py-4 text-sm font-bold text-gray-600">
                  دسته‌بندی
                </th>
                <th className="px-6 py-4 text-sm font-bold text-gray-600">
                  وضعیت
                </th>
                <th className="px-6 py-4 text-center text-sm font-bold text-gray-600">
                  عملیات
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((product) => (
                <tr
                  key={product.id}
                  className="hover:bg-gray-50 transition-colors bg-red-50/30"
                >
                  <td className="px-6 py-4 text-gray-500 font-mono text-sm">
                    {product.id}
                  </td>
                  <td className="px-6 py-4 font-semibold text-gray-800">
                    {product.title}
                  </td>
                  <td className="px-6 py-4 text-gray-600">
                    {product.brand_title || "-"}
                  </td>
                  <td className="px-6 py-4 text-gray-600">
                    {product.mother_category_name || "-"}
                  </td>
                  <td className="px-6 py-4">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-red-100 text-red-700 border border-red-200">
                      غیرفعال
                    </span>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <Button
                      size="sm"
                      onClick={() => handleRestore(product.id, product.title)}
                      disabled={restoringId === product.id}
                      className="bg-green-600 hover:bg-green-700 text-white rounded-xl"
                    >
                      {restoringId === product.id ? (
                        <span className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white" />
                      ) : (
                        <>
                          <RotateCcw size={14} className="ml-1" />
                          بازفعال‌سازی
                        </>
                      )}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filtered.length === 0 && (
          <div className="text-center py-12 sm:py-16">
            <Package className="w-12 h-12 sm:w-16 sm:h-16 text-gray-300 mx-auto mb-3 sm:mb-4" />
            <p className="text-gray-500 text-base sm:text-lg">
              محصول غیرفعالی یافت نشد
            </p>
            <p className="text-gray-400 text-xs sm:text-sm">
              {searchTerm
                ? "با تغییر جستجو، نتایج را تغییر دهید"
                : "همه محصولات فعال هستند"}
            </p>
          </div>
        )}
      </Card>
    </div>
  );
}