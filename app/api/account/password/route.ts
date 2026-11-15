import {withStoreRequest} from "@/lib/server/store-database";
import {NextRequest,NextResponse} from "next/server";
import {changeCustomerPassword} from "@/lib/server/accounts";
import {assertOrigin,failure,requireCustomer,sessionCookie} from "@/lib/server/auth-http";
import {readJson} from "@/lib/server/request-security";
export async function PATCH(request:NextRequest){return withStoreRequest(async()=>{try{assertOrigin(request);const profile=(await requireCustomer(request)),body=await readJson(request,4096);await changeCustomerPassword(profile.id,body.currentPassword,body.newPassword);const response=NextResponse.json({ok:true},{headers:{"Cache-Control":"no-store"}});sessionCookie(response,request,"",0);return response;}catch(error){return failure(error);}});}
