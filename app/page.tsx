import Link from "next/link";
import {
  SignedIn,
  SignedOut,
  SignInButton,
  SignUpButton,
  UserButton,
} from "@clerk/nextjs";

export default function Landing() {
  return (
    <div className="landing">
      {/* top nav */}
      <nav className="landing-nav">
        <div className="brand">
          <span className="brand-mark">✦</span>
          <span className="brand-name">Thinkpiece</span>
        </div>
        <div className="landing-nav-right">
          <SignedOut>
            <SignInButton mode="modal">
              <button className="btn btn-ghost btn-on-dark">Sign in</button>
            </SignInButton>
            <SignUpButton mode="modal">
              <button className="btn btn-primary">Get started</button>
            </SignUpButton>
          </SignedOut>
          <SignedIn>
            <Link href="/app" className="btn btn-primary">
              Open the assessor →
            </Link>
            <UserButton afterSignOutUrl="/" />
          </SignedIn>
        </div>
      </nav>

      {/* hero */}
      <header className="hero">
        <h1 className="hero-title">
          Check what students <span className="hero-accent">actually understand</span>{" "}
          about their own essays.
        </h1>
        <p className="hero-sub">
          Thinkpiece reads an essay, asks Bloom&apos;s-Taxonomy critical-thinking
          questions tailored to it, then gives scored, constructive feedback on the
          student&apos;s reasoning — not their spelling.
        </p>
        <div className="hero-cta">
          <SignedOut>
            <SignUpButton mode="modal">
              <button className="btn btn-primary btn-lg">Get started free →</button>
            </SignUpButton>
            <SignInButton mode="modal">
              <button className="btn btn-ghost btn-on-dark btn-lg">
                I already have an account
              </button>
            </SignInButton>
          </SignedOut>
          <SignedIn>
            <Link href="/app" className="btn btn-primary btn-lg">
              Open the assessor →
            </Link>
          </SignedIn>
        </div>
        <p className="hero-sample">
          <a href="/sample-report.pdf" download="thinkpiece-sample-report.pdf">
            ↓ Download a sample feedback report (PDF)
          </a>
        </p>
      </header>

      {/* content panel */}
      <main className="landing-main">
        <section className="card about">
          <h2 className="about-title">How it works</h2>
          <div className="how-grid">
            <div className="how-step">
              <span className="how-num">1</span>
              <p>Paste the student&apos;s essay.</p>
            </div>
            <div className="how-step">
              <span className="how-num">2</span>
              <p>The AI writes 4–5 questions tied to that specific essay.</p>
            </div>
            <div className="how-step">
              <span className="how-num">3</span>
              <p>The student answers in their own words.</p>
            </div>
            <div className="how-step">
              <span className="how-num">4</span>
              <p>The AI scores the thinking and explains why.</p>
            </div>
          </div>
        </section>

        <section className="card about">
          <span className="about-eyebrow">Methodology — Bloom&apos;s Taxonomy</span>
          <p className="about-text">
            Questions are anchored in <strong>Bloom&apos;s Taxonomy</strong> and
            weighted toward the higher-order levels, where critical thinking lives:
          </p>
          <div className="bloom-row">
            <span className="bloom-chip bloom-lower">Remember</span>
            <span className="bloom-chip bloom-lower">Understand</span>
            <span className="bloom-chip bloom-lower">Apply</span>
            <span className="bloom-chip bloom-higher">Analyse</span>
            <span className="bloom-chip bloom-higher">Evaluate</span>
            <span className="bloom-chip bloom-higher">Create</span>
          </div>
          <p className="about-note">
            At most one lower-level question per essay; the rest target analyse,
            evaluate and create.
          </p>
        </section>

        <section className="card about">
          <span className="about-eyebrow">Scoring rubric</span>
          <p className="about-text">
            Each answer is rated <strong>0–5</strong> for the depth of reasoning, use
            of evidence from the essay, and awareness of other viewpoints. Those
            combine into an overall percentage and one of four understanding levels:
          </p>
          <div className="rubric">
            <div className="rubric-row">
              <span className="level-badge tone-emerging">Emerging</span>
              <span className="rubric-desc">
                Mostly restates the question or essay; little independent reasoning.
              </span>
            </div>
            <div className="rubric-row">
              <span className="level-badge tone-developing">Developing</span>
              <span className="rubric-desc">
                Some reasoning, but vague or thin on evidence and alternative views.
              </span>
            </div>
            <div className="rubric-row">
              <span className="level-badge tone-proficient">Proficient</span>
              <span className="rubric-desc">
                Clear reasoning grounded in the essay; engages with challenges.
              </span>
            </div>
            <div className="rubric-row">
              <span className="level-badge tone-advanced">Advanced</span>
              <span className="rubric-desc">
                Nuanced, self-aware thinking that weighs evidence and counter-arguments.
              </span>
            </div>
          </div>
        </section>

        <section className="cta-band">
          <h2 className="cta-title">Ready to see how your students think?</h2>
          <SignedOut>
            <SignUpButton mode="modal">
              <button className="btn btn-primary btn-lg">Get started free →</button>
            </SignUpButton>
          </SignedOut>
          <SignedIn>
            <Link href="/app" className="btn btn-primary btn-lg">
              Open the assessor →
            </Link>
          </SignedIn>
        </section>
      </main>

      <footer className="footer footer-on-dark">
        Thinkpiece · AI-generated feedback is meant to support a teacher&apos;s
        judgement, not replace it.
      </footer>
    </div>
  );
}
