import type { MediaStream } from '@jellyfin/sdk/lib/generated-client';

import type { BluRayPlaylistInfoDto } from './types';

export type PlaylistState = 'automatic' | 'default' | 'selected';

const isSamePlaylist = (first?: string | null, second?: string | null) =>
    !!first && !!second && first.toLowerCase() === second.toLowerCase();

export function sortPlaylists(playlists: BluRayPlaylistInfoDto[]) {
    return [...playlists].sort((first, second) => {
        const durationDifference = (second.RunTimeTicks || 0) - (first.RunTimeTicks || 0);

        if (durationDifference !== 0) {
            return durationDifference;
        }

        if (first.Name === second.Name) {
            return 0;
        }

        return first.Name < second.Name ? -1 : 1;
    });
}

export function getPlaylistStates(
    playlist: BluRayPlaylistInfoDto,
    selectedPlaylistName?: string | null,
    effectivePlaylistName?: string | null
): PlaylistState[] {
    const states: PlaylistState[] = [];

    if (isSamePlaylist(playlist.Name, selectedPlaylistName)) {
        states.push('selected');
    } else if (isSamePlaylist(playlist.Name, effectivePlaylistName)) {
        states.push('automatic');
    }

    if (playlist.IsDefault) {
        states.push('default');
    }

    return states;
}

export function isPlaylistPersisted(playlistName: string, selectedPlaylistName?: string | null) {
    return isSamePlaylist(playlistName, selectedPlaylistName);
}

export function getStreamSummary(streams: MediaStream[] | undefined, type: 'audio' | 'subtitle' | 'video') {
    if (!streams?.length) {
        return '';
    }

    return streams.map(stream => {
        const parts = [];

        if (stream.Language && type !== 'video') {
            parts.push(stream.Language);
        }

        if (stream.Codec) {
            parts.push(stream.Codec.toUpperCase());
        }

        if (type === 'audio' && stream.Channels) {
            parts.push(`${stream.Channels} ch`);
        }

        if (type === 'video' && (stream.Width || stream.Height)) {
            parts.push(`${stream.Width || '?'}x${stream.Height || '?'}`);
        }

        return parts.join(' ');
    }).filter(Boolean).join(', ');
}

export function getErrorMessage(error: unknown, fallback: string) {
    if (error && typeof error === 'object' && 'response' in error) {
        const response = (error as { response?: { data?: unknown } }).response;

        if (typeof response?.data === 'string') {
            return response.data;
        }
    }

    if (error instanceof Error && error.message) {
        return error.message;
    }

    return fallback;
}
