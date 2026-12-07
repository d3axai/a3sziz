import { createApp } from "../server/_core/app";

// Export an explicit serverless handler instead of relying on Vercel to infer
// that the Express application object is a callable handler.
const app = createApp();

export default function handler(req: Parameters<typeof app>[0], res: Parameters<typeof app>[1]) {
  return app(req, res);
}
