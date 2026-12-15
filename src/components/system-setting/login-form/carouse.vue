<template>
    <el-carousel arrow="never" height="520px" :interval=3000>
      <el-carousel-item v-for="(img, index) in carouselImages" :key="index">
        <div class="carouse_item_common" :class="'carouse_item' + (index + 1)"><img :src="img" alt="图片丢失"/></div>
      </el-carousel-item>
    </el-carousel>
</template>

<script>
import { computed } from 'vue'
import { useThemeStore } from '@/store/system-setting/theme'

// 黑色主题（默认）登录页轮播配图
import darkBg1 from '@/assets/images/theme-dark/dark_bg1.png'
import darkBg2 from '@/assets/images/theme-dark/dark_bg2.png'
import darkBg3 from '@/assets/images/theme-dark/dark_bg3.png'
// 蓝色主题登录页轮播配图
import blueBg1 from '@/assets/images/theme-blue/blue_bg1.png'
import blueBg2 from '@/assets/images/theme-blue/blue_bg2.png'
import blueBg3 from '@/assets/images/theme-blue/blue_bg3.png'

// 各颜色主题对应的登录页轮播配图，新增主题时在此追加一项即可
const themeCarouselImages = {
  black: [darkBg1, darkBg2, darkBg3],
  blue: [blueBg1, blueBg2, blueBg3],
}

export default {
  name: 'Carouse',
  setup(){
    const themeStore = useThemeStore()

    // 当前主题对应的轮播配图；未配置配图的主题回退到黑色主题配图
    const carouselImages = computed(() => themeCarouselImages[themeStore.getTheme] || themeCarouselImages.black)

    return {
      carouselImages
    }
  }
}
</script>

<style scoped>
.carousel {
  display: block;
  width: 100%;
  height: 550px;
  background: var(--cms-login-carousel-bg1)
}

.carouse_item_common {
  box-sizing: border-box;
  text-align: left;
  padding-left: 300px;
  width: 100%;
  height: 100%;
}

.carouse_item1 {
  background: var(--cms-login-carousel-bg1);
}

.carouse_item2 {
  background: var(--cms-login-carousel-bg2);
}

.carouse_item3 {
  background: var(--cms-login-carousel-bg3);
}
.ivu-carousel-dots{
  text-align: center;
}

</style>