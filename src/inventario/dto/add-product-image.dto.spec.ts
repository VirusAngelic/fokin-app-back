import 'reflect-metadata';
import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { AddProductImageDto } from './add-product-image.dto';

const base = {
  name: 'front.jpg',
  mimeType: 'image/jpeg',
  data: Buffer.from('abc').toString('base64')
};

// Same options as the global ValidationPipe in main.ts.
const errorsFor = (input: object) =>
  validate(plainToInstance(AddProductImageDto, input), {
    whitelist: true,
    forbidNonWhitelisted: true
  });

describe('AddProductImageDto', () => {
  it('accepts an image without thumbnail', async () => {
    expect(await errorsFor(base)).toHaveLength(0);
  });

  it('accepts a base64 thumbnail', async () => {
    expect(
      await errorsFor({
        ...base,
        thumbnail: Buffer.from('t').toString('base64')
      })
    ).toHaveLength(0);
  });

  it('rejects a thumbnail that is not base64', async () => {
    expect(await errorsFor({ ...base, thumbnail: '***' })).not.toHaveLength(0);
  });

  it('rejects an unsupported mime type', async () => {
    expect(
      await errorsFor({ ...base, mimeType: 'image/svg+xml' })
    ).not.toHaveLength(0);
  });
});
