import { NextRequest, NextResponse } from 'next/server';

const API = process.env.API_URL!;
const AUTH_PAGES = ['/login', '/register', '/recover'];
const PUBLIC_PREFIXES = ['/users/'];
const SKEW_SECONDS = 10; // refresh slightly early so it doesn't expire mid-request

// Decode exp from the JWT payload without verifying (routing hint only).
function expiresAt(token?: string): number {
	if (!token) return 0;
	try {
		const b64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
		return JSON.parse(atob(b64)).exp ?? 0;
	} catch {
		return 0;
	}
}

function forwardCookies(req: NextRequest, setCookies: string[]) {
	const jar = new Map(req.cookies.getAll().map((c) => [c.name, c.value]));
	for (const sc of setCookies) {
		const pair = sc.split(';')[0];
		const i = pair.indexOf('=');
		jar.set(pair.slice(0, i), pair.slice(i + 1));
	}
	const headers = new Headers(req.headers);
	headers.set('cookie', [...jar].map(([k, v]) => `${k}=${v}`).join('; '));
	const res = NextResponse.next({ request: { headers } });
	setCookies.forEach((c) => res.headers.append('set-cookie', c));
	return res;
}

function redirectTo(req: NextRequest, path: string, from?: NextResponse) {
	const r = NextResponse.redirect(new URL(path, req.url)); // 307
	from?.headers.getSetCookie().forEach((c) => r.headers.append('set-cookie', c));
	return r;
}

export async function proxy(req: NextRequest) {
	const pathname = req.nextUrl.pathname;
	const isAuthPage = AUTH_PAGES.includes(pathname);
	const isPublicPage = PUBLIC_PREFIXES.some((prefix) => pathname.startsWith(prefix));
	const access = req.cookies.get('access_token')?.value;
	const refresh = req.cookies.get('refresh_token')?.value;
	const now = Math.floor(Date.now() / 1000);

	let authed = false;
	let res = NextResponse.next();

	if (expiresAt(access) > now + SKEW_SECONDS) {
		authed = true; // fast path: no network call
	} else if (refresh && expiresAt(refresh) > now) {
		try {
			const r = await fetch(`${API}/auth/refresh`, {
				method: 'POST',
				headers: { cookie: req.headers.get('cookie') ?? '' },
				cache: 'no-store',
			});
			if (r.ok) {
				authed = true;
				res = forwardCookies(req, r.headers.getSetCookie());
			}
		} catch {
			authed = true; // Spring unreachable: don't wipe the session
		}
	}

	if (!authed && !isAuthPage && !isPublicPage) {
		const r = redirectTo(req, '/login');
		r.cookies.delete('access_token');
		r.cookies.delete('refresh_token');
		return r;
	}
	if (authed && isAuthPage) return redirectTo(req, '/game', res);
	return res;
}

export const config = {
	matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};