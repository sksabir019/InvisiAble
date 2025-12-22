import { app } from './app';
import { env, validateEnv } from './configs/env';
import { logger } from './configs/logger';

validateEnv();

const PORT = env.PORT;

app.listen(PORT, () => {
  logger.info(`🚀 InvisiAble backend running on port ${PORT}`);
  logger.info(`📊 Environment: ${env.NODE_ENV}`);
  logger.info(`🔗 CORS enabled for: ${env.CORS_ORIGIN}`);
});

