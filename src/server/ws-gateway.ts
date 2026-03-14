import { WebSocketServer, WebSocket } from "ws";

const port = Number(process.env.WS_PORT ?? 4001);
const wss = new WebSocketServer({ port });

interface PeerMessage {
  roomId: string;
  payload: string;
}

const rooms = new Map<string, Set<WebSocket>>();

wss.on("connection", (socket, request) => {
  const url = new URL(request.url ?? "/", `http://${request.headers.host}`);
  const roomId = url.searchParams.get("roomId") ?? "default";

  if (!rooms.has(roomId)) rooms.set(roomId, new Set());
  rooms.get(roomId)!.add(socket);

  socket.on("message", (raw) => {
    let msg: PeerMessage | null = null;
    try {
      msg = JSON.parse(raw.toString()) as PeerMessage;
    } catch {
      return;
    }
    if (!msg) return;
    const peers = rooms.get(msg.roomId ?? roomId);
    if (!peers) return;
    for (const peer of peers) {
      if (peer !== socket && peer.readyState === peer.OPEN) {
        peer.send(msg.payload);
      }
    }
  });

  socket.on("close", () => {
    const peers = rooms.get(roomId);
    if (!peers) return;
    peers.delete(socket);
    if (peers.size === 0) rooms.delete(roomId);
  });
});

console.log(`WebSocket gateway listening on :${port}`);
