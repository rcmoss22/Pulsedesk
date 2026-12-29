import { currentUser } from "@/lib/session";

export async function GET() {
  const user = await currentUser();
  if (!user) return new Response("Unauthorised", { status: 401 });
  const stream = new ReadableStream({
    start(controller) {
      const encoder = new TextEncoder();
      controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: "hello", simulated: true })}\n\n`));
      const timer = setInterval(() => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: "refresh", at: new Date().toISOString() })}\n\n`));
      }, 15000);
      setTimeout(() => {
        clearInterval(timer);
        controller.close();
      }, 60000);
    },
  });
  return new Response(stream, { headers: { "content-type": "text/event-stream", "cache-control": "no-cache" } });
}
