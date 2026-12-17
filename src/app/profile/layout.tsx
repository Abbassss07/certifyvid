import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Your profile, CertifyVid",
  description: "Your CertifyVid certificates, watch progress, and tests taken.",
};

export default function ProfileLayout({ children }: { children: React.ReactNode }) {
  return children;
}
