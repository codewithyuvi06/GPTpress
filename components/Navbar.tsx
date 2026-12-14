
import { Logo } from "./Logo";

export function Navbar() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-bg/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
        <a href="#top" aria-label="GPTpress home">
          <Logo />
        </a>

        <nav className="flex items-center gap-4">
          <a
            href="#how"
            className="hidden text-sm font-medium text-muted hover:text-ink sm:block"
          >
            How it works
          </a>
        </nav>
      </div>
    </header>
  );
}
