import { describe, expect, it } from 'vitest';

import type { BluRayPlaylistInfoDto } from './types';
import {
    getErrorMessage,
    getPlaylistStates,
    getStreamSummary,
    isPlaylistPersisted,
    sortPlaylists
} from './utils';

const createPlaylist = (
    Name: string,
    RunTimeTicks: number | null,
    IsDefault = false
): BluRayPlaylistInfoDto => ({
    Name,
    RunTimeTicks,
    ChapterCount: 0,
    ClipCount: 0,
    ClipFileNames: [],
    VideoStreams: [],
    AudioStreams: [],
    SubtitleStreams: [],
    IsDefault,
    IsSelected: false
});

describe('Blu-ray editor utilities', () => {
    it('sorts playlists by descending duration and then canonical name', () => {
        const playlists = [
            createPlaylist('00801.mpls', 20),
            createPlaylist('00800.mpls', 20),
            createPlaylist('00001.mpls', null),
            createPlaylist('00900.mpls', 30)
        ];

        expect(sortPlaylists(playlists).map(playlist => playlist.Name)).toEqual([
            '00900.mpls',
            '00800.mpls',
            '00801.mpls',
            '00001.mpls'
        ]);
        expect(playlists[0].Name).toBe('00801.mpls');
    });

    it('labels the effective fallback as automatic and allows it to be persisted', () => {
        const playlist = createPlaylist('00800.mpls', 20, true);

        expect(getPlaylistStates(playlist, null, '00800.mpls')).toEqual(['automatic', 'default']);
        expect(isPlaylistPersisted(playlist.Name, null)).toBe(false);
    });

    it('labels and disables only the explicitly persisted playlist', () => {
        const playlist = createPlaylist('00800.mpls', 20, true);

        expect(getPlaylistStates(playlist, '00800.MPLS', '00800.mpls')).toEqual(['selected', 'default']);
        expect(isPlaylistPersisted(playlist.Name, '00800.MPLS')).toBe(true);
    });

    it('summarizes video, audio, and subtitle streams', () => {
        expect(getStreamSummary([
            { Codec: 'hevc', Width: 3840, Height: 2160 },
            { Codec: 'h264', Width: 1920 }
        ], 'video')).toBe('HEVC 3840x2160, H264 1920x?');
        expect(getStreamSummary([
            { Language: 'eng', Codec: 'truehd', Channels: 8 }
        ], 'audio')).toBe('eng TRUEHD 8 ch');
        expect(getStreamSummary([
            { Language: 'spa', Codec: 'pgssub' }
        ], 'subtitle')).toBe('spa PGSSUB');
        expect(getStreamSummary([], 'audio')).toBe('');
    });

    it('extracts useful API and JavaScript error messages', () => {
        expect(getErrorMessage({ response: { data: 'invalid playlist' } }, 'fallback'))
            .toBe('invalid playlist');
        expect(getErrorMessage(new Error('network failed'), 'fallback'))
            .toBe('network failed');
        expect(getErrorMessage({ response: { data: { title: 'Bad Request' } } }, 'fallback'))
            .toBe('fallback');
        expect(getErrorMessage(null, 'fallback')).toBe('fallback');
    });
});
