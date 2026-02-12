/*
 * Copyright 2020, GeoSolutions Sas.
 * All rights reserved.
 *
 * This source code is licensed under the BSD-style license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * OVERRIDE: Modified to support delimiter map widgets in widget selection
 */

import PropTypes from 'prop-types';
import React from 'react';
import { withResizeDetector } from 'react-resize-detector';
import { connect } from 'react-redux';
import { compose, withHandlers, withProps, defaultProps, pure } from 'recompose';
import { createSelector } from 'reselect';
import { isEmpty } from 'lodash';

import {
    changeLayout,
    deleteWidget,
    editWidget,
    exportCSV,
    selectWidget,
    updateWidgetProperty,
    toggleMaximize
} from '../../MapStore2/web/client/actions/widgets';
import widgetsReducers from '../overrides/widgetsReducer';
import CustomWidgetsView from '../overrides/CustomWidgetsView';

// Import Dashboard pieces to rebuild it with CustomWidgetsView
import { widthProvider } from '../../MapStore2/web/client/components/layout/enhancers/gridLayout';
import emptyState from '../../MapStore2/web/client/components/misc/enhancers/emptyState';
import withSelection from '../../MapStore2/web/client/components/widgets/view/enhancers/withSelection';
import Message from '../../MapStore2/web/client/components/I18N/Message';
import {
    dashboardResource,
    isBrowserMobile,
    isDashboardLoading,
    showConnectionsSelector,
    isDashboardAvailable,
    dashboardTitleSelector
} from '../../MapStore2/web/client/selectors/dashboard';
import { currentLocaleLanguageSelector, currentLocaleSelector } from '../../MapStore2/web/client/selectors/locale';
import { isLocalizedLayerStylesEnabledSelector, localizedLayerStylesEnvSelector } from '../../MapStore2/web/client/selectors/localizedLayerStyles';

// Import most selectors from original
import {
    getDashboardWidgets,
    getDashboardWidgetsLayout,
    getEditingWidget,
    getWidgetsDependenciesGroups,
    isWidgetSelectionActive,
    getMaximizedState
} from '../../MapStore2/web/client/selectors/widgets';

// Import CUSTOM dependenciesSelector from our override!
import { dependenciesSelector } from '@js/overrides/widgetsSelectors';

import dashboardReducers from '../../MapStore2/web/client/reducers/dashboard';
import dashboardEpics from '../../MapStore2/web/client/epics/dashboard';
import widgetsEpicsOriginal from '../../MapStore2/web/client/epics/widgets';
import widgetsEpicsCustom from '../overrides/widgetsEpics';
import autoAddSelectedGeometryEpic from '../overrides/autoAddSelectedGeometryEpic';
import GlobalSpinner from '../../MapStore2/web/client/components/misc/spinners/GlobalSpinner/GlobalSpinner';
import { createPlugin } from '../../MapStore2/web/client/utils/PluginsUtils';
import { canTableWidgetBeDependency } from '../../MapStore2/web/client/utils/WidgetsUtils';
import usePluginItems from '../../MapStore2/web/client/hooks/usePluginItems';

// Merge original and custom epics (custom overrides original)
const widgetsEpics = {
    ...widgetsEpicsOriginal,
    ...widgetsEpicsCustom,
    ...autoAddSelectedGeometryEpic
};

const WIDGET_MOBILE_RIGHT_SPACE = 18;

/**
 * Custom Dashboard Component built from MapStore's Dashboard enhancers
 * but using CustomWidgetsView instead of standard WidgetsView
 * This enables CustomDefaultWidget → CustomCounterWidget → geometry filtering!
 */
