/** Server muhit oʻzgaruvchilari. Vercel'da process.env, dev serverda Vite loadEnv beradi. */
export type Env = {
  MONGODB_URI?: string;
  MONGODB_DB?: string;
  SESSION_SECRET?: string;
  ADMIN_EMAIL?: string;
  ADMIN_PASSWORD?: string;
  CLOUDINARY_CLOUD_NAME?: string;
  CLOUDINARY_API_KEY?: string;
  CLOUDINARY_API_SECRET?: string;
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_CHAT_ID?: string;
  NODE_ENV?: string;
};

export const isProd = (env: Env) => env.NODE_ENV === 'production';
