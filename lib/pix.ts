// Static BR Code: no amount, expiry or automatic settlement confirmation.
export function crc16(value: string): string {
  let crc = 0xffff;
  for (const byte of new TextEncoder().encode(value)) {
    crc ^= byte << 8;
    for (let bit = 0; bit < 8; bit++) crc = ((crc << 1) ^ (crc & 0x8000 ? 0x1021 : 0)) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4,"0");
}
const field = (id: string, value: string) => {
  const size = new TextEncoder().encode(value).length;
  if (size > 99) throw new Error("Campo Pix muito extenso.");
  return id + String(size).padStart(2,"0") + value;
};
export const pixText = (value: string, max: number) => value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toUpperCase().replace(/[^A-Z0-9 ]/g," ").replace(/\s+/g," ").trim().slice(0,max).trim();
export function staticPhonePix(key: string, name: string, city: string, amountCents?: number, reference = "***"): string {
  if(amountCents!==undefined&&(!Number.isSafeInteger(amountCents)||amountCents<=0||amountCents>100000000))throw new Error("Valor Pix inválido.");
  if(reference!=="***"&&!/^[A-Za-z0-9]{1,25}$/.test(reference))throw new Error("Referência Pix inválida.");
  if (!/^\+55[1-9][0-9]9[0-9]{8}$/.test(key)) throw new Error("Chave celular Pix inválida.");
  const receiver = pixText(name,25), location = pixText(city,15);
  if (!receiver || !location) throw new Error("Informe nome e cidade do recebedor.");
  const payload = field("00","01") + field("26",field("00","br.gov.bcb.pix") + field("01",key)) + field("52","0000") + field("53","986") + (amountCents===undefined?"":field("54",(amountCents/100).toFixed(2))) + field("58","BR") + field("59",receiver) + field("60",location) + field("62",field("05",reference)) + "6304";
  return payload + crc16(payload);
}
