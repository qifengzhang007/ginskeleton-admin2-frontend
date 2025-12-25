// 修改导入方式，使用命名导入
import { PolylineEdge, PolylineEdgeModel, LogicFlow } from '@logicflow/core';
import WfNodeLineStatus from './wf_node_line_status.js'
class SequenceModel extends PolylineEdgeModel {
    // 设置边样式
    getEdgeStyle() {
        const style = super.getEdgeStyle();
        const { properties } = this;
        style.stroke = WfNodeLineStatus.List.get(properties.status ?? 'default');
        return style;
    }
}

export default {
    type: 'polyline',
    view: PolylineEdge,
    model: SequenceModel,
};