import { PublicChrome } from "@/components/PublicChrome";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const params = await searchParams;
  return (
    <PublicChrome>
      <h1>Studio sign-in</h1>
      <p>Local demo sign-in only. Production refuses these accounts.</p>
      {params.error ? <p role="alert">Sign-in failed.</p> : null}
      <form className="panel" method="post" action="/api/auth/login">
        <input type="hidden" name="next" value={params.next ?? "/studio"} />
        <p><label>Email <input name="email" type="email" autoComplete="username" required /></label></p>
        <p><label>Password <input name="password" type="password" autoComplete="current-password" required /></label></p>
        <button className="btn" type="submit">Sign in</button>
      </form>
      <p className="muted">Demo owner: owner@pulsedesk.local. The local password is listed in the README and is not a production secret.</p>
    </PublicChrome>
  );
}
