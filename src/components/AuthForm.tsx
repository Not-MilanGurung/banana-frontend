"use client";
import { useState } from "react";
import Link from "next/link";
import { errorMessage } from "@/lib/client-api";
import { formatDateTime } from "@/lib/admin-types";
import { useRouter } from "next/navigation";

type Credentials = { username: string; password: string };
type AuthMode = "login" | "register" | "recover";

function send(path: AuthMode, credentials: Credentials) {
	return fetch(`/api/auth/${path}`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(credentials),
	});
}

/**
 * Single auth form for login, registration, and grace-period account recovery.
 */
export default function AuthForm({ mode, deletedUntil }: { mode: AuthMode; deletedUntil?: string }) {
	const router = useRouter();
	const [error, setError] = useState("");
	const [pendingDeletionMessage, setPendingDeletionMessage] = useState("");
	const [lastCredentials, setLastCredentials] = useState<Credentials | null>(null);
	const [pending, setPending] = useState(false);

	const isLogin = mode === "login";
	const isRecover = mode === "recover";

	async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
		e.preventDefault();
		setPending(true);
		setError("");
		setPendingDeletionMessage("");

		const form = new FormData(e.currentTarget);
		const credentials = {
			username: String(form.get("username")),
			password: String(form.get("password")),
		};
		setLastCredentials(credentials);

		try {
			let res = await send(mode, credentials);
			// register, then log in with the same credentials
			if (res.ok && mode === "register") res = await send("login", credentials);

			if (!res.ok) {
				let data: { error?: string; message?: string } | null = null;
				try {
					data = await res.json();
				} catch {
					data = null;
				}
				if (isLogin && res.status === 403 && data?.error === "Account Pending Deletion") {
					setPendingDeletionMessage(
						typeof data.message === "string"
							? data.message
							: "Your account is scheduled for deletion. Recover it to continue.",
					);
				} else {
					setError(typeof data?.message === "string" ? data.message : "Something went wrong");
				}
				setPending(false);
				return;
			}
			router.push("/game"); // pending stays true until the page unloads
		} catch {
			setError("Could not reach the server");
			setPending(false);
		}
	}

	async function handleInlineRecover() {
		if (!lastCredentials) return;
		setPending(true);
		setError("");
		try {
			const res = await send("recover", lastCredentials);
			if (!res.ok) {
				setError(await errorMessage(res));
				setPending(false);
				return;
			}
			router.push("/game");
		} catch {
			setError("Could not reach the server");
			setPending(false);
		}
	}

	const title = isRecover ? "Recover Account" : isLogin ? "Login" : "Register";
	const submitLabel = isRecover ? "Recover & Login" : isLogin ? "Login" : "Create account";

	return (
		<form onSubmit={onSubmit} className="form">
			<h1 className="title">{title}</h1>
			{deletedUntil && (
				<div className="warning-banner" style={{ marginTop: 0 }}>
					Account scheduled for permanent deletion on{" "}
					<strong>{formatDateTime(deletedUntil)}</strong>. You can recover it anytime before then.
				</div>
			)}
			{isRecover && (
				<p className="muted" style={{ margin: 0 }}>
					Enter your credentials to restore an account scheduled for deletion within its grace period.
				</p>
			)}
			<input className="input" name="username" placeholder="Username" required minLength={3} autoComplete="username" />
			<input
				className="input"
				name="password"
				type="password"
				placeholder="Password"
				required
				minLength={10}
				autoComplete={isLogin || isRecover ? "current-password" : "new-password"}
			/>
			{pendingDeletionMessage && (
				<div className="warning-banner" style={{ marginTop: 0 }}>
					<div>{pendingDeletionMessage}</div>
					<button
						type="button"
						className="btn btn-primary"
						style={{ marginTop: "0.5rem", width: "100%" }}
						disabled={pending}
						onClick={handleInlineRecover}
					>
						{pending ? "..." : "Recover Account & Login"}
					</button>
				</div>
			)}
			{error && <p className="error">{error}</p>}
			<button className="btn btn-primary" disabled={pending}>
				{pending ? "..." : submitLabel}
			</button>
			{isRecover ? (
				<Link className="link" href="/login">
					Back to Login
				</Link>
			) : (
				<>
					<Link className="link" href={isLogin ? "/register" : "/login"}>
						{isLogin ? "No account? Register" : "Have an account? Login"}
					</Link>
					{isLogin && (
						<Link className="link" href="/recover">
							Recover deleted account
						</Link>
					)}
				</>
			)}
		</form>
	);
}
