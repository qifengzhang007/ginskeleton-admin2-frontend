// 修改导入方式，使用命名导入
import { DiamondNode, DiamondNodeModel, h } from "@logicflow/core";
import panelDivergeIcon from '@/assets/wf-icon/panel-diverge-icon-small.png'

class CustomDiamondView extends DiamondNode {
    // 自定义图标形状，将图标放置在菱形左上角
    getIconShape() {
        const { model } = this.props;
        const { x, y, width, height } = model;
        const iconSize = 20; // 图标大小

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
            y: data.y + 60
        };
        // 自定义业务需要的属性字段
        data.properties = {
            // 业务类型标识
            bizType: 'diverge',
            // 节点前、后的连线，节点前、后的节点
            linesPre: [],
            linesNext: [],
            nodesPre: [],
            nodesNext: [],
            status: 'default',  // default(未通过),passed(未通过)、passing(审批中)、back(退回)
            style: {
                stroke: '#535353',
            },
            // 自定义业务数据
            ...data.properties // 保留外部传入的属性
        };
        // 只传递 data 参数
        super(data, graphModel);
        // 设置菱形的宽度、高度
        this.rx = 40
        this.ry = 50
        // 添加校验规则：分支节点(custom-diverge)的出线不能直接连接到分支节点和合并节点
        // 分支为无条件全量分叉，其出线需一次性批量提交到真实审批节点；
        // 若出线直接指向分支/合并节点(自动节点)，将无法并入批量提交，故在设计模板时即禁止
        const noConnectToSpecialNodes = {
            message: '分支节点的出线不能连接到 [分支节点] 或 [合并节点]',
            validate: (sourceNode, targetNode) => {
                // 当目标节点是分支节点或合并节点时返回false，禁止连接
                return !(targetNode.type === 'custom-diverge' || targetNode.type === 'custom-merge');
            }
        };
        this.sourceRules.push(noConnectToSpecialNodes);
    }
}

export default {
    type: 'custom-diverge',
    view: CustomDiamondView,
    model: CustomDiamondModel,
};