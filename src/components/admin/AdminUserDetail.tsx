"use client";
import { useState } from "react";
import { get, post, errorMessage } from "@/lib/client-api";
import type { AdminGame, AdminUser } from "@/lib/admin-types";
import BanModal from "./BanModal";
import UserProfileView from "../UserProfileView";

type Props = {
	initialUser: AdminUser;
	initialGames: AdminGame[];
	currentAdminId: string;
};

export default function AdminUserDetail({ initialUser, initialGames, currentAdminId }: Props) {
	const [user, setUser] = useState<AdminUser>(initialUser);
	const [games, setGames] = useState<AdminGame[]>(initialGames);
	const [showBanModal, setShowBanModal] = useState(false);
	const [unbanning, setUnbanning] = useState(false);
	const [error, setError] = useState("");
	const [notice, setNotice] = useState("");

	const canBan = user.role !== "ADMIN" && user.id !== currentAdminId;

	async function handleUserBanned(updated: AdminUser) {
		setUser(updated);
		setShowBanModal(false);
		setNotice(`Banned ${updated.username}${updated.banReason ? ` (${updated.banReason})` : ""}.`);
		// Refresh user games so deactivated live games reflect immediately
		try {
			const res = await get(`/users/${updated.id}/games`);
			if (res.ok) setGames(await res.json());
		} catch {
			setGames((prev) => prev.map((g) => ({ ...g, active: false })));
		}
	}

	async function handleUnban() {
		setUnbanning(true);
		setError("");
		setNotice("");
		try {
			const res = await post(`/users/${user.id}/unban`);
			if (!res.ok) {
				setError(await errorMessage(res));
				return;
			}
			const updated: AdminUser = await res.json();
			setUser(updated);
			setNotice(`Unbanned ${updated.username}.`);
		} catch {
			setError("Failed to unban user");
		} finally {
			setUnbanning(false);
		}
	}

	const headerActions = user.banned ? (
		<button type="button" className="btn btn-success" disabled={unbanning} onClick={handleUnban}>
			{unbanning ? "Unbanning..." : "Unban User"}
		</button>
	) : (
		canBan && (
			<button
				type="button"
				className="btn btn-danger"
				onClick={() => {
					setError("");
					setNotice("");
					setShowBanModal(true);
				}}
			>
				Ban User
			</button>
		)
	);

	return (
		<>
			<UserProfileView
				username={user.username}
				role={user.role}
				banned={user.banned}
				banReason={user.banReason}
				bannedAt={user.bannedAt}
				deletedAt={user.deletedAt}
				scheduledDeletionAt={user.scheduledDeletionAt}
				userId={user.id}
				email={user.email}
				showPrivateFields
				legacyHighScore={user.highScore}
				createdAt={user.createdAt}
				updatedAt={user.updatedAt}
				backHref="/admin"
				backLabel="← Back to Admin Dashboard"
				headerActions={headerActions}
				notice={notice}
				error={error}
				games={games}
				gamesUserId={user.id}
				onGamesChange={setGames}
			/>

			{showBanModal && (
				<BanModal
					user={user}
					onClose={() => setShowBanModal(false)}
					onBanned={handleUserBanned}
				/>
			)}
		</>
	);
}
