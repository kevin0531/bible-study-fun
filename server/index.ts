import http from 'node:http';
import { attachPartyMultiplayer } from './roomEngine.ts';

const PORT = Number(process.env.PORT || 8788);

const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (apiHandler.handleApi(req, res)) return;
  res.writeHead(404);
  res.end('Not Found');
});

const apiHandler = attachPartyMultiplayer(server);

server.listen(PORT, '0.0.0.0', () => {
  console.log(`[Bible Star Party Server] Listening on http://0.0.0.0:${PORT} (ws path /ws)`);
});
