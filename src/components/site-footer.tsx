import { Link } from "@tanstack/react-router";
import { Mail } from "lucide-react";
import logoMark from "@/assets/bluelink-logo.png";

const CONTACT = "yuvrajbharadia0@gmail.com";

export function SiteFooter() {
  const head = "mb-2 font-display text-xl font-semibold";
  const a = "block py-2 opacity-85 transition-opacity hover:underline hover:opacity-100 sm:py-1.5";
  return (
    <footer className="bg-[#0a1f44] pb-tabbar text-[#eaf2fc] md:pb-0 dark:bg-[#050d1c]">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-[1.4fr_repeat(4,1fr)]">
          <div>
            <Link to="/" className="flex items-center gap-2">
              <img src={logoMark} alt="BlueLink logo" width={32} height={32} className="size-8" loading="lazy" />
              <span className="font-display text-3xl font-semibold tracking-tight">BlueLink</span>
            </Link>
            <p className="mt-3 max-w-xs text-lg">
              Fair, direct access to companies and independent service providers across the UAE.
            </p>
            <a href={`mailto:${CONTACT}`} className="mt-4 inline-flex items-center gap-2 font-semibold underline decoration-2 underline-offset-4">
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
        <div className="mt-12 flex flex-col items-center justify-between gap-2 border-t border-white/20 pt-6 sm:flex-row">
          <div>© {new Date().getFullYear()} BlueLink. All rights reserved.</div>
          <div>Made in the UAE for fair, dignified work.</div>
        </div>
      </div>
    </footer>
  );
}
