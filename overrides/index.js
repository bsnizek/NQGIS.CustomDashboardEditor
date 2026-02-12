import {default as overrideShareApi } from "./shareApi/override";
import overrideMapReducer from "./mapReducerOverride";
import normalizeClickOnMapOverride from "./normalizeClickOnMap";

const overrides = () => {
    overrideMapReducer();
    overrideShareApi();
    normalizeClickOnMapOverride();
};

export default overrides;
