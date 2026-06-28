/* eslint-disable react/jsx-no-bind */
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import React, { useCallback, useMemo, useState } from 'react';

import datetime from 'scripts/datetime';
import globalize from 'lib/globalize';
import { ServerConnections } from 'lib/jellyfin-apiclient';
import { toApi } from 'utils/jellyfin-apiclient/compat';

import {
    clearBluRayPlaylist,
    getBluRayPlaylists,
    setBluRayPlaylist
} from './api';
import type { BluRayPlaylistInfoDto } from './types';
import {
    getErrorMessage,
    getPlaylistStates,
    getStreamSummary,
    isPlaylistPersisted,
    sortPlaylists
} from './utils';

interface BluRayEditorProps {
    itemId: string;
    serverId: string;
    onClose: (updated: boolean) => void;
    onUpdateStarted: (update: Promise<unknown>) => void;
}

const queryKey = (serverId: string, itemId: string) => ['BluRay', serverId, itemId, 'Playlists'];

const BluRayEditor = ({ itemId, serverId, onClose, onUpdateStarted }: BluRayEditorProps) => {
    const { apiClient, api } = useMemo(() => {
        const client = ServerConnections.getApiClient(serverId);
        if (!client) {
            throw new Error(`No API client found for server ${serverId}`);
        }

        return { apiClient: client, api: toApi(client) };
    }, [serverId]);
    const userId = apiClient.getCurrentUserId();
    const queryClient = useQueryClient();
    const [updated, setUpdated] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const playlistsQuery = useQuery({
        queryKey: queryKey(serverId, itemId),
        queryFn: ({ signal }) => getBluRayPlaylists(api, itemId, signal)
    });

    const markUpdated = useCallback(async () => {
        setUpdated(true);
        await Promise.all([
            queryClient.invalidateQueries({ queryKey: ['User', userId, 'Items'] }),
            queryClient.invalidateQueries({ queryKey: ['ItemByType'] })
        ]);
    }, [queryClient, userId]);

    const playlistMutation = useMutation({
        mutationFn: (playlistName: string | null) =>
            playlistName ? setBluRayPlaylist(api, itemId, playlistName) : clearBluRayPlaylist(api, itemId),
        onMutate: () => {
            setError(null);
        },
        onSuccess: async data => {
            queryClient.setQueryData(queryKey(serverId, itemId), data);
            setError(null);
            await markUpdated();
        },
        onError: err => setError(getErrorMessage(err, globalize.translate('BluRayEditor.PlaylistSaveFailed')))
    });

    const playlists = useMemo(
        () => sortPlaylists(playlistsQuery.data?.Playlists || []),
        [playlistsQuery.data?.Playlists]
    );

    const updatePlaylist = (playlistName: string | null) => {
        onUpdateStarted(playlistMutation.mutateAsync(playlistName));
    };

    let playlistContent: React.ReactNode;
    if (playlistsQuery.isLoading) {
        playlistContent = (
            <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
                <CircularProgress />
            </Box>
        );
    } else if (!playlistsQuery.isError) {
        playlistContent = (
            <PlaylistTable
                playlists={playlists}
                selectedPlaylistName={playlistsQuery.data?.SelectedPlaylistName}
                effectivePlaylistName={playlistsQuery.data?.EffectivePlaylistName}
                isSaving={playlistMutation.isPending}
                onSelect={playlistName => updatePlaylist(playlistName)}
                onReset={() => updatePlaylist(null)}
            />
        );
    }

    return (
        <>
            <DialogTitle>{globalize.translate('BluRayEditor.Title')}</DialogTitle>
            <DialogContent dividers aria-busy={playlistMutation.isPending}>
                <Stack spacing={2}>
                    {playlistMutation.isPending && (
                        <Alert
                            severity='info'
                            icon={<CircularProgress color='inherit' size={20} />}
                        >
                            {globalize.translate('BluRayEditor.UpdatingMediaInfo')}
                        </Alert>
                    )}
                    {error && (
                        <Alert severity='error' onClose={() => setError(null)}>
                            {error}
                        </Alert>
                    )}
                    {playlistsQuery.data?.RefreshError && (
                        <Alert severity='error'>
                            {playlistsQuery.data.RefreshError}
                        </Alert>
                    )}
                    {playlistsQuery.isError && (
                        <Alert severity='error'>
                            {getErrorMessage(playlistsQuery.error, globalize.translate('BluRayEditor.PlaylistLoadFailed'))}
                        </Alert>
                    )}
                    {playlistsQuery.data?.SelectedPlaylistIsValid === false && (
                        <Alert severity='warning'>
                            {playlistsQuery.data.SelectedPlaylistError}
                        </Alert>
                    )}
                    {playlistContent}
                </Stack>
            </DialogContent>
            <DialogActions>
                <Button onClick={() => onClose(updated)}>
                    {globalize.translate('ButtonClose')}
                </Button>
            </DialogActions>
        </>
    );
};