const DashboardComponent = compose(
    pure,
    defaultProps({
        breakpoints: { md: 480, xxs: 0 },
        cols: { md: 6, xxs: 1 },
        minLayoutWidth: 480
    }),
    widthProvider({ overrideWidthProvider: true }),
    withProps(({width, minLayoutWidth }) => ({
        width: width <= minLayoutWidth ? width - WIDGET_MOBILE_RIGHT_SPACE : width,
        toolsOptions: { showMaximize: true }
    })),
    withProps(({width, height, maximized, minLayoutWidth, cols} = {}) => {
        const maximizedStyle = maximized?.widget ? {
            width: '100%',
            height: '100%',
            marginTop: 0,
            bottom: 'auto',
            top: 0,
            left: 0,
            zIndex: 99
        } : {};
        const maximizedProps = maximized?.widget ? {
            width,
            useDefaultWidthProvider: false,
            rowHeight: height - 50,
            breakpoints: { xxs: 0 },
            cols: { xxs: 1 }
        } : {};

        return ({
            className: "on-map",
            breakpoints: { md: minLayoutWidth, xxs: 0 },
            cols: cols || { md: 6, xxs: 1 },
            style: {
                position: 'absolute',
                zIndex: 50,
                ...maximizedStyle
            },
            ...maximizedProps
        });
    }),
    emptyState(
        ({ loading, widgets = [], dashboardType = 'dashboard' }) => !loading && widgets.length === 0,
        {
            title: <Message msgId={`widgets.emptyTitle`} />,
            description: <Message msgId={`widgets.emptyDesc`} />,
            iconFit: true
        }
    ),
    withSelection
)(CustomWidgetsView);  // ← Use OUR CustomWidgetsView instead of MapStore's WidgetsView!

const WidgetsView = compose(
    connect(
        createSelector(
            dashboardResource,
            getDashboardWidgets,
            getDashboardWidgetsLayout,
            dependenciesSelector,
            isWidgetSelectionActive,
            (state) => getEditingWidget(state),
            getWidgetsDependenciesGroups,
            showConnectionsSelector,
            isDashboardLoading,
            isBrowserMobile,
            currentLocaleLanguageSelector,
            isLocalizedLayerStylesEnabledSelector,
            localizedLayerStylesEnvSelector,
            getMaximizedState,
            currentLocaleSelector,
            isDashboardAvailable,
            (resource, widgets, layouts, dependencies, selectionActive, editingWidget, groups, showGroupColor, loading, isMobile, currentLocaleLanguage, isLocalizedLayerStylesEnabled,
                env, maximized, currentLocale, isDashboardOpened) => {
                // Debug logging to understand widget loading
                if (loading === false) {
                    console.log('📊 Dashboard WidgetsView selector called:');
                    console.log('  - loading:', loading);
                    console.log('  - widgets.length:', widgets?.length || 0);
                    console.log('  - widgets:', widgets?.map(w => ({ id: w.id, type: w.widgetType })) || []);
                    console.log('  - maximized:', maximized);
                }
                return {
                    resource,
                    loading,
                    canEdit: isMobile ? !isMobile : resource && !!resource.canEdit,
                    layouts,
                    dependencies,
                    selectionActive,
                    editingWidget,
                    widgets: !isEmpty(maximized) ? widgets.filter(w => w.id === maximized.widget.id) : widgets,
                    groups,
                    showGroupColor,
                    language: isLocalizedLayerStylesEnabled ? currentLocaleLanguage : null,
                    env,
                    maximized,
                    currentLocale,
                    isDashboardOpened
                };
            }
        ), {
            editWidget,
            updateWidgetProperty,
            exportCSV,
            deleteWidget,
            onWidgetSelected: selectWidget,
            onLayoutChange: changeLayout,
            toggleMaximize
        }
    ),
    withProps(() => ({
        style: {
            height: "100%",
            overflow: "auto"
        }
    })),
    withHandlers({
        // OVERRIDE: Support delimiter map widgets in connection flow
        isWidgetSelectable: ({ editingWidget }) =>
            (target) => {
                const isSelectable = (target.widgetType === "map" || target.widgetType === "delimitermap" ||
                    /*
                     * when the target is a table widget then check among its dependencies
                     * if it has other connection that are for sure map or table
                     * then make it non selectable
                    */
                    target.widgetType === "table" && canTableWidgetBeDependency(editingWidget, target) && !target.mapSync
                ) && target.id !== editingWidget.id;

                // console.log('🔍 isWidgetSelectable called for:', target.widgetType, 'id:', target.id, '→', isSelectable);

                return isSelectable;
            }
    })
)(DashboardComponent);

