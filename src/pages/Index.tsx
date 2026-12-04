import { Link, Navigate } from "react-router-dom";
import {
  Award,
  BookOpen,
  Briefcase,
  GraduationCap,
  MessageSquare,
  Users,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { BRAND, BRAND_IMAGES } from "@/lib/brand";
import { LandingAuthSkeleton } from "@/components/ui/page-skeletons";
import { SiteNav } from "@/components/marketing/SiteNav";
import { Reveal } from "@/components/marketing/Reveal";

/**
 * Marketing home — IOUX chrome §13 / §30 + Bunifu identity PART C.
 * Hero budget: brand · H1 · sub · CTAs · campus photo. No cards in first viewport.
 */
const Index = () => {
  const { user, loading } = useAuth();

  if (loading) return <LandingAuthSkeleton />;
  if (user) return <Navigate to="/dashboard" replace />;

  return (
    <div className="bunifu-site">
      <SiteNav overlay />

      <section className="mk-hero">
        <div
          className="mk-hero__media"
          style={{ backgroundImage: `url('${BRAND_IMAGES.hero}')` }}
          aria-hidden
        />
        <div className="mk-hero__shade" aria-hidden />
        <div className="mk-hero__grain" aria-hidden />
        <div className="container mk-hero__inner">
          <p className="mk-brand">{BRAND.name}</p>
          <div className="mk-hero__rule" aria-hidden />
          <h1>Campus life, one calm OS</h1>
          <p className="mk-hero__sub">
            {BRAND.tagline}. Notes, classes, community, and careers — built for African universities.
          </p>
          <div className="jump">
            <Link to="/login?mode=signup" className="btn btn-lime">
              Enter campus
              <span className="node" aria-hidden>
                →
              </span>
            </Link>
            <Link to="/login" className="btn btn-ghost-light">
              Sign in
              <span className="node" aria-hidden>
                →
              </span>
            </Link>
          </div>
        </div>
      </section>

      <section className="mk-problem" id="modules">
        <div className="mk-problem__inner">
          <Reveal>
            <p className="label dark">The gap</p>
            <h2>Campus life is scattered across ten tabs</h2>
            <p>
              Notes in one app, chats in another, jobs nowhere near your transcript. Bunifu brings learning, community, and careers into one trustworthy operating system.
            </p>
          </Reveal>
          <Reveal delay={2} className="mk-problem__aside">
            <p>
              Built for African universities — dense enough for daily academic work, calm enough to trust with your future.
            </p>
          </Reveal>
          <span className="mk-problem__big" aria-hidden>
            Bunifu
          </span>
        </div>
      </section>

      <div className="mk-slash" aria-hidden />

      <section className="mk-flow" id="how">
        <div className="mk-flow__inner">
          <Reveal>
            <p className="mk-brand" style={{ marginBottom: 12 }}>
              How it works
            </p>
            <h2 style={{ color: "#FFFFFF", maxWidth: "16ch", fontFamily: "Inter, system-ui, sans-serif", fontSize: "clamp(28px,4vw,44px)", fontWeight: 600, letterSpacing: "-0.025em" }}>
              Sign in. Join your class. Build momentum.
            </h2>
          </Reveal>
          <div className="mk-flow__steps">
            <div className="mk-rail" aria-hidden />
            {[
              { n: "01", t: "Verify", d: "School email keeps the network trusted." },
              { n: "02", t: "Learn", d: "Masomo units, characters, and resources." },
              { n: "03", t: "Collaborate", d: "Ukumbi and Inbox for campus conversation." },
              { n: "04", t: "Launch", d: "Ajira jobs and Sifa proof that travel with you." },
            ].map((step, i) => (
              <Reveal key={step.n} delay={((i % 4) + 1) as 1 | 2 | 3 | 4} className="mk-flow__step">
                <div className="mk-flow__disc">{step.n}</div>
                <h3>{step.t}</h3>
                <p>{step.d}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="mk-ribbon">
        <div className="container">
          <div className="mk-ribbon__row">
            <Reveal className="mk-ribbon__copy">
              <span className="mk-ribbon__index">01</span>
              <h2>Masomo & Ukumbi</h2>
              <p>Course units and campus conversation without leaving the platform.</p>
            </Reveal>
            <Reveal delay={2} className="mk-ribbon__media">
              <img src={BRAND_IMAGES.ribbon} alt="" />
            </Reveal>
          </div>
          <div className="mk-ribbon__row mk-ribbon__row--flip">
            <Reveal className="mk-ribbon__copy">
              <span className="mk-ribbon__index">02</span>
              <h2>Ajira & Sifa</h2>
              <p>Jobs, achievements, and credibility that follow you past graduation.</p>
            </Reveal>
            <Reveal delay={2} className="mk-ribbon__media mk-ribbon__media--forest">
              <img src={BRAND_IMAGES.auth} alt="" />
            </Reveal>
          </div>
        </div>
      </section>

      <section className="mk-statement">
        <div className="container">
          <Reveal>
            <p className="mk-statement__text">
              One hub for the full student journey — <span>calm</span>, dense, and built to last.
            </p>
          </Reveal>
          <div className="mk-metrics">
            {[
              { v: "Masomo", l: "Learning units" },
              { v: "Ukumbi", l: "Campus voice" },
              { v: "Ajira", l: "Career launch" },
            ].map((m) => (
              <div key={m.v} className="mk-metrics__cell">
                <strong>{m.v}</strong>
                <span>{m.l}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mk-section mk-section--soft">
        <div className="container">
          <Reveal>
            <p className="label dark">Modules</p>
            <h2>Everything in one place</h2>
            <p className="mk-section__desc">
              Structured for dense daily use — not dashboard clutter.
            </p>
          </Reveal>
          <div className="mk-grid-3" style={{ marginTop: 36 }}>
            {[
              { icon: GraduationCap, title: "Masomo", body: "Units, resources, and character-led learning." },
              { icon: MessageSquare, title: "Ukumbi & Inbox", body: "Campus conversation and direct messages." },
              { icon: Briefcase, title: "Ajira & Sifa", body: "Jobs and proof that follow you." },
              { icon: Users, title: "Alumni", body: "Stay connected beyond graduation." },
              { icon: BookOpen, title: "Events", body: "Campus moments that matter." },
              { icon: Award, title: "Maarifa", body: "Insights that sharpen your path." },
            ].map(({ icon: Icon, title, body }, i) => (
              <Reveal key={title} delay={((i % 4) + 1) as 1 | 2 | 3 | 4}>
                <article className="mk-card">
                  <div className="ic">
                    <Icon size={18} strokeWidth={1.75} />
                  </div>
                  <h3>{title}</h3>
                  <p>{body}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="cta-band">
        <div className="container" style={{ textAlign: "center", position: "relative", zIndex: 1 }}>
          <h2>Ready for campus that moves with you?</h2>
          <p>Create your Bunifu account with your school email and start today.</p>
          <Link to="/login?mode=signup" className="btn btn-dark" style={{ display: "inline-flex" }}>
            Get started
            <span className="node" aria-hidden>
              →
            </span>
          </Link>
        </div>
      </section>

      <footer className="mk-footer">
        <div className="container mk-footer__grid">
          <div>
            <h4>{BRAND.name}</h4>
            <p style={{ color: "var(--white-80)", fontSize: 14, maxWidth: "36ch", lineHeight: 1.55 }}>
              {BRAND.shortDescription}
            </p>
          </div>
          <div>
            <h4>Product</h4>
            <Link to="/login">Sign in</Link>
            <Link to="/login?mode=signup">Create account</Link>
            <a href={BRAND.domain} target="_blank" rel="noreferrer">
              bunifu.world
            </a>
          </div>
          <div>
            <h4>Trust</h4>
            <Link to="/info">About & info</Link>
            <a href="mailto:hello@bunifu.world">Contact</a>
          </div>
          <div>
            <h4>Campus</h4>
            <a href="#modules">Modules</a>
            <a href="#how">How it works</a>
          </div>
        </div>
        <div
          className="container"
          style={{
            marginTop: 40,
            paddingTop: 24,
            borderTop: "1px solid rgba(255,255,255,0.12)",
            color: "rgba(255,255,255,0.55)",
            fontSize: 13,
          }}
        >
          © {new Date().getFullYear()} {BRAND.name}. Built for African universities.
        </div>
      </footer>
    </div>
  );
};

export default Index;
