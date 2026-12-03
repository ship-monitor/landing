const DEFAULT_CMS_URL = "https://cms.coldstat.ru";

const isFilled = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0;

export default defineEventHandler(async (event) => {
  const body = await readBody(event);

  if (typeof body !== "object" || body === null) {
    throw createError({ statusCode: 400, statusMessage: "Bad Request" });
  }

  const lead = body as Record<string, unknown>;

  if (
    !isFilled(lead.person_name) ||
    !isFilled(lead.email) ||
    !isFilled(lead.company_name) ||
    typeof lead.refrigerators_count !== "number" ||
    lead.refrigerators_count < 1 ||
    lead.personal_data_agreement !== true
  ) {
    throw createError({ statusCode: 400, statusMessage: "Bad Request" });
  }

  const payload = {
    person_name: lead.person_name.trim(),
    email: lead.email.trim(),
    phone: typeof lead.phone === "string" ? lead.phone.trim() : "",
    company_name: lead.company_name.trim(),
    refrigerators_count: lead.refrigerators_count,
    comment: typeof lead.comment === "string" ? lead.comment.trim() : "",
    personal_data_agreement: true,
  };

  const cmsUrl = useRuntimeConfig().cmsUrl || DEFAULT_CMS_URL;

  let response: Response;
  try {
    response = await fetch(`${cmsUrl}/items/leads`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    throw createError({ statusCode: 502, statusMessage: "Bad Gateway" });
  }

  if (!response.ok) {
    console.error(`[leads] CMS returned HTTP ${response.status}`);
    throw createError({ statusCode: 502, statusMessage: "Bad Gateway" });
  }

  return { ok: true };
});
