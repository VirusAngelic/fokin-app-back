import * as QRCode from 'qrcode';

export async function GenerateProductQrCode(data: { id: string }) {
  console.log(data);
  const id = data.id;
  const buffer = await QRCode.toBuffer(id);
  console.log('QR code generated successfully');
  return buffer;
}
