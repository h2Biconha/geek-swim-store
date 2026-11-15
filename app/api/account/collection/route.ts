import {withStoreRequest} from "@/lib/server/store-database";
import { readJson } from "@/lib/server/request-security";
import { NextRequest,NextResponse } from "next/server";
import { updateCollection } from "@/lib/server/accounts";
import { assertOrigin,failure,requireCustomer } from "@/lib/server/auth-http";

export async function PATCH(request:NextRequest){return withStoreRequest(async()=>{
  try{assertOrigin(request);const customer=(await requireCustomer(request));const profile=(await updateCollection(customer.id,await readJson(request)));return NextResponse.json({profile},{headers:{"Cache-Control":"no-store"}});}
  catch(error){return failure(error);}
});}
