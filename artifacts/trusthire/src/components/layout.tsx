import { Link, useLocation } from "wouter";
import { Shield, ShieldAlert, History, UserCheck, Home } from "lucide-react";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  const navItems = [
    { href: "/", label: "Overview", icon: Home },
    { href: "/job-check", label: "Job Check", icon: ShieldAlert },
    { href: "/candidate-check", label: "Candidate Check", icon: UserCheck },
    { href: "/history", label: "History", icon: History },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col font-sans">
      <header className="border-b border-border bg-card">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-primary font-heading font-bold text-xl" data-testid="link-home-logo">
            <Shield className="w-6 h-6 text-destructive" />
            <span>TrustHire</span>
          </Link>
          <nav className="hidden md:flex gap-6">
            {navItems.map((item) => {
              const active = location === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  data-testid={`nav-link-${item.label.toLowerCase().replace(" ", "-")}`}
                  className={`flex items-center gap-2 text-sm font-medium transition-colors ${
                    active ? "text-primary" : "text-muted-foreground hover:text-primary"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>
      <main className="flex-1 container mx-auto px-4 py-8">
        {children}
      </main>
      <footer className="border-t border-border bg-card py-6 mt-auto">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          Forensic Trust Intelligence. Operate with certainty.
        </div>
      </footer>
    </div>
  );
}
