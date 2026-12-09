# LayerMotion · 分层插画动效

插画遮罩与局部运动、雨和落叶粒子、窗帘与樱花、黄昏打字标题、拼贴与木偶 CSS。带视口监测和动效偏好控制。

## 使用

`weather.js` 可独立导入，调用 `createWeather(canvas, style)` 后按页面生命周期运行或暂停绘制。`cover-cutouts.js` 接收画布与主题素材配置。使用整页动效时，把模块的 `public/` 合并到图文站核心，并装配网页交互模块。页面结构见主站的 `index.html`、`about.html` 和 `collection.html`。替换文章插画后，需要按原图分辨率调整局部遮罩坐标。源图、角色和字体请自行提供。

## 许可

原创代码采用 [MIT](LICENSE)，允许使用、修改和再分发。第三方依赖及另行下载的素材按各自许可使用。
