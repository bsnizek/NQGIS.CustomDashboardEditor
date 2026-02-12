// TODO: retire ?

import { get, find, findIndex, isEmpty } from 'lodash';
import { WIDGETS_REGEX, MAPS_REGEX } from '@mapstore/actions/widgets';

export const getDependentWidget = (k, widgets) => {
    const regRes = WIDGETS_REGEX.exec(k);
    if (regRes) {
        const id = regRes && regRes[1];
        return find(widgets, { id });
    }
    return null;
};

export const getMapDependencyPath = (k, widgetId, widgetMaps) => {
    let [match, mapId] = MAPS_REGEX.exec(k) || [];
    const widgetWithMaps = find(widgetMaps, {id: widgetId});
    const { maps } = widgetWithMaps || {};
    if (match && !isEmpty(maps)) {
        const index = findIndex(maps, { mapId });
        return match.replace(mapId, index);
    }
    return k;
};

export const getWidgetDependency = (k, widgets, maps) => {
    const regRes = WIDGETS_REGEX.exec(k);
    let rest = regRes && regRes[2];
    const widgetId = regRes[1];
    rest = getMapDependencyPath(rest, widgetId, maps);
    const widget = getDependentWidget(k, widgets);
    return rest ? get(widget, rest) : widget;
};
