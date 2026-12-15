import {createApp,h} from 'vue'
import App from './App.vue'
import router from './router/index'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'
import './styles/theme.css'
import './index.css'
import store from "./store/system-setting/index";
import { useThemeStore } from './store/system-setting/theme'
import ElementPlus from 'element-plus'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
// import 'default-passive-events'
import { getElementLabelLine } from 'element-tree-line';
import 'element-tree-line/dist/style.css';

const app = createApp(App)

// 全局注册 elementPlus 的图标, 这样就可以在后台配置动态图标
for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
    app.component(key, component)
}
// 全局注册ElementLabelLine
const ElementLabelLine = getElementLabelLine(h);
app.component(ElementLabelLine.name, ElementLabelLine);

app.use(store)
// 应用持久化的颜色主题（须在挂载前执行，避免首屏主题闪烁）
useThemeStore().applyTheme()
app.use(router)
app.use(ElementPlus, {
    locale: zhCn,
})

app.mount('#app')