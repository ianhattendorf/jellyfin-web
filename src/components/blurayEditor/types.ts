import type { MediaStream } from '@jellyfin/sdk/lib/generated-client';

export interface BluRayPlaylistInfoDto {
    Name: string;
    RunTimeTicks?: number | null;
    ChapterCount: number;
    ClipCount: number;
    ClipFileNames: string[];
    VideoStreams: MediaStream[];
    AudioStreams: MediaStream[];
    SubtitleStreams: MediaStream[];
    IsDefault: boolean;
    IsSelected: boolean;
}

export interface BluRayPlaylistListDto {
    DefaultPlaylistName?: string | null;
    SelectedPlaylistName?: string | null;
    EffectivePlaylistName?: string | null;
    SelectedPlaylistIsValid: boolean;
    SelectedPlaylistError?: string | null;
    RefreshError?: string | null;
    Playlists: BluRayPlaylistInfoDto[];
}
