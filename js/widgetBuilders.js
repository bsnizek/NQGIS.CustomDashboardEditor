import ChartBuilder from '@mapstore/plugins/widgetbuilder/ChartBuilder';
import TextBuilder from '@mapstore/plugins/widgetbuilder/TextBuilder';
import TableBuilder from '@mapstore/plugins/widgetbuilder/TableBuilder';
import MapBuilder from '@mapstore/plugins/widgetbuilder/MapBuilder';
import CounterBuilder from '@mapstore/plugins/widgetbuilder/CounterBuilder';
import LegendBuilder from '@mapstore/plugins/widgetbuilder/LegendBuilder';

export let widgetBuilders = [
    { name: "chart", builder: ChartBuilder },
    { name: "text", builder: TextBuilder },
    { name: "table", builder: TableBuilder },
    { name: "map", builder: MapBuilder },
    { name: "counter", builder: CounterBuilder },
    { name: "legend", builder: LegendBuilder }
];

const originalPush = widgetBuilders.push;
widgetBuilders.push = function(...args) {
    console.log('➕ Adding builder(s) to widgetBuilders:', args);
    const result = originalPush.apply(this, args);
    return result;
};
