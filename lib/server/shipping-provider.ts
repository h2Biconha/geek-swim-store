import "server-only";
import {quoteCorreios} from "./correios-shipping";
import {quoteFixedShipping} from "./fixed-shipping";
import type {ParcelItem} from "./shipping-parcel";
import {AccountError} from "./errors";
export function fixedShippingEnabled(){return !process.env.GEEK_SWIM_SHIPPING_MODE||process.env.GEEK_SWIM_SHIPPING_MODE==="fixed";}
export function quoteShipping(items:ParcelItem[],postalCode:unknown){
  if(fixedShippingEnabled())return quoteFixedShipping(items,postalCode);
  if(process.env.GEEK_SWIM_SHIPPING_MODE==="correios")return quoteCorreios(items,postalCode);
  throw new AccountError("Entrega indisponível. Fale com o atendimento.",503);
}
