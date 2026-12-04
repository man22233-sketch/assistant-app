import 'dotenv/config';
import express from 'express';
import { loadProviders } from './providers';
import { limits } from './middleware/limits';
import { chatRoute } from './routes/chat';

const providers = loadProviders();
const app = express();
app.use(express.json({ limit: '8mb' })); // يتسع لصورة مضغوطة بصيغة base64

app.get('/health', (_req, res) => res.json({ ok: true, providers: [...providers.keys()] }));
app.use(limits, chatRoute(providers));

const port = Number(process.env.PORT ?? 3000);
app.listen(port, () => console.log(`proxy on :${port} — providers: ${[...providers.keys()].join(', ') || 'none'}`));
