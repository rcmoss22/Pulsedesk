import { PublicChrome } from "@/components/PublicChrome";
import { demoMode } from "@/lib/env";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const params = await searchParams;
  const local = demoMode();
  return (
    <PublicChrome>
      <h1>Studio sign-in</h1>
      <p>{local ? "Local demo sign-in only. Production refuses these accounts." : "Owner sign-in. Demo accounts are refused in this mode."}</p>
      {params.error ? <p role="alert">Sign-in failed.</p> : null}
      <form className="panel" method="post" action="/api/auth/login">
        <input type="hidden" name="next" value={params.next ?? "/studio"} />
        <p><label>Email <input name="email" type="email" autoComplete="username" required /></label></p>
        <p><label>Password <input name="password" type="password" autoComplete="current-password" required /></label></p>
        <button className="btn" type="submit">Sign in</button>
      </form>
      {local ? <p className="muted">Demo owner: owner@pulsedesk.local. The local password is listed in the README and is not a production secret.</p> : <p className="muted">Use the owner account configured on the server. Multifactor identity-provider sign-in is not connected yet.</p>}
    </PublicChrome>
  );
}
