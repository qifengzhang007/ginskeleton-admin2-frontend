<template>
  <iframe :id="propIframe.iframeId" seamless allowtransparency="true" border="0" width="100%" :height="propHeight || height" class="iframe"></iframe>
</template>

<script>
import { reactive, toRefs } from 'vue'
import commonFunc from '@/libs/common_func'

export default {
  props: {
    propIframe: Object,
    // 外部传入的高度（可选）：列表页面按剩余区域自适应时传入，不传时按浏览器高度计算
    propHeight: {
      type: String,
      default: ''
    }
  },
  name: "Iframe",
  setup(props, context) {
    const { propIframe, propHeight } = toRefs(props)

    const stateData = reactive({
      iframeRef: null,
      height: (commonFunc.GetBrowserHeight() - 142) + 'px'
    })

    const fObjConvUrlParams = (obj) => {
      let arr = [];
      for (const p in obj)
        if (obj.hasOwnProperty(p)) {
          arr.push(p + "=" + obj[p]);
        }
      return arr.join("&");
    }

    const fReloadPage = () => {
      const params = fObjConvUrlParams(propIframe.value.params)
      // url 中已存在 "?" 时，后续参数使用 "&" 拼接，否则使用 "?" 拼接
      const separator = propIframe.value.url.indexOf("?") !== -1 ? "&" : "?"
      const finalUrl = propIframe.value.url + (params ? separator + params : "")
      // console.log("最终请求地址：" + finalUrl)
      document.getElementById(propIframe.value.iframeId).src = finalUrl
    }

    return {
      ...toRefs(stateData),
      propIframe,
      propHeight,

      fReloadPage,
    }
  }
}
</script>

<style scoped>
.iframe {
  border: none;
  right: 10px;
  bottom: 0;
  width: 100%;
  background: #fff;
  overflow: auto;
  margin: 4px 4px 0 4px;
}
</style>
