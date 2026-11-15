import {withStoreRequest} from "@/lib/server/store-database";
import { NextRequest,NextResponse } from "next/server";
import { OAUTH_PENDING_COOKIE,providerAvailability } from "@/lib/server/oauth";
import { connectedProviders,pendingIdentity } from "@/lib/server/oauth-store";
import { sessionProfile } from "@/lib/server/accounts";
import { SESSION_COOKIE } from "@/lib/server/auth-http";
export async function GET(request:NextRequest){return withStoreRequest(async()=>{const pending=(await pendingIdentity(request.cookies.get(OAUTH_PENDING_COOKIE)?.value));const current=(await sessionProfile(request.cookies.get(SESSION_COOKIE)?.value));return NextResponse.json({providers:providerAvailability(),pending:!current&&pending?{provider:pending.provider,email:pending.email,name:pending.name}:null,connected:current?(await connectedProviders(current.id)):[]},{headers:{"Cache-Control":"no-store"}});});}
