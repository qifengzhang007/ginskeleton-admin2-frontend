<template>
  <div class="index_style">
    <h1> 主线版本: <a target="_blank" href="https://gitee.com/daitougege/GinSkeleton">GinSkeleton</a></h1>
    <span style="color:lightslategray"> Admin2 系统基于 GinSkeleton(v1.5.xx + javascript + elementPlus + Vite8.x +Vue3.x + vue-router4.x + pinia 等最新技术开发</span>
    <h5>后端仓库地址： <a target="_blank" href="https://gitee.com/daitougege/gin-skeleton-admin2-backend">GinSkeleton-Admin2-Backend</a></h5>
    <h5>前端仓库地址： <a target="_blank" href="https://gitee.com/daitougege/gin-skeleton-admin2-frontend">GinSkeleton-Admin2-Frontend</a></h5>
  </div>
</template>


<script>
import { reactive, toRefs } from "vue";
export default {
    name: "ProjectDesc",
    components: {
    },
    props: {
    },
    emits: [],
    setup(props, context) {

        const stateData = reactive({
            drawerSize: '55%',
        })


        return {
            ...toRefs(stateData),
        }
    }
}
</script>

<style scoped>
.index_style {
  text-align: center;
  color: #5c6b77;
  margin-top: 10px;
  font-size: 14px !important;
}
a{
  color: #409eff;
}
</style>