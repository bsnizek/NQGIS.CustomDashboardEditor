import Rx from 'rxjs';
import { DASHBOARD_LOADED } from '@mapstore/actions/dashboard';
import { updateWidgetProperty } from '@mapstore/actions/widgets';
import { getFloatingWidgets } from '@mapstore/selectors/widgets';
import { omit } from 'lodash';

/**
 * Automatically adds selectedGeometry to dependenciesMap of counter, chart and table widgets
 * that are connected to delimitermap widgets
 * TODO: change to impact on spatial filter
 */
export const autoAddSelectedGeometry = (action$, { getState = () => {} } = {}) =>
    action$.ofType(DASHBOARD_LOADED)
        // .do((action) => console.log('🔧 autoAddSelectedGeometry: DASHBOARD_LOADED action received'))
        .switchMap(() => {
            const state = getState();
            const widgets = getFloatingWidgets(state) || [];

            const actions = [];
            const customWidgets = widgets.filter(w =>
                (w.widgetType === 'counter' || w.widgetType === 'chart' || w.widgetType === 'table') && w.mapSync && w.dependenciesMap);

            console.log('  - Found counter/chart widgets with dependencies:', customWidgets.length);

            customWidgets.forEach(counter => {
                const { dependenciesMap = {}, id: counterId, widgetType } = counter;

                console.log(`  🔍 Counter ${counterId} dependenciesMap:`, dependenciesMap);

                // Try to determine the base dependency path (widgets[ID].maps[mapId])
                const dependencyPaths = Object.values(dependenciesMap).filter(p => typeof p === 'string');
                const basePathFromViewport = dependenciesMap.viewport ? dependenciesMap.viewport.replace(/\.viewport$/, '') : null;
                const basePathFromOtherDeps = dependencyPaths.reduce((acc, path) => {
                    if (acc) {
                        return acc;
                    }
                    const match = path.match(/(widgets\[[^\]]+\](?:\.maps\[[^\]]+\])?)/);
                    return match ? match[1] : null;
                }, null);
                const basePath = basePathFromViewport || basePathFromOtherDeps;

                if (!basePath) {
                    console.log(`    ⚠️ No dependency path found for widget ${counterId}`);
                    return;
                }

                const widgetIdMatch = basePath.match(/widgets\[([^\]]+)\]/);
                if (!widgetIdMatch) {
                    console.log(`    ⚠️ No widget ID found in dependency path: ${basePath}`);
                    return;
                }

                const dependencyWidgetId = widgetIdMatch[1];
                const dependencyWidget = widgets.find(w => w.id === dependencyWidgetId);

                console.log(`    🔍 Dependency widget ID: ${dependencyWidgetId}`);
                console.log(`    🔍 Dependency widget found:`, !!dependencyWidget);
                console.log(`    🔍 Dependency widget type:`, dependencyWidget?.widgetType);

                if (dependencyWidget && dependencyWidget.widgetType === 'delimitermap') {
                    console.log(`  📍 Counter ${counterId} is connected to delimiterMap ${dependencyWidgetId}`);

                    let updatedDependenciesMap = dependenciesMap;
                    let dependencyMapChanged = false;

                    // Remove viewport/bbox for counter, chart, and table widgets (they use geometry instead)
                    if ((widgetType === 'counter' || widgetType === 'chart' || widgetType === 'table') && 
                        (updatedDependenciesMap.viewport || updatedDependenciesMap.bbox)) {
                        console.log(`    🧹 Removing viewport/bbox from ${widgetType} dependenciesMap`);
                        updatedDependenciesMap = omit(updatedDependenciesMap, ['viewport', 'bbox']);
                        dependencyMapChanged = true;
                    }

                    if (!updatedDependenciesMap.selectedGeometry) {
                        console.log(`    ✨ Adding selectedGeometry to counter's dependenciesMap`);

                        const selectedGeometryPath = `${basePath}.selectedGeometry`;

                        console.log(`    - Path: "${selectedGeometryPath}"`);

                        updatedDependenciesMap = {
                            ...updatedDependenciesMap,
                            selectedGeometry: selectedGeometryPath
                        };
                        dependencyMapChanged = true;

                        console.log(`    - New dependenciesMap:`, updatedDependenciesMap);
                    } else if (dependencyMapChanged) {
                        console.log(`    ✅ selectedGeometry already set; viewport removed`);
                    } else {
                        console.log(`    ✅ selectedGeometry already in dependenciesMap`);
                    }

                    if (dependencyMapChanged) {
                        actions.push(
                            updateWidgetProperty(
                                counterId,
                                'dependenciesMap',
                                updatedDependenciesMap,
                                'replace',
                                'floating'
                            )
                        );
                    }
                } else {
                    console.log(`    ⚠️ Counter ${counterId} is not connected to a delimiterMap widget`);
                }
            });

            if (actions.length > 0) {
                console.log(`  🚀 Dispatching ${actions.length} UPDATE_PROPERTY actions to add selectedGeometry`);
                return Rx.Observable.from(actions);
            }

            console.log('  ✅ No actions needed, all counter/chart widgets already have selectedGeometry');
            return Rx.Observable.empty();
        });

