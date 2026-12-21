export const VOICE_PREVIEW_SOURCE =
    'https://storage.googleapis.com/eleven-public-prod/';

export function getVoicePreviewUrl(
    value: string | null | undefined,
): string | null {
    if (!value) {
        return null;
    }

    try {
        const url = new URL(value);

        if (
            url.protocol !== 'https:' ||
            url.username ||
            url.password ||
            !url.href.startsWith(VOICE_PREVIEW_SOURCE)
        ) {
            return null;
        }

        return url.href;
    } catch {
        return null;
    }
}