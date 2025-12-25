// 修改导入方式，使用命名导入
import { RectNode, RectNodeModel, h } from "@logicflow/core";
import userIcon from '@/assets/wf-icon/user.png'

class CustomRectView extends RectNode {
    // 自定义图标形状，将图标放置在矩形左上角
    getIconShape() {
        const { model } = this.props;
        const { x, y, width, height } = model;
        const iconSize = 25; // 图标大小

        return h('image', {
            x: x - width / 2 + 5, // 矩形左上角 x 坐标
            y: y - height / 2 + 5, // 矩形左上角 y 坐标
            width: iconSize,
            height: iconSize,
            href: userIcon,
            // 添加 crossOrigin 属性，避免跨域问题
            crossOrigin: 'anonymous'
        });
    }

    // 自定义节点外观
    getShape() {
        const { model } = this.props;
        const { x, y, width, height } = model;
        const style = model.getNodeStyle();
        return h('g', {}, [
            h('rect', {
                ...style,
                x: x - width / 2,
                y: y - height / 2,
                width,
                height
            }),
            this.getIconShape()
        ]);
    }
}

class CustomRectModel extends RectNodeModel {
    constructor(data, graphModel) {
        // 确保 data.text 存在，若不存在则设为空字符串
        const textValue = typeof data.text === 'object' ? data.text.value : data.text || '';
        data.text = {
            // 自定义文本坐标：向下移动 40px
            value: textValue,
            x: data.x,
            y: data.y
        };
        // 自定义业务需要的属性字段
        data.properties = {
            // 业务类型标识
            bizType: 'approve',
            // 当前审批人
            approvers: [],
            // 审批方式 (0=拒绝、1:=同意、2=会签、3=通知(告知) 4 = 自动通过、5=等待审批
            approveType: 1,
            //  表单只读字段列表
            readonlyFields: [],
            //表单可编辑字段列表
            editableFields: [],
            //  表单隐藏字段列表
            hiddenFields: [],
            // 节点前、后的连线，节点前、后的节点
            linesPre: [],
            linesNext: [],
            nodesPre: [],
            nodesNext: [],
            // default(未通过- #535353),passed(已通过 - #0066ebff)、passing(审批中 - #01377eff)、back(退回 - #e60206ff)
            status: 'default',
            style: {
                stroke: '#535353',
            },
            // 自定义业务数据
            ...data.properties, // 保留外部传入的属性
        };
        // 只传递 data 参数
        super(data, graphModel);

        // 宽度和高度：控制矩形大小
        this.width = 130;
        this.height = 70;
    }
}

export default {
    type: 'custom-approve',
    view: CustomRectView,
    model: CustomRectModel,
};