import { useNavigate } from "react-router-dom";
import { HeartPulse, ArrowLeft, ShieldCheck } from "lucide-react";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold text-foreground">{title}</h2>
      <div className="text-sm text-muted-foreground leading-relaxed space-y-2">{children}</div>
    </section>
  );
}

export function HipaaNotice() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Nav */}
      <nav className="sticky top-0 z-50 border-b border-white/10 bg-background/80 backdrop-blur-md">
        <div className="max-w-3xl mx-auto px-6 h-14 flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="size-4" />
            Back
          </button>
          <span className="text-white/20 select-none">/</span>
          <div className="flex items-center gap-2">
            <div className="size-6 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center">
              <HeartPulse className="size-3.5 text-white" />
            </div>
            <span className="text-sm font-semibold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              ClinAxion
            </span>
          </div>
        </div>
      </nav>

      <main className="max-w-3xl mx-auto px-6 py-12 space-y-10">
        {/* Header */}
        <div className="space-y-2">
          <div className="flex items-center gap-3 mb-4">
            <div className="size-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center">
              <ShieldCheck className="size-6 text-emerald-400" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-foreground">HIPAA Notice of Privacy Practices</h1>
              <p className="text-sm text-muted-foreground mt-0.5">Last updated: April 9, 2026</p>
            </div>
          </div>

          {/* Important notice banner */}
          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-5 py-4">
            <p className="text-sm font-medium text-emerald-400 mb-1">Important Notice</p>
            <p className="text-xs text-muted-foreground leading-relaxed">
              This Notice describes how health information about you may be used and disclosed and how you can get
              access to this information. <strong className="text-foreground">Please review it carefully.</strong>
            </p>
          </div>
        </div>

        <div className="space-y-8">
          <Section title="1. Our Commitment to Your Privacy">
            <p>
              ClinAxion is committed to protecting the privacy of any Protected Health Information (PHI) that may be
              processed through our platform. We are required by the Health Insurance Portability and Accountability
              Act of 1996 (HIPAA) and its implementing regulations to maintain the privacy of PHI and to provide you
              with notice of our legal duties and privacy practices.
            </p>
            <p>
              ClinAxion functions as a <strong className="text-foreground">Business Associate</strong> under HIPAA
              when processing PHI on behalf of Covered Entities (e.g., hospitals, clinics, or health plans). All PHI
              handled through our platform is governed by executed Business Associate Agreements (BAAs).
            </p>
          </Section>

          <Section title="2. Types of Health Information We Handle">
            <p>
              In the course of providing annotation and labeling services, ClinAxion may process:
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>De-identified medical and dental images (X-rays, CT scans, MRI, fundus images, histopathology slides).</li>
              <li>Radiology reports and clinical notes used as annotation reference material.</li>
              <li>Metadata associated with imaging studies (modality, body part, study date).</li>
            </ul>
            <p>
              ClinAxion's standard operating procedure requires that all data uploaded to the platform be
              de-identified in accordance with HIPAA's Safe Harbor or Expert Determination standards
              (45 CFR § 164.514) prior to upload, unless a BAA is in place.
            </p>
          </Section>

          <Section title="3. How We Use and Disclose Health Information">
            <p>
              We use and disclose PHI only as permitted or required under HIPAA:
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li><strong className="text-foreground">For annotation services:</strong> To provide the contracted data labeling, quality assurance, and dataset management services.</li>
              <li><strong className="text-foreground">For operations:</strong> For internal training, quality improvement, and platform security, in a manner consistent with HIPAA requirements.</li>
              <li><strong className="text-foreground">As required by law:</strong> To comply with legal obligations, court orders, or governmental authority.</li>
              <li><strong className="text-foreground">For research:</strong> Only with proper authorization or under an Institutional Review Board (IRB) waiver.</li>
            </ul>
            <p>
              We will not use or disclose PHI for marketing or commercial purposes, or sell PHI to third parties.
            </p>
          </Section>

          <Section title="4. Safeguards We Maintain">
            <p>
              ClinAxion implements and maintains administrative, physical, and technical safeguards required by the
              HIPAA Security Rule (45 CFR Part 164, Subpart C), including:
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>End-to-end encryption of PHI in transit (TLS 1.2+) and at rest (AES-256).</li>
              <li>Role-based access controls ensuring only authorized personnel access PHI.</li>
              <li>Audit logs tracking all access and modification of PHI.</li>
              <li>Annual workforce HIPAA training and background checks for personnel with PHI access.</li>
              <li>Incident response and breach notification procedures per 45 CFR §§ 164.400–414.</li>
            </ul>
          </Section>

          <Section title="5. Breach Notification">
            <p>
              In the event of a breach of unsecured PHI, ClinAxion will notify the affected Covered Entity without
              unreasonable delay and no later than 60 days following discovery of the breach, as required by the
              HIPAA Breach Notification Rule (45 CFR §§ 164.400–414). The notification will include:
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>A description of what occurred and the PHI involved.</li>
              <li>The steps individuals should take to protect themselves.</li>
              <li>Steps ClinAxion is taking to investigate and mitigate the breach.</li>
              <li>Contact information for affected individuals to ask questions.</li>
            </ul>
          </Section>

          <Section title="6. Your Rights Regarding Health Information">
            <p>
              As a data subject whose PHI may be processed, you have the following rights (subject to the terms of
              your relationship with the applicable Covered Entity):
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li><strong className="text-foreground">Right to access:</strong> Request a copy of your PHI in our possession.</li>
              <li><strong className="text-foreground">Right to amendment:</strong> Request correction of inaccurate or incomplete PHI.</li>
              <li><strong className="text-foreground">Right to accounting of disclosures:</strong> Request a list of disclosures of your PHI.</li>
              <li><strong className="text-foreground">Right to restriction:</strong> Request restrictions on how your PHI is used or disclosed.</li>
              <li><strong className="text-foreground">Right to confidential communications:</strong> Request communications through alternate means.</li>
              <li><strong className="text-foreground">Right to complain:</strong> File a complaint with us or with the U.S. Department of Health and Human Services (HHS).</li>
            </ul>
            <p>
              To exercise any of these rights, contact our Privacy Officer at{" "}
              <span className="text-primary">hipaa@clinaxion.com</span>. We will not retaliate against you for
              filing a complaint.
            </p>
          </Section>

          <Section title="7. Business Associate Agreements">
            <p>
              Covered Entities that wish to use ClinAxion's services for projects involving PHI must execute a
              Business Associate Agreement (BAA) prior to uploading any protected health information. To request a
              BAA, contact us at <span className="text-primary">admin@clinaxion.com</span>.
            </p>
          </Section>

          <Section title="8. Changes to This Notice">
            <p>
              ClinAxion reserves the right to change this Notice at any time. We will provide notice of material
              changes on our platform and update the "Last updated" date. The revised Notice will apply to all PHI
              we maintain at that time.
            </p>
          </Section>

          <Section title="9. Contact Our Privacy Officer">
            <p>
              For questions, concerns, or to exercise your rights under HIPAA:
            </p>
            <p>
              Quetab LLC (DBA: ClinAxion) &mdash; HIPAA Privacy Officer<br />
              867 Boylston St, Boston MA 02116<br />
              Phone: <span className="text-primary">+1 617 863 7116</span><br />
              Email: <span className="text-primary">admin@clinaxion.com</span><br />
              U.S. Department of Health &amp; Human Services Office for Civil Rights:{" "}
              <span className="text-primary">hhs.gov/ocr/privacy</span>
            </p>
          </Section>
        </div>
      </main>

      <footer className="border-t border-white/10 py-6">
        <p className="text-center text-xs text-muted-foreground">
          &copy; {new Date().getFullYear()} Quetab LLC DBA ClinAxion. All rights reserved.
        </p>
      </footer>
    </div>
  );
}
