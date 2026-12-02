import { formatApiError, verifyHadithQuery } from "../lib/hadithService.ts";

export const maxDuration = 60;

export async function POST(request: Request): Promise<Response> {
  try {
    const body = (await request.json().catch(() => ({}))) as { query?: unknown };
    const payload = await verifyHadithQuery(body.query);
    return Response.json(payload, { status: 200 });
  } catch (err) {
    const { statusCode, message } = formatApiError(err);
    return Response.json({ error: message }, { status: statusCode });
  }
}
