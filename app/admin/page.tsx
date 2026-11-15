import {cleanupExpiredOrders} from "@/lib/server/accounts";
import {withStoreRequest} from "@/lib/server/store-database";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { adminIdentity, ADMIN_COOKIE } from "@/lib/server/admin-auth";
import { readCatalog } from "@/lib/server/catalog";
import AdminLogin from "@/components/admin/AdminLogin";
import AdminPanel from "@/components/admin/AdminPanel";
import "./admin.css";

export const metadata = { title: "Administração — GEEK SWIM", robots: { index: false, follow: false } };
async function AdminGate() {
  await connection();
  const admin = await adminIdentity((await cookies()).get(ADMIN_COOKIE)?.value);
  if (!admin) return <AdminLogin/>;
  await withStoreRequest(()=>cleanupExpiredOrders());
  return <AdminPanel admin={admin} initialProducts={await readCatalog(true)}/>;
}
export default function AdminPage() {
  return <main id="conteudo" className="admin-page section-wrap"><Suspense fallback={<p role="status">Verificando acesso…</p>}><AdminGate/></Suspense></main>;
}
