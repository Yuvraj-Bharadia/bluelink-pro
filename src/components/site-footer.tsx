import { Link } from "@tanstack/react-router";
import { Mail } from "lucide-react";
import logoMark from "@/assets/bluelink-logo.png";

const CONTACT = "yuvrajbharadia0@gmail.com";

export function SiteFooter() {
  const head = "mb-3 text-xs font-semibold uppercase tracking-wider text-foreground";
  const a = "block py-2 text-sm text-muted-foreground sm:py-1 transition-colors hover:text-foreground";
  return (
    <footer className="border-t bg-surface pb-tabbar md:pb-0">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-[1.4fr_repeat(4,1fr)]">
          <div>
            <Link to="/" className="flex items-center gap-2">
              <img src={logoMark} alt="BlueLink logo" width={32} height={32} className="size-8" loading="lazy" />
              <span className="font-display text-lg font-semibold">BlueLink</span>
            </Link>
            <p className="mt-3 max-w-xs text-sm text-muted-foreground">
              Fair, direct access to companies and independent service providers across the UAE.
            </p>
            <a href={`mailto:${CONTACT}`} className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline">
              <Mail className="size-4" /> Contact us
            </a>
          </div>
          <div>
            <div className={head}>For customers</div>
            <Link to="/search" className={a}>Find a service</Link>
            <Link to="/auth" search={{ mode: "signup" }} className={a}>Create an account</Link>
            <Link to="/auth" search={{ mode: "login" }} className={a}>Sign in</Link>
          </div>
          <div>
            <div className={head}>For service providers</div>
            <Link to="/auth" search={{ mode: "signup", role: "worker", ref: "" }} className={a}>Offer your services</Link>
            <Link to="/referrals" className={a}>Refer &amp; win</Link>
            <Link to="/dashboard" className={a}>Service provider dashboard</Link>
          </div>
          <div>
            <div className={head}>Company</div>
            <Link to="/about" className={a}>About us</Link>
            <Link to="/b2b" className={a}>B2B &amp; partnerships</Link>
            <a href={`mailto:${CONTACT}?subject=Invest%20in%20BlueLink`} className={a}>Invest</a>
          </div>
          <div>
            <div className={head}>Support</div>
            <a href={`mailto:${CONTACT}?subject=BlueLink%20support`} className={a}>Help &amp; support</a>
            <a href={`mailto:${CONTACT}?subject=Report%20an%20issue`} className={a}>Report an issue</a>
          </div>
        </div>
        <div className="mt-12 flex flex-col items-center justify-between gap-2 border-t pt-6 text-xs text-muted-foreground sm:flex-row">
          <div>© {new Date().getFullYear()} BlueLink. All rights reserved.</div>
          <div>Made in the UAE for fair, dignified work.</div>
        </div>
      </div>
    </footer>
  );
}
