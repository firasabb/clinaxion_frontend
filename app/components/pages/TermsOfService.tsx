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

export function TermsOfService() {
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
          <h1 className="text-3xl font-bold text-foreground">Terms of Service</h1>
          <p className="text-sm text-muted-foreground">Last updated: April 9, 2026</p>
        </div>

        <div className="space-y-8">
          <Section title="1. Acceptance of Terms">
            <p>
              By accessing or using ClinAxion's platform ("Service"), you agree to be bound by these Terms of Service
              ("Terms"). If you are using the Service on behalf of an organization, you represent that you have
              authority to bind that organization to these Terms.
            </p>
            <p>
              If you do not agree to these Terms, you must discontinue use of the Service immediately.
            </p>
          </Section>

          <Section title="2. Description of Service">
            <p>
              ClinAxion provides a collaborative platform for medical and dental data annotation, labeling, quality
              assurance, and dataset management. The Service is intended for use by qualified healthcare professionals,
              data scientists, and researchers under appropriate institutional oversight.
            </p>
          </Section>

          <Section title="3. Eligibility">
            <ul className="list-disc pl-5 space-y-1">
              <li>You must be at least 18 years of age to use this Service.</li>
              <li>You must have the legal capacity to enter into a binding agreement.</li>
              <li>Your access must comply with all applicable laws and regulations in your jurisdiction.</li>
              <li>You are responsible for ensuring that your use complies with your employer's or institution's policies.</li>
            </ul>
          </Section>

          <Section title="4. User Accounts">
            <p>
              You are responsible for maintaining the confidentiality of your login credentials. You agree to notify
              us immediately at <span className="text-primary">support@clinaxion.com</span> of any unauthorized access
              to your account. ClinAxion is not liable for losses resulting from unauthorized use of your credentials.
            </p>
          </Section>

          <Section title="5. Acceptable Use">
            <p>You agree not to:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Upload patient-identifiable health information without proper de-identification or authorization.</li>
              <li>Reverse-engineer, decompile, or attempt to extract source code from the platform.</li>
              <li>Use the Service for any unlawful purpose or in violation of any regulations.</li>
              <li>Introduce malicious code, viruses, or any software that may harm the platform or other users.</li>
              <li>Misrepresent your credentials, qualifications, or annotation work.</li>
              <li>Share your account credentials with unauthorized individuals.</li>
            </ul>
          </Section>

          <Section title="6. Intellectual Property">
            <p>
              All platform code, design, trademarks, and proprietary workflows are owned by ClinAxion Inc. and are
              protected by applicable intellectual property laws. You retain ownership of data you upload, but grant
              ClinAxion a limited license to process that data as necessary to provide the Service.
            </p>
          </Section>

          <Section title="7. Annotation Work and Quality Standards">
            <p>
              Annotation work submitted through the platform must meet the quality standards defined by each project.
              ClinAxion reserves the right to reject, flag, or request revision of work that does not meet these
              standards. Repeated low-quality submissions may result in account suspension.
            </p>
          </Section>

          <Section title="8. Disclaimers">
            <p>
              The Service is provided "as is" and "as available" without warranties of any kind, express or implied.
              ClinAxion does not warrant that the Service will be uninterrupted, error-free, or suitable for any
              particular clinical purpose. Annotation outputs are not a substitute for professional medical judgment.
            </p>
          </Section>

          <Section title="9. Limitation of Liability">
            <p>
              To the maximum extent permitted by law, ClinAxion shall not be liable for any indirect, incidental,
              special, consequential, or punitive damages arising from your use of the Service, even if we have been
              advised of the possibility of such damages. Our total liability shall not exceed the amount paid by you
              to ClinAxion in the twelve months preceding the claim.
            </p>
          </Section>

          <Section title="10. Termination">
            <p>
              ClinAxion may suspend or terminate your access at any time for violation of these Terms or for any other
              reason at our sole discretion. You may terminate your account by contacting us. Termination does not
              relieve you of obligations incurred prior to termination.
            </p>
          </Section>

          <Section title="11. Governing Law">
            <p>
              These Terms are governed by the laws of the Commonwealth of Massachusetts, USA, without regard to its
              conflict of law provisions. Any disputes shall be resolved exclusively in the courts located in
              Boston, Massachusetts.
            </p>
          </Section>

          <Section title="12. Changes to These Terms">
            <p>
              We may revise these Terms at any time. Material changes will be communicated via email or a prominent
              notice on the platform. Your continued use after the effective date constitutes acceptance.
            </p>
          </Section>

          <Section title="13. Contact">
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
