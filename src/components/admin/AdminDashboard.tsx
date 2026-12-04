"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { get, post, errorMessage } from "@/lib/client-api";
import { formatDateTime, type AdminGame, type AdminUser } from "@/lib/admin-types";
import type { UserRole } from "@/lib/session";
import BanModal from "./BanModal";
import AdminGamesTable from "./AdminGamesTable";

type Tab = "users" | "games";

type Props = {
	initialUsers: AdminUser[];
	initialGames: AdminGame[];
	initialTab: Tab;
	currentAdminId: string;
};

export default function AdminDashboard({ initialUsers, initialGames, initialTab, currentAdminId }: Props) {
	const router = useRouter();
	const [tab, setTab] = useState<Tab>(initialTab);
	const [users, setUsers] = useState<AdminUser[]>(initialUsers);
	const [games, setGames] = useState<AdminGame[]>(initialGames);

	// User query filters
	const [search, setSearch] = useState("");
	const [roleFilter, setRoleFilter] = useState<"" | UserRole>("");
	const [bannedFilter, setBannedFilter] = useState<"" | "true" | "false">("");
	const [loadingUsers, setLoadingUsers] = useState(false);
	const [usersError, setUsersError] = useState("");
	const [notice, setNotice] = useState("");

	// Ban/unban modal & busy row
	const [banTarget, setBanTarget] = useState<AdminUser | null>(null);
	const [unbanningId, setUnbanningId] = useState<string | null>(null);

	function switchTab(next: Tab) {
		setTab(next);
		router.replace(`/admin?tab=${next}`, { scroll: false });
	}

	async function fetchUsers(
		nextSearch = search,
		nextRole = roleFilter,
		nextBanned = bannedFilter,
	) {
		setLoadingUsers(true);
		setUsersError("");
		try {
			const params = new URLSearchParams();
			if (nextSearch.trim()) params.set("search", nextSearch.trim());
			if (nextRole) params.set("role", nextRole);
			if (nextBanned) params.set("banned", nextBanned);

			const query = params.toString();
			const res = await get(query ? `/users?${query}` : "/users");
			if (!res.ok) {
				setUsersError(await errorMessage(res));
				return;
			}
			setUsers(await res.json());
		} catch {
			setUsersError("Failed to query users");
		} finally {
			setLoadingUsers(false);
		}
	}

	function handleUserSearchSubmit(e: React.FormEvent<HTMLFormElement>) {
		e.preventDefault();
		fetchUsers();
	}

	function handleResetUsers() {
		setSearch("");
		setRoleFilter("");
		setBannedFilter("");
		fetchUsers("", "", "");
	}

	function handleUserBanned(updated: AdminUser) {
		setUsers((prev) =>
			prev
				.map((u) => (u.id === updated.id ? updated : u))
				.filter((u) => (bannedFilter === "false" ? !u.banned : true)),
		);
		// Banning ends any active games for that user
		setGames((prev) => prev.map((g) => (g.userId === updated.id ? { ...g, active: false } : g)));
		setBanTarget(null);
		setNotice(`Banned ${updated.username}${updated.banReason ? ` (${updated.banReason})` : ""}.`);
	}

	async function handleUnban(user: AdminUser) {
		setUnbanningId(user.id);
		setUsersError("");
		setNotice("");
		try {
			const res = await post(`/users/${user.id}/unban`);
			if (!res.ok) {
				setUsersError(await errorMessage(res));
				return;
			}
			const updated: AdminUser = await res.json();
			setUsers((prev) =>
				prev
					.map((u) => (u.id === updated.id ? updated : u))
					.filter((u) => (bannedFilter === "true" ? u.banned : true)),
			);
			setNotice(`Unbanned ${updated.username}.`);
		} catch {
			setUsersError("Failed to unban user");
		} finally {
			setUnbanningId(null);
		}
	}

	const bannedCount = users.filter((u) => u.banned).length;
	const liveGamesCount = games.filter((g) => g.active).length;

	return (
		<div className="admin-container">
			<div className="admin-header">
				<h1 className="title">Admin Dashboard</h1>
				<div className="admin-tabs">
					<button
						type="button"
						className={`btn ${tab === "users" ? "btn-primary" : "btn-secondary"}`}
						onClick={() => switchTab("users")}
					>
						Users ({users.length})
					</button>
					<button
						type="button"
						className={`btn ${tab === "games" ? "btn-primary" : "btn-secondary"}`}
						onClick={() => switchTab("games")}
					>
						All Games ({games.length})
					</button>
				</div>
			</div>

			<div className="stat-grid">
				<div className="stat-card">
					<div className="stat-label">Users Shown</div>
					<div className="stat-value">{users.length}</div>
				</div>
				<div className="stat-card">
					<div className="stat-label">Banned Users</div>
					<div className="stat-value">{bannedCount}</div>
				</div>
				<div className="stat-card">
					<div className="stat-label">Games Shown</div>
					<div className="stat-value">{games.length}</div>
				</div>
				<div className="stat-card">
					<div className="stat-label">Live Games</div>
					<div className="stat-value">{liveGamesCount}</div>
				</div>
			</div>

			{notice && <p className="success">{notice}</p>}

			{tab === "users" ? (
				<section className="panel">
					<h2 className="title" style={{ marginBottom: "0.75rem" }}>Users</h2>

					<form className="filter-bar" onSubmit={handleUserSearchSubmit}>
						<input
							className="input filter-search"
							type="search"
							placeholder="Search by username or email..."
							value={search}
							onChange={(e) => setSearch(e.target.value)}
						/>
						<select
							className="input"
							aria-label="Filter by role"
							value={roleFilter}
							onChange={(e) => {
								const val = e.target.value as "" | UserRole;
								setRoleFilter(val);
								fetchUsers(search, val, bannedFilter);
							}}
						>
							<option value="">All roles</option>
							<option value="PLAYER">Player</option>
							<option value="ADMIN">Admin</option>
						</select>
						<select
							className="input"
							aria-label="Filter by ban status"
							value={bannedFilter}
							onChange={(e) => {
								const val = e.target.value as "" | "true" | "false";
								setBannedFilter(val);
								fetchUsers(search, roleFilter, val);
							}}
						>
							<option value="">All statuses</option>
							<option value="false">Active</option>
							<option value="true">Banned</option>
						</select>
						<button type="submit" className="btn btn-primary" disabled={loadingUsers}>
							{loadingUsers ? "Searching..." : "Search"}
						</button>
						<button type="button" className="btn btn-secondary" onClick={handleResetUsers} disabled={loadingUsers}>
							Reset
						</button>
					</form>

					{usersError && <p className="error" style={{ marginBottom: "0.75rem" }}>{usersError}</p>}

					{users.length === 0 ? (
						<p className="muted">No users found.</p>
					) : (
						<div className="table-wrap">
							<table className="admin-table">
								<thead>
									<tr>
										<th>Username</th>
										<th>Email</th>
										<th>Role</th>
										<th>High Score</th>
										<th>Status</th>
										<th>Joined</th>
										<th>Actions</th>
									</tr>
								</thead>
								<tbody>
									{users.map((u) => {
										const canBan = u.role !== "ADMIN" && u.id !== currentAdminId;
										return (
											<tr key={u.id}>
												<td>
													<Link className="link" href={`/admin/users/${u.id}`}>
														{u.username}
													</Link>
												</td>
												<td>{u.email || <span className="muted">—</span>}</td>
												<td>
													<span className={`badge ${u.role === "ADMIN" ? "badge-admin" : "badge-player"}`}>
														{u.role}
													</span>
												</td>
												<td>{u.highScore}</td>
												<td>
													<span className={`badge ${u.banned ? "badge-banned" : "badge-active"}`}>
														{u.banned ? "Banned" : "Active"}
													</span>
													{u.deletedAt && (
														<>
															{" "}
															<span className="badge badge-warning">Pending Deletion</span>
														</>
													)}
													{u.banned && (
														<div className="ban-note">
															{u.banReason || "No reason provided"}
														</div>
													)}
												</td>
												<td>{formatDateTime(u.createdAt)}</td>
												<td>
													<div className="actions-cell">
														<Link className="btn btn-secondary btn-sm link" style={{ textDecoration: "none", color: "#fff" }} href={`/admin/users/${u.id}`}>
															Games
														</Link>
														{u.banned ? (
															<button
																type="button"
																className="btn btn-success btn-sm"
																disabled={unbanningId === u.id}
																onClick={() => handleUnban(u)}
															>
																{unbanningId === u.id ? "..." : "Unban"}
															</button>
														) : (
															canBan && (
																<button
																	type="button"
																	className="btn btn-danger btn-sm"
																	onClick={() => {
																		setNotice("");
																		setUsersError("");
																		setBanTarget(u);
																	}}
																>
																	Ban
																</button>
															)
														)}
													</div>
												</td>
											</tr>
										);
									})}
								</tbody>
							</table>
						</div>
					)}
				</section>
			) : (
				<section className="panel">
					<h2 className="title" style={{ marginBottom: "0.75rem" }}>All Games</h2>
					<AdminGamesTable
						initialGames={games}
						games={games}
						onGamesChange={setGames}
						users={users}
					/>
				</section>
			)}

			{banTarget && (
				<BanModal
					user={banTarget}
					onClose={() => setBanTarget(null)}
					onBanned={handleUserBanned}
				/>
			)}
		</div>
	);
}
