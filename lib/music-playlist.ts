// One HTTPS URL per line; single existing URLs remain compatible.
export function parsePlaylist(value: string): string[] {
    return [...new Set(value.split(/\r?\n/).map(line => line.trim()).filter(Boolean))];
}
export function validMusicUrl(value: string): boolean {
    try {
        const url = new URL(value);
        return url.protocol === 'https:' && !url.username && !url.password;
    } catch { return false; }
}
