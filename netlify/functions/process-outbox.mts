// Netlify invokes this on schedule only after deployment. Missing configuration is a no-op.
export default async function processOutbox(){
  const origin=process.env.GEEK_SWIM_SITE_ORIGIN,token=process.env.GEEK_SWIM_OPERATIONS_TOKEN;
  const webhook=process.env.N8N_WEBHOOK_URL&&process.env.N8N_WEBHOOK_TOKEN;
  const email=process.env.RESEND_API_KEY&&process.env.GEEK_SWIM_EMAIL_FROM;
  if(!origin||!token||(!webhook&&!email))return;
  const target=new URL("/api/operations/outbox",origin);
  if(target.protocol!=="https:")throw Error("HTTPS required");
  const response=await fetch(target,{method:"POST",redirect:"error",headers:{Authorization:`Bearer ${token}`},signal:AbortSignal.timeout(25000)});
  if(!response.ok)throw Error("Outbox processing failed: "+response.status);
}
export const config={schedule:"*/5 * * * *"};
