import app from './app';
import { startNotificationWorker } from './workers/notificationWorker';
import prisma from './prismaClient';

const PORT = process.env.PORT ? Number(process.env.PORT) : 4000;

const server = app.listen(PORT, async () => {
  console.log(`Server listening on port ${PORT}`);
  // start worker in same process for convenience
  startNotificationWorker();

  // handle graceful shutdown
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
});

async function shutdown() {
  console.log('Shutting down...');
  server.close();
  await prisma.$disconnect();
  process.exit(0);
}