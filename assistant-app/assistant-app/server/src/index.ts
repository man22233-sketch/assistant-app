import 'dotenv/config';
import { loadProviders } from './providers';
import { createApp } from './app';

const providers = loadProviders();
const port = Number(process.env.PORT ?? 3000);
createApp(providers).listen(port, () =>
  console.log(`proxy on :${port} — providers: ${[...providers.keys()].join(', ') || 'none'}`)
);
