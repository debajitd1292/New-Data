// Cloudflare Pages Function: GET /api/database
// Bind the private R2 bucket in Pages project settings using binding name EMPLOYEE_DB.
export async function onRequest({ request, env }) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response("Method not allowed", {
      status: 405,
      headers: { "Allow": "GET, HEAD", "Cache-Control": "no-store" }
    });
  }

  if (!env.EMPLOYEE_DB) {
    return new Response("R2 binding EMPLOYEE_DB is not configured.", {
      status: 500,
      headers: { "Cache-Control": "no-store", "Content-Type": "text/plain; charset=utf-8" }
    });
  }

  try {
    const object = await env.EMPLOYEE_DB.get("employee_master.xlsx");
    if (!object) {
      return new Response("employee_master.xlsx was not found in the configured R2 bucket.", {
        status: 404,
        headers: { "Cache-Control": "no-store", "Content-Type": "text/plain; charset=utf-8" }
      });
    }

    const headers = new Headers({
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'inline; filename="employee_master.xlsx"',
      "Cache-Control": "private, no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
      "ETag": object.httpEtag || object.etag || ""
    });
    if (object.uploaded) headers.set("Last-Modified", object.uploaded.toUTCString());
    if (object.size !== undefined) headers.set("Content-Length", String(object.size));

    if (request.method === "HEAD") return new Response(null, { status: 200, headers });
    return new Response(object.body, { status: 200, headers });
  } catch (error) {
    console.error("Unable to read employee workbook from R2:", error);
    return new Response("Unable to retrieve the employee database.", {
      status: 500,
      headers: { "Cache-Control": "no-store", "Content-Type": "text/plain; charset=utf-8" }
    });
  }
}
