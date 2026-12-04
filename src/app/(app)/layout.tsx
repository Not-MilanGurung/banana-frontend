import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { getSession } from '@/lib/session'
import LogoutButton from '@/components/LogoutButton'

/**
 * A security gate that checks for authentication and banned status.
 * 
 * Currently also handles the nav bar element 
 */
async function Gate({ children }: { children: React.ReactNode }) {
	const session = await getSession()

	if (session.status === 'unauthenticated') redirect('/login')

	if (session.status === 'banned') {
		return (
			<main className="page page-center page-login">
				<section className="panel banned-screen">
					<h1 className="title">Account Banned</h1>
					<p className="ban-banner">{session.message}</p>
					<div style={{ marginTop: '1rem' }}>
						<LogoutButton />
					</div>
				</section>
			</main>
		)
	}

	const { user } = session

	return (
		<>
			<nav className="nav">
				<Link className="link" href="/game">Game</Link>
				{user.role === 'ADMIN' && <Link className="link" href="/admin">Admin</Link>}
				<span className="nav-spacer">
					{user.username}
					{user.role === 'ADMIN' && (
						<>
							{' '}
							<span className="badge badge-admin">Admin</span>
						</>
					)}
				</span>
				<LogoutButton />
			</nav>
			{children}
		</>
	)
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
	return (
		<Suspense fallback={<main className="page">Loading...</main>}>
			<Gate>{children}</Gate>
		</Suspense>
	)
}