interface PlaylistTableProps {
    playlists: BluRayPlaylistInfoDto[];
    selectedPlaylistName?: string | null;
    effectivePlaylistName?: string | null;
    isSaving: boolean;
    onSelect: (playlistName: string) => void;
    onReset: () => void;
}

const PlaylistTable = ({
    playlists,
    selectedPlaylistName,
    effectivePlaylistName,
    isSaving,
    onSelect,
    onReset
}: PlaylistTableProps) => (
    <Stack spacing={2}>
        <Box>
            <Typography variant='body2' color='text.secondary'>
                {globalize.translate('BluRayEditor.EffectivePlaylist', effectivePlaylistName || globalize.translate('None'))}
            </Typography>
            <Button
                startIcon={<RestartAltIcon />}
                onClick={onReset}
                disabled={isSaving || !selectedPlaylistName}
            >
                {globalize.translate('BluRayEditor.ResetAutomatic')}
            </Button>
        </Box>
        {!playlists.length && (
            <Alert severity='info'>
                {globalize.translate('BluRayEditor.NoPlaylists')}
            </Alert>
        )}
        <TableContainer>
            <Table size='small'>
                <TableHead>
                    <TableRow>
                        <TableCell>{globalize.translate('Name')}</TableCell>
                        <TableCell>{globalize.translate('Duration')}</TableCell>
                        <TableCell>{globalize.translate('BluRayEditor.Chapters')}</TableCell>
                        <TableCell>{globalize.translate('BluRayEditor.Clips')}</TableCell>
                        <TableCell>{globalize.translate('Video')}</TableCell>
                        <TableCell>{globalize.translate('Audio')}</TableCell>
                        <TableCell>{globalize.translate('Subtitles')}</TableCell>
                        <TableCell align='right'>{globalize.translate('Actions')}</TableCell>
                    </TableRow>
                </TableHead>
                <TableBody>
                    {playlists.map(playlist => {
                        const states = getPlaylistStates(playlist, selectedPlaylistName, effectivePlaylistName);
                        const isPersisted = isPlaylistPersisted(playlist.Name, selectedPlaylistName);

                        return (
                            <TableRow key={playlist.Name} selected={playlist.IsSelected}>
                                <TableCell>
                                    <Stack spacing={0.5}>
                                        <Typography>{playlist.Name}</Typography>
                                        <Typography variant='caption' color='text.secondary'>
                                            {states.map(state => globalize.translate(`BluRayEditor.State.${state}`)).join(' / ')}
                                        </Typography>
                                    </Stack>
                                </TableCell>
                                <TableCell>{playlist.RunTimeTicks ? datetime.getDisplayRunningTime(playlist.RunTimeTicks) : ''}</TableCell>
                                <TableCell>{playlist.ChapterCount}</TableCell>
                                <TableCell>{playlist.ClipFileNames.join(', ') || playlist.ClipCount}</TableCell>
                                <TableCell>{getStreamSummary(playlist.VideoStreams, 'video')}</TableCell>
                                <TableCell>{getStreamSummary(playlist.AudioStreams, 'audio')}</TableCell>
                                <TableCell>{getStreamSummary(playlist.SubtitleStreams, 'subtitle')}</TableCell>
                                <TableCell align='right'>
                                    <Button
                                        variant={isPersisted ? 'contained' : 'outlined'}
                                        onClick={() => onSelect(playlist.Name)}
                                        disabled={isSaving || isPersisted}
                                    >
                                        {globalize.translate('BluRayEditor.UseTitle')}
                                    </Button>
                                </TableCell>
                            </TableRow>
                        );
                    })}
                </TableBody>
            </Table>
        </TableContainer>
    </Stack>
);

export default BluRayEditor;
/* eslint-enable react/jsx-no-bind */