/**
 * Dashboard Plugin. Renders the main dashboard UI.
 * @static
 * @memberof plugins
 * @name Dashboard
 * @class Dashboard
 * @prop {boolean} cfg.enabled if true, render the plugin
 * @prop {number} cfg.rowHeight Rows have a static height
 * @prop {object} cfg.cols Number of columns in this layout. default { lg: 6, md: 6, sm: 4, xs: 2, xxs: 1 }
 * @prop {object} cfg.minLayoutWidth minimum size of the layout, below this size the widgets are listed in a single column
 * for more info about rowHeight and cols, see https://github.com/STRML/react-grid-layout#grid-layout-props
 * @prop {object} cfg.widgetOpts can be used to configure widget specific options.
 * Currently, it explicitly supports table widget with following options
 * @example
 * {
 *   "name": "Dashboard",
 *   "cfg": {
 *      "rowHeight": 150,
 *      "cols": { lg: 6, md: 6, sm: 4, xs: 2, xxs: 1 },
 *      "widgetOpts": {
 *          "table": {
 *              gridOpts: {
 *                  rowHeight: 20,
 *                  headerRowHeight: 20,
 *                  headerFiltersHeight: 20
 *              }
 *          }
 *      }
 *   }
 * }
 */
class DashboardPlugin extends React.Component {
    static propTypes = {
        items: PropTypes.array,
        enabled: PropTypes.bool,
        rowHeight: PropTypes.number,
        cols: PropTypes.object,
        minLayoutWidth: PropTypes.number,
        widgetOpts: PropTypes.object,
        enableZoomInTblWidget: PropTypes.bool,
        dashboardTitle: PropTypes.string
    };
    static defaultProps = {
        enabled: true,
        minLayoutWidth: 480,
        enableZoomInTblWidget: true
    };
    componentDidMount() {
        let isExistingDashboardResource = this.props?.did;
        if (isExistingDashboardResource) {
            this.oldDocumentTitle = document.title;
        }
    }
    componentDidUpdate() {
        let isExistingDashboardResource = this.props?.did;
        if (this.props.dashboardTitle && isExistingDashboardResource) {
            document.title = this.props.dashboardTitle;
        }
    }
    componentWillUnmount() {
        let isExistingDashboardResource = this.props?.did;
        if (isExistingDashboardResource) {
            document.title = this.oldDocumentTitle;
        }
    }
    render() {
        return this.props.enabled
            ? <WidgetsView
                items={this.props.items}
                width={this.props.width}
                height={this.props.height}
                rowHeight={this.props.rowHeight}
                cols={this.props.cols}
                minLayoutWidth={this.props.minLayoutWidth}
                enableZoomInTblWidget={this.props.enableZoomInTblWidget}
                widgetOpts={this.props.widgetOpts}
            />
            : null;

    }
}

const DashboardComponentWrapper = (props, context) => {
    const { loadedPlugins } = context;
    const items = usePluginItems({ items: props.items, loadedPlugins })
        .filter(({ target }) => target === 'table-menu-download');

    return <DashboardPlugin {...props} items={items}/>;
};

DashboardComponentWrapper.contextTypes = {
    loadedPlugins: PropTypes.object
};

export default createPlugin("Dashboard", {
    component: connect((state) => ({dashboardTitle: dashboardTitleSelector(state)}))(withResizeDetector(DashboardComponentWrapper)),
    reducers: {
        dashboard: dashboardReducers,
        widgets: widgetsReducers
    },
    containers: {
        SidebarMenu: {
            name: "Dashboard-spinner",
            alwaysVisible: true,
            position: 2000,
            tool: connect((state) => ({
                loading: isDashboardLoading(state)
            }))(GlobalSpinner)
        }
    },
    epics: {
        ...dashboardEpics,
        ...widgetsEpics
    }
});
