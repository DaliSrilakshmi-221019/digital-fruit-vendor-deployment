import { createApp } from './app';
import { connectDB } from './config/db';
import { env } from './config/env';

async function bootstrap() {
  try {
    await connectDB(env.mongodbUri);
    console.log(`Connected to MongoDB`);

    const app = createApp();
    app.listen(env.port, () => {
      console.log(`FreshFlow API server listening on http://localhost:${env.port}`);
      console.log(`Swagger API docs available at http://localhost:${env.port}/api/docs`);
    });
  } catch (err) {
    console.error('Failed to start FreshFlow server:', err);
    process.exit(1);
  }
}

bootstrap();
