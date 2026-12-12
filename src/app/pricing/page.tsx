import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Pricing, CertifyVid",
  description:
    "CertifyVid pricing: your first certificate is free, then Rs 99 per certificate, Rs 300 a month for unlimited certificates, or Rs 1,999 once for lifetime access. Watching and taking the test is free.",
};

const TIERS = [
  {
    name: "Per certificate",
    price: "₹99",
    per: "per certificate",
    points: [
      "One verified certificate",
      "After your free certificate",
      "Public verify page with QR code",
    ],
    highlight: false,
  },
  {
    name: "Unlimited monthly",
    price: "₹300",
    per: "per month",
    points: [
      "Unlimited certificates",
      "Every video you pass, covered",
      "Cancel anytime",
    ],
    highlight: true,
  },
  {
    name: "Lifetime",
    price: "₹1,999",
    per: "one time",
    points: [
      "Unlimited certificates forever",
      "One payment, no monthly bill",
      "Every video you pass, covered",
    ],
    highlight: false,
  },
];

export default function PricingPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <h1 className="font-serif text-4xl sm:text-5xl">Simple pricing.</h1>
      <p className="mt-4 max-w-2xl leading-relaxed text-ink-soft">
        Watching a video and taking the test is free. Your first certificate
        is free too, one per account. After that, you pay only to claim a
        certificate, or to get unlimited certificates.
      </p>

      <div className="mt-8 rounded-2xl border-2 border-leaf bg-white p-6">
        <p className="text-xs font-semibold tracking-[0.2em] text-leaf">
          START FREE
        </p>
        <h2 className="mt-2 text-xl font-semibold">
          Your first certificate is free
        </h2>
        <p className="mt-2 max-w-2xl leading-relaxed text-ink-soft">
          Every account gets one free certificate, ever. Pass your first test
          and claim it at no cost. The prices below apply only after that free
          certificate has been used.
        </p>
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {TIERS.map((tier) => (
          <article
            key={tier.name}
            className={`rounded-2xl border-2 bg-white p-6 ${
              tier.highlight ? "border-leaf" : "border-line"
            }`}
          >
            {tier.highlight && (
              <p className="text-xs font-semibold tracking-[0.2em] text-leaf">
                MOST POPULAR
              </p>
            )}
            <h2 className="mt-2 text-xl font-semibold">{tier.name}</h2>
            <p className="mt-4 font-mono text-4xl font-semibold text-leaf">
              {tier.price}
            </p>
            <p className="mt-1 text-sm text-muted">{tier.per}</p>
            <ul className="mt-6 space-y-2 text-ink-soft">
              {tier.points.map((point) => (
                <li key={point} className="leading-relaxed">
                  {point}
                </li>
              ))}
            </ul>
            <Link
              href="/#overview"
              className="mt-8 inline-block rounded-full bg-leaf px-6 py-3 font-medium text-white hover:bg-leaf-dark"
            >
              Start learning
            </Link>
          </article>
        ))}
      </div>

      <p className="mt-10 leading-relaxed text-ink-soft">
        Payments are not live yet. These are the prices when payments launch,
        after your one free certificate. No payment is taken right now, so
        there is nothing to refund yet.
      </p>
      <p className="mt-3 leading-relaxed text-ink-soft">
        Prices are in Indian rupees. A certificate is issued only when you pass
        the timed test, and it is not an academic degree or an accredited
        qualification. See the{" "}
        <Link href="/terms" className="font-medium text-leaf hover:text-leaf-dark">
          Terms of Use
        </Link>{" "}
        for the full rules.
      </p>
    </div>
  );
}
