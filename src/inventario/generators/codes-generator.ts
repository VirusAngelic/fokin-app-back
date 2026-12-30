import * as QRCode from 'qrcode';

/** QR image (PNG buffer) whose content is the product's UUID. */
export async function GenerateProductQrCode(data: { uuid: string }) {
  return await QRCode.toBuffer(data.uuid);
}
