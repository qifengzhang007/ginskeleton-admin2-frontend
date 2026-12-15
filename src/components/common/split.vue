<template>
  <div>
    <div :style="splitLeftArea" class="split-left-area">
      <slot name="left"></slot>
    </div>

    <div class="split-vertical-line" id="split-vertical-line">
      <span class="split-flags"></span>
    </div>

    <div :style="splitRightArea" class="split-right-area">
      <slot name="right"></slot>
    </div>
  </div>

</template>

<script>
import commonFunc from '@/libs/common_func'
import {onMounted, reactive, toRefs} from "vue";

export default {
  name: "Split",
  props: {
    // 左侧分割比例，单位：百分比，右侧会自动计算，不需要指定
    splitRatio: {
      type: Number,
      default: 16
    }
  },
  setup(props, context) {

    const {splitRatio} = toRefs(props)

    const stateData = reactive({
      splitLeftArea: {
        verticalAlign:'top',
        display: 'inline-block',
        width: `calc(${splitRatio.value}%)`,
        height: '94vh'
      },
      splitRightArea: {
        verticalAlign:'top',
        display: 'inline-block',
        width: `calc(${100 - splitRatio.value - 1}%)`,
        height: '94vh',
        paddingLeft:'6px',
      }
    })

    // 页面元素加载结束开始处理分割逻辑相关的拖拽事件
    onMounted(() => {
      const leftDom = document.querySelector("div.split-left-area")
      const rightDom = document.querySelector("div.split-right-area")

      const splitLineEle = document.getElementById("split-vertical-line")
      // 拖拽分隔条的起步是鼠标按下事件
      splitLineEle.addEventListener("mousedown", (event) => {
        const leftDomWidth = leftDom.offsetWidth
        const rightDomWidth = rightDom.offsetWidth
        const leftRightTotalWidth=leftDomWidth+rightDomWidth

        const x1 = event.clientX

        // 注册鼠标放开事件
        document.onmouseup = (e3) => {
          document.onmousemove = null;
          document.onmouseup = null;
        }
        // 注册鼠标移动事件
        document.onmousemove = (event2) => {
          // let x2 = event2.clientX
          let xOffset = event2.clientX - x1
          let newLeftWidth = leftDomWidth + xOffset
          let newRightWidth = rightDomWidth - xOffset

          // 限制左侧最小宽度为50px
          if (newLeftWidth < 50) {
            newLeftWidth = 50
            newRightWidth = leftRightTotalWidth - 50
            document.onmouseup()
          }
          // 限制右侧最小宽度为50px
          if (newRightWidth < 50) {
            newRightWidth = 50
            newLeftWidth = leftRightTotalWidth - 50
            document.onmouseup()
          }

          // 必须更新响应式状态而不是直接操作DOM
          // 否则父组件重渲染(例如切换tab)时，:style绑定会重新应用初始的百分比宽度，导致拖拽结果被重置
          stateData.splitLeftArea.width = newLeftWidth + 'px'
          stateData.splitRightArea.width = newRightWidth + 'px'
        }
      })

    })

    return {
      ...toRefs(stateData),
    }
  }
}
</script>

<style scoped>

.split-vertical-line {
  vertical-align: top;
  display: inline-block;
  width: 6px;
  border-left: 1px solid #e1e1e1;
  border-right: 1px solid #e1e1e1;
  height: calc(100vh - 120px);
  cursor: w-resize;
}

.split-flags {
  display: inline-block;
  height: 60px;
  width: 100%;
  position: relative;
  top: 40%;
  background: url("../../assets/images/split_flag.png");
}

</style>
