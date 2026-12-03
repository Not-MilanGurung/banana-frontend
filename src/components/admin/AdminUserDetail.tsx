"use client";
import { useState } from "react";
import Link from "next/link";
import { get, post, errorMessage } from "@/lib/client-api";
import { formatDateTime, type AdminGame, type AdminUser } from "@/lib/admin-types";
import BanModal from "./BanModal";
import AdminGamesTable from "./AdminGamesTable";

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
	const bestStreak = games.reduce((max, g) => Math.max(max, g.streak), 0);
	const liveGames = games.filter((g) => g.active).length;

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

	return (
		<div className="admin-container">
			<div className="admin-header">
				<div>
					<Link className="link" href="/admin">← Back to Admin Dashboard</Link>
					<h1 className="title" style={{ marginTop: "0.35rem" }}>
						{user.username}{" "}
						<span className={`badge ${user.role === "ADMIN" ? "badge-admin" : "badge-player"}`}>
							{user.role}
						</span>{" "}
						<span className={`badge ${user.banned ? "badge-banned" : "badge-active"}`}>
							{user.banned ? "Banned" : "Active"}
						</span>
					</h1>
				</div>

				<div className="actions-cell">
					{user.banned ? (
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
					)}
				</div>
			</div>

			{error && <p className="error">{error}</p>}
			{notice && <p className="success">{notice}</p>}

			<section className="panel">
				<h2 className="title">User Details</h2>
				{user.banned && (
					<div className="ban-banner">
						<strong>Banned</strong> on {formatDateTime(user.bannedAt)}
						<div style={{ marginTop: "0.25rem" }}>
							Note: {user.banReason || "No reason provided"}
						</div>
					</div>
				)}
				<div className="user-meta-grid">
					<div>
						<div className="stat-label">User ID</div>
						<div className="muted" style={{ wordBreak: "break-all" }}>{user.id}</div>
					</div>
					<div>
						<div className="stat-label">Email</div>
						<div>{user.email || "—"}</div>
					</div>
					<div>
						<div className="stat-label">Legacy High Score</div>
						<div>{user.highScore}</div>
					</div>
					<div>
						<div className="stat-label">Joined</div>
						<div>{formatDateTime(user.createdAt)}</div>
					</div>
					<div>
						<div className="stat-label">Last Updated</div>
						<div>{formatDateTime(user.updatedAt)}</div>
					</div>
				</div>
			</section>

			<div className="stat-grid">
				<div className="stat-card">
					<div className="stat-label">Total Games</div>
					<div className="stat-value">{games.length}</div>
				</div>
				<div className="stat-card">
					<div className="stat-label">Live Games</div>
					<div className="stat-value">{liveGames}</div>
				</div>
				<div className="stat-card">
					<div className="stat-label">Best Streak</div>
					<div className="stat-value">{bestStreak}</div>
				</div>
			</div>

			<section className="panel">
				<h2 className="title" style={{ marginBottom: "0.75rem" }}>{user.username}&apos;s Games</h2>
				<AdminGamesTable
					initialGames={games}
					games={games}
					onGamesChange={setGames}
					userId={user.id}
				/>
			</section>

			{showBanModal && (
				<BanModal
					user={user}
					onClose={() => setShowBanModal(false)}
					onBanned={handleUserBanned}
				/>
			)}
		</div>
	);
}
