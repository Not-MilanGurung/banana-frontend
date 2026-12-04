import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import PersonalProfile from '@/components/PersonalProfile';
import { api } from '@/lib/api';
import { getUser } from '@/lib/session';
import type { AdminGame, UserProfile } from '@/lib/admin-types';

export const instant = false;

type Props = { searchParams: Promise<{ tab?: string }> }

async function PersonalProfileLoader({ searchParams }: Props) {
	const [user, params, profileRes, gamesRes] = await Promise.all([
		getUser(),
		searchParams,
		api('/users/me/profile'),
		api('/users/me/games'),
	]);

	if (!user) redirect('/login');
	if (!profileRes.ok) redirect('/game');

	const profile: UserProfile = await profileRes.json();
	const games: AdminGame[] = gamesRes.ok ? await gamesRes.json() : [];
	const initialTab = params.tab === 'settings' ? 'settings' : 'overview';

	return (
		<PersonalProfile
			initialProfile={profile}
			initialGames={games}
			initialTab={initialTab}
		/>
	);
}

export default function ProfilePage({ searchParams }: Props) {
	return (
		<main className="page page-profile">
			<Suspense fallback={<div className="admin-container"><section className="panel">Loading profile...</section></div>}>
				<PersonalProfileLoader searchParams={searchParams} />
			</Suspense>
		</main>
	);
}
