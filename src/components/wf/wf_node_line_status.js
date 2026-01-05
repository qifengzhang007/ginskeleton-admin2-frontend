export default {
    name: 'WfNodeLineStatus',
    // 使用数组的数组形式初始化Map - 节点连线状态
    List: new Map([
        ['default', '#535353'],
        ['passed', '#2984fa'],
        ['passing', '#ff0b0bff'],
        ['back', '#771e1eff'],
    ]),
};