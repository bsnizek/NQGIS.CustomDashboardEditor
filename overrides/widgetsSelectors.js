import { createSelector } from 'reselect';
import { flatten, castArray, get } from 'lodash';
import { mapSelector } from '../../MapStore2/web/client/selectors/map';
import { pathnameSelector } from '../../MapStore2/web/client/selectors/router';
import { canTableWidgetBeDependency } from '../../MapStore2/web/client/utils/WidgetsUtils';
import { getWidgetDependency } from '../overrides/WidgetsUtilsCustom';
import { createShallowSelector } from '../../MapStore2/web/client/utils/ReselectUtils';
import { WIDGETS_REGEX } from '../../MapStore2/web/client/actions/widgets';

// Import all original selectors
import * as originalSelectors from '../../MapStore2/web/client/selectors/widgets';

// Re-export all selectors that we DON'T override
export {
    getFloatingWidgets,
    getTableWidgets,
    getEditingWidget,
    getEditorSettings,
    getChartWidgetLayers,
    getWidgetLayer,
    // dependenciesSelector,  // ← DON'T export this, we'll create custom version below
    getDashboardWidgets,
    getDashboardWidgetsLayout,
    isWidgetSelectionActive,
    getWidgetsDependenciesGroups,
    getMaximizedState,
    getVisibleFloatingWidgets,
    getFloatingWidgetsLayout,
    getTblWidgetZoomLoader,
    isTrayEnabled,
    widgetsConfig,
    dashboardHasWidgets,
    getEditingWidgetLayer,
    getEditingWidgetFilter,
    getWidgetFilterKey,
    getDependencySelectorConfig,
    returnToFeatureGridSelector,
    getDependenciesMap,
    getDependenciesKeys
} from '../../MapStore2/web/client/selectors/widgets';

// Create our custom selector that includes delimitermap widgets
export const getMapWidgets = (state) => {
    const floatingWidgets = originalSelectors.getFloatingWidgets(state) || [];
    const mapWidgets = floatingWidgets.filter(({ widgetType } = {}) =>
        widgetType === "map" || widgetType === "delimitermap"
    );

    return mapWidgets;
};

// TODO: remove ?
// Override availableDependenciesSelector to use our custom getMapWidgets
export const availableDependenciesSelector = createSelector(
    getMapWidgets,
    originalSelectors.getTableWidgets,
    mapSelector,
    pathnameSelector,
    (ws = [], tableWidgets = [], map = [], pathname) => ({
        availableDependencies:
            flatten(ws
                .map(({id, maps = []}) => maps.map(({mapId} = {})=> `widgets[${id}].maps[${mapId}].map`)))
                .concat(castArray(map).map(() => "map"))
                .concat(castArray(tableWidgets).filter(() => pathname.indexOf("viewer") === -1).map(({id}) => `widgets[${id}]`))
    })
);

// Override availableDependenciesForEditingWidgetSelector to use our custom getMapWidgets
export const availableDependenciesForEditingWidgetSelector = createSelector(
    getMapWidgets,
    originalSelectors.getTableWidgets,
    mapSelector,
    pathnameSelector,
    originalSelectors.getEditingWidget,
    (ws = [], tableWidgets = [], map = {}, pathname, editingWidget) => {
        const result = {
            availableDependencies:
                flatten(ws
                    .map(({id, maps = []}) => maps.map(({mapId} = {})=> `widgets[${id}].maps[${mapId}].map`)))
                    .concat(castArray(map).map(() => map ? "map" : null))
                    .filter(w => w)
                    .concat(castArray(tableWidgets)
                        .filter(({id}) => pathname.indexOf("viewer") === -1 && canTableWidgetBeDependency(tableWidgets.find(w => w.id === id), editingWidget))
                        .map(({id}) => `widgets[${id}]`))
        };
        return result;
    }
);


/**
 * CUSTOM dependenciesSelector that uses our custom getMapWidgets
 * This ensures delimitermap widgets are included when resolving dependencies
 * 
 * Structure matches original MapStore dependenciesSelector exactly, but uses
 * our custom getMapWidgets that includes delimitermap widgets
 * 
 * Also passes state to getWidgetDependency so it can check root state for layers
 * when they're not found in widget structure (for delimitermap widgets)
 */
export const dependenciesSelector = createShallowSelector(
    originalSelectors.getDependenciesMap,
    originalSelectors.getDependenciesKeys,
    // produces the array of values of the keys in getDependenciesKeys
    // Pass state as third parameter so getWidgetDependency can access root state layers
    state => originalSelectors.getDependenciesKeys(state).map(k =>
        k.indexOf("map.") === 0
            ? get(mapSelector(state), k.slice(4))
            : k.match(WIDGETS_REGEX)
                ? getWidgetDependency(k, originalSelectors.getFloatingWidgets(state), getMapWidgets(state), state)
                : get(state, k) ),
    // iterate the dependencies keys to set the dependencies values in a map
    (map, keys, values) => keys.reduce((acc, k, i) => ({
        ...acc,
        [Object.keys(map)[i]]: values[i]
    }), {})
);

const override = () => {
    // console.log('Custom widget selectors created to include delimitermap widgets in dependencies');
};

export default override;
