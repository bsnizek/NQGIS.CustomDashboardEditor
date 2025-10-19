export const CUSTOM_WIDGETS_NEW = "CUSTOM_WIDGETS:NEW";
export const CUSTOM_WIDGET_ACTIVATE = "CUSTOM_WIDGET:ACTIVATE";
export const CUSTOM_WIDGET_ENABLE = "CUSTOM_WIDGET:ENABLE";
export const OPEN_CUSTOM_WIDGET_DIALOG = "CUSTOM_WIDGET_DIALOG:OPEN";
export const CUSTOM_EDIT_NEW = "CUSTOM_WIDGET:EDIT_NEW";
export const CUSTOM_SET_EDITING = "CUSTOM_DASHBOARD:SET_EDITING";

export const setCustomEditing = (editing) => ({type: CUSTOM_SET_EDITING, editing });

/**
 * Intent to create a new Widget
 * @param  {object} widget The widget template to start with
 * @return {object}        action with type `CUSTOM_WIDGET_NEW:NEW`and the widget
 */
export const createCustomWidget = (widget) => ({
    type: CUSTOM_WIDGETS_NEW,
    widget
});

/**
 * Edit new widget. Initializes the widget builder properly
 * @param  {object} widget The widget template
 * @param  {object} settings The settings for the template
 * @return {object} the action of type `WIDGETS:EDIT_NEW`
 */
export const editNewCustomWidget = (widget, settings) => ({
    type: CUSTOM_EDIT_NEW,
    widget,
    settings
});
