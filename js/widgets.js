import React from 'react';
import Message from '@mapstore/components/I18N/Message';

export let widgets = [{
    title: <Message msgId={"widgets.types.chart.title"} />,
    type: "chart",
    caption: <Message msgId={"widgets.types.chart.caption"} />,
    glyph: "stats",
    className: "ms-widget-selector-chart"
}, {
    title: <Message msgId={"widgets.types.text.title"} />,
    type: "text",
    glyph: "sheet",
    caption: <Message msgId={"widgets.types.text.caption"} />,
    className: "ms-widget-selector-text"
}, {
    title: <Message msgId={"widgets.types.table.title"} />,
    type: "table",
    glyph: "features-grid",
    caption: <Message msgId={"widgets.types.table.caption"} />,
    className: "ms-widget-selector-table"
}, {
    title: <Message msgId={"widgets.types.counter.title"} />,
    type: "counter",
    glyph: "counter",
    caption: <Message msgId={"widgets.types.counter.caption"} />,
    className: "ms-widget-selector-counter"
}, {
    title: <Message msgId={"widgets.types.map.title"} />,
    type: "map",
    glyph: "1-map",
    caption: <Message msgId={"widgets.types.map.caption"} />,
    className: "ms-widget-selector-map"
}, {
    title: <Message msgId={"widgets.types.legend.title"} />,
    type: "legend",
    glyph: "list",
    caption: <Message msgId={"widgets.types.legend.caption"} />,
    className: "ms-widget-selector-legend"
}];

const originalPush = widgets.push;
widgets.push = function(...args) {
    if (typeof args[0] === 'number') {
        const index = args[0];
        const itemsToInsert = args.slice(1);
        itemsToInsert.forEach((item, i) => {
            this.splice(index + i, 0, item);
        });
        return this.length;
    } else {
        // Default behavior: push to end
        return originalPush.apply(this, args);
    }
};
