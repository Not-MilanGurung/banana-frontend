"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

/**
 * Calls the backend route to remove the cookies 
 */
export default function LogoutButton() {
	const router = useRouter();
	const [pending, setPending] = useState(false);

	async function logout() {
		setPending(true);
		try {
			await fetch("/api/auth/logout", { method: "POST" });
		} finally {
			setPending(false);
			router.push("/login");
		}
	}

	return (
		<button className="btn btn-secondary" disabled={pending} onClick={logout}>
            Logout
		</button>
	);
}
