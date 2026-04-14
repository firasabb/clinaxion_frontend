import { useNavigate } from "react-router-dom";
import { HeartPulse, ArrowLeft } from "lucide-react";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold text-foreground">{title}</h2>
      <div className="text-sm text-muted-foreground leading-relaxed space-y-2">{children}</div>
    </section>
  );
}

export function PrivacyPolicy() {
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
          <h1 className="text-3xl font-bold text-foreground">Privacy Policy</h1>
          <p className="text-sm text-muted-foreground">Last updated: April 9, 2026</p>
        </div>

        <div className="space-y-8">
          <Section title="1. Introduction">
            <p>
              ClinAxion ("we", "our", or "us") operates a medical and dental data annotation and labeling platform.
              This Privacy Policy explains how we collect, use, disclose, and safeguard your personal information when
              you access or use our services.
            </p>
            <p>
              By using ClinAxion, you agree to the collection and use of information in accordance with this policy.
              If you do not agree, please do not use our platform.
            </p>
          </Section>

          <Section title="2. Information We Collect">
            <p>We collect the following categories of information:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li><strong className="text-foreground">Account data:</strong> Name, email address, phone number, specialty, and credentials provided during registration.</li>
              <li><strong className="text-foreground">Work data:</strong> Annotation submissions, task activity, confidence scores, and review decisions.</li>
              <li><strong className="text-foreground">Technical data:</strong> IP address, browser type, device information, and usage logs.</li>
              <li><strong className="text-foreground">Health-related data:</strong> De-identified medical or dental images and associated metadata uploaded as part of annotation projects.</li>
            </ul>
          </Section>

          <Section title="3. How We Use Your Information">
            <ul className="list-disc pl-5 space-y-1">
              <li>To provide, operate, and improve the platform and its features.</li>
              <li>To assign tasks, track progress, and facilitate QA workflows.</li>
              <li>To communicate with you regarding your account, tasks, or policy updates.</li>
              <li>To ensure compliance with applicable laws, including HIPAA where relevant.</li>
              <li>To detect and prevent fraudulent or unauthorized activity.</li>
            </ul>
          </Section>

          <Section title="4. Data Sharing and Disclosure">
            <p>
              We do not sell your personal information. We may share information with:
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li><strong className="text-foreground">Project clients:</strong> Aggregated annotation results and quality metrics as required by the project scope.</li>
              <li><strong className="text-foreground">Service providers:</strong> Cloud storage, authentication, and infrastructure vendors bound by data processing agreements.</li>
              <li><strong className="text-foreground">Legal authorities:</strong> When required by law, regulation, or valid legal process.</li>
            </ul>
          </Section>

          <Section title="5. Data Security">
            <p>
              We implement industry-standard technical and organizational measures to protect your data, including
              encryption in transit (TLS), encryption at rest, role-based access controls, and audit logging.
              However, no method of transmission over the internet is 100% secure.
            </p>
          </Section>

          <Section title="6. Data Retention">
            <p>
              We retain your account data for as long as your account is active or as needed to provide services.
              Annotation work data is retained per the terms of the applicable project contract. You may request
              deletion of your personal data by contacting us at the address below.
            </p>
          </Section>

          <Section title="7. Your Rights">
            <p>Depending on your jurisdiction, you may have the right to:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Access the personal data we hold about you.</li>
              <li>Request correction of inaccurate data.</li>
              <li>Request deletion of your personal data.</li>
              <li>Object to or restrict certain processing activities.</li>
              <li>Port your data to another provider.</li>
            </ul>
            <p>To exercise any of these rights, contact us at <span className="text-primary">admin@clinaxion.com</span>.</p>
          </Section>

          <Section title="8. Changes to This Policy">
            <p>
              We may update this Privacy Policy periodically. We will notify you of material changes by posting the
              new policy on this page and updating the "Last updated" date. Your continued use of the platform after
              changes constitutes acceptance of the revised policy.
            </p>
          </Section>

          <Section title="9. Contact Us">
            <p>
              Quetab LLC (DBA: ClinAxion)<br />
              867 Boylston St, Boston MA 02116<br />
              Phone: <span className="text-primary">+1 617 863 7116</span><br />
              Email: <span className="text-primary">admin@clinaxion.com</span>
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
