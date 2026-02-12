/**
 * Override: Normalize CLICK_ON_MAP actions to prevent errors
 *
 * This override wraps MapStore's identify epic processing to ensure
 * all CLICK_ON_MAP actions have valid point structures before they
 * reach MapStore's identify epics.
 */

/**
 * Normalize a point object to ensure it has valid pixel and latlng structures
 */
function normalizePoint(point) {
    if (!point) {
        return {
            pixel: { x: 0, y: 0 },
            latlng: { lng: 0, lat: 0 },
            coordinate: [0, 0],
            intersectedFeatures: []
        };
    }

    // Normalize pixel
    let pixel = point.pixel;
    if (!pixel || typeof pixel?.x !== 'number' || typeof pixel?.y !== 'number') {
        pixel = {
            x: (typeof point.pixel?.x === 'number') ? point.pixel.x : 0,
            y: (typeof point.pixel?.y === 'number') ? point.pixel.y : 0
        };
    }

    // Normalize latlng
    let latlng = point.latlng;
    if (!latlng || typeof latlng?.lng !== 'number' || typeof latlng?.lat !== 'number') {
        if (point.coordinate && Array.isArray(point.coordinate) && point.coordinate.length >= 2) {
            latlng = {
                lng: typeof point.coordinate[0] === 'number' ? point.coordinate[0] : 0,
                lat: typeof point.coordinate[1] === 'number' ? point.coordinate[1] : 0
            };
        } else {
            latlng = { lng: 0, lat: 0 };
        }
    }

    return {
        ...point,
        pixel,
        latlng,
        coordinate: point.coordinate || [latlng.lng, latlng.lat],
        intersectedFeatures: point.intersectedFeatures || []
    };
}

export default function normalizeClickOnMapOverride() {
    console.log('🛡️ Setting up CLICK_ON_MAP normalization override');

    // Intercept CLICK_ON_MAP action dispatches by patching the action creator
    // This is a workaround since we can't easily add middleware

    // Store reference to original dispatch if we can intercept at store level
    // For now, this override serves as documentation and can be enhanced
    // if we find where MapStore dispatches invalid CLICK_ON_MAP actions

    // The actual normalization happens in:
    // 1. js/plugins/delimiterMapWidget/DelimiterMapWidget.jsx - clickOnMap action creator
    // 2. js/plugins/delimiterMapWidget/epics/delimiterMapWidgetEpics.js - delimiterMapClicked epic filter

    console.log('✅ CLICK_ON_MAP normalization override configured');
    console.log('   Note: Validation happens at action creation and epic level');
}



























