"use client";

import { useState } from "react";
import { del, errorMessage } from "@/lib/client-api";

export type AccountDeletionResult = {
	message: string;
	deletedAt: string;
	scheduledDeletionAt: string;
	gracePeriodDays: number;
};

type Props = {
	username: string;
	onClose: () => void;
	onDeleted: (result: AccountDeletionResult) => void;
};

export default function DeleteAccountModal({ username, onClose, onDeleted }: Props) {
	const [password, setPassword] = useState("");
	const [submitting, setSubmitting] = useState(false);
	const [error, setError] = useState("");

	async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
		e.preventDefault();
		setSubmitting(true);
		setError("");

		try {
			const res = await del("/users/me", { password });
			if (!res.ok) {
				setError(await errorMessage(res));
				return;
			}
			const result: AccountDeletionResult = await res.json();
			onDeleted(result);
		} catch {
			setError("Failed to delete account");
		} finally {
			setSubmitting(false);
		}
	}

	return (
		<div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="delete-modal-title">
			<div className="modal-card">
				<h2 id="delete-modal-title" className="title">
					Delete {username}?
				</h2>
				<p className="muted" style={{ margin: 0 }}>
					Your account will be deactivated immediately and permanently deleted after the grace period.
					You can recover it before that deadline by signing in on the recovery page.
				</p>
				<form onSubmit={handleSubmit} className="form" style={{ width: "100%" }}>
					<label htmlFor="delete-password" className="stat-label">
						Confirm with your password
					</label>
					<input
						id="delete-password"
						className="input"
						type="password"
						placeholder="Current password"
						value={password}
						onChange={(e) => setPassword(e.target.value)}
						required
						autoComplete="current-password"
					/>
					{error && <p className="error">{error}</p>}
					<div className="modal-actions">
						<button type="button" className="btn btn-secondary" onClick={onClose} disabled={submitting}>
							Cancel
						</button>
						<button type="submit" className="btn btn-danger" disabled={submitting}>
							{submitting ? "Deleting..." : "Schedule Deletion"}
						</button>
					</div>
				</form>
			</div>
		</div>
	);
}
