import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Verify a certificate, CertifyVid",
  description: "Enter a CertifyVid verification ID to check whether a certificate is real.",
};

export default function VerifyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