/**
 * Epic that runs on any action to check for counter and chart widgets and add selectedGeometry if missing
 * This is a fallback in case DASHBOARD_LOADED doesn't trigger
 */
export const checkCounterWidgets = (action$, { getState = () => {} } = {}) =>
    action$
        .do((action) => {
            // Log more frequently to see if epic is running
            // if (action.type && (action.type.includes('UPDATE_PROPERTY') || action.type.includes('CLICK_ON_MAP'))) {
            //     console.log('🔧 checkCounterWidgets: Checking for counter widgets on', action.type);
            // }
        })
        .switchMap(() => {
            const state = getState();
            const widgets = getFloatingWidgets(state) || [];

            // console.log('🔧 checkCounterWidgets: Total floating widgets:', widgets.length);
            // console.log('🔧 checkCounterWidgets: Widget types:', widgets.map(w => ({id: w.id, type: w.widgetType, mapSync: w.mapSync, hasDependenciesMap: !!w.dependenciesMap})));

            // First, let's find ALL widgets that might be counters (any widget with 'counter' in the type)
            const potentialCounters = widgets.filter(w => w.widgetType && w.widgetType.includes('counter'));

            // Find all counter and chart widgets with the original filter
            const counterWidgets = widgets.filter(w =>
                (
                    w.widgetType === 'counter' ||
                    w.widgetType === 'chart' ||
                    w.widgetType === 'table') && w.mapSync && w.dependenciesMap);

            // If no counters found with strict filter, try looser filters
            if (counterWidgets.length === 0) {
                // console.log('🔧 checkCounterWidgets: No counters with strict filter, trying looser filters...');

                // Try just widgetType === 'counter'
                const countersByType = widgets.filter(w => w.widgetType === 'counter');
                // console.log('🔧 checkCounterWidgets: Counters by type only:', countersByType.length);

                // Try any widget with 'counter' in the type
                const countersByTypeContains = widgets.filter(w => w.widgetType && w.widgetType.includes('counter'));
                // console.log('🔧 checkCounterWidgets: Counters by type contains:', countersByTypeContains.length);

                // Use the looser filter for now
                const looseCounters = widgets.filter(w => w.widgetType && w.widgetType.includes('counter'));
                // console.log('🔧 checkCounterWidgets: Using loose filter, found:', looseCounters.length, 'widgets');
            }

            // Use loose counters if strict filter found nothing
            const widgetsToProcess = counterWidgets.length > 0 ? counterWidgets :
                widgets.filter(w => w.widgetType && (
                    w.widgetType.includes('counter') ||
                    w.widgetType.includes('table') ||
                    w.widgetType.includes('chart')
                ));

            if (widgetsToProcess.length === 0) {
                return Rx.Observable.empty();
            }

            const actions = [];

            widgetsToProcess.forEach(counter => {
                const { dependenciesMap, id: counterId, mapSync, widgetType } = counter;
                const hasDependencies = dependenciesMap && Object.keys(dependenciesMap).length > 0;

                // If no dependenciesMap, try to create one by connecting to delimiterMap
                if (!hasDependencies) {
                    // console.log(`🔧 checkCounterWidgets: Counter ${counterId} has no dependenciesMap, trying to connect to delimiterMap`);

                    // Find a delimiterMap widget to connect to
                    const delimiterMapWidget = widgets.find(w => w.widgetType === 'delimitermap');

                    if (delimiterMapWidget) {
                        // console.log(`🔧 checkCounterWidgets: Found delimiterMap widget ${delimiterMapWidget.id}, creating connection`);

                        const mapId = delimiterMapWidget.maps?.[0]?.mapId || 'default';
                        const basePath = `widgets[${delimiterMapWidget.id}].maps[${mapId}]`;

                        // Create a basic dependenciesMap for the counter/chart/table
                        // Don't include viewport for table, counter, or chart widgets (they use geometry instead)
                        const newDependenciesMap = {
                            layers: `${basePath}.layers`,
                            groups: `${basePath}.groups`,
                            selectedGeometry: `${basePath}.selectedGeometry`
                        };

                        // console.log(`🔧 checkCounterWidgets: Created dependenciesMap:`, newDependenciesMap);

                        // Update the counter widget with the new dependenciesMap and enable mapSync
                        actions.push(
                            updateWidgetProperty(
                                counterId,
                                'dependenciesMap',
                                newDependenciesMap,
                                'replace',
                                'floating'
                            ),
                            updateWidgetProperty(
                                counterId,
                                'mapSync',
                                true,
                                'replace',
                                'floating'
                            )
                        );

                        // console.log(`🔧 checkCounterWidgets: Added actions to connect counter ${counterId} to delimiterMap ${delimiterMapWidget.id}`);
                    } else {
                        // console.log(`🔧 checkCounterWidgets: No delimiterMap widget found to connect to`);
                    }
                    return;
                }

                // Find ANY dependency path to extract the widget ID (not just viewport)
                let dependencyWidgetId = null;
                let basePath = null;

                // Try to extract widget ID from any dependency path
                for (const [key, path] of Object.entries(dependenciesMap)) {
                    const widgetIdMatch = path?.match?.(/widgets\[([^\]]+)\]/);
                    if (widgetIdMatch) {
                        dependencyWidgetId = widgetIdMatch[1];
                        // Extract the base path (e.g., "widgets[ID].maps[mapId]")
                        const basePathMatch = path.match(/(widgets\[[^\]]+\](?:\.maps\[[^\]]+\])?)/);
                        if (basePathMatch) {
                            basePath = basePathMatch[1];
                        }
                        // console.log(`🔧 checkCounterWidgets: Found dependency widget ID from '${key}': ${dependencyWidgetId}`);
                        break;
                    }
                }

                if (!dependencyWidgetId) {
                    // console.log(`🔧 checkCounterWidgets: No widget ID found in any dependency path`);
                    return;
                }

                const dependencyWidget = widgets.find(w => w.id === dependencyWidgetId);

                if (dependencyWidget && dependencyWidget.widgetType === 'delimitermap') {
                    // Get the map ID from the delimiter map
                    const delimiterMapId = dependencyWidget.maps?.[0]?.mapId;

                    if (!delimiterMapId) {
                        return;
                    }

                    // Build the correct base path with the actual map ID
                    const correctBasePath = `widgets[${dependencyWidgetId}].maps[${delimiterMapId}]`;

                    // Remove viewport/bbox if present for table, counter, or chart widgets
                    let cleanedDependenciesMap = dependenciesMap;
                    let needsCleaning = false;
                    if ((widgetType === 'table' || widgetType === 'counter' || widgetType === 'chart') && 
                        (dependenciesMap.viewport || dependenciesMap.bbox)) {
                        cleanedDependenciesMap = omit(dependenciesMap, ['viewport', 'bbox']);
                        needsCleaning = true;
                    }

                    const missingDeps = [];
                    // Don't add viewport for table, counter, or chart widgets (they use geometry instead)
                    if (!cleanedDependenciesMap.selectedGeometry) {
                        missingDeps.push('selectedGeometry');
                    }

                    if (missingDeps.length > 0 || needsCleaning) {
                        const newDependenciesMap = {
                            ...cleanedDependenciesMap,
                            ...(missingDeps.includes('selectedGeometry') && { selectedGeometry: `${correctBasePath}.selectedGeometry` })
                        };

                        // console.log(`🔧 checkCounterWidgets: New dependenciesMap:`, newDependenciesMap);

                        actions.push(
                            updateWidgetProperty(
                                counterId,
                                'dependenciesMap',
                                newDependenciesMap,
                                'replace',
                                'floating'
                            )
                        );
                    } else {
                        // console.log(`🔧 checkCounterWidgets: Counter ${counterId} already has viewport and selectedGeometry`);
                    }
                } else {
                    // console.log(`🔧 checkCounterWidgets: Counter ${counterId} is not connected to a delimiterMap widget (connected to: ${dependencyWidget?.widgetType || 'unknown'})`);
                }
            });

            if (actions.length > 0) {
                return Rx.Observable.from(actions);
            }

            return Rx.Observable.empty();
        });

/**
 * Simple debug epic to check what widgets exist
 */
export const debugWidgets = (action$, { getState = () => {} } = {}) =>
    action$
        .do((action) => {
            // if (action.type && action.type.includes('CLICK_ON_MAP')) {
            //     console.log('🐛 debugWidgets: CLICK_ON_MAP detected, checking widgets');
            //     const state = getState();
            //     const widgets = getFloatingWidgets(state) || [];
            //     console.log('🐛 debugWidgets: All floating widgets:', widgets.map(w => ({
            //         id: w.id,
            //         type: w.widgetType,
            //         mapSync: w.mapSync,
            //         hasDependenciesMap: !!w.dependenciesMap,
            //         dependenciesMap: w.dependenciesMap
            //     })));
            // }
        })
        .switchMap(() => Rx.Observable.empty());

export default {
    autoAddSelectedGeometry,
    checkCounterWidgets,
    debugWidgets
};

