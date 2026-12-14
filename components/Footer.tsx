import { Logo } from "./Logo";
export function Footer() {
  return (<footer className="border-t border-line"><div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-3 px-5 py-8 text-sm text-muted sm:flex-row sm:items-center">
    <Logo /><p>From conversations to publications.</p><p>© {new Date().getFullYear()} GPTpress</p></div></footer>);
}
