import { NestFactory } from '@nestjs/core';
import { AppModule } from '@/app.module';
import { UsersService } from '@/users/users.service';

// Usage: node <dist>/src/scripts/make-admin.js <userName>
async function main() {
  const userName = process.argv[2]?.trim();
  if (!userName) {
    console.error('Usage: make-admin <userName>');
    process.exitCode = 1;
    return;
  }

  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn']
  });
  try {
    const found = await app.get(UsersService).promoteToAdmin(userName);
    if (!found) {
      console.error(`User "${userName}" not found`);
      process.exitCode = 1;
      return;
    }
    console.log(`User "${userName}" is now an admin`);
  } finally {
    await app.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
