import { describe, expect, it, vi } from 'vitest';

vi.mock('./apphost', () => ({ appHost: {} }));
vi.mock('lib/globalize', () => ({
    default: {
        translate: (key: string) => key
    }
}));
vi.mock('lib/jellyfin-apiclient', () => ({ ServerConnections: {} }));

import { canEditBluRay } from './itemHelper';

const administrator = { Policy: { IsAdministrator: true } };
const user = { Policy: { IsAdministrator: false } };
const bluRayItem = {
    Id: '0123456789abcdef',
    MediaType: 'Video',
    VideoType: 'BluRay'
};

describe('canEditBluRay', () => {
    it('allows administrators to edit server-backed Blu-ray videos', () => {
        expect(canEditBluRay(administrator, bluRayItem)).toBe(true);
    });

    it('rejects non-administrators and non-Blu-ray media', () => {
        expect(canEditBluRay(user, bluRayItem)).toBe(false);
        expect(canEditBluRay(administrator, { ...bluRayItem, VideoType: 'VideoFile' })).toBe(false);
        expect(canEditBluRay(administrator, { ...bluRayItem, MediaType: 'Audio' })).toBe(false);
    });

    it('rejects local items and missing inputs', () => {
        expect(canEditBluRay(administrator, { ...bluRayItem, Id: 'local:bluray' })).toBe(false);
        expect(canEditBluRay(undefined, bluRayItem)).toBe(false);
        expect(canEditBluRay(administrator, undefined)).toBe(false);
    });

    it('rejects virtual, offline, and remote items while allowing omitted location data', () => {
        expect(canEditBluRay(administrator, { ...bluRayItem, IsVirtualItem: true })).toBe(false);
        expect(canEditBluRay(administrator, { ...bluRayItem, LocationType: 'Virtual' })).toBe(false);
        expect(canEditBluRay(administrator, { ...bluRayItem, LocationType: 'Offline' })).toBe(false);
        expect(canEditBluRay(administrator, { ...bluRayItem, LocationType: 'Remote' })).toBe(false);
        expect(canEditBluRay(administrator, { ...bluRayItem, LocationType: 'FileSystem' })).toBe(true);
        expect(canEditBluRay(administrator, bluRayItem)).toBe(true);
    });
});
