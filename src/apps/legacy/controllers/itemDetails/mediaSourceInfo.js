/**
 * Overlays media-source-specific details without changing the base item's kind.
 * @param {Object} item The base item.
 * @param {Object} mediaSource The selected media source.
 * @returns {Object} The combined display model.
 */
export function mergeItemAndMediaSource(item, mediaSource) {
    return {
        ...item,
        ...mediaSource,
        Type: item.Type
    };
}
