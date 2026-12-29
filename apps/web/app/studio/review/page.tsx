import { prisma } from "@pulsedesk/db";
import { currentUser } from "@/lib/session";
import { can } from "@pulsedesk/core";

export const dynamic = "force-dynamic";

export default async function ReviewPage() {
  const user = await currentUser();
  const creatives = await prisma.creative.findMany({ include: { topic: true, renders: true, claims: { include: { claim: true } } }, orderBy: { updatedAt: "desc" } });
  return (
    <>
      <h1>Review</h1>
      {creatives.map((creative) => (
        <article className="panel" key={creative.id} style={{ marginBottom: "1rem" }}>
          <div className="grid">
            <div>
              {creative.renders[0] ? <video className="watch-player" controls playsInline preload="none" poster={`/media/${creative.slug}.jpg`} src={`/media/${creative.slug}.mp4`} /> : <p>No render yet.</p>}
            </div>
            <div>
              <h2>{creative.headline}</h2>
              <p>Status {creative.status} · version {creative.version} · {creative.commercial ? "commercial" : "editorial"}</p>
              <p>{creative.transcript}</p>
              <ul>{creative.claims.map((row) => <li key={row.claimId}>{row.claim.text} · {row.claim.reviewState}</li>)}</ul>
              <p>Asset licence: original caption cards, DejaVu Sans, no stock footage.</p>
              <p>Destination host: {creative.commercial ? "shop.example" : "none"}</p>
              <p>Channel preview: export-only package. External posting is off.</p>
              {user && can(user.role, "approve_content") && creative.status === "awaiting_review" ? (
                <form method="post" action="/api/studio/approve">
                  <input type="hidden" name="creativeId" value={creative.id} />
                  <input type="hidden" name="version" value={creative.version} />
                  <button className="btn" name="decision" value="approve" type="submit">Approve</button>{" "}
                  <button className="btn" name="decision" value="reject" type="submit">Reject</button>{" "}
                  <button className="btn" name="decision" value="changes" type="submit">Request changes</button>
                </form>
              ) : null}
            </div>
          </div>
        </article>
      ))}
    </>
  );
}
