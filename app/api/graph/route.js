import { database, currentUser, validRequest } from "../db";
export function GET(request) {
  const db = database();
  try {
    return Response.json(
      db
        .prepare(
          "SELECT graph FROM projects WHERE owner=? ORDER BY updated DESC",
        )
        .all(currentUser(db, request)?.id || 0)
        .map((row) => JSON.parse(row.graph)),
    );
  } finally {
    db.close();
  }
}
export async function POST(request) {
  if (!validRequest(request)) return new Response(null, { status: 403 });
  const project = await request.json().catch(() => null);
  if (
    !project ||
    !/^[a-z0-9-]{1,48}$/.test(project.id) ||
    !Array.isArray(project.nodes) ||
    !Array.isArray(project.edges) ||
    typeof project.name !== "string" ||
    !Number.isInteger(project.clip) ||
    project.clip < 0 ||
    project.clip > 7
  )
    return new Response(null, { status: 400 });
  const db = database();
  try {
    const owner = currentUser(db, request)?.id || 0;
    const result = db
      .prepare(
        "INSERT INTO projects (id,graph,updated,owner) VALUES (?,?,?,?) ON CONFLICT(id) DO UPDATE SET graph=excluded.graph,updated=excluded.updated WHERE owner=excluded.owner",
      )
      .run(project.id, JSON.stringify(project), Date.now(), owner);
    return Response.json(
      { ok: !!result.changes },
      { status: result.changes ? 200 : 403 },
    );
  } finally {
    db.close();
  }
}
