<template>
  <div ref="rootRef" :style="{height:bodyHeight}">
    <div class="tableList-area">
      <div class="toolBanner">
        始发地:
        <el-input clearable v-model="propIframe.params.kaishi" placeholder="关键词" class="keyWordsInput"/>
       终点站:
        <el-input clearable v-model="propIframe.params.jieshu" placeholder="关键词" class="keyWordsInput"/>
        <el-button-group v-if="tableList.buttonGroupIsShow">
          <el-button type="primary" @click="fSearch" icon="Search" v-if="tableList.buttonList.select">查询</el-button>
        </el-button-group>
      </div>

      <Iframe :propIframe="propIframe" :propHeight="iframeHeight" ref="iframeRef"/>

    </div>
  </div>
</template>

<script>
import commonFunc from '@/libs/common_func'
import {useTabStore} from "@/store/system-setting/tabs";
import {reactive, toRefs} from 'vue'
import useTableLayout from '@/libs/use_table_layout'
import {show_button, view_button_list} from '@/api/system-setting/auth'
import Iframe from '@/components/common/iframe.vue'
import ReportSet from '@/api/report-api/report'
import { useUserStore } from "@/store/system-setting/user";

export default {
  name: "TrainTimetableIndex",
  components: {
    Iframe,
  },
  setup() {
    const tabsStore = useTabStore()
    const userStore = useUserStore()

    const stateData = reactive({
      iframeRef: null,
      // iframe 属性设置
      propIframe: {
        iframeId: ReportSet.trainTimetable.reportId,
        url: ReportSet.trainTimetable.reportUrl,
        // 查询参数
        params: {
          pageNo: 1,
          pageSize: 50,
          kaishi: "",
          jieshu: "",
          token:userStore.user.token.val,  // token追加到报表地址，转发给积木报表后端——>最终对接到go后端，完成用户权限验证。
          preview_origin: 'third',
          _s:0, // iframe嵌套是隐藏原报表的查询参数
          _r:1,  // 放置缓存
          _i:1,  // 启用分页
        }
      },
      bodyHeight: commonFunc.BodyHeight(),
      // iframe 高度：按剩余区域自适应
      iframeHeight: '',
      tableList: {
        // 本页面可展示的按钮列表全部先定义
        buttonList: {
          insert: 'insert',
          delete: 'delete',
          update: 'update',
          select: 'select',
        },
        buttonGroupIsShow: false,
      },
    })

    // 页面布局自适应：工具栏小屏换行、iframe 高度按剩余区域自动重算
    const {rootRef} = useTableLayout(stateData, {
      onHeight: (height) => {
        stateData.iframeHeight = (height - 8) + 'px'
      }
    })

    //界面元素鉴权后显示
    const btnElementAuth = () => {
      view_button_list(tabsStore.tabs.curMenuItem.relaMenuId).then(res => {
        show_button(res.data.data, stateData.tableList.buttonList)
        stateData.tableList.buttonGroupIsShow = true
        fSearch()
      }).catch(res => {
      })
    }
    btnElementAuth()

    // 查询相关======================
    const fSearch = () => {
      stateData.iframeRef.fReloadPage()
    }

    // 导出变量、函数
    return {
      ...toRefs(stateData),
      rootRef,

      fSearch
    }
  }
}
</script>

<style scoped>

.keyWordsInput {
  width: 150px;
  margin-left: 4px;
  margin-right: 10px;
}

</style>
