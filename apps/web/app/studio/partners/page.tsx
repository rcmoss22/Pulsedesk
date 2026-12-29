import { prisma } from "@pulsedesk/db";

export const dynamic = "force-dynamic";

export default async function PartnersPage() {
  const partners = await prisma.partner.findMany({ include: { offers: true } });
  return (
    <>
      <h1>Partners</h1>
      {partners.map((partner) => (
        <article className="panel" key={partner.id}>
          <h2>{partner.name}</h2>
          <p>Approved host {partner.host}</p>
          {partner.offers.map((offer) => (
            <p key={offer.id}>{offer.status} · {offer.terms} · {offer.region} · {offer.startsAt.toISOString().slice(0, 10)} to {offer.endsAt.toISOString().slice(0, 10)} · {offer.disclosure}</p>
          ))}
        </article>
      ))}
    </>
  );
}
