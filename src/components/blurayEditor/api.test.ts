import { describe, expect, it, vi } from 'vitest';

import {
    clearBluRayPlaylist,
    getBluRayPlaylists,
    setBluRayPlaylist
} from './api';

import type { Api } from '@jellyfin/sdk';

const createApi = (data: unknown) => {
    const get = vi.fn().mockResolvedValue({ data });
    const post = vi.fn().mockResolvedValue({ data });
    const deleteRequest = vi.fn().mockResolvedValue({ data });
    const getUri = vi.fn((path: string) => path);

    return {
        api: {
            axiosInstance: {
                delete: deleteRequest,
                get,
                post
            },
            getUri,
            authorizationHeader: 'MediaBrowser Token="test-token"'
        } as unknown as Api,
        deleteRequest,
        get,
        getUri,
        post
    };
};

describe('Blu-ray editor API helpers', () => {
    it('normalizes Pascal-case playlist responses from the server', async () => {
        const { api, get, getUri } = createApi({
            DefaultPlaylistName: '00040.MPLS',
            SelectedPlaylistName: null,
            EffectivePlaylistName: '00040.MPLS',
            SelectedPlaylistIsValid: true,
            Playlists: [
                {
                    Name: '00040.MPLS',
                    RunTimeTicks: 71394656444,
                    ChapterCount: 17,
                    ClipCount: 1,
                    ClipFileNames: ['00040.M2TS'],
                    VideoStreams: [{ Codec: 'h264' }],
                    AudioStreams: [{ Codec: 'dts' }],
                    SubtitleStreams: [{ Language: 'eng' }],
                    IsDefault: true,
                    IsSelected: true
                }
            ]
        });

        const result = await getBluRayPlaylists(api, 'item-id');

        expect(getUri).toHaveBeenCalledWith('/Videos/item-id/BluRay/Playlists');
        expect(get).toHaveBeenCalledWith('/Videos/item-id/BluRay/Playlists', {
            headers: {
                Authorization: 'MediaBrowser Token="test-token"'
            },
            signal: undefined
        });
        expect(result.Playlists).toHaveLength(1);
        expect(result.Playlists[0]).toMatchObject({
            Name: '00040.MPLS',
            ChapterCount: 17,
            ClipCount: 1,
            IsDefault: true,
            IsSelected: true
        });
        expect(result.EffectivePlaylistName).toBe('00040.MPLS');
    });

    it('normalizes camel-case playlist responses', async () => {
        const { api } = createApi({
            defaultPlaylistName: '00079.MPLS',
            effectivePlaylistName: '00079.MPLS',
            selectedPlaylistName: '00079.MPLS',
            selectedPlaylistIsValid: true,
            playlists: [
                {
                    name: '00079.MPLS',
                    chapterCount: 4,
                    clipCount: 2,
                    clipFileNames: ['00079.M2TS', '00080.M2TS'],
                    videoStreams: [{ codec: 'hevc', width: 3840, height: 2160 }],
                    audioStreams: [{ codec: 'truehd', language: 'eng', channels: 8 }],
                    subtitleStreams: [{ codec: 'pgssub', language: 'spa' }],
                    isDefault: false,
                    isSelected: true
                }
            ]
        });

        const result = await getBluRayPlaylists(api, 'item-id');

        expect(result.Playlists).toHaveLength(1);
        expect(result.Playlists[0]).toMatchObject({
            Name: '00079.MPLS',
            ChapterCount: 4,
            ClipCount: 2,
            IsDefault: false,
            IsSelected: true
        });
        expect(result).toMatchObject({
            DefaultPlaylistName: '00079.MPLS',
            EffectivePlaylistName: '00079.MPLS',
            SelectedPlaylistName: '00079.MPLS',
            SelectedPlaylistIsValid: true
        });
        expect(result.Playlists[0].VideoStreams[0]).toMatchObject({
            Codec: 'hevc',
            Width: 3840,
            Height: 2160
        });
        expect(result.Playlists[0].AudioStreams[0]).toMatchObject({
            Codec: 'truehd',
            Language: 'eng',
            Channels: 8
        });
        expect(result.Playlists[0].SubtitleStreams[0]).toMatchObject({
            Codec: 'pgssub',
            Language: 'spa'
        });
    });

    it('forwards the abort signal when loading playlists', async () => {
        const { api, get } = createApi({ Playlists: [] });
        const signal = {} as AbortSignal;

        await getBluRayPlaylists(api, 'item-id', signal);

        expect(get).toHaveBeenCalledWith('/Videos/item-id/BluRay/Playlists', {
            headers: {
                Authorization: 'MediaBrowser Token="test-token"'
            },
            signal
        });
    });

    it('posts the selected playlist and normalizes the response', async () => {
        const { api, getUri, post } = createApi({
            selectedPlaylistName: '00800.mpls',
            selectedPlaylistIsValid: true,
            playlists: []
        });

        const result = await setBluRayPlaylist(api, 'item-id', '00800.mpls');

        expect(getUri).toHaveBeenCalledWith('/Videos/item-id/BluRay/Playlist');
        expect(post).toHaveBeenCalledWith(
            '/Videos/item-id/BluRay/Playlist',
            { PlaylistName: '00800.mpls' },
            {
                headers: {
                    Authorization: 'MediaBrowser Token="test-token"'
                },
                signal: undefined
            }
        );
        expect(result).toMatchObject({
            SelectedPlaylistName: '00800.mpls',
            SelectedPlaylistIsValid: true,
            Playlists: []
        });
    });

    it('deletes the selected playlist and normalizes the response', async () => {
        const { api, deleteRequest, getUri } = createApi({
            EffectivePlaylistName: '00800.mpls',
            SelectedPlaylistName: null,
            SelectedPlaylistIsValid: true,
            Playlists: []
        });

        const result = await clearBluRayPlaylist(api, 'item-id');

        expect(getUri).toHaveBeenCalledWith('/Videos/item-id/BluRay/Playlist');
        expect(deleteRequest).toHaveBeenCalledWith('/Videos/item-id/BluRay/Playlist', {
            headers: {
                Authorization: 'MediaBrowser Token="test-token"'
            },
            signal: undefined
        });
        expect(result).toMatchObject({
            EffectivePlaylistName: '00800.mpls',
            SelectedPlaylistName: null,
            SelectedPlaylistIsValid: true,
            Playlists: []
        });
    });
});
