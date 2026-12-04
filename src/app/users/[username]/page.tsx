import { Suspense } from 'react';
import Link from 'next/link';
import LogoutButton from '@/components/LogoutButton';
import UserProfileView from '@/components/UserProfileView';
import { api } from '@/lib/api';
import { getSession } from '@/lib/session';
import type { GameRecord, PublicProfile } from '@/lib/admin-types';

export const instant = false;

type Props = { params: Promise<{ username: string }> }

async function PublicProfileLoader({ params }: Props) {
	const [{ username: rawUsername }, session] = await Promise.all([params, getSession()]);
	const username = decodeURIComponent(rawUsername);

	const [profileRes, gamesRes] = await Promise.all([
		api(`/users/profile/${encodeURIComponent(username)}`),
		api(`/users/profile/${encodeURIComponent(username)}/games`),
	]);

	const viewer = session.status === 'authenticated' ? session.user : null;

	const navbar = viewer ? (
		<nav className="nav">
			<Link className="link" href="/game">Game</Link>
			<Link className="link" href="/profile">Profile</Link>
			{viewer.role === 'ADMIN' && <Link className="link" href="/admin">Admin</Link>}
			<span className="nav-spacer">
				<Link className="link" href="/profile">{viewer.username}</Link>
				{viewer.role === 'ADMIN' && (
					<>
						{' '}
						<span className="badge badge-admin">Admin</span>
					</>
				)}
			</span>
			<LogoutButton />
		</nav>
	) : (
		<nav className="nav">
			<Link className="link" href="/login">Login</Link>
			<Link className="link" href="/register">Register</Link>
		</nav>
	);

	if (!profileRes.ok) {
		return (
			<>
				{navbar}
				<main className="page page-profile">
					<div className="admin-container">
						<section className="panel">
							<h1 className="title">User Not Found</h1>
							<p className="muted">Could not find a public profile for {username}.</p>
							<Link className="link" href={viewer ? '/game' : '/login'}>
								{viewer ? '← Back to Game' : '← Go to Login'}
							</Link>
						</section>
					</div>
				</main>
			</>
		);
	}

	const profile: PublicProfile = await profileRes.json();
	const games: GameRecord[] = gamesRes.ok ? await gamesRes.json() : [];
	const isSelf = viewer?.username === profile.username;

	const headerActions = isSelf ? (
		<>
			<Link
				className="btn btn-primary link"
				style={{ textDecoration: 'none', color: '#fff' }}
				href="/profile"
			>
				Personal Profile
			</Link>
			<Link
				className="btn btn-secondary link"
				style={{ textDecoration: 'none', color: '#fff' }}
				href="/profile?tab=settings"
			>
				Account Settings
			</Link>
		</>
	) : undefined;

	return (
		<>
			{navbar}
			<main className="page page-profile">
				<UserProfileView
					username={profile.username}
					role={profile.role}
					banned={profile.banned}
					highScores={profile.highScores}
					totalGames={profile.totalGames}
					liveGames={profile.liveGames}
					bestStreak={profile.bestStreak}
					createdAt={profile.createdAt}
					backHref={viewer ? '/game' : '/login'}
					backLabel={viewer ? '← Back to Game' : '← Login'}
					headerActions={headerActions}
					games={games}
					gamesBasePath={`/users/profile/${encodeURIComponent(profile.username)}/games`}
				/>
			</main>
		</>
	);
}

export default function PublicProfilePage({ params }: Props) {
	return (
		<Suspense fallback={<main className="page page-profile"><div className="admin-container"><section className="panel">Loading profile...</section></div></main>}>
			<PublicProfileLoader params={params} />
		</Suspense>
	);
}
