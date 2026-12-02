import { askHadithFollowup, formatApiError } from "../lib/hadithService.ts";

export const maxDuration = 60;

export async function POST(request: Request): Promise<Response> {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      question?: unknown;
      contextSummary?: unknown;
      originalQuery?: unknown;
    };
    const payload = await askHadithFollowup(body);
    return Response.json(payload, { status: 200 });
  } catch (err) {
    const { statusCode, message } = formatApiError(err);
    return Response.json({ error: message }, { status: statusCode });
  }
}
