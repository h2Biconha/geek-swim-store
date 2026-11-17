import {NextRequest,NextResponse} from "next/server";
import {withStoreRequest} from "@/lib/server/store-database";
import {assertOrigin,failure} from "@/lib/server/auth-http";
import {clientKey,readJson} from "@/lib/server/request-security";
import {recoveryEnabled,recoveryMessage,requestPasswordRecovery,resetPassword} from "@/lib/server/password-recovery";
import {rateLimit} from "@/lib/server/accounts";

export async function GET(){return NextResponse.json({enabled:recoveryEnabled()},{headers:{"Cache-Control":"no-store"}});}
export async function POST(request:NextRequest){return withStoreRequest(async()=>{
  try{
    assertOrigin(request);
    const data=await readJson(request,2048);
    await requestPasswordRecovery(data.email,clientKey(request));
    return NextResponse.json({message:recoveryMessage},{headers:{"Cache-Control":"no-store"}});
  }catch(error){return failure(error);}
});}
export async function PATCH(request:NextRequest){return withStoreRequest(async()=>{
  try{
    assertOrigin(request);
    await rateLimit("recovery:reset:global",100,60000);
    const address=clientKey(request);
    if(address!=="shared")await rateLimit("recovery:reset:"+address,10);
    const data=await readJson(request,2048);
    await resetPassword(data.token,data.password);
    return NextResponse.json({ok:true},{headers:{"Cache-Control":"no-store"}});
  }catch(error){return failure(error);}
});}
