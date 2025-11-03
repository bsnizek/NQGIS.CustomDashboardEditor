/*
 * Copyright 2017, GeoSolutions Sas.
 * All rights reserved.
 *
 * This source code is licensed under the BSD-style license found in the
 * LICENSE file in the root directory of this source tree.
 */

import React from 'react';
import SideGrid from "@mapstore/components/misc/cardgrids/SideGrid";
import FitIcon from "@mapstore/components/misc/FitIcon";

// Changed to widget registry in js/

// TODO: REMOVE?

import { widgets } from "@js/widgets";

export default ({
    widgetTypes = widgets,
    typeFilter = () => true,
    onSelect = () => {
    }}) =>
    (
        <SideGrid
            key="content"
            onItemClick={item => {
                onSelect(item.type);
            }}
            items={widgetTypes &&
                // widgetTypes.filter(typeFilter).map(item =>
                widgetTypes.map(item =>
                    ({
                        ...item,
                        preview: <FitIcon glyph={item.glyph} padding={20}/>
                    }))}/>);

