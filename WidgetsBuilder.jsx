/*
 * Copyright 2017, GeoSolutions Sas.
 * All rights reserved.
 *
 * This source code is licensed under the BSD-style license found in the
 * LICENSE file in the root directory of this source tree.
 */

import React from 'react';
import PropTypes from 'prop-types';
import epics from '@mapstore/epics/widgetsbuilder';
import { createPlugin } from '@mapstore/utils/PluginsUtils';

import DockPanel from "@mapstore/components/misc/panels/DockPanel";

import {connect} from 'react-redux';
import {createSelector} from 'reselect';
import { compose } from 'recompose';

import {setControlProperty} from '@mapstore/actions/controls';

import {mapLayoutValuesSelector} from '@mapstore/selectors/maplayout';
import {widgetBuilderSelector, widgetBuilderAvailable} from '@mapstore/selectors/controls';
import { dependenciesSelector, availableDependenciesForEditingWidgetSelector} from '@mapstore/selectors/widgets';
import { toggleConnection, createWidget } from '@mapstore/actions/widgets';
import withMapExitButton from '@mapstore/plugins/widgetbuilder/enhancers/withMapExitButton';
import FeatureEditorButton from '@mapstore/plugins/widgetbuilder/FeatureEditorButton';
import CustomWidgetTypeBuilder from "./CustomWidgetTypeBuilder";

const Builder = compose(
    connect(
        createSelector(
            dependenciesSelector,
            availableDependenciesForEditingWidgetSelector,
            (dependencies, availableDependenciesProps) => ({ dependencies, ...availableDependenciesProps }))
        , { toggleConnection }),
    withMapExitButton
)(CustomWidgetTypeBuilder);

class SideBarComponent extends React.Component {
    static propTypes = {
        id: PropTypes.string,
        enabled: PropTypes.bool,
        limitDockHeight: PropTypes.bool,
        fluid: PropTypes.bool,
        zIndex: PropTypes.number,
        dockSize: PropTypes.number,
        position: PropTypes.string,
        onMount: PropTypes.func,
        onUnmount: PropTypes.func,
        onClose: PropTypes.func,
        dimMode: PropTypes.string,
        src: PropTypes.string,
        style: PropTypes.object,
        layout: PropTypes.object
    };
    static defaultProps = {
        id: "widgets-builder-plugin",
        enabled: false,
        dockSize: 500,
        limitDockHeight: true,
        zIndex: 10000,
        fluid: false,
        dimMode: "none",
        position: "left",
        onMount: () => {},
        onUnmount: () => {},
        onClose: () => {},
        layout: {}
    };
    componentDidMount() {
        this.props.onMount();
    }

    componentWillUnmount() {
        this.props.onUnmount();
    }
    render() {
        // debugger;
        return (
            <DockPanel
                open={this.props.enabled}
                size={this.props.dockSize}
                zIndex={this.props.zIndex}
                position={this.props.position}
                className="widgets-builder"
                bsStyle="primary"
                hideHeader
                style={{...this.props.layout, background: "white"}}>
                <Builder
                    enabled={this.props.enabled}
                    onClose={this.props.onClose}
                    typeFilter={({ type } = {}) => type !== 'map' && type !== 'legend'}
                />
            </DockPanel>);

    }
}
/**
 * Editor for map widgets
 * @memberof plugins
 * @name WidgetsBuilder
 * @class
 *
 */
const Plugin = connect(
    createSelector(
        widgetBuilderSelector,
        state => mapLayoutValuesSelector(state, {height: true}),
        (enabled, layout) => ({
            enabled,
            layout
        })), {
        onMount: () => setControlProperty("widgetBuilder", "available", true),
        onUnmount: () => setControlProperty("widgetBuilder", "available", false),
        onClose: setControlProperty.bind(null, "widgetBuilder", "enabled", false, false)
    }

)(SideBarComponent);

const WidgetsBuilderButton = connect((state) => ({ available: widgetBuilderAvailable(state) }), {
    onClick: createWidget
})(({
        onClick,
        selectedNodes,
        status,
        itemComponent,
        statusTypes,
        available,
        ...props
    }) => {
    const ItemComponent = itemComponent;
    const layer = selectedNodes?.[0]?.node;
    // debugger;
    if (available && [statusTypes.LAYER].includes(status) && layer?.search && layer.search !== 'vector' && !layer?.error) {
        return (
            <ItemComponent
                {...props}
                glyph="stats"
                tooltipId={'toc.createWidget'}
                onClick={() => onClick()}
            />
        );
    }
    return null;
});

export default createPlugin('WidgetsBuilder', {
    component: Plugin,
    epics,
    containers: {
        TOC: {
            doNotHide: true,
            name: "WidgetBuilder",
            target: 'toolbar',
            Component: WidgetsBuilderButton,
            position: 10,
            priority: 1
        },
        FeatureEditor: {
            doNotHide: true,
            target: "toolbar",
            position: 21,
            Component: FeatureEditorButton
        }
    }
});
