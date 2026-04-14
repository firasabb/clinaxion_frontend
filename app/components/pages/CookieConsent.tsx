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

function CookieTable({ rows }: { rows: { name: string; purpose: string; duration: string; type: string }[] }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-white/10">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-white/10 bg-white/5">
            <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Cookie</th>
            <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Purpose</th>
            <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Duration</th>
            <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Type</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/10">
          {rows.map((row) => (
            <tr key={row.name} className="hover:bg-white/5 transition-colors">
              <td className="px-4 py-3 font-mono text-xs text-foreground">{row.name}</td>
              <td className="px-4 py-3 text-muted-foreground">{row.purpose}</td>
              <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">{row.duration}</td>
              <td className="px-4 py-3">
                <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${
                  row.type === "Essential"   ? "bg-emerald-500/10 text-emerald-400" :
                  row.type === "Analytics"   ? "bg-blue-500/10 text-blue-400" :
                  row.type === "Functional"  ? "bg-violet-500/10 text-violet-400" :
                  "bg-amber-500/10 text-amber-400"
                }`}>
                  {row.type}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function CookieConsent() {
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
          <h1 className="text-3xl font-bold text-foreground">Cookie Policy</h1>
          <p className="text-sm text-muted-foreground">Last updated: April 9, 2026</p>
        </div>

        <div className="space-y-8">
          <Section title="1. What Are Cookies?">
            <p>
              Cookies are small text files placed on your device by a website. They are widely used to make websites
              work efficiently and to provide information to the site owner. ClinAxion uses cookies and similar
              technologies (such as localStorage and sessionStorage) to operate the platform and improve your experience.
            </p>
          </Section>

          <Section title="2. Cookies We Use">
            <CookieTable rows={[
              { name: "ClinAxion-auth",    purpose: "Stores your authentication token and session state", duration: "Session / 30 days", type: "Essential" },
              { name: "ClinAxion-data",    purpose: "Caches user profile data locally for faster access",  duration: "30 days",           type: "Functional" },
              { name: "_ga",               purpose: "Google Analytics — distinguishes unique users",        duration: "2 years",           type: "Analytics" },
              { name: "_ga_*",             purpose: "Google Analytics — maintains session state",           duration: "2 years",           type: "Analytics" },
              { name: "cookie_consent",    purpose: "Records your cookie consent preferences",              duration: "1 year",            type: "Essential" },
            ]} />
          </Section>

          <Section title="3. Cookie Categories">
            <ul className="list-disc pl-5 space-y-2">
              <li>
                <strong className="text-foreground">Essential cookies</strong> are strictly necessary for the platform to function. They enable authentication and security features. You cannot opt out of these without affecting core functionality.
              </li>
              <li>
                <strong className="text-foreground">Functional cookies</strong> remember your preferences and settings to personalize your experience (e.g., caching your profile data).
              </li>
              <li>
                <strong className="text-foreground">Analytics cookies</strong> help us understand how users interact with the platform so we can improve it. All data collected is aggregated and anonymized.
              </li>
            </ul>
          </Section>

          <Section title="4. Your Choices">
            <p>
              You can control cookies through your browser settings. Most browsers allow you to refuse cookies or
              delete them after they've been set. Please note that disabling essential cookies will affect the
              platform's ability to authenticate you and maintain your session.
            </p>
            <p>
              For analytics cookies, you may opt out by enabling "Do Not Track" in your browser or by using the
              Google Analytics opt-out browser add-on at{" "}
              <span className="text-primary">tools.google.com/dlpage/gaoptout</span>.
            </p>
          </Section>

          <Section title="5. Third-Party Cookies">
            <p>
              Some features of the platform may embed content from third parties (e.g., analytics providers). These
              third parties may set their own cookies on your device. ClinAxion does not control third-party cookies
              and recommends reviewing the privacy policies of those providers.
            </p>
          </Section>

          <Section title="6. Changes to This Policy">
            <p>
              We may update this Cookie Policy from time to time. Any changes will be posted on this page with an
              updated "Last updated" date. Continued use of the platform following any changes constitutes your
              acceptance of the revised policy.
            </p>
          </Section>

          <Section title="7. Contact">
            <p>
              If you have any questions about our use of cookies, please contact:<br />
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
