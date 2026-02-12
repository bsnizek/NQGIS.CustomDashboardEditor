/**
 * Override standardReducers.map to use a real map reducer instead of () => null
 * This enables state.map to work in dashboard context
 */

import mapReducer from '../../MapStore2/web/client/reducers/map';
import { mapConfigHistory } from '../../MapStore2/web/client/utils/MapHistoryUtils';
import { standardReducers } from '../../MapStore2/web/client/stores/defaultOptions';

// Create map reducer with history support (for undo/redo)
const mapWithHistory = mapConfigHistory(mapReducer);

export default function overrideMapReducer() {
    /*
    console.log('🗺️ overrideMapReducer() function CALLED');
    console.log('🗺️ standardReducers.map BEFORE:', standardReducers.map);
     */
    // Replace the null-returning map reducer with a real one
    standardReducers.map = mapWithHistory;

    /*
    console.log('🗺️ standardReducers.map AFTER:', standardReducers.map);
    console.log('✅ Override complete!');
     */
}
