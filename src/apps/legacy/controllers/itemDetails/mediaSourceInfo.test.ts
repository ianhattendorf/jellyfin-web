import { describe, expect, it } from 'vitest';

import { mergeItemAndMediaSource } from './mediaSourceInfo';

describe('item details media source info', () => {
    it('uses source metadata without replacing the base item type', () => {
        const item = { Name: 'Movie', Type: 'Movie', RunTimeTicks: 100 };
        const mediaSource = { Name: 'Director cut', Type: 'Default', RunTimeTicks: 200 };

        expect(mergeItemAndMediaSource(item, mediaSource)).toEqual({
            Name: 'Director cut',
            Type: 'Movie',
            RunTimeTicks: 200
        });
    });

    it('does not mutate either input', () => {
        const item = { Type: 'Episode' };
        const mediaSource = { Type: 'Grouping' };

        mergeItemAndMediaSource(item, mediaSource);

        expect(item).toEqual({ Type: 'Episode' });
        expect(mediaSource).toEqual({ Type: 'Grouping' });
    });
});
