import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getUser } from '@/lib/session';

async function AdminGate({ children }: { children: React.ReactNode }) {
	const user = await getUser();
	if (!user) redirect('/login');
	if (user.role !== 'ADMIN') redirect('/game');
	return <>{children}</>;
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
	return (
		<Suspense fallback={<main className="page page-admin">Loading admin...</main>}>
			<AdminGate>{children}</AdminGate>
		</Suspense>
	);
}
