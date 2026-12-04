"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { patch, errorMessage } from "@/lib/client-api";
import type { AdminGame, UserProfile } from "@/lib/admin-types";
import UserProfileView from "./UserProfileView";
import DeleteAccountModal, { type AccountDeletionResult } from "./DeleteAccountModal";

type Tab = "overview" | "settings";

type Props = {
	initialProfile: UserProfile;
	initialGames: AdminGame[];
	initialTab?: Tab;
};

export default function PersonalProfile({ initialProfile, initialGames, initialTab = "overview" }: Props) {
	const router = useRouter();
	const [tab, setTab] = useState<Tab>(initialTab);
	const [profile, setProfile] = useState<UserProfile>(initialProfile);
	const [games, setGames] = useState<AdminGame[]>(initialGames);

	// Username form
	const [username, setUsername] = useState(initialProfile.username);
	const [savingUsername, setSavingUsername] = useState(false);
	const [usernameError, setUsernameError] = useState("");
	const [usernameNotice, setUsernameNotice] = useState("");

	// Email form
	const [email, setEmail] = useState(initialProfile.email ?? "");
	const [savingEmail, setSavingEmail] = useState(false);
	const [emailError, setEmailError] = useState("");
	const [emailNotice, setEmailNotice] = useState("");

	// Password form
	const [currentPassword, setCurrentPassword] = useState("");
	const [newPassword, setNewPassword] = useState("");
	const [confirmPassword, setConfirmPassword] = useState("");
	const [savingPassword, setSavingPassword] = useState(false);
	const [passwordError, setPasswordError] = useState("");
	const [passwordNotice, setPasswordNotice] = useState("");

	// Account deletion
	const [showDeleteModal, setShowDeleteModal] = useState(false);

	function switchTab(next: Tab) {
		setTab(next);
		router.replace(`/profile?tab=${next}`, { scroll: false });
	}

	async function handleUsernameSubmit(e: React.FormEvent<HTMLFormElement>) {
		e.preventDefault();
		setSavingUsername(true);
		setUsernameError("");
		setUsernameNotice("");

		try {
			const res = await patch("/users/me/username", { username });
			if (!res.ok) {
				setUsernameError(await errorMessage(res));
				return;
			}
			const updated: UserProfile = await res.json();
			setProfile(updated);
			setUsername(updated.username);
			setGames((prev) => prev.map((g) => ({ ...g, username: updated.username })));
			setUsernameNotice("Username updated successfully.");
			router.refresh();
		} catch {
			setUsernameError("Failed to update username");
		} finally {
			setSavingUsername(false);
		}
	}

	async function handleEmailSubmit(e: React.FormEvent<HTMLFormElement>) {
		e.preventDefault();
		setSavingEmail(true);
		setEmailError("");
		setEmailNotice("");

		try {
			const res = await patch("/users/me/email", { email: email.trim() || null });
			if (!res.ok) {
				setEmailError(await errorMessage(res));
				return;
			}
			const updated: UserProfile = await res.json();
			setProfile(updated);
			setEmail(updated.email ?? "");
			setEmailNotice(updated.email ? "Email updated successfully." : "Email cleared.");
		} catch {
			setEmailError("Failed to update email");
		} finally {
			setSavingEmail(false);
		}
	}

	async function handlePasswordSubmit(e: React.FormEvent<HTMLFormElement>) {
		e.preventDefault();
		setPasswordError("");
		setPasswordNotice("");

		if (newPassword !== confirmPassword) {
			setPasswordError("New passwords do not match");
			return;
		}

		setSavingPassword(true);
		try {
			const res = await patch("/users/me/password", { currentPassword, newPassword });
			if (!res.ok) {
				setPasswordError(await errorMessage(res));
				return;
			}
			setCurrentPassword("");
			setNewPassword("");
			setConfirmPassword("");
			setPasswordNotice("Password updated successfully.");
		} catch {
			setPasswordError("Failed to update password");
		} finally {
			setSavingPassword(false);
		}
	}

	function handleAccountDeleted(result: AccountDeletionResult) {
		setShowDeleteModal(false);
		const params = new URLSearchParams({
			deletedUntil: result.scheduledDeletionAt,
		});
		router.push(`/login?${params.toString()}`);
	}

	const headerActions = (
		<>
			<button
				type="button"
				className={`btn ${tab === "overview" ? "btn-primary" : "btn-secondary"}`}
				onClick={() => switchTab("overview")}
			>
				Profile Overview
			</button>
			<button
				type="button"
				className={`btn ${tab === "settings" ? "btn-primary" : "btn-secondary"}`}
				onClick={() => switchTab("settings")}
			>
				Account Settings
			</button>
			<Link
				className="btn btn-secondary link"
				style={{ textDecoration: "none", color: "#fff" }}
				href={`/users/${encodeURIComponent(profile.username)}`}
			>
				Public Profile
			</Link>
		</>
	);

	if (tab === "settings") {
		return (
			<div className="admin-container">
				<div className="admin-header">
					<div>
						<Link className="link" href="/game">
							← Back to Game
						</Link>
						<h1 className="title" style={{ marginTop: "0.35rem" }}>
							Account Settings · {profile.username}
						</h1>
					</div>
					<div className="actions-cell">{headerActions}</div>
				</div>

				<div className="settings-grid">
					<section className="panel">
						<h2 className="title" style={{ marginBottom: "0.75rem" }}>
							Update Username
						</h2>
						<form onSubmit={handleUsernameSubmit} className="form" style={{ width: "100%" }}>
							<label htmlFor="settings-username" className="stat-label">
								Username
							</label>
							<input
								id="settings-username"
								className="input"
								value={username}
								onChange={(e) => setUsername(e.target.value)}
								minLength={3}
								maxLength={50}
								required
								autoComplete="username"
							/>
							{usernameError && <p className="error">{usernameError}</p>}
							{usernameNotice && <p className="success">{usernameNotice}</p>}
							<button type="submit" className="btn btn-primary" disabled={savingUsername}>
								{savingUsername ? "Saving..." : "Save Username"}
							</button>
						</form>
					</section>

					<section className="panel">
						<h2 className="title" style={{ marginBottom: "0.75rem" }}>
							Update Email
						</h2>
						<form onSubmit={handleEmailSubmit} className="form" style={{ width: "100%" }}>
							<label htmlFor="settings-email" className="stat-label">
								Email (optional)
							</label>
							<input
								id="settings-email"
								className="input"
								type="email"
								placeholder="you@example.com"
								value={email}
								onChange={(e) => setEmail(e.target.value)}
								autoComplete="email"
							/>
							{emailError && <p className="error">{emailError}</p>}
							{emailNotice && <p className="success">{emailNotice}</p>}
							<button type="submit" className="btn btn-primary" disabled={savingEmail}>
								{savingEmail ? "Saving..." : "Save Email"}
							</button>
						</form>
					</section>

					<section className="panel">
						<h2 className="title" style={{ marginBottom: "0.75rem" }}>
							Change Password
						</h2>
						<form onSubmit={handlePasswordSubmit} className="form" style={{ width: "100%" }}>
							<label htmlFor="current-password" className="stat-label">
								Current Password
							</label>
							<input
								id="current-password"
								className="input"
								type="password"
								value={currentPassword}
								onChange={(e) => setCurrentPassword(e.target.value)}
								required
								autoComplete="current-password"
							/>
							<label htmlFor="new-password" className="stat-label">
								New Password (min 10 characters)
							</label>
							<input
								id="new-password"
								className="input"
								type="password"
								value={newPassword}
								onChange={(e) => setNewPassword(e.target.value)}
								minLength={10}
								required
								autoComplete="new-password"
							/>
							<label htmlFor="confirm-password" className="stat-label">
								Confirm New Password
							</label>
							<input
								id="confirm-password"
								className="input"
								type="password"
								value={confirmPassword}
								onChange={(e) => setConfirmPassword(e.target.value)}
								minLength={10}
								required
								autoComplete="new-password"
							/>
							{passwordError && <p className="error">{passwordError}</p>}
							{passwordNotice && <p className="success">{passwordNotice}</p>}
							<button type="submit" className="btn btn-primary" disabled={savingPassword}>
								{savingPassword ? "Updating..." : "Update Password"}
							</button>
						</form>
					</section>

					<section className="panel danger-zone">
						<h2 className="title" style={{ marginBottom: "0.5rem" }}>
							Delete Account
						</h2>
						<p className="muted" style={{ marginTop: 0 }}>
							Deleting your account immediately disables access and hides your profile and leaderboard scores.
							You will have a grace period to recover your account before it is permanently erased.
						</p>
						<button
							type="button"
							className="btn btn-danger"
							onClick={() => setShowDeleteModal(true)}
						>
							Delete My Account
						</button>
					</section>
				</div>

				{showDeleteModal && (
					<DeleteAccountModal
						username={profile.username}
						onClose={() => setShowDeleteModal(false)}
						onDeleted={handleAccountDeleted}
					/>
				)}
			</div>
		);
	}

	return (
		<UserProfileView
			username={profile.username}
			role={profile.role}
			deletedAt={profile.deletedAt}
			scheduledDeletionAt={profile.scheduledDeletionAt}
			userId={profile.id}
			email={profile.email}
			showPrivateFields
			highScores={profile.highScores}
			totalGames={profile.totalGames}
			liveGames={profile.liveGames}
			bestStreak={profile.bestStreak}
			createdAt={profile.createdAt}
			updatedAt={profile.updatedAt}
			backHref="/game"
			backLabel="← Back to Game"
			headerActions={headerActions}
			games={games}
			gamesBasePath="/users/me/games"
			onGamesChange={setGames}
		/>
	);
}
