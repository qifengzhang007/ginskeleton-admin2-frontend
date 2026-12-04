/*
列表页面布局自适应（统一方案）：
1、查询参数、操作按钮区域(.toolBanner)在小尺寸屏幕上自动换成多行展示 —— 通用样式定义在 src/index.css
2、工具栏换行、分页区域高度变化、窗口尺寸变化时，重新计算表格(内容区)高度，让剩余区域被完整利用

使用方式：
  1. 根容器增加 ref="rootRef"（根容器内部需要包含 .toolBanner 、 .paging-area 等结构）
  2. setup 中调用：const { rootRef } = useTableLayout(stateData)
  3. return 中导出 rootRef
*/
import { ref, onMounted, onActivated, onBeforeUnmount } from 'vue'

export default function useTableLayout(stateData, options = {}) {
    const rootRef = ref(null)
    const minHeight = options.minHeight || 120
    let layoutObserver = null
    let layoutRaf = 0

    // 获取元素占位高度(含上下外边距)
    const fOuterHeight = (el) => {
        if (!el) {
            return 0
        }
        const style = window.getComputedStyle(el)
        return el.offsetHeight + (parseFloat(style.marginTop) || 0) + (parseFloat(style.marginBottom) || 0)
    }

    // 获取根容器可用的最大高度：根容器顶部到父容器底部之间的空间
    const fAvailableHeight = (rootEl) => {
        const parentEl = rootEl.parentElement
        if (parentEl) {
            const parentStyle = window.getComputedStyle(parentEl)
            const available = parentEl.getBoundingClientRect().bottom - rootEl.getBoundingClientRect().top - (parseFloat(parentStyle.paddingBottom) || 0)
            if (available > 0) {
                return Math.floor(available)
            }
        }
        return document.body.clientHeight - 190
    }

    // 重新计算根容器高度、表格(内容区)高度
    const fCalcTableHeight = () => {
        cancelAnimationFrame(layoutRaf)
        layoutRaf = requestAnimationFrame(() => {
            const rootEl = rootRef.value
            if (!rootEl) {
                return
            }
            const rootHeight = fAvailableHeight(rootEl)
            if (stateData && typeof stateData.bodyHeight === 'string') {
                stateData.bodyHeight = rootHeight + 'px'
            }
            let height = rootHeight - fOuterHeight(rootEl.querySelector('.toolBanner')) - fOuterHeight(rootEl.querySelector('.paging-area'))
            if (height < minHeight) {
                height = minHeight
            }
            // 自定义高度处理（例如：报表页面需要把剩余高度交给 iframe）
            if (typeof options.onHeight === 'function') {
                options.onHeight(height)
                return
            }
            if (stateData && stateData.tableList && stateData.tableList.style) {
                stateData.tableList.style.height = height + 'px'
            }
            const table = options.tableRef ? options.tableRef.value : (stateData ? stateData.tableRef : null)
            if (table && table.doLayout) {
                table.doLayout()
            }
        })
    }

    onMounted(() => {
        fCalcTableHeight()
        window.addEventListener('resize', fCalcTableHeight)
        if (typeof ResizeObserver !== 'undefined' && rootRef.value) {
            // 工具栏换行、分页区域高度变化、父容器高度变化时，重新计算表格高度
            layoutObserver = new ResizeObserver(() => fCalcTableHeight())
            layoutObserver.observe(rootRef.value)
            const bannerEl = rootRef.value.querySelector('.toolBanner')
            const pagingEl = rootRef.value.querySelector('.paging-area')
            if (bannerEl) {
                layoutObserver.observe(bannerEl)
            }
            if (pagingEl) {
                layoutObserver.observe(pagingEl)
            }
            if (rootRef.value.parentElement) {
                layoutObserver.observe(rootRef.value.parentElement)
            }
        }
    })

    // keep-alive 缓存的页面重新激活时，重新计算一次高度
    onActivated(() => {
        fCalcTableHeight()
    })

    onBeforeUnmount(() => {
        window.removeEventListener('resize', fCalcTableHeight)
        cancelAnimationFrame(layoutRaf)
        if (layoutObserver) {
            layoutObserver.disconnect()
        }
    })

    return {
        rootRef,
        fCalcTableHeight
    }
}
