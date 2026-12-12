import MyAccountContainer from "@/Components/MyAccount/MyAccountContainer";
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import jwt from 'jsonwebtoken';
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "حساب کاربری | زیبولند",
  description: "حساب کاربری",
};

export default async function Page() {
  const cookieStore = await cookies();
  const token = cookieStore.get('authToken')?.value;

  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET!) as { role: string };
      // فقط کاربر عادی ریدایرکت بشه — ادمین آزاد باشه
      if (decoded.role !== 'admin') {
        redirect('/userdashboard');
      }
    } catch (error) {
      console.log(error);
    }
  }

  return <MyAccountContainer />;
}