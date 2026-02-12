/*
 * Override for widgets epics to support delimiter map widgets
 */
import Rx from 'rxjs';
import { get, omit, omitBy, endsWith, includes } from 'lodash';

import {
    TOGGLE_CONNECTION,
    WIDGET_SELECTED,
    EDITOR_SETTING_CHANGE,
    toggleDependencySelector,
    DEPENDENCY_SELECTOR_KEY,
    WIDGETS_REGEX,
    WIDGETS_MAPS_REGEX,
    onEditorChange
} from '../../MapStore2/web/client/actions/widgets';

// Inline selector functions to avoid circular dependency
const isWidgetSelectionActive = (state) => get(state, 'widgets.builder.settings.dependencySelector.active', false);
const getDependencySelectorConfig = (state) => get(state, 'widgets.builder.settings.dependencySelector', {});

import { LOCATION_CHANGE } from 'connected-react-router';

// Helper function - matches original MapStore updateDependencyMap exactly
const updateDependencyMap = (active, targetId, { dependenciesMap, mappings, sourceWidgetType }) => {
    const tableDependencies = ["layer", "filter", "quickFilters", "options"];
    const mapDependencies = ["layers", "groups", "viewport", "zoom", "center"];
    const id = (WIDGETS_REGEX.exec(targetId) || [])[1];
    const cleanDependenciesMap = omitBy(dependenciesMap, i => i.indexOf(id) === -1);

    const depToTheWidget = targetId.split(".maps")[0];
    const overrides = Object.keys(mappings).filter(k => mappings[k] !== undefined).reduce( (ov, k) => {
        if (!endsWith(targetId, "map") && includes(tableDependencies, k)) {
            return {
                ...ov,
                [k]: `${targetId}.${mappings[k]}`
            };
        }
        if (endsWith(targetId, "map")) {
            if (includes(mapDependencies, k)) {
                // Skip viewport/bbox for table, counter, and chart widgets (they use geometry instead)
                if (k === "viewport" && (sourceWidgetType === "table" || sourceWidgetType === "counter" || sourceWidgetType === "chart")) {
                    return ov;
                }
                return {
                    ...ov,
                    [k]: targetId === "map" ? mappings[k] : `${targetId.replace(/.map$/, "")}.${mappings[k]}`
                };
            }
            return {
                ...ov,
                [k]: `${depToTheWidget}.${mappings[k]}`
            };
        }
        return ov;
    }, {});

    return active
        ? { ...cleanDependenciesMap, ...overrides, ["dependenciesMap"]: `${depToTheWidget}.dependenciesMap`, ["mapSync"]: `${depToTheWidget}.mapSync`}
        : omit(cleanDependenciesMap, [Object.keys(mappings)]);
};

// Helper function to configure widget dependencies
const configureDependency = (active, dependency, options) =>
    Rx.Observable.of(
        onEditorChange("mapSync", active),
        onEditorChange('dependenciesMap',
            updateDependencyMap(active, dependency, options)
        )
    );

/**
 * Toggles the dependencies setup and widget selection for dependencies
 * (if more than one widget is available for connection)
 *
 * OVERRIDE: Modified to support delimiter map widgets
 * TODO: how dcan we override this?
 */
export const toggleWidgetConnectFlow = (action$, {getState = () => {}} = {}) =>
    action$.ofType(TOGGLE_CONNECTION).switchMap(({ active, availableDependencies = [], options}) =>
        (active && availableDependencies.length > 0)
            // activate flow
            ? availableDependencies.length === 1
                // case singleMap
                ? configureDependency(active, availableDependencies[0], options)
                // case of multiple map
                : Rx.Observable.of(toggleDependencySelector(active, {
                    availableDependencies
                })
                ).merge(
                    action$.ofType(WIDGET_SELECTED)
                        .filter(() => isWidgetSelectionActive(getState()))
                        .switchMap(({ widget }) => {
                            const ad = get(getDependencySelectorConfig(getState()), 'availableDependencies');
                            let deps = ad.filter(d => (WIDGETS_REGEX.exec(d) || [])[1] === widget.id);

                            // OVERRIDE: Support both 'map' and 'delimitermap' widget types
                            if (widget.widgetType === 'map' || widget.widgetType === 'delimitermap') {
                                deps = deps.filter(d => (WIDGETS_MAPS_REGEX.exec(d) || [])[2] === widget.selectedMapId);
                            }

                            return configureDependency(active, deps[0], options).concat(Rx.Observable.of(toggleDependencySelector(false, {})));
                        }).takeUntil(
                            action$.ofType(LOCATION_CHANGE)
                                .merge(action$.filter(({ type, key } = {}) => type === EDITOR_SETTING_CHANGE && key === DEPENDENCY_SELECTOR_KEY))
                        )
                )

            // deactivate flow
            : configureDependency(active, availableDependencies[0], options)
    );

// The original epics will still be loaded from other imports
export default {
    toggleWidgetConnectFlow,        // Our custom version that supports delimiter map widgets
    // alignDependenciesToWidgets: alignDependenciesExtended  // Extended to include selectedGeometry in dependencies
};

