export type RouteReplay = {
  impressions: number;
  landings: number;
  displayIncomeMinor: number;
  merchantClicks: number;
  confirmedCommissionMinor: number;
  reversalMinor: number;
  costMinor: number;
};

export type Contribution = {
  revenueMinor: number;
  costMinor: number;
  contributionMinor: number;
  siteVisits: number;
};

export function siteContribution(input: RouteReplay): Contribution {
  const revenueMinor = input.displayIncomeMinor + input.confirmedCommissionMinor - input.reversalMinor;
  return {
    revenueMinor,
    costMinor: input.costMinor,
    contributionMinor: revenueMinor - input.costMinor,
    siteVisits: input.landings,
  };
}

export function directContribution(input: Omit<RouteReplay, "landings" | "displayIncomeMinor">): Contribution {
  const revenueMinor = input.confirmedCommissionMinor - input.reversalMinor;
  return {
    revenueMinor,
    costMinor: input.costMinor,
    contributionMinor: revenueMinor - input.costMinor,
    siteVisits: 0,
  };
}

export const SECTION_16_SITE: RouteReplay = {
  impressions: 1000,
  landings: 100,
  displayIncomeMinor: 100,
  merchantClicks: 20,
  confirmedCommissionMinor: 600,
  reversalMinor: 100,
  costMinor: 200,
};

export const SECTION_16_DIRECT = {
  impressions: 1000,
  merchantClicks: 30,
  confirmedCommissionMinor: 500,
  reversalMinor: 0,
  costMinor: 200,
};

export function section16Totals() {
  const site = siteContribution(SECTION_16_SITE);
  const direct = directContribution(SECTION_16_DIRECT);
  return {
    site,
    direct,
    totalContributionMinor: site.contributionMinor + direct.contributionMinor,
    significant: false,
  };
}

export function expectedContributionPerThousand(input: {
  route: "site" | "direct";
  expectedLandings: number | null;
  displayPerLandingMinor: number | null;
  outboundClicksPerLanding: number | null;
  affiliatePerClickMinor: number | null;
  directClicks: number | null;
  directPerClickMinor: number | null;
  costMinor: number | null;
}): number | null {
  if (input.costMinor === null) return null;
  if (input.route === "site") {
    if (
      input.expectedLandings === null ||
      input.displayPerLandingMinor === null ||
      input.outboundClicksPerLanding === null ||
      input.affiliatePerClickMinor === null
    ) {
      return null;
    }
    const revenue =
      input.expectedLandings * input.displayPerLandingMinor +
      input.expectedLandings * input.outboundClicksPerLanding * input.affiliatePerClickMinor;
    return revenue - input.costMinor;
  }
  if (input.directClicks === null || input.directPerClickMinor === null) return null;
  return input.directClicks * input.directPerClickMinor - input.costMinor;
}

export function preferSiteWhenInconclusive(site: number | null, direct: number | null): "site" | "direct" | "unknown" {
  if (site === null && direct === null) return "unknown";
  if (site === null) return "unknown";
  if (direct === null) return "site";
  if (Math.abs(site - direct) < 50) return "site";
  return site >= direct ? "site" : "direct";
}
