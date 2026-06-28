import type { Api } from '@jellyfin/sdk';
import type { MediaStream } from '@jellyfin/sdk/lib/generated-client';

import type {
    BluRayPlaylistInfoDto,
    BluRayPlaylistListDto
} from './types';

const getVideoUrl = (itemId: string, path: string) => `/Videos/${itemId}/BluRay/${path}`;
const getRequestOptions = (api: Api, signal?: AbortSignal) => ({
    headers: {
        Authorization: api.authorizationHeader
    },
    signal
});

const getValue = <T>(value: Record<string, unknown>, pascalKey: string, camelKey: string): T | undefined =>
    (Object.prototype.hasOwnProperty.call(value, pascalKey) ? value[pascalKey] : value[camelKey]) as T | undefined;

const normalizeMediaStream = (stream: Record<string, unknown>): MediaStream =>
    Object.entries(stream).reduce<Record<string, unknown>>((normalized, [key, value]) => {
        const normalizedKey = key.length ? key[0].toUpperCase() + key.slice(1) : key;
        if (!Object.prototype.hasOwnProperty.call(normalized, normalizedKey) || key === normalizedKey) {
            normalized[normalizedKey] = value;
        }
        return normalized;
    }, {}) as MediaStream;

const normalizeMediaStreams = (value: unknown): MediaStream[] =>
    Array.isArray(value) ? value
        .filter((stream): stream is Record<string, unknown> => !!stream && typeof stream === 'object')
        .map(normalizeMediaStream) : [];

const normalizePlaylist = (playlist: Record<string, unknown>): BluRayPlaylistInfoDto => ({
    Name: getValue<string>(playlist, 'Name', 'name') || '',
    RunTimeTicks: getValue<number | null>(playlist, 'RunTimeTicks', 'runTimeTicks'),
    ChapterCount: getValue<number>(playlist, 'ChapterCount', 'chapterCount') || 0,
    ClipCount: getValue<number>(playlist, 'ClipCount', 'clipCount') || 0,
    ClipFileNames: getValue<string[]>(playlist, 'ClipFileNames', 'clipFileNames') || [],
    VideoStreams: normalizeMediaStreams(getValue(playlist, 'VideoStreams', 'videoStreams')),
    AudioStreams: normalizeMediaStreams(getValue(playlist, 'AudioStreams', 'audioStreams')),
    SubtitleStreams: normalizeMediaStreams(getValue(playlist, 'SubtitleStreams', 'subtitleStreams')),
    IsDefault: getValue<boolean>(playlist, 'IsDefault', 'isDefault') || false,
    IsSelected: getValue<boolean>(playlist, 'IsSelected', 'isSelected') || false
});

const normalizePlaylistList = (data: BluRayPlaylistListDto | Record<string, unknown>): BluRayPlaylistListDto => {
    const value = data as Record<string, unknown>;
    const playlists = getValue<Record<string, unknown>[]>(value, 'Playlists', 'playlists') || [];

    return {
        DefaultPlaylistName: getValue<string | null>(value, 'DefaultPlaylistName', 'defaultPlaylistName'),
        SelectedPlaylistName: getValue<string | null>(value, 'SelectedPlaylistName', 'selectedPlaylistName'),
        EffectivePlaylistName: getValue<string | null>(value, 'EffectivePlaylistName', 'effectivePlaylistName'),
        SelectedPlaylistIsValid: getValue<boolean>(value, 'SelectedPlaylistIsValid', 'selectedPlaylistIsValid') ?? true,
        SelectedPlaylistError: getValue<string | null>(value, 'SelectedPlaylistError', 'selectedPlaylistError'),
        RefreshError: getValue<string | null>(value, 'RefreshError', 'refreshError'),
        Playlists: playlists.map(normalizePlaylist)
    };
};

export function getBluRayPlaylists(api: Api, itemId: string, signal?: AbortSignal) {
    return api.axiosInstance
        .get<BluRayPlaylistListDto>(api.getUri(getVideoUrl(itemId, 'Playlists')), getRequestOptions(api, signal))
        .then(response => normalizePlaylistList(response.data));
}

export function setBluRayPlaylist(api: Api, itemId: string, playlistName: string) {
    return api.axiosInstance
        .post<BluRayPlaylistListDto>(
            api.getUri(getVideoUrl(itemId, 'Playlist')),
            { PlaylistName: playlistName },
            getRequestOptions(api)
        )
        .then(response => normalizePlaylistList(response.data));
}

export function clearBluRayPlaylist(api: Api, itemId: string) {
    return api.axiosInstance
        .delete<BluRayPlaylistListDto>(api.getUri(getVideoUrl(itemId, 'Playlist')), getRequestOptions(api))
        .then(response => normalizePlaylistList(response.data));
}
