"use client";
import { useState } from "react";
import { post, errorMessage } from "@/lib/client-api";
import type { AdminUser } from "@/lib/admin-types";

type Props = {
	user: AdminUser;
	onClose: () => void;
	onBanned: (updated: AdminUser) => void;
};

export default function BanModal({ user, onClose, onBanned }: Props) {
	const [reason, setReason] = useState("");
	const [pending, setPending] = useState(false);
	const [error, setError] = useState("");

	async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
		e.preventDefault();
		setPending(true);
		setError("");

		try {
			const trimmed = reason.trim();
			const res = await post(`/users/${user.id}/ban`, trimmed ? { reason: trimmed } : {});
			if (!res.ok) {
				setError(await errorMessage(res));
				setPending(false);
				return;
			}
			const updated: AdminUser = await res.json();
			onBanned(updated);
		} catch {
			setError("Could not reach the server");
			setPending(false);
		}
	}

	return (
		<div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="ban-modal-title">
			<form className="modal-card" onSubmit={handleSubmit}>
				<h2 id="ban-modal-title" className="title">Ban {user.username}</h2>
				<p className="muted" style={{ margin: 0 }}>
					Banning this user immediately ends any active game and blocks login.
				</p>
				<label htmlFor="ban-reason" className="group-label" style={{ marginBottom: 0 }}>
					Ban note / reason (optional)
				</label>
				<textarea
					id="ban-reason"
					className="input textarea"
					placeholder="Why is this user being banned?"
					maxLength={500}
					value={reason}
					onChange={(e) => setReason(e.target.value)}
					disabled={pending}
				/>
				<div className="muted" style={{ textAlign: "right" }}>
					{reason.length}/500
				</div>
				{error && <p className="error">{error}</p>}
				<div className="modal-actions">
					<button type="button" className="btn btn-secondary" onClick={onClose} disabled={pending}>
						Cancel
					</button>
					<button type="submit" className="btn btn-danger" disabled={pending}>
						{pending ? "Banning..." : "Confirm Ban"}
					</button>
				</div>
			</form>
		</div>
	);
}
