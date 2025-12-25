// 修改导入方式，使用命名导入
import { DiamondNode, DiamondNodeModel, h } from "@logicflow/core";
import panelDivergeIcon from '@/assets/wf-icon/panel-diverge-icon-small.png'

class CustomDiamondView extends DiamondNode {
    // 自定义图标形状，将图标放置在菱形左上角
    getIconShape() {
        const { model } = this.props;
        const { x, y, width, height } = model;
        const iconSize = 25; // 图标大小

        // 计算图标居中时的 x 和 y 坐标
        const iconX = x - iconSize / 2; // 使图标在 x 轴上居中
        const iconY = y - iconSize / 2; // 使图标在 y 轴上居中

        return h('image', {
            x: iconX,
            y: iconY,
            width: iconSize,
            height: iconSize,
            href: panelDivergeIcon,
            // 添加 crossOrigin 属性，避免跨域问题
            crossOrigin: 'anonymous'
        });
    }

    // 自定义节点外观
    getShape() {
        const { model } = this.props;
        const { x, y, width, height } = model;
        const style = model.getNodeStyle();
        // 计算菱形的四个顶点坐标
        const points = [
            [x, y - height / 2],
            [x + width / 2, y],
            [x, y + height / 2],
            [x - width / 2, y]
        ].map(point => point.join(',')).join(' ');

        return h('g', {}, [
            h('polygon', {
                ...style,
                points
            }),
            this.getIconShape()
        ]);
    }
}

class CustomDiamondModel extends DiamondNodeModel {
    constructor(data, graphModel) {
        // 确保 data.text 存在，若不存在则设为空字符串
        const textValue = typeof data.text === 'object' ? data.text.value : data.text || '';
        data.text = {
            // 自定义文本坐标：向下移动 40px
            value: textValue,
            x: data.x,
            y: data.y
        };
        // 给 data 添加 width 和 height 属性
        data.width = 120;
        data.height = 80;
        // 自定义业务需要的属性字段
        data.properties = {
            // 业务类型标识
            bizType: 'diverge',
            // 当前审批人
            approvers: [],
            // 审批方式 (0=拒绝、1:=同意、2=会签、3=通知(告知) 4 = 自动通过 、5=等待审批
            approveType: 4,
            //  表单只读字段列表
            readonlyFields: [],
            //表单可编辑字段列表
            editableFields: [],
            //  表单隐藏字段列表
            hiddenFields: [],
            status: 'default',  // default(未通过),passed(未通过)、passing(审批中)、back(退回)
            style: {
                stroke: '#535353',
            },
            // 自定义业务数据
            ...data.properties // 保留外部传入的属性
        };
        // 只传递 data 参数
        super(data, graphModel);
    }
}

export default {
    type: 'custom-diverge',
    view: CustomDiamondView,
    model: CustomDiamondModel,
};