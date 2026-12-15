export function parsePlaylist(value: string): string[] {
    return [
        ...new Set(
            value
                .split(/\r?\n/)
                .map(line => line.trim())
                .filter(Boolean)
        )
    ];
}

export function validMusicUrl(value: string): boolean {
    // Cho phép file nhạc trong thư mục public/music.
    if (/^\/music\/[a-zA-Z0-9_-]+\.mp3$/i.test(value)) {
        return true;
    }

    // Cho phép URL HTTPS bên ngoài.
    try {
        const url = new URL(value);

        return (
            url.protocol === 'https:' &&
            !url.username &&
            !url.password
        );
    } catch {
        return false;
    }
}