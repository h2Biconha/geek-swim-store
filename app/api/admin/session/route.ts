import {withStoreRequest} from "@/lib/server/store-database";
import {rateLimit} from "@/lib/server/accounts";
import { clientKey } from "@/lib/server/request-security";
import { readAdminJson } from "@/lib/server/admin-json";
import { NextRequest, NextResponse } from "next/server";
import { adminIdentity, ADMIN_COOKIE, loginAdmin, revokeAdmin, setAdminCookie, changeAdminPassword, requireAdmin } from "@/lib/server/admin-auth";
import { assertOrigin, failure } from "@/lib/server/auth-http";
const headers = { "Cache-Control": "no-store" };
export async function GET(request: NextRequest) {return withStoreRequest(async()=>{
  try { return NextResponse.json({ admin: (await adminIdentity(request.cookies.get(ADMIN_COOKIE)?.value)) }, { headers }); } catch (error) { return failure(error); }
});}
export async function POST(request: NextRequest) {return withStoreRequest(async()=>{
  try {
    assertOrigin(request);
    const data = await readAdminJson(request,8192);
    const { admin, token } = await loginAdmin(data.email, data.password, clientKey(request));
    const response = NextResponse.json({ admin }, { headers }); setAdminCookie(response, request, token); return response;
  } catch (error) { return failure(error); }
});}
export async function DELETE(request: NextRequest) {return withStoreRequest(async()=>{
  try { assertOrigin(request); (await revokeAdmin(request.cookies.get(ADMIN_COOKIE)?.value)); const response = NextResponse.json({ ok: true }, { headers }); setAdminCookie(response, request, "", 0); return response; } catch (error) { return failure(error); }
});}
export async function PATCH(request: NextRequest) {return withStoreRequest(async()=>{
  try { assertOrigin(request); const admin = (await requireAdmin(request)), body = await readAdminJson(request,8192); (await rateLimit("admin-password:"+admin.id,5)); await changeAdminPassword(admin.id, body.currentPassword, body.newPassword); const response = NextResponse.json({ ok: true }, { headers }); setAdminCookie(response, request, "", 0); return response; } catch (error) { return failure(error); }
});}
