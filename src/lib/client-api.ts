export async function apiFetch(path: string, init: RequestInit = {}) {
	const send = () => fetch(`/api${path}`, init);

	let res = await send();
	if (res.status === 401) {
		const refreshed = await fetch('/api/auth/refresh', { method: 'POST' });
		if (refreshed.ok) res = await send();
	}
	return res;
}

export function get(path: string) {
	return apiFetch(path, { method: 'GET', cache: 'no-store' });
}

export function post(path: string, body?: unknown) {
	return apiFetch(path, {
		method: 'POST',
		headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
		body: body === undefined ? undefined : JSON.stringify(body),
	});
}

export function patch(path: string, body?: unknown) {
	return apiFetch(path, {
		method: 'PATCH',
		headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
		body: body === undefined ? undefined : JSON.stringify(body),
	});
}

export function del(path: string, body?: unknown) {
	return apiFetch(path, {
		method: 'DELETE',
		headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
		body: body === undefined ? undefined : JSON.stringify(body),
	});
}

// Spring's ErrorResponse looks like { error, message }
export async function errorMessage(res: Response) {
	try {
		const data = await res.json();
		return typeof data?.message === 'string' ? data.message : 'Something went wrong';
	} catch {
		return 'Something went wrong';
	}
}
