<template>
    <div class="my-progress2">
        <template v-for="(item, index) in displayList" :key="item.code || index">
            <div class="progress-step" :class="'is-' + getStatusKey(item.status)">
                <div class="step-circle">
                    <span class="step-icon">{{ getIcon(item.status) }}</span>
                </div>
                <div class="step-name" :title="item.name">{{ item.name }}</div>
            </div>
            <div v-if="index < displayList.length - 1" class="step-line"
                :class="{ 'line-active': isLineActive(index) }"></div>
        </template>
    </div>
</template>

<script>
import { computed } from 'vue'

export default {
    name: 'MyProgress',
    props: {
        // 模板数组：节点全集，每项 { code, name }
        // 不传时使用组件内置默认模板
        propNodeList: {
            type: Array,
            default: () => [
                { code: 'start', name: '起草' },
                { code: 'fuhe', name: '复核' },
                { code: 'hedui', name: '核对' },
                { code: 'finish', name: '完成' }
            ]
        },
        // 当前节点：{ code, name }
        // 当前节点之前的节点全部置为"完成"，之后的全部"未完成"
        // 当前节点自带 status 字段（可选），不传则默认视为"进行中(2)"
        propCurNode: {
            type: Object,
            default: () => ({})
        },
        // 当上游"全部未完成"时，是否每个节点都显示进行中圆点
        // 默认 true：未找到当前节点则所有节点都处于 handing(2)
        allPending: {
            type: Boolean,
            default: true
        }
    },
    setup(props) {
        // 状态 → 图标
        const getIcon = (status) => {
            const iconMap = {
                1: '√',
                0: '✏',
                '-1': '×',
                2: '-',
                3: '-'
            }
            return iconMap[status] ?? '-'
        }

        // 状态 → 类型 class 名
        const getStatusKey = (status) => {
            const keyMap = {
                1: 'finish',
                0: 'pending',
                '-1': 'abort',
                2: 'handing',
                3: 'unreached'
            }
            return keyMap[status] ?? 'handing'
        }

        // 拼出最终展示用的节点数组：补全 status
        const displayList = computed(() => {
            const list = (props.propNodeList || []).map(n => ({
                code: n.code,
                name: n.name
            }))

            // 优先用 propCurNode.code 定位当前节点
            let curIndex = -1
            if (props.propCurNode && props.propCurNode.code) {
                curIndex = list.findIndex(n => n.code === props.propCurNode.code)
            }

            return list.map((node, idx) => {
                // 当前节点：使用外部传入的 name 和 status 覆盖初始值
                if (idx === curIndex) {
                    const cur = props.propCurNode || {}
                    const status = cur.status !== undefined ? cur.status : 2
                    return { ...node, name: cur.name !== undefined ? cur.name : node.name, status }
                }
                // 当前节点之前 → 完成
                if (curIndex >= 0 && idx < curIndex) {
                    return { ...node, status: 1 }
                }
                // 当前节点之后 → 未到达(灰色)
                if (curIndex >= 0 && idx > curIndex) {
                    return { ...node, status: 3 }
                }
                // 未找到当前节点
                return {
                    ...node,
                    status: props.allPending ? 2 : 3
                }
            })
        })

        // 连接线高亮：当前节点已完成 / 已过去的节点都已完成
        const isLineActive = (index) => {
            const curIdx = displayList.value.findIndex(n => n.code === props.propCurNode?.code)
            // 当前节点之前的所有连接线视为激活
            if (curIdx >= 0 && index < curIdx) return true
            // 当前节点本身若已完成，则它前面那段线也激活
            if (index === curIdx - 1 && curIdx >= 0 && displayList.value[curIdx]?.status === 1) return true
            return displayList.value[index]?.status === 1
        }

        return {
            displayList,
            getIcon,
            getStatusKey,
            isLineActive
        }
    }
}
</script>

<style scoped>
.my-progress2 {
    display: flex;
    align-items: flex-start;
    width: 100%;
    padding: 1px 0;
    overflow: hidden;
}

.progress-step {
    display: flex;
    flex-direction: column;
    align-items: center;
    flex-shrink: 0;
    min-width: 24px;
}

.step-circle {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 5.5px;
    font-weight: bold;
    color: #fff;
    background-color: #c0c4cc;
    border: 0.5px solid #fff;
    box-shadow: 0 0 0 0.5px #c0c4cc;
    transition: all 0.2s ease;
    flex-shrink: 0;
}

.step-icon {
    line-height: 1;
    transform: translateY(-0.25px);
}

.step-name {
    margin-top: 2px;
    font-size: 10px;
    color: #909399;
    line-height: 1.2;
    text-align: center;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.step-line {
    flex: 1;
    height: 1px;
    min-width: 6px;
    background-color: #dcdfe6;
    margin-top: 4.5px;
    transition: background-color 0.2s ease;
}

.step-line.line-active {
    background-color: #3b96f7;
}

/* ===== 状态配色 ===== */
.is-finish .step-circle {
    background-color: #3b96f7;
    box-shadow: 0 0 0 1px #3b96f7;
}

.is-finish .step-name {
    color: #3b96f7;
    font-weight: 600;
}

.is-pending .step-circle {
    background-color: #e6a23c;
    box-shadow: 0 0 0 1px #e6a23c;
}

.is-pending .step-name {
    color: #e6a23c;
}

.is-abort .step-circle {
    background-color: #f56c6c;
    box-shadow: 0 0 0 1px #f56c6c;
}

.is-abort .step-name {
    color: #f56c6c;
}

.is-unreached .step-circle {
    background-color: #c0c4cc;
    box-shadow: 0 0 0 1px #c0c4cc;
}

.is-unreached .step-name {
    color: #909399;
}

.is-handing .step-circle {
    background-color: #fff;
    color: #409eff;
    box-shadow: 0 0 0 1px #409eff;
}

.is-handing .step-name {
    color: #409eff;
}

.is-handing .step-circle::after {
    content: '';
    width: 3px;
    height: 3px;
    border-radius: 50%;
    background-color: #409eff;
}

.is-handing .step-icon {
    display: none;
}
</style>
