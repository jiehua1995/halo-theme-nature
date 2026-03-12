# halo-theme-nature

halo-theme-nature 是一个面向 Halo 2.x 的博客主题。它借用了学术期刊的版式节奏、信息层级和归档感，但仍然保持博客优先，而不是把博客改造成论文系统。

English README: README.en.md

## 设计目标

- 像学术期刊一样克制、清晰、有秩序
- 仍然保留博客写作和个人站点的轻量体验
- 支持中英文展示语言切换
- 支持 Halo 常见官方或社区插件页面接入
- 尽量少依赖前端框架，保持模板可维护性

## 当前特性

- 中英文界面切换
- 日期、时间、搜索文案的本地化展示
- Nature 风格归档流
- 文章摘要、作者、机构、关键词、参考文献展示
- 复制引文、分享、阅读进度、回到顶部
- 友链页分类分组、站长信息区、留言区
- 豆瓣插件页面适配
- Moments 插件页面适配
- 置顶文章在归档流和搜索流中优先展示

## 已包含模板

- index.html
- post.html
- page.html
- category.html
- categories.html
- tag.html
- tags.html
- archives.html
- author.html
- links.html
- douban.html
- moments.html
- moment.html
- error/404.html
- error/error.html

自定义页面模板：

- page_search.html
- page_issue.html
- page_friends.html

## 安装方式

1. 将 halo-theme-nature 放入 Halo 的 themes 目录。
2. 进入 Halo 后台的主题管理。
3. 安装并启用 Nature。
4. 修改 theme.yaml 或 settings.yaml 后，重新加载主题配置。

## 推荐配置

### 卷期页

创建一个页面，slug 建议为 issue，并将模板设为 Issue Index。

### 搜索页

创建一个页面，并将模板设为 Journal Search。

### 友链页

创建一个页面，并将模板设为 Friends Directory。

友链数据默认读取 Halo Links 插件接口。

### 豆瓣页

安装 chengzhongxue/plugin-douban 后，插件会提供 /douban 路由。

本主题内置了 douban.html，会自动接管该路由的前台展示。你还可以在主题设置中决定是否把豆瓣入口放到顶部导航。

### Moments 页

安装 halo-sigs/plugin-moments 后，插件会提供：

- /moments
- /moments/{name}

本主题内置了 moments.html 和 moment.html，会自动接管列表页和详情页展示。你也可以在主题设置中决定是否把 Moments 入口放到顶部导航。

## 后台设置说明

### 导航

- 可指定主题菜单
- 可控制卷期入口是否显示
- 可控制豆瓣入口是否显示
- 可控制 Moments 入口是否显示
- 可分别配置 Issue、Douban、Moments 的路径

### 国际化

- 可选择前台展示语言
- 可控制日期格式
- 可设置时区

### 集成接口

- 搜索接口
- 友链插件接口
- 中文一言接口
- 英文短句接口

## 插件适配说明

### Halo Links

- 友链页支持按后台分类自动分组
- 支持站长信息块
- page_friends.html 支持评论区

### plugin-douban

- 支持类型筛选
- 支持状态筛选
- 支持题材筛选
- 支持分页
- 展示封面、评分、年份、条目说明和备注

### plugin-moments

- 支持标签筛选
- 支持分页
- 支持图片、视频、音频等媒体渲染
- 支持独立详情页

## 文章元数据支持

当文章存在以下注解字段时，主题会进行展示：

- subtitle
- abstract
- graphical_abstract
- authors
- affiliations
- keywords
- references

示例配置见 docs/post-annotation-settings.yaml。

## 注意事项

- 本主题是博客主题，不会把文章强行包装成论文发表系统。
- 不展示 DOI，不依赖 DOI。
- 搜索优先走接口，失败后回退到本地索引。
- 如果开启 Douban 或 Moments 导航入口，请确认对应插件已经安装并启用。
