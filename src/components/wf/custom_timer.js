// 修改导入方式，使用命名导入
import { CircleNode, CircleNodeModel, h } from "@logicflow/core";
import timerImg from '@/assets/wf-icon/timer.png'

class CustomCircleView extends CircleNode {
    // 自定义图标形状
    // 自定义图标形状，绘制一个三角形作为开始图标
    getIconShape() {
        const { model } = this.props;
        const { x, y } = model;
        const iconSize = 20; // 图标大小

        return h('image', {
            x: x - iconSize / 2,
            y: y - iconSize / 2,
            width: iconSize,
            height: iconSize,
            href: timerImg,
            // 添加 crossOrigin 属性，避免跨域问题
            crossOrigin: 'anonymous'
        });
    }

    // 自定义节点外观
    getShape() {
        const { model } = this.props;
        const { x, y, r } = model;
        const style = model.getNodeStyle();
        return h('g', {}, [
            h('circle', {
                ...style,
                cx: x,
                cy: y,
                r
            }),
            this.getIconShape()
        ]);
    }
}

class CustomCircleModel extends CircleNodeModel {
    constructor(data, graphModel) {
        // 确保 data.text 存在，若不存在则设为空字符串
        const textValue = typeof data.text === 'object' ? data.text.value : data.text || '';
        data.text = {
            // 自定义文本坐标：向下移动 40px
            value: textValue,
            x: data.x,
            y: data.y + 46
        };
        // 自定义业务需要的属性字段
        data.properties = {
            // 业务类型标识
            bizType: 'timer',
            linesPre: [],
            linesNext: [],
            nodesPre: [],
            nodesNext: [],
            startAfterSecond: 10,  //默认值 30 秒以后
            startAtTime: '',  // 开始执行时间通过指定的多少秒后参数计算即可
            status: 'default',  // default(未通过),passed(未通过)、passing(审批中)、back(退回)
            style: {
                stroke: '#535353',
            },
            // 自定义业务数据
            ...data.properties // 保留外部传入的属性
        };
        // 只传递 data 参数
        super(data, graphModel);

        // 半径：控制圆形大小
        this.r = 35;
        // 添加校验规则：定时节点不能主动连接到分支节点和合并节点
        const noConnectToSpecialNodes = {
            message: '定时节点不能连接到 [分支节点] 或 [合并节点]',
            validate: (sourceNode, targetNode) => {
                // 当目标节点是分支节点或合并节点时返回false，禁止连接
                return !(targetNode.type === 'custom-diverge' || targetNode.type === 'custom-merge');
            }
        };
        // 定时节点不能主动连接到分支节点和合并节点
        this.sourceRules.push(noConnectToSpecialNodes);
    }
}

export default {
    type: 'custom-timer',
    view: CustomCircleView,
    model: CustomCircleModel,
};