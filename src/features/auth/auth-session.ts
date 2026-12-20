import type { QueryClient } from '@tanstack/react-query';

export const AUTH_CHANNEL = 'voice-auth';

export function notifyAuthChange() {
    if (typeof BroadcastChannel === 'undefined') {
        return;
    }

    const channel = new BroadcastChannel(AUTH_CHANNEL);

    channel.postMessage('session-changed');

    channel.close();
}

export function clearAuthState(
    queryClient: QueryClient,
) {
    if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('voice:clear'));
    }

    void queryClient.cancelQueries();

    queryClient.clear();
}

export function leaveAuthenticatedApp(
    queryClient: QueryClient,
    broadcast = true,
) {
    clearAuthState(queryClient);

    if (broadcast) {
        notifyAuthChange();
    }

    window.location.replace('/sign-in');
}