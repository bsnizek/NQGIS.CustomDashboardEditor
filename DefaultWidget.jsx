import React from 'react';

import {DelimiterMapWidget} from "@js/plugins/delimiterMapWidget/components/enhancedWidgets";
import {CustomCounterWidget} from "@js/plugins/delimiterMapWidget/components/CustomCounterWidget";

import {
    TextWidget,
    TableWidget,
    // CounterWidget,
    MapWidget,
    LegendWidget,
    ChartWidget
} from "@mapstore/components/widgets/widget/enhancedWidgets";

const getWidgetOpts = (w) => w?.widgetOpts?.[w.widgetType];

const renderTextWidget = (props) => {
    const {w, toggleCollapse, onDelete, onEdit} = props;
    return (<TextWidget {...w}
        toggleCollapse={toggleCollapse}
        onDelete={onDelete}
        onEdit={onEdit}/>);
};

const renderTableWidget = (props) => {
    const {w, toggleCollapse, exportCSV, dependencies, onDelete, onEdit} = props;
    return <TableWidget {...w}
        {...getWidgetOpts(w)}
        toggleCollapse={toggleCollapse}
        exportCSV={exportCSV}
        dependencies={dependencies}
        onDelete={onDelete}
        onEdit={onEdit}
    />;
};

const renderCounterWidget = (props) => {
    const {w, toggleCollapse, dependencies, onDelete, onEdit} = props;
    console.log('🎨 DefaultWidget rendering counter:', w.id);
    console.log('  - dependencies prop:', dependencies);
    console.log('  - dependencies keys:', Object.keys(dependencies || {}));
    console.log('  - dependenciesMap:', w.dependenciesMap);
    return <CustomCounterWidget {...w}
        {...getWidgetOpts(w)}
        toggleCollapse={toggleCollapse}
        dependencies={dependencies}
        onDelete={onDelete}
        onEdit={onEdit} />;
};

const renderMapWidget = (props) => {
    const {w, toggleCollapse, dependencies, onDelete, onEdit} = props;
    return <MapWidget {...w}
        {...getWidgetOpts(w)}
        toggleCollapse={toggleCollapse}
        dependencies={dependencies}
        onDelete={onDelete}
        onEdit={onEdit} />;
};

const renderDelimiterMapWidget = (props) => {
    const {w, toggleCollapse, dependencies, onDelete, onEdit} = props;
    if (!DelimiterMapWidget) {
        // console.error('DelimiterMapWidget is undefined!');
        return null;
    }
    return <DelimiterMapWidget {...w}
        {...getWidgetOpts(w)}
        toggleCollapse={toggleCollapse}
        dependencies={dependencies}
        onDelete={onDelete}
        onEdit={onEdit} />;
};

const renderLegendWidget = (props) => {
    const {w, toggleCollapse, dependencies, onDelete, onEdit} = props;
    return <LegendWidget {...w}
        {...getWidgetOpts(w)}
        toggleCollapse={toggleCollapse}
        dependencies={dependencies}
        onDelete={onDelete}
        onEdit={onEdit} />;
};

const renderChartWidget = (props) => {
    const {w, toggleCollapse, exportCSV, exportImage, dependencies, onDelete, onEdit} = props;
    return (<ChartWidget {...w}
        {...getWidgetOpts(w)}
        toggleCollapse={toggleCollapse}
        exportCSV={exportCSV}
        dependencies={dependencies}
        exportImage={exportImage}
        onDelete={onDelete}
        onEdit={onEdit} />);
};

/**
 * Renders proper widget by widgetType, binding props and methods
 */
const DefaultWidget = ({
    dependencies,
    toggleCollapse = () => {},
    exportCSV = () => {},
    exportImage = () => {},
    onDelete = () => {},
    onEdit = () => {},
    ...w
} = {}) => {
    const props = {w, dependencies, toggleCollapse, exportCSV, exportImage, onDelete, onEdit};

    switch(w.widgetType) {
        case "text":
            return renderTextWidget(props);
        case "table":
            return renderTableWidget(props);
        case "counter":
            return renderCounterWidget(props);
        case "map":
            return renderMapWidget(props);
        case "delimitermap":
            return renderDelimiterMapWidget(props);
        case "legend":
            return renderLegendWidget(props);
        default:
            return renderChartWidget(props);
    }
};
export default DefaultWidget;
