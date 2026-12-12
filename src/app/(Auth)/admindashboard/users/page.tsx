"use client";

import { useState, useEffect, useMemo } from "react";
import Cookies from "js-cookie";
import { toast } from "react-hot-toast";
import { Card } from "@/Components/ui/card";
import { Button } from "@/Components/ui/button";
import { Input } from "@/Components/ui/input";
import {
  Users,
  Search,
  Shield,
  ShieldOff,
  User as UserIcon,
  Crown,
  Phone,
  Mail,
} from "lucide-react";

const SUPER_ADMIN_PHONE = "09015142553";

type User = {
  id: number;
  first_name: string | null;
  last_name: string | null;
  phone_number: string;
  email: string | null;
  username: string | null;
  role: "admin" | "customer" | "user";
  created_at: string;
};

export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | "admin" | "customer">(
    "all",
  );
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const token = Cookies.get("authToken");
      if (!token) {
        toast.error("لطفاً وارد شوید");
        return;
      }

      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (roleFilter !== "all") params.set("role", roleFilter);

      const res = await fetch(`/api/admin/users?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error || "خطا در دریافت کاربران");
        return;
      }

      setUsers(data.users || []);
    } catch (err) {
      toast.error("خطا در بارگذاری کاربران");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roleFilter]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchUsers();
  };

  const handleChangeRole = async (userId: number, currentRole: string) => {
    const newRole = currentRole === "admin" ? "customer" : "admin";

    if (
      !confirm(
        `آیا از تغییر نقش این کاربر به «${newRole === "admin" ? "ادمین" : "کاربر عادی"}» مطمئن هستید؟`,
      )
    ) {
      return;
    }

    try {
      setUpdatingId(userId);
      const token = Cookies.get("authToken");
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ userId, role: newRole }),
      });

      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error || "خطا در تغییر نقش");
        return;
      }

      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, role: newRole } : u)),
      );
      toast.success(data.message || "نقش کاربر تغییر کرد");
    } catch (err) {
      toast.error("خطا در تغییر نقش کاربر");
    } finally {
      setUpdatingId(null);
    }
  };

  const stats = useMemo(() => {
    const total = users.length;
    const admins = users.filter((u) => u.role === "admin").length;
    const customers = users.filter(
      (u) => u.role === "customer" || u.role === "user",
    ).length;
    return { total, admins, customers };
  }, [users]);

  return (
    <div className="space-y-6" dir="rtl">
      {/* هدر */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <Users className="w-7 h-7 text-purple-600" />
            مدیریت کاربران
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            {stats.total} کاربر | {stats.admins} ادمین | {stats.customers} کاربر
            عادی
          </p>
        </div>
      </div>

      {/* ابزار جستجو و فیلتر */}
      <div className="flex flex-col sm:flex-row gap-3">
        <form onSubmit={handleSearch} className="relative flex-1">
          <Search
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
            size={18}
          />
          <Input
            placeholder="جستجو بر اساس شماره، ایمیل، نام یا نام‌کاربری..."
            className="pr-10 py-5 rounded-xl"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </form>
        <div className="flex bg-white border border-gray-200 p-1 rounded-xl shadow-sm">
          {[
            { key: "all", label: "همه" },
            { key: "admin", label: "ادمین‌ها" },
            { key: "customer", label: "کاربران عادی" },
          ].map((f) => (
            <button
              key={f.key}
              onClick={() => setRoleFilter(f.key as any)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                roleFilter === f.key
                  ? "bg-purple-100 text-purple-700"
                  : "text-gray-600 hover:bg-gray-50"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* جدول */}
      <Card className="rounded-3xl border-none shadow-xl bg-white overflow-hidden">
        {loading ? (
          <div className="flex justify-center items-center py-16">
            <div className="animate-spin rounded-full h-10 w-10 border-t-4 border-b-4 border-purple-600" />
          </div>
        ) : users.length === 0 ? (
          <div className="text-center py-16">
            <Users className="w-14 h-14 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">کاربری یافت نشد</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="px-6 py-4 text-sm font-bold text-gray-600">
                    شناسه
                  </th>
                  <th className="px-6 py-4 text-sm font-bold text-gray-600">
                    نام
                  </th>
                  <th className="px-6 py-4 text-sm font-bold text-gray-600">
                    شماره موبایل
                  </th>
                  <th className="px-6 py-4 text-sm font-bold text-gray-600">
                    ایمیل
                  </th>
                  <th className="px-6 py-4 text-sm font-bold text-gray-600">
                    نقش
                  </th>
                  <th className="px-6 py-4 text-center text-sm font-bold text-gray-600">
                    عملیات
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {users.map((user) => {
                  const isSuperAdmin = user.phone_number === SUPER_ADMIN_PHONE;
                  const isAdmin = user.role === "admin";

                  return (
                    <tr
                      key={user.id}
                      className="hover:bg-gray-50 transition-colors"
                    >
                      <td className="px-6 py-4 text-gray-500 font-mono text-sm">
                        {user.id}
                      </td>
                      <td className="px-6 py-4 text-gray-800">
                        {`${user.first_name || ""} ${user.last_name || ""}`.trim() ||
                          "-"}
                      </td>
                      <td className="px-6 py-4 text-gray-600 font-mono text-sm">
                        <span className="inline-flex items-center gap-1.5">
                          <Phone size={14} className="text-gray-400" />
                          {user.phone_number}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-gray-600 text-sm">
                        {user.email ? (
                          <span className="inline-flex items-center gap-1.5">
                            <Mail size={14} className="text-gray-400" />
                            {user.email}
                          </span>
                        ) : (
                          "-"
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {isSuperAdmin ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-yellow-100 text-yellow-800 border border-yellow-200">
                            <Crown size={14} />
                            ادمین اصلی
                          </span>
                        ) : isAdmin ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-purple-100 text-purple-700 border border-purple-200">
                            <Shield size={14} />
                            ادمین
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-gray-100 text-gray-700 border border-gray-200">
                            <UserIcon size={14} />
                            کاربر عادی
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-center">
                        {isSuperAdmin ? (
                          <span className="text-xs text-gray-400">
                            غیرقابل تغییر
                          </span>
                        ) : (
                          <Button
                            size="sm"
                            variant={isAdmin ? "outline" : "default"}
                            disabled={updatingId === user.id}
                            onClick={() => handleChangeRole(user.id, user.role)}
                            className={`rounded-xl ${
                              isAdmin
                                ? "text-red-600 border-red-200 hover:bg-red-50"
                                : "bg-purple-600 hover:bg-purple-700 text-white"
                            }`}
                          >
                            {updatingId === user.id ? (
                              <span className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-current" />
                            ) : isAdmin ? (
                              <>
                                <ShieldOff size={14} className="ml-1" />
                                حذف ادمینی
                              </>
                            ) : (
                              <>
                                <Shield size={14} className="ml-1" />
                                ارتقا به ادمین
                              </>
                            )}
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
