import { useNavigate } from "react-router-dom";
import {
  HeartPulse,
  Brain,
  ShieldCheck,
  Microscope,
  Tags,
  CheckCircle2,
  ArrowRight,
  Stethoscope,
} from "lucide-react";
import { Button } from "./ui/button";

export function LandingPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Nav */}
      <nav className="fixed top-0 inset-x-0 z-50 border-b border-white/10 bg-background/80 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="size-9 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-lg shadow-primary/20">
              <HeartPulse className="size-5 text-white" />
            </div>
            <span className="text-xl font-bold bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent">
              ClinAxion
            </span>
          </div>
          <Button
            onClick={() => navigate("/login")}
            className="bg-gradient-to-r from-primary to-accent hover:opacity-90 shadow-md shadow-primary/20"
          >
            Sign In
            <ArrowRight className="size-4 ml-2" />
          </Button>
        </div>
      </nav>

      {/* Hero */}
      <section className="pt-40 pb-24 px-6 text-center">
        <div className="max-w-4xl mx-auto">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-primary/30 bg-primary/10 text-primary text-sm font-medium mb-8">
            <Stethoscope className="size-4" />
            Medical &amp; Dental AI Data Solutions
          </div>
          <h1 className="text-5xl sm:text-6xl font-extrabold leading-tight mb-6">
            Precision Annotation for{" "}
            <span className="bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent">
              Medical &amp; Dental AI
            </span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed">
            ClinAxion delivers expert-reviewed annotation and labeling for radiology, pathology,
            and dental imaging — accelerating the training of clinical AI models with trustworthy,
            HIPAA-compliant datasets.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button
              size="lg"
              onClick={() => navigate("/login")}
              className="h-14 px-8 text-lg bg-gradient-to-r from-primary to-accent hover:opacity-90 shadow-xl shadow-primary/30"
            >
              Get Started
              <ArrowRight className="size-5 ml-2" />
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="h-14 px-8 text-lg border-white/20 hover:bg-white/5"
            >
              Learn More
            </Button>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-12 border-y border-white/10 bg-white/[0.02]">
        <div className="max-w-5xl mx-auto px-6 grid grid-cols-2 sm:grid-cols-4 gap-8 text-center">
          {[
            { value: "500K+", label: "Images Annotated" },
            { value: "99.2%", label: "Accuracy Rate" },
            { value: "50+", label: "Clinical Specialties" },
            { value: "HIPAA", label: "Compliant" },
          ].map((stat) => (
            <div key={stat.label}>
              <p className="text-3xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                {stat.value}
              </p>
              <p className="text-sm text-muted-foreground mt-1">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Services */}
      <section className="py-24 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold mb-4">Built for Clinical AI Teams</h2>
            <p className="text-muted-foreground text-lg max-w-xl mx-auto">
              End-to-end annotation services covering the full spectrum of medical and dental imaging modalities.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                icon: Brain,
                title: "Radiology Annotation",
                desc: "Bounding boxes, segmentation masks, and landmark labeling for CT, MRI, PET, and X-ray images.",
              },
              {
                icon: Microscope,
                title: "Pathology Labeling",
                desc: "Cell-level annotation on whole-slide images for oncology, histopathology, and cytology workflows.",
              },
              {
                icon: Stethoscope,
                title: "Dental Imaging",
                desc: "Tooth segmentation, caries detection, and periapical annotation for dental panoramic and bitewing X-rays.",
              },
              {
                icon: Tags,
                title: "Multi-modal Datasets",
                desc: "Structured labeling pipelines that combine imaging, clinical notes, and DICOM metadata into unified training sets.",
              },
              {
                icon: ShieldCheck,
                title: "HIPAA-Compliant Workflow",
                desc: "End-to-end de-identification, secure data handling, and audit trails that satisfy HIPAA and GDPR requirements.",
              },
              {
                icon: CheckCircle2,
                title: "Quality Assurance",
                desc: "Multi-tier review by credentialed clinicians and domain experts to guarantee annotation accuracy above 99%.",
              },
            ].map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="rounded-2xl border border-white/10 bg-gradient-to-br from-card to-card/50 p-6 hover:border-primary/30 transition-colors"
              >
                <div className="size-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4">
                  <Icon className="size-6 text-primary" />
                </div>
                <h3 className="text-lg font-semibold mb-2">{title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-24 px-6 bg-white/[0.02] border-y border-white/10">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl sm:text-4xl font-bold mb-4">How It Works</h2>
          <p className="text-muted-foreground text-lg mb-16 max-w-xl mx-auto">
            From raw imaging data to production-ready labeled datasets in four steps.
          </p>
          <div className="grid sm:grid-cols-4 gap-8">
            {[
              { step: "01", title: "Upload Data", desc: "Securely transfer DICOM or JPEG imaging datasets via our encrypted portal." },
              { step: "02", title: "Define Labels", desc: "Configure annotation schemas, label taxonomies, and quality thresholds." },
              { step: "03", title: "Expert Review", desc: "Credentialed annotators label and peer-review every image in your dataset." },
              { step: "04", title: "Export & Integrate", desc: "Receive validated datasets in COCO, Pascal VOC, or custom formats." },
            ].map(({ step, title, desc }) => (
              <div key={step} className="flex flex-col items-center text-center">
                <div className="size-14 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white font-bold text-lg mb-4 shadow-lg shadow-primary/20">
                  {step}
                </div>
                <h3 className="font-semibold mb-2">{title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-6 text-center">
        <div className="max-w-2xl mx-auto">
          <div className="size-16 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-xl shadow-primary/30">
            <HeartPulse className="size-8 text-white" />
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold mb-4">
            Ready to accelerate your clinical AI?
          </h2>
          <p className="text-muted-foreground text-lg mb-8">
            Join healthcare AI teams that rely on ClinAxion for high-quality, clinician-reviewed annotation.
          </p>
          <Button
            size="lg"
            onClick={() => navigate("/login")}
            className="h-14 px-10 text-lg bg-gradient-to-r from-primary to-accent hover:opacity-90 shadow-xl shadow-primary/30"
          >
            Get Started Today
            <ArrowRight className="size-5 ml-2" />
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 py-8 px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <HeartPulse className="size-4 text-primary" />
            <span className="font-semibold text-foreground">ClinAxion</span>
            <span>— Medical &amp; Dental Data Annotation</span>
          </div>
          <p>© {new Date().getFullYear()} ClinAxion. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
