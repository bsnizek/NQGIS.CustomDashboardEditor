import {default as ShareCustom} from "./ShareApi";
import {default as ShareOrig} from "@mapstore/components/share/ShareApi";

const override = () => {
    ShareOrig.prototype.render = ShareCustom.prototype.render;
};

export default override;
