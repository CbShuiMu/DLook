// UI copy. Language follows DLsite Play's <html lang>: zh-cn, zh-tw, ja, ko, en (fallback en).

const zhCN = {
  navigation: 'DLook 导航', library: '媒体库', mylist: '我的列表', playlist: '播放列表', offline: '离线暂存', settings: '设置',
  works: '作品', circles: '作者/社团', voices: '声优', all: '全部', audio: '音声', video: '视频', comic: '漫画', other: '其他',
  search: '搜索', searchPlaceholder: '搜索标题、社团、声优或编号', sort: '排序', sortPurchased: '最近购买', sortPurchasedOld: '最早购买',
  sortRelease: '发售日期', sortTitle: '标题', sortCircle: '社团', sortRecent: '最近播放', layout: '布局', layoutGrid: '网格', layoutList: '列表', genreFilter: '分类', genreAll: '满足全部', genreAny: '满足任一', genreApply: n => `选择（${n} 件）`, genreEmpty: '这些作品没有分类信息', genreFailed: '分类加载失败', reset: '重置',
  density: '卡片大小', compact: '紧凑', comfortable: '舒适',
  emptyLibrary: '媒体库里还没有作品', emptyLibraryHint: '购买的作品同步后会出现在这里。', noResults: '没有找到匹配的作品',
  syncing: (v, m) => m ? `正在同步 ${v}/${m}` : '正在同步…', synced: '媒体库已是最新', syncFailed: '同步失败，请稍后重试。',
  continue: '继续', recent: '最近播放', count: n => `${n} 部作品`, items: n => `${n} 项`, trackCount: n => `${n} 个音轨`, hidden: '已隐藏的作品', showHidden: '查看隐藏的作品',
  more: '更多', ageAll: '全年龄', series: '系列',
  listen: '收听', resume: '继续收听', watch: '观看', resumeWatch: '继续观看', read: '阅读', resumeRead: '继续阅读', open: '打开',
  files: '文件', details: '详情', circle: '社团', authors: '作者', cast: '声优', release: '发售日', purchasedOn: '购买日', type: '类型', fileSize: '大小',
  saveOffline: '暂存音视频', saved: '已暂存', saving: '正在暂存…', pauseSaving: '暂停暂存', resumeSaving: '继续暂存',
  savedCount: (s, t) => `已暂存 ${s}/${t} 项`, addToList: '加入我的列表', inList: '已在我的列表', share: '分享', copied: '链接已复制',
  hide: '隐藏作品', unhide: '取消隐藏', hiddenDone: '已隐藏该作品', unhiddenDone: '已取消隐藏', openOfficial: '在官方页面打开', viewInStore: '在 DLsite 商店查看', zipDownload: '下载 ZIP 压缩包',
  playFolder: '播放此文件夹', addToPlaylist: '加入播放列表', noFiles: '这个文件夹是空的', loadFailed: '加载失败', retry: '重试',
  authorization: '授权失败，请确认已登录且能在线播放。', catalog: '无法读取文件列表，请重试。', media: '部分音视频下载失败，请重试。',
  storage: '浏览器无法写入暂存，请检查本地存储。', quota: '空间不足，请删除部分暂存作品后重试。', noAudio: '这个作品没有可暂存的音频或视频。', offlineNow: '当前处于离线状态，联网后才能暂存。', loginRequired: '登录已失效，请重新登录 DLsite 后再暂存。', workInfoFailed: '无法读取作品信息，请稍后重试。', networkFailed: '网络连接失败，请检查网络后重试。', notMediaWork: '这部作品不是音声或视频作品，没有可暂存的内容。', notEncodable: 'DLsite 没有为这部作品提供在线播放版本，无法暂存。可以使用「下载 ZIP 压缩包」。', noEntitlement: '当前账号对这部作品没有播放权限，无法暂存。请确认登录的是购买该作品的账号。', noPlayableVersion: '文件列表里有音视频，但 Play 没有提供可暂存的版本（例如视频不是 HLS 格式）。', catalogDenied: '没有权限读取这部作品的文件列表，请确认登录状态。', catalogMissing: 'Play 上找不到这部作品的文件列表，作品可能正在更新，请稍后重试。', mediaDenied: n => `${n} 个文件因授权过期或无权限下载失败，请刷新页面后点「继续暂存」。`, mediaFailed: n => `${n} 个文件下载失败（服务器错误），请稍后点「继续暂存」。`, mediaNetwork: n => `${n} 个文件因网络中断下载失败，请点「继续暂存」。`, timedOut: '请求超时，请检查网络后点「继续暂存」。', connectionLost: '网络已断开，暂存已暂停。联网后点「继续暂存」即可从断点继续。', stopped: '暂存已暂停。',
  newMylist: '新建我的列表', newPlaylist: '新建播放列表', listName: '列表名称', cancel: '取消', create: '创建', createFailed: '创建失败，请重试。',
  rename: '重命名', save: '保存', delete: '删除', deleteConfirm: t => `删除「${t}」？此操作无法撤销。`, playAll: '播放全部', shuffle: '随机播放',
  emptyMylist: '这个列表还没有作品。在作品页点「加入我的列表」。', emptyPlaylist: '这个播放列表还没有音轨。在作品文件列表里添加。',
  emptyCollections: '还没有列表', edit: '编辑', done: '完成', remove: '移除', chooseList: '选择列表', added: n => `已加入「${n}」`,
  removed: '已移除', updateFailed: '更新失败，请重试。', moveUp: '上移', moveDown: '下移',
  offlineEmpty: '还没有暂存作品。联网时，在已购作品页点「暂存音视频」。', removeOffline: '删除暂存', removeOfflineConfirm: t => `删除「${t}」的本地暂存？`,
  removeFailed: '无法删除暂存，请重试。', openFailed: '无法读取离线暂存，请重试。', playFailed: '无法播放这一项，请尝试重新暂存。', used: '已用空间',
  offlinePage: '打开离线页', offlinePageHint: '离线页属于浏览器扩展，断网或无法访问 DLsite 时，点浏览器工具栏的 DLook 图标 →「离线播放」即可打开。', offlineMigrated: n => `已将 ${n} 部暂存作品移入扩展存储`,
  offlineNotice: '当前处于离线状态，只能播放已暂存的内容。',   noAccess: '当前账号没有这部作品的播放权限', noAccessHint: '请确认登录的是购买该作品的账号。', noAccessSaved: '当前账号无法在线访问这部作品，以下是本地暂存的内容。',
  account: '账户', sync: '同步媒体库', syncRequested: '已开始同步媒体库。', dlsite: '返回 DLsite', help: '帮助', notifications: '通知',
  unread: '有未读通知', logout: '登出', appearance: '外观', accent: '主题色', blue: '蓝', pink: '粉', mode: '显示模式', auto: '自动', light: '浅色', dark: '深色',
  cache: '缓存', coverCache: '封面缓存', clearCovers: '清除封面缓存', cleared: '已清除', storageInfo: '离线暂存', failed: '操作未能启动，请重试。',
  playback: '播放', skipBack: '后退间隔', skipForward: '前进间隔', seconds: n => `${n} 秒`, autoplayNext: '自动播放下一轨', readerDefaults: '阅读',
  readDirection: '翻页方向', ltr: '从左到右', rtl: '从右到左', pageMode: '页面模式', single: '单页', spread: '双页', vertical: '纵向滚动', autoMode: '自动',
  themeBlue: '已切换为蓝色主题。', themePink: '已切换为粉色主题。', version: '版本', reduceMotion: '跟随系统减弱动态效果', motion: '动画效果', motionOn: '开启', motionSystem: '跟随系统', motionOff: '关闭', posterWall: '海报墙模式', smaller: '缩小文字', larger: '放大文字', copy: '复制全文', copiedText: '已复制全文',
  expand: '展开播放器', minimize: '收起播放器', close: '关闭', play: '播放', pause: '暂停', previous: '上一轨', next: '下一轨', seek: '播放进度',
  repeat: '循环', repeatAll: '列表循环', repeatOne: '单曲循环', repeatOff: '不循环', playOrder: '顺序播放', playMode: '播放模式', speed: '播放速度', queue: '播放队列', captions: '字幕', captionsOff: '关闭', captionsLyrics: '滚动', captionsSingle: '单行', hideCaptionFiles: '隐藏音轨附带的字幕文件',
  sleep: '定时关闭', sleepOff: '未设置', sleepEnd: '播完本轨', minutes: n => `${n} 分钟`, remaining: '剩余', cancelTimer: '取消定时',
  back15: '后退', fwd30: '前进', volume: '音量', mute: '静音', fullscreen: '全屏', pip: '画中画', floatCaptions: '悬浮字幕', floatMinimal: '极简模式', floatBackdrop: '封面背景', floatUnsupported: '当前浏览器不支持悬浮字幕', floatFailed: '无法打开悬浮字幕', floatSmaller: '缩小字号', floatLarger: '放大字号', floatWaiting: '等待字幕…', floatSafariHint: '在画中画中显示字幕，可在系统字幕设置中调整样式', floatFirefoxHint: '将鼠标移到上方，点击 Firefox 的「画中画」按钮（或右键视频）即可弹出置顶', nowPlaying: '正在播放', upNext: '接下来',
  noCaptions: '此音轨没有字幕', storagePersistent: '不会被自动清理', downloadFile: '下载此文件', downloadCaptionHint: '由 Play 的字幕数据重新生成', downloadTexts: n => `下载字幕和文本（${n} 个）`, downloadingFiles: n => `正在下载 ${n} 个文件…`, downloadedFiles: n => `已下载 ${n} 个文件`, downloadStarted: '已开始下载', downloadFailed: '下载失败，请重试。', downloadFailedCount: n => `${n} 个失败`, storageEvictable: '空间不足时可能被浏览器清理', importCaptions: '导入字幕…', replaceCaptions: '更换导入的字幕…', captionsEarlier: '字幕提前 0.5 秒', captionsLater: '字幕延后 0.5 秒', captionOffset: n => `${n > 0 ? '+' : ''}${n.toFixed(1)} 秒`, removeImported: '移除导入的字幕', importedRemoved: '已改回作品自带的字幕', captionsUnsupported: '无法识别这个字幕文件，支持 LRC、SRT、VTT、ASS。', captionsImported: n => `已导入 ${n} 句字幕`, importCaptionsBatch: '为音轨导入字幕…', captionsMatched: n => `已为 ${n} 个音轨导入字幕`, captionsUnmatched: n => `${n} 个文件没有找到同名音轨`, fromQueue: '来自', local: '本地', streaming: '在线',
  page: (n, m) => `${n} / ${m}`, prevPage: '上一页', nextPage: '下一页', thumbnails: '缩略图', readerSettings: '阅读设置', fit: '适应',
  fitScreen: '适应屏幕', fitWidth: '适应宽度', protectedPages: '这些页面受保护，需要在官方阅读器中打开。', continueFrom: n => `从第 ${n} 页继续`,
  startOver: '从头开始', finished: '已读完', loading: '加载中…', error: '出错了', offlineMode: '离线', ok: '好', confirm: '确定', back: '返回',
  returnToDLook: '返回 DLook', close2: '关闭',
};

const zhTW = {
  ...zhCN,
  navigation: 'DLook 導覽', library: '媒體庫', mylist: '我的清單', playlist: '播放清單', offline: '離線暫存', settings: '設定',
  circles: '作者/社團', voices: '聲優', audio: '音聲', video: '影片', comic: '漫畫', search: '搜尋', searchPlaceholder: '搜尋標題、社團、聲優或編號',
  sort: '排序', sortPurchased: '最近購買', sortPurchasedOld: '最早購買', sortRelease: '發售日期', sortTitle: '標題', sortCircle: '社團', sortRecent: '最近播放',
  layout: '版面', layoutGrid: '格狀', layoutList: '清單', genreFilter: '分類', genreAll: '符合全部', genreAny: '符合任一', genreApply: n => `選擇（${n} 件）`, genreEmpty: '這些作品沒有分類資訊', genreFailed: '分類載入失敗', reset: '重設', density: '卡片大小', compact: '緊湊', comfortable: '舒適',
  emptyLibrary: '媒體庫中還沒有作品', emptyLibraryHint: '購買的作品同步後會出現在這裡。', noResults: '找不到符合的作品',
  syncing: (v, m) => m ? `正在同步 ${v}/${m}` : '正在同步…', synced: '媒體庫已是最新', syncFailed: '同步失敗，請稍後再試。',
  continue: '繼續', recent: '最近播放', count: n => `${n} 部作品`, items: n => `${n} 項`, trackCount: n => `${n} 個音軌`, hidden: '已隱藏的作品', showHidden: '查看隱藏的作品', more: '更多',
  listen: '收聽', resume: '繼續收聽', watch: '觀看', resumeWatch: '繼續觀看', read: '閱讀', resumeRead: '繼續閱讀', open: '開啟',
  files: '檔案', details: '詳細資訊', circle: '社團', cast: '聲優', release: '發售日', purchasedOn: '購買日', type: '類型', fileSize: '大小',
  saveOffline: '暫存影音', saved: '已暫存', saving: '正在暫存…', pauseSaving: '暫停暫存', resumeSaving: '繼續暫存', savedCount: (s, t) => `已暫存 ${s}/${t} 項`,
  addToList: '加入我的清單', inList: '已在我的清單', share: '分享', copied: '已複製連結', hide: '隱藏作品', unhide: '取消隱藏', hiddenDone: '已隱藏此作品',
  unhiddenDone: '已取消隱藏', openOfficial: '在官方頁面開啟', viewInStore: '在 DLsite 商店查看', zipDownload: '下載 ZIP 壓縮檔', playFolder: '播放此資料夾', addToPlaylist: '加入播放清單', noFiles: '此資料夾是空的',
  loadFailed: '載入失敗', retry: '重試', authorization: '授權失敗，請確認已登入且可線上播放。', catalog: '無法讀取檔案清單，請再試一次。',
  media: '部分影音下載失敗，請再試一次。', storage: '瀏覽器無法寫入暫存，請檢查本機儲存空間。', quota: '空間不足，請刪除部分暫存作品後再試。',
  noAudio: '此作品沒有可暫存的音訊或影片。', offlineNow: '目前處於離線狀態，連線後才能暫存。', loginRequired: '登入已失效，請重新登入 DLsite 後再暫存。', workInfoFailed: '無法讀取作品資訊，請稍後再試。', networkFailed: '網路連線失敗，請檢查網路後再試。', notMediaWork: '這部作品不是音聲或影片作品，沒有可暫存的內容。', notEncodable: 'DLsite 沒有為這部作品提供線上播放版本，無法暫存。可以使用「下載 ZIP 壓縮檔」。', noEntitlement: '目前帳號對這部作品沒有播放權限，無法暫存。請確認登入的是購買該作品的帳號。', noPlayableVersion: '檔案清單中有影音，但 Play 沒有提供可暫存的版本（例如影片不是 HLS 格式）。', catalogDenied: '沒有權限讀取這部作品的檔案清單，請確認登入狀態。', catalogMissing: 'Play 上找不到這部作品的檔案清單，作品可能正在更新，請稍後再試。', mediaDenied: n => `${n} 個檔案因授權過期或無權限下載失敗，請重新整理後點「繼續暫存」。`, mediaFailed: n => `${n} 個檔案下載失敗（伺服器錯誤），請稍後點「繼續暫存」。`, mediaNetwork: n => `${n} 個檔案因網路中斷下載失敗，請點「繼續暫存」。`, timedOut: '請求逾時，請檢查網路後點「繼續暫存」。', connectionLost: '網路已中斷，暫存已暫停。連線後點「繼續暫存」即可從中斷處繼續。', stopped: '已暫停暫存。', newMylist: '新增我的清單', newPlaylist: '新增播放清單', listName: '清單名稱',
  create: '建立', createFailed: '建立失敗，請再試一次。', rename: '重新命名', save: '儲存', delete: '刪除', deleteConfirm: t => `刪除「${t}」？此操作無法復原。`,
  emptyMylist: '此清單還沒有作品。在作品頁點選「加入我的清單」。', emptyPlaylist: '此播放清單還沒有音軌。可從作品的檔案清單加入。',
  emptyCollections: '還沒有清單', edit: '編輯', remove: '移除', chooseList: '選擇清單', added: n => `已加入「${n}」`, removed: '已移除', updateFailed: '更新失敗，請再試一次。',
  moveUp: '上移', moveDown: '下移', offlineEmpty: '還沒有暫存作品。連線時，在已購作品頁點選「暫存影音」。', removeOffline: '刪除暫存',
  removeOfflineConfirm: t => `刪除「${t}」的本機暫存？`, removeFailed: '無法刪除暫存，請再試一次。', openFailed: '無法讀取離線暫存，請再試一次。',
  offlinePage: '開啟離線頁', offlinePageHint: '離線頁屬於瀏覽器擴充功能，斷線或無法連上 DLsite 時，點瀏覽器工具列的 DLook 圖示 →「離線播放」即可開啟。', offlineMigrated: n => `已將 ${n} 部暫存作品移入擴充功能儲存空間`, playFailed: '無法播放此項目，請嘗試重新暫存。', used: '已用空間', offlineNotice: '目前處於離線狀態，只能播放已暫存的內容。', noAccess: '目前帳號沒有此作品的播放權限', noAccessHint: '請確認登入的是購買此作品的帳號。', noAccessSaved: '目前帳號無法線上存取此作品，以下為本機暫存的內容。',
  account: '帳戶', sync: '同步媒體庫', syncRequested: '已開始同步媒體庫。', help: '說明', notifications: '通知', unread: '有未讀通知', logout: '登出',
  appearance: '外觀', accent: '主題色', blue: '藍', pink: '粉', mode: '顯示模式', auto: '自動', light: '淺色', dark: '深色', cache: '快取',
  coverCache: '封面快取', clearCovers: '清除封面快取', cleared: '已清除', storageInfo: '離線暫存', failed: '無法啟動操作，請再試一次。',
  playback: '播放', skipBack: '倒轉間隔', skipForward: '快轉間隔', seconds: n => `${n} 秒`, autoplayNext: '自動播放下一軌', readerDefaults: '閱讀',
  readDirection: '翻頁方向', ltr: '由左至右', rtl: '由右至左', pageMode: '頁面模式', single: '單頁', spread: '雙頁', vertical: '縱向捲動', autoMode: '自動',
  themeBlue: '已切換為藍色主題。', themePink: '已切換為粉色主題。', version: '版本', reduceMotion: '跟隨系統減少動態效果', motion: '動畫效果', motionOn: '開啟', motionSystem: '跟隨系統', motionOff: '關閉', posterWall: '海報牆模式', smaller: '縮小文字', larger: '放大文字', copy: '複製全文', copiedText: '已複製全文', expand: '展開播放器', minimize: '收起播放器', close: '關閉',
  play: '播放', pause: '暫停', previous: '上一軌', next: '下一軌', seek: '播放位置', repeat: '重複', repeatAll: '清單重複', repeatOne: '單曲重複',
  repeatOff: '不重複', playOrder: '依序播放', playMode: '播放模式', speed: '播放速度', queue: '播放佇列', captions: '字幕', captionsOff: '關閉', captionsLyrics: '捲動', captionsSingle: '單行', hideCaptionFiles: '隱藏音軌附帶的字幕檔', sleep: '定時關閉', sleepOff: '未設定', sleepEnd: '播完本軌',
  minutes: n => `${n} 分鐘`, remaining: '剩餘', cancelTimer: '取消定時', back15: '倒轉', fwd30: '快轉', volume: '音量', mute: '靜音', fullscreen: '全螢幕',
  pip: '子母畫面', floatCaptions: '懸浮字幕', floatMinimal: '極簡模式', floatBackdrop: '封面背景', floatUnsupported: '目前的瀏覽器不支援懸浮字幕', floatFailed: '無法開啟懸浮字幕', floatSmaller: '縮小字級', floatLarger: '放大字級', floatWaiting: '等待字幕…', floatSafariHint: '在子母畫面中顯示字幕，可在系統字幕設定中調整樣式', floatFirefoxHint: '將滑鼠移到上方，點選 Firefox 的「子母畫面」按鈕（或右鍵影片）即可彈出置頂', nowPlaying: '正在播放', upNext: '接下來', noCaptions: '此音軌沒有字幕', storagePersistent: '不會被自動清理', downloadFile: '下載此檔案', downloadCaptionHint: '由 Play 的字幕資料重新產生', downloadTexts: n => `下載字幕和文字（${n} 個）`, downloadingFiles: n => `正在下載 ${n} 個檔案…`, downloadedFiles: n => `已下載 ${n} 個檔案`, downloadStarted: '已開始下載', downloadFailed: '下載失敗，請重試。', downloadFailedCount: n => `${n} 個失敗`, storageEvictable: '空間不足時可能被瀏覽器清理', importCaptions: '匯入字幕…', replaceCaptions: '更換匯入的字幕…', captionsEarlier: '字幕提前 0.5 秒', captionsLater: '字幕延後 0.5 秒', captionOffset: n => `${n > 0 ? '+' : ''}${n.toFixed(1)} 秒`, removeImported: '移除匯入的字幕', importedRemoved: '已改回作品內建的字幕', captionsUnsupported: '無法辨識這個字幕檔，支援 LRC、SRT、VTT、ASS。', captionsImported: n => `已匯入 ${n} 句字幕`, importCaptionsBatch: '為音軌匯入字幕…', captionsMatched: n => `已為 ${n} 個音軌匯入字幕`, captionsUnmatched: n => `${n} 個檔案找不到同名音軌`, fromQueue: '來自', local: '本機', streaming: '線上',
  prevPage: '上一頁', nextPage: '下一頁', thumbnails: '縮圖', readerSettings: '閱讀設定', fit: '適應', fitScreen: '適應螢幕', fitWidth: '適應寬度',
  protectedPages: '這些頁面受保護，需要在官方閱讀器中開啟。', continueFrom: n => `從第 ${n} 頁繼續`, startOver: '從頭開始', finished: '已讀完',
  loading: '載入中…', error: '發生錯誤', offlineMode: '離線', confirm: '確定', back: '返回', returnToDLook: '返回 DLook', close2: '關閉',
};

const en = {
  navigation: 'DLook navigation', library: 'Library', mylist: 'My lists', playlist: 'Playlists', offline: 'Offline', settings: 'Settings',
  works: 'Works', circles: 'Circles', voices: 'Voices', all: 'All', audio: 'Audio', video: 'Video', comic: 'Comics', other: 'Other',
  search: 'Search', searchPlaceholder: 'Title, circle, voice actor or ID', sort: 'Sort', sortPurchased: 'Recently purchased', sortPurchasedOld: 'Oldest purchase',
  sortRelease: 'Release date', sortTitle: 'Title', sortCircle: 'Circle', sortRecent: 'Recently played', layout: 'Layout', layoutGrid: 'Grid', layoutList: 'List', genreFilter: 'Genres', genreAll: 'Match all', genreAny: 'Match any', genreApply: n => `Show ${n} works`, genreEmpty: 'These works have no genres', genreFailed: 'Couldn’t load genres', reset: 'Reset',
  density: 'Card size', compact: 'Compact', comfortable: 'Comfortable',
  emptyLibrary: 'Your library is empty', emptyLibraryHint: 'Purchased works appear here after syncing.', noResults: 'No matching works',
  syncing: (v, m) => m ? `Syncing ${v}/${m}` : 'Syncing…', synced: 'Library is up to date', syncFailed: 'Sync failed. Try again later.',
  continue: 'Continue', recent: 'Recently played', count: n => `${n} ${n === 1 ? 'work' : 'works'}`, items: n => `${n} ${n === 1 ? 'item' : 'items'}`, trackCount: n => `${n} ${n === 1 ? 'track' : 'tracks'}`,
  hidden: 'Hidden works', showHidden: 'Show hidden works', more: 'More', ageAll: 'All ages', series: 'Series',
  listen: 'Listen', resume: 'Resume', watch: 'Watch', resumeWatch: 'Resume', read: 'Read', resumeRead: 'Resume', open: 'Open',
  files: 'Files', details: 'Details', circle: 'Circle', authors: 'Authors', cast: 'Voices', release: 'Released', purchasedOn: 'Purchased', type: 'Type', fileSize: 'Size',
  saveOffline: 'Save offline', saved: 'Saved offline', saving: 'Saving…', pauseSaving: 'Pause saving', resumeSaving: 'Resume saving',
  savedCount: (s, t) => `${s} of ${t} items saved`, addToList: 'Add to list', inList: 'In your lists', share: 'Share', copied: 'Link copied',
  hide: 'Hide work', unhide: 'Unhide', hiddenDone: 'Work hidden', unhiddenDone: 'Work unhidden', openOfficial: 'Open in DLsite Play', viewInStore: 'View on DLsite store', zipDownload: 'Download ZIP',
  playFolder: 'Play this folder', addToPlaylist: 'Add to playlist', noFiles: 'This folder is empty', loadFailed: 'Could not load', retry: 'Retry',
  authorization: 'Authorization failed. Check that you can play this work online.', catalog: 'Could not load the file list. Try again.',
  media: 'Some audio or video could not be downloaded. Try again.', storage: 'Could not write the offline copy. Check browser storage.',
  quota: 'Storage is full. Remove some saved works and try again.', noAudio: 'This work has no audio or video to save.', offlineNow: 'You are offline. Connect to save this work.', loginRequired: 'Your session has expired. Log in to DLsite again and retry.', workInfoFailed: 'Could not load the work information. Try again later.', networkFailed: 'Network error. Check your connection and try again.', notMediaWork: 'This is not an audio or video work, so there is nothing to save.', notEncodable: 'DLsite offers no streaming version of this work, so it cannot be saved. Use "Download ZIP" instead.', noEntitlement: 'This account cannot play this work. Make sure you are logged in with the account that bought it.', noPlayableVersion: 'The work has media files, but Play offers no version that can be saved (e.g. video that is not HLS).', catalogDenied: 'No permission to read the file list. Check that you are logged in.', catalogMissing: 'Play has no file list for this work right now. It may be updating; try again later.', mediaDenied: n => `${n} file(s) failed: the authorization expired or was refused. Reload and tap "Resume saving".`, mediaFailed: n => `${n} file(s) failed with a server error. Tap "Resume saving" later.`, mediaNetwork: n => `${n} file(s) failed because the connection dropped. Tap "Resume saving".`, timedOut: 'The request timed out. Check your connection and tap "Resume saving".', connectionLost: 'Connection lost, saving paused. Tap "Resume saving" when back online to continue.', stopped: 'Saving paused.',
  newMylist: 'New list', newPlaylist: 'New playlist', listName: 'List name', cancel: 'Cancel', create: 'Create', createFailed: 'Could not create the list. Try again.',
  rename: 'Rename', save: 'Save', delete: 'Delete', deleteConfirm: t => `Delete “${t}”? This cannot be undone.`, playAll: 'Play all', shuffle: 'Shuffle',
  emptyMylist: 'No works yet. Use “Add to list” on a work.', emptyPlaylist: 'No tracks yet. Add them from a work’s file list.',
  emptyCollections: 'No lists yet', edit: 'Edit', done: 'Done', remove: 'Remove', chooseList: 'Choose a list', added: n => `Added to “${n}”`,
  removed: 'Removed', updateFailed: 'Could not update. Try again.', moveUp: 'Move up', moveDown: 'Move down',
  offlineEmpty: 'No saved works yet. While online, open a purchased work and select “Save offline.”', removeOffline: 'Remove offline copy',
  removeOfflineConfirm: t => `Remove the offline copy of “${t}”?`, removeFailed: 'Could not remove the offline copy.', openFailed: 'Could not read offline copies.',
  offlinePage: 'Open offline page', offlinePageHint: 'The offline page belongs to the browser extension. When you are offline or cannot reach DLsite, open it from the DLook toolbar icon → “Offline playback.”', offlineMigrated: n => `Moved ${n} saved work${n === 1 ? '' : 's'} into extension storage`, playFailed: 'Could not play this item. Try saving it again.', used: 'Used', offlineNotice: 'You are offline. Only saved items can play.', noAccess: 'This account cannot play this work', noAccessHint: 'Check that you are signed in with the account that bought it.', noAccessSaved: 'This account cannot access the work online. Showing the offline copy.',
  account: 'Account', sync: 'Sync library', syncRequested: 'Library sync started.', dlsite: 'Back to DLsite', help: 'Help', notifications: 'Notices',
  unread: 'Unread notices', logout: 'Log out', appearance: 'Appearance', accent: 'Accent', blue: 'Blue', pink: 'Pink', mode: 'Mode', auto: 'Auto', light: 'Light', dark: 'Dark',
  cache: 'Cache', coverCache: 'Cover cache', clearCovers: 'Clear cover cache', cleared: 'Cleared', storageInfo: 'Offline storage', failed: 'Could not start this action.',
  playback: 'Playback', skipBack: 'Skip back', skipForward: 'Skip forward', seconds: n => `${n}s`, autoplayNext: 'Play next track automatically', readerDefaults: 'Reading',
  readDirection: 'Page direction', ltr: 'Left to right', rtl: 'Right to left', pageMode: 'Page mode', single: 'Single', spread: 'Spread', vertical: 'Scroll', autoMode: 'Auto',
  themeBlue: 'Switched to the blue theme.', themePink: 'Switched to the pink theme.', version: 'Version', reduceMotion: 'Follow system Reduce Motion', motion: 'Animations', motionOn: 'On', motionSystem: 'System', motionOff: 'Off', posterWall: 'Poster wall', smaller: 'Smaller text', larger: 'Larger text', copy: 'Copy all', copiedText: 'Text copied',
  expand: 'Expand player', minimize: 'Minimize player', close: 'Close', play: 'Play', pause: 'Pause', previous: 'Previous', next: 'Next', seek: 'Playback position',
  repeat: 'Repeat', repeatAll: 'Repeat all', repeatOne: 'Repeat one', repeatOff: 'Repeat off', playOrder: 'In order', playMode: 'Play mode', speed: 'Speed', queue: 'Queue', captions: 'Captions', captionsOff: 'Off', captionsLyrics: 'Scrolling', captionsSingle: 'Single line', hideCaptionFiles: 'Hide caption files of tracks',
  sleep: 'Sleep timer', sleepOff: 'Off', sleepEnd: 'End of track', minutes: n => `${n} min`, remaining: 'Remaining', cancelTimer: 'Cancel timer',
  back15: 'Back', fwd30: 'Forward', volume: 'Volume', mute: 'Mute', fullscreen: 'Full screen', pip: 'Picture in picture', floatCaptions: 'Floating captions', floatMinimal: 'Minimal', floatBackdrop: 'Cover background', floatUnsupported: 'This browser can’t show floating captions', floatFailed: 'Couldn’t open floating captions', floatSmaller: 'Smaller text', floatLarger: 'Larger text', floatWaiting: 'Waiting for captions…', floatSafariHint: 'Captions show in picture in picture; their style follows the system caption settings', floatFirefoxHint: 'Hover here and click Firefox’s Picture-in-Picture button (or right-click the video) to pop it out on top', nowPlaying: 'Now playing', upNext: 'Up next',
  noCaptions: 'No captions for this track', storagePersistent: 'Protected from cleanup', downloadFile: 'Download file', downloadCaptionHint: 'Rebuilt from Play caption data', downloadTexts: n => `Download captions & text (${n})`, downloadingFiles: n => `Downloading ${n} files…`, downloadedFiles: n => `Downloaded ${n} files`, downloadStarted: 'Download started', downloadFailed: 'Download failed. Please try again.', downloadFailedCount: n => `${n} failed`, storageEvictable: 'May be cleared when space runs low', importCaptions: 'Import captions…', replaceCaptions: 'Replace imported captions…', captionsEarlier: 'Captions 0.5 s earlier', captionsLater: 'Captions 0.5 s later', captionOffset: n => `${n > 0 ? '+' : ''}${n.toFixed(1)} s`, removeImported: 'Remove imported captions', importedRemoved: "Back to the work's own captions", captionsUnsupported: 'Unrecognized caption file. LRC, SRT, VTT and ASS are supported.', captionsImported: n => `Imported ${n} caption lines`, importCaptionsBatch: 'Import captions for tracks…', captionsMatched: n => `Imported captions for ${n} tracks`, captionsUnmatched: n => `${n} files matched no track name`, fromQueue: 'From', local: 'Saved', streaming: 'Online',
  page: (n, m) => `${n} / ${m}`, prevPage: 'Previous page', nextPage: 'Next page', thumbnails: 'Pages', readerSettings: 'Reader settings', fit: 'Fit',
  fitScreen: 'Fit screen', fitWidth: 'Fit width', protectedPages: 'These pages are protected and open in the official viewer.',
  continueFrom: n => `Continue from page ${n}`, startOver: 'Start over', finished: 'Finished', loading: 'Loading…', error: 'Something went wrong',
  offlineMode: 'Offline', ok: 'OK', confirm: 'Confirm', back: 'Back', returnToDLook: 'Back to DLook', close2: 'Close',
};

const ja = {
  ...en,
  navigation: 'DLook ナビゲーション', library: 'ライブラリ', mylist: 'マイリスト', playlist: 'プレイリスト', offline: 'オフライン', settings: '設定',
  works: '作品', circles: '作者・サークル', voices: '声優', all: 'すべて', audio: '音声', video: '動画', comic: 'マンガ', other: 'その他',
  search: '検索', searchPlaceholder: 'タイトル・サークル・声優・作品番号', sort: '並び替え', sortPurchased: '購入日が新しい順', sortPurchasedOld: '購入日が古い順',
  sortRelease: '発売日順', sortTitle: 'タイトル順', sortCircle: 'サークル順', sortRecent: '最近再生した順', layout: 'レイアウト', layoutGrid: 'グリッド', layoutList: 'リスト', genreFilter: 'ジャンル', genreAll: 'すべて含む', genreAny: 'いずれか含む', genreApply: n => `選択（${n}件）`, genreEmpty: 'ジャンル情報がありません', genreFailed: 'ジャンルを読み込めませんでした', reset: 'リセット',
  density: 'カードサイズ', compact: 'コンパクト', comfortable: 'ゆったり',
  emptyLibrary: 'ライブラリに作品がありません', emptyLibraryHint: '購入した作品は同期後にここに表示されます。', noResults: '該当する作品がありません',
  syncing: (v, m) => m ? `同期中 ${v}/${m}` : '同期中…', synced: 'ライブラリは最新です', syncFailed: '同期できませんでした。',
  continue: '続きから', recent: '最近再生', count: n => `${n} 作品`, items: n => `${n} 件`, trackCount: n => `${n} トラック`, hidden: '非表示の作品', showHidden: '非表示の作品を見る', more: 'その他',
  listen: '再生', resume: '続きを聴く', watch: '再生', resumeWatch: '続きを見る', read: '読む', resumeRead: '続きを読む', open: '開く',
  files: 'ファイル', details: '詳細', circle: 'サークル', authors: '作者', cast: '声優', release: '発売日', purchasedOn: '購入日', type: '種類', fileSize: 'サイズ',
  saveOffline: '音声・動画を保存', saved: '保存済み', saving: '保存中…', pauseSaving: '保存を一時停止', resumeSaving: '保存を再開',
  savedCount: (s, t) => `${t} 件中 ${s} 件を保存済み`, addToList: 'マイリストに追加', inList: 'マイリスト登録済み', share: '共有', copied: 'リンクをコピーしました',
  hide: '作品を非表示', unhide: '非表示を解除', hiddenDone: '作品を非表示にしました', unhiddenDone: '非表示を解除しました', openOfficial: '公式ページで開く', viewInStore: 'DLsite ストアで見る', zipDownload: 'ZIPでダウンロード',
  playFolder: 'このフォルダを再生', addToPlaylist: 'プレイリストに追加', noFiles: 'このフォルダは空です', loadFailed: '読み込めませんでした', retry: '再試行',
  authorization: '認証できません。ログイン状態と再生権限を確認してください。', catalog: 'ファイル一覧を取得できません。',
  media: '一部の音声・動画をダウンロードできませんでした。', storage: '保存できません。ブラウザのストレージを確認してください。',
  quota: '空き容量が不足しています。', noAudio: '保存できる音声・動画がありません。', offlineNow: 'オフラインです。接続してから保存してください。', loginRequired: 'ログインの有効期限が切れました。DLsite に再ログインしてください。', workInfoFailed: '作品情報を読み込めませんでした。時間をおいて再試行してください。', networkFailed: 'ネットワークに接続できません。接続を確認してください。', notMediaWork: '音声・動画作品ではないため、保存できる内容がありません。', notEncodable: 'この作品にはストリーミング版がないため保存できません。「ZIPでダウンロード」をご利用ください。', noEntitlement: 'このアカウントには再生権限がありません。購入したアカウントでログインしているか確認してください。', noPlayableVersion: '音声・動画ファイルはありますが、保存できる形式が Play にありません（HLS 以外の動画など）。', catalogDenied: 'ファイル一覧を読み込む権限がありません。ログイン状態を確認してください。', catalogMissing: 'Play にこの作品のファイル一覧がありません。更新中の可能性があります。', mediaDenied: n => `${n} 件が認証切れ・権限なしで失敗しました。再読み込みして「保存を再開」を押してください。`, mediaFailed: n => `${n} 件がサーバーエラーで失敗しました。しばらくして「保存を再開」を押してください。`, mediaNetwork: n => `${n} 件が通信切断で失敗しました。「保存を再開」を押してください。`, timedOut: 'タイムアウトしました。接続を確認して「保存を再開」を押してください。', connectionLost: '通信が切れたため一時停止しました。接続後「保存を再開」で続きから保存できます。', stopped: '保存を一時停止しました。',
  newMylist: 'マイリストを作成', newPlaylist: 'プレイリストを作成', listName: 'リスト名', cancel: 'キャンセル', create: '作成', createFailed: '作成できませんでした。',
  rename: '名前を変更', save: '保存', delete: '削除', deleteConfirm: t => `「${t}」を削除しますか？`, playAll: 'すべて再生', shuffle: 'シャッフル',
  emptyMylist: '作品がありません。作品ページの「マイリストに追加」から登録できます。', emptyPlaylist: 'トラックがありません。作品のファイル一覧から追加できます。',
  emptyCollections: 'リストがありません', edit: '編集', done: '完了', remove: '削除', chooseList: 'リストを選択', added: n => `「${n}」に追加しました`,
  removed: '削除しました', updateFailed: '更新できませんでした。', moveUp: '上へ', moveDown: '下へ',
  offlineEmpty: 'オンライン時に購入済みの作品ページから音声・動画を保存できます。', removeOffline: '保存を削除', removeOfflineConfirm: t => `「${t}」の保存データを削除しますか？`,
  removeFailed: '削除できませんでした。', openFailed: '保存データを読み込めませんでした。', playFailed: 'この項目を再生できません。', used: '使用量',
  offlinePage: 'オフラインページを開く', offlinePageHint: 'オフラインページは拡張機能の一部です。オフライン時や DLsite に接続できないときは、ツールバーの DLook アイコン →「オフライン再生」から開けます。', offlineMigrated: n => `保存済みの ${n} 作品を拡張機能のストレージに移動しました`,
  offlineNotice: 'オフラインです。保存済みの項目のみ再生できます。', noAccess: 'このアカウントではこの作品を再生できません', noAccessHint: '購入したアカウントでログインしているか確認してください。', noAccessSaved: 'オンラインで利用できないため、保存済みのデータを表示しています。',
  account: 'アカウント', sync: 'ライブラリを同期', syncRequested: '同期をリクエストしました。', dlsite: 'DLsiteへ', help: 'ヘルプ', notifications: 'お知らせ',
  unread: '未読のお知らせがあります', logout: 'ログアウト', appearance: '外観', accent: 'テーマ色', blue: 'ブルー', pink: 'ピンク', mode: '表示モード', auto: '自動', light: 'ライト', dark: 'ダーク',
  cache: 'キャッシュ', coverCache: 'カバー画像', clearCovers: 'カバーのキャッシュを削除', cleared: '削除しました', storageInfo: 'オフライン保存', failed: '操作を開始できませんでした。',
  playback: '再生', skipBack: '戻る秒数', skipForward: '進む秒数', seconds: n => `${n} 秒`, autoplayNext: '次のトラックを自動再生', readerDefaults: '閲覧',
  readDirection: 'めくり方向', ltr: '左から右', rtl: '右から左', pageMode: 'ページ表示', single: '単ページ', spread: '見開き', vertical: '縦スクロール', autoMode: '自動',
  themeBlue: 'ブルーのテーマに切り替えました。', themePink: 'ピンクのテーマに切り替えました。', version: 'バージョン', reduceMotion: 'システムの視差効果を減らす設定に従う', motion: 'アニメーション', motionOn: 'オン', motionSystem: 'システム', motionOff: 'オフ', posterWall: 'ポスターウォール', smaller: '文字を小さく', larger: '文字を大きく', copy: 'すべてコピー', copiedText: 'コピーしました',
  expand: 'プレーヤーを開く', minimize: 'プレーヤーを縮小', close: '閉じる', play: '再生', pause: '一時停止', previous: '前のトラック', next: '次のトラック', seek: '再生位置',
  repeat: 'リピート', repeatAll: '全曲リピート', repeatOne: '1曲リピート', repeatOff: 'リピートなし', playOrder: '順番に再生', playMode: '再生モード', speed: '再生速度', queue: '再生キュー', captions: '字幕', captionsOff: 'オフ', captionsLyrics: 'スクロール', captionsSingle: '1行', hideCaptionFiles: 'トラックの字幕ファイルを隠す',
  sleep: 'スリープタイマー', sleepOff: 'オフ', sleepEnd: 'トラックの終わり', minutes: n => `${n} 分`, remaining: '残り', cancelTimer: 'タイマーを解除',
  back15: '戻る', fwd30: '進む', volume: '音量', mute: 'ミュート', fullscreen: '全画面', pip: 'ピクチャー・イン・ピクチャー', floatCaptions: 'フローティング字幕', floatMinimal: 'ミニマル表示', floatBackdrop: 'カバー背景', floatUnsupported: 'このブラウザはフローティング字幕に対応していません', floatFailed: 'フローティング字幕を開けませんでした', floatSmaller: '文字を小さく', floatLarger: '文字を大きく', floatWaiting: '字幕を待っています…', floatSafariHint: 'ピクチャー・イン・ピクチャーに字幕を表示します。スタイルはシステムの字幕設定に従います', floatFirefoxHint: 'ここにマウスを重ね、Firefox のピクチャー・イン・ピクチャーボタン（または動画を右クリック）で最前面に表示できます', nowPlaying: '再生中', upNext: '次に再生',
  noCaptions: '字幕はありません', storagePersistent: '自動削除されません', downloadFile: 'このファイルをダウンロード', downloadCaptionHint: 'Play の字幕データから再生成', downloadTexts: n => `字幕とテキストをダウンロード（${n} 件）`, downloadingFiles: n => `${n} 件をダウンロード中…`, downloadedFiles: n => `${n} 件をダウンロードしました`, downloadStarted: 'ダウンロードを開始しました', downloadFailed: 'ダウンロードに失敗しました。', downloadFailedCount: n => `${n} 件失敗`, storageEvictable: '容量不足時に削除される場合があります', importCaptions: '字幕を読み込む…', replaceCaptions: '読み込んだ字幕を置き換える…', captionsEarlier: '字幕を 0.5 秒早く', captionsLater: '字幕を 0.5 秒遅く', captionOffset: n => `${n > 0 ? '+' : ''}${n.toFixed(1)} 秒`, removeImported: '読み込んだ字幕を削除', importedRemoved: '作品の字幕に戻しました', captionsUnsupported: '字幕ファイルを認識できません（LRC・SRT・VTT・ASS に対応）。', captionsImported: n => `${n} 行の字幕を読み込みました`, importCaptionsBatch: 'トラックに字幕を読み込む…', captionsMatched: n => `${n} トラックに字幕を読み込みました`, captionsUnmatched: n => `${n} 個のファイルは同名のトラックがありません`, fromQueue: '再生元', local: '保存済み', streaming: 'オンライン',
  prevPage: '前のページ', nextPage: '次のページ', thumbnails: 'ページ一覧', readerSettings: 'ビューア設定', fit: 'フィット', fitScreen: '画面に合わせる', fitWidth: '幅に合わせる',
  protectedPages: '保護されたページは公式ビューアで開きます。', continueFrom: n => `${n} ページから続ける`, startOver: '最初から', finished: '読了',
  loading: '読み込み中…', error: 'エラーが発生しました', offlineMode: 'オフライン', confirm: 'OK', back: '戻る', returnToDLook: 'DLook に戻る', close2: '閉じる',
};

const ko = {
  ...en,
  playOrder: '순서대로 재생', playMode: '재생 모드',
  navigation: 'DLook 탐색', library: '라이브러리', mylist: '내 목록', playlist: '재생 목록', offline: '오프라인', settings: '설정',
  works: '작품', circles: '작가/서클', voices: '성우', all: '전체', audio: '음성', video: '동영상', comic: '만화', other: '기타',
  search: '검색', searchPlaceholder: '제목, 서클, 성우 또는 작품 번호', sort: '정렬', sortPurchased: '최근 구매순', sortPurchasedOld: '오래된 구매순',
  sortRelease: '발매일순', sortTitle: '제목순', sortCircle: '서클순', sortRecent: '최근 재생순', layout: '레이아웃', layoutGrid: '그리드', layoutList: '목록', genreFilter: '장르', genreAll: '모두 포함', genreAny: '하나라도 포함', genreApply: n => `선택 (${n}건)`, genreEmpty: '장르 정보가 없습니다', genreFailed: '장르를 불러오지 못했습니다', reset: '초기화',
  emptyLibrary: '라이브러리에 작품이 없습니다', emptyLibraryHint: '구매한 작품은 동기화 후 여기에 표시됩니다.', noResults: '일치하는 작품이 없습니다',
  syncing: (v, m) => m ? `동기화 중 ${v}/${m}` : '동기화 중…', synced: '라이브러리가 최신입니다', continue: '이어서', recent: '최근 재생',
  count: n => `작품 ${n}개`, items: n => `${n}개`, trackCount: n => `트랙 ${n}개`, hidden: '숨긴 작품', showHidden: '숨긴 작품 보기', more: '더 보기',
  listen: '재생', resume: '이어 듣기', watch: '재생', resumeWatch: '이어 보기', read: '읽기', resumeRead: '이어 읽기', open: '열기',
  files: '파일', details: '정보', circle: '서클', authors: '작가', cast: '성우', release: '발매일', purchasedOn: '구매일', type: '유형', fileSize: '크기',
  saveOffline: '오디오·동영상 저장', saved: '저장됨', saving: '저장 중…', pauseSaving: '저장 일시 중지', resumeSaving: '저장 계속하기',
  savedCount: (s, t) => `${t}개 중 ${s}개 저장됨`, addToList: '내 목록에 추가', inList: '내 목록에 있음', share: '공유', copied: '링크를 복사했습니다',
  hide: '작품 숨기기', unhide: '숨기기 해제', openOfficial: '공식 페이지에서 열기', viewInStore: 'DLsite 스토어에서 보기', zipDownload: 'ZIP 다운로드', playFolder: '이 폴더 재생', addToPlaylist: '재생 목록에 추가', retry: '다시 시도',
  newMylist: '내 목록 만들기', newPlaylist: '재생 목록 만들기', listName: '목록 이름', cancel: '취소', create: '만들기', rename: '이름 변경', save: '저장', delete: '삭제',
  deleteConfirm: t => `“${t}”을(를) 삭제할까요?`, playAll: '모두 재생', shuffle: '셔플 재생', edit: '편집', done: '완료', remove: '삭제',
  offlineEmpty: '온라인 상태에서 구매한 작품 페이지의 저장 버튼을 누르세요.', removeOffline: '저장 삭제', removeOfflineConfirm: t => `“${t}”의 저장 데이터를 삭제할까요?`,
  account: '계정', sync: '라이브러리 동기화', syncRequested: '라이브러리 동기화를 요청했습니다.', dlsite: 'DLsite로', help: '도움말', notifications: '알림',
  unread: '읽지 않은 알림', logout: '로그아웃', appearance: '모양', accent: '테마 색', blue: '파랑', pink: '분홍', mode: '모드', auto: '자동', light: '라이트', dark: '다크',
  themeBlue: '파란색 테마로 바꿨습니다.', themePink: '분홍색 테마로 바꿨습니다.',
  expand: '플레이어 펼치기', minimize: '플레이어 접기', close: '닫기', play: '재생', pause: '일시정지', previous: '이전 트랙', next: '다음 트랙', seek: '재생 위치',
  repeat: '반복', speed: '재생 속도', queue: '재생 대기열', captions: '자막', captionsOff: '끄기', captionsLyrics: '스크롤', captionsSingle: '한 줄', hideCaptionFiles: '트랙 자막 파일 숨기기', sleep: '취침 타이머', sleepOff: '꺼짐', minutes: n => `${n}분`, remaining: '남은 시간',
  cancelTimer: '타이머 취소', loading: '불러오는 중…', back: '뒤로', returnToDLook: 'DLook으로 돌아가기',
};

// Library categories, age filter, credits, series and video quality.
Object.assign(zhCN, {
  novel: '小说', game: '游戏', ageFilter: '年龄指定', ageAllAges: '全年龄向', r15: 'R15', r18: 'R18', genreSection: '分类',
  credits: '制作信息', creditAuthor: '作家', creditScenario: '剧本', creditIllust: '插画', creditVoice: '声优', creditMusic: '音乐',
  seriesAll: '查看全系列', seriesTitle: '系列作品', seriesEmpty: '没有该语言的作品', langAll: '全部语言', langJa: '日语', langHans: '简体中文', langHant: '繁體中文', langEn: 'English', langKo: '한국어', langOther: '其他语言',
  notPlayable: '这部作品不支持在 Play 上浏览', notPlayableHint: '游戏和软件需要下载后在电脑上运行。', openOfficialReader: '这本书需要用官方阅读器打开，已切换到官方页面，点击文件即可阅读。', notOwned: '未购买',
  select: '选择', selectAll: '全选', deselectAll: '取消全选', selectedCount: n => `已选 ${n} 部`, changeStatus: '观看状态', markCompleted: '标记为已看完', markUnwatched: '标记为未看',
  addedMany: (n, list) => `已将 ${n} 部作品加入「${list}」`, noAudioSelected: '播放列表只能添加音声作品', collectingTracks: n => `正在把 ${n} 部音声的曲目加入播放列表…`, addedTracks: (n, list) => `已将 ${n} 首曲目加入「${list}」`,
  addToPlaylistHint: n => `将 ${n} 部音声的全部曲目加入`, statusChanged: n => `已更改 ${n} 部作品的观看状态`, tags: '标签', viewFailed: '页面加载失败', reload: '重新加载', useOfficialUi: '使用官方界面', failedCount: n => `${n} 个失败`,
  quality: '清晰度', qualityAuto: '自动', qualityLocked: q => `已锁定 ${q}`, exitFullscreen: '退出全屏', played: '已播完',
});
Object.assign(zhTW, {
  novel: '小說', game: '遊戲', ageFilter: '年齡指定', ageAllAges: '全年齡向', genreSection: '分類',
  credits: '製作資訊', creditAuthor: '作家', creditScenario: '劇本', creditIllust: '插畫', creditVoice: '聲優', creditMusic: '音樂',
  seriesAll: '查看全系列', seriesTitle: '系列作品', seriesEmpty: '沒有該語言的作品', langAll: '全部語言', langJa: '日語', langHans: '簡體中文', langHant: '繁體中文', langEn: 'English', langKo: '한국어', langOther: '其他語言', r15: 'R15', r18: 'R18',
  notPlayable: '這部作品不支援在 Play 上瀏覽', notPlayableHint: '遊戲和軟體需要下載後在電腦上執行。', openOfficialReader: '這本書需要用官方閱讀器開啟，已切換到官方頁面，點擊檔案即可閱讀。', notOwned: '未購買',
  select: '選擇', selectAll: '全選', deselectAll: '取消全選', selectedCount: n => `已選 ${n} 部`, changeStatus: '觀看狀態', markCompleted: '標記為已看完', markUnwatched: '標記為未看',
  addedMany: (n, list) => `已將 ${n} 部作品加入「${list}」`, noAudioSelected: '播放清單只能加入音聲作品', collectingTracks: n => `正在把 ${n} 部音聲的曲目加入播放清單…`, addedTracks: (n, list) => `已將 ${n} 首曲目加入「${list}」`,
  addToPlaylistHint: n => `將 ${n} 部音聲的全部曲目加入`, statusChanged: n => `已變更 ${n} 部作品的觀看狀態`, tags: '標籤', viewFailed: '頁面載入失敗', reload: '重新載入', useOfficialUi: '使用官方介面', failedCount: n => `${n} 個失敗`,
  quality: '畫質', qualityAuto: '自動', qualityLocked: q => `已鎖定 ${q}`, exitFullscreen: '離開全螢幕', played: '已播完',
});
Object.assign(en, {
  novel: 'Novels', game: 'Games', ageFilter: 'Age rating', ageAllAges: 'All ages', r15: 'R15', r18: 'R18', genreSection: 'Genres',
  credits: 'Credits', creditAuthor: 'Author', creditScenario: 'Scenario', creditIllust: 'Illustration', creditVoice: 'Voice', creditMusic: 'Music',
  seriesAll: 'Show whole series', seriesTitle: 'Series', seriesEmpty: 'No works in this language', langAll: 'All languages', langJa: 'Japanese', langHans: 'Simplified Chinese', langHant: 'Traditional Chinese', langEn: 'English', langKo: 'Korean', langOther: 'Other languages',
  notPlayable: 'This work cannot be browsed on Play', notPlayableHint: 'Games and software run on a computer after downloading.', openOfficialReader: 'This book opens in the official reader. Switched to the official page: tap the file to read.', notOwned: 'Not owned',
  select: 'Select', selectAll: 'Select all', deselectAll: 'Deselect all', selectedCount: n => `${n} selected`, changeStatus: 'Watch status', markCompleted: 'Mark as finished', markUnwatched: 'Mark as unwatched',
  addedMany: (n, list) => `Added ${n} works to “${list}”`, noAudioSelected: 'Only audio works can go into a playlist', collectingTracks: n => `Adding the tracks of ${n} audio works…`, addedTracks: (n, list) => `Added ${n} tracks to “${list}”`,
  addToPlaylistHint: n => `Add every track of ${n} audio works`, statusChanged: n => `Updated the status of ${n} works`, tags: 'Tags', viewFailed: 'This page failed to load', reload: 'Reload', useOfficialUi: 'Use the official screen', failedCount: n => `${n} failed`,
  quality: 'Quality', qualityAuto: 'Auto', qualityLocked: q => `Locked to ${q}`, exitFullscreen: 'Exit full screen', played: 'Finished',
});
Object.assign(ja, {
  novel: 'ノベル', game: 'ゲーム', ageFilter: '年齢指定', ageAllAges: '全年齢', genreSection: 'ジャンル',
  credits: 'クレジット', creditAuthor: '作家', creditScenario: 'シナリオ', creditIllust: 'イラスト', creditVoice: '声優', creditMusic: '音楽',
  seriesAll: 'シリーズをすべて表示', seriesTitle: 'シリーズ作品', seriesEmpty: 'この言語の作品はありません', langAll: 'すべての言語', langJa: '日本語', langHans: '簡体中文', langHant: '繁体中文', langEn: '英語', langKo: '韓国語', langOther: 'その他の言語',
  notPlayable: 'この作品は Play で閲覧できません', notPlayableHint: 'ゲームやソフトはダウンロードしてパソコンで起動してください。', openOfficialReader: 'この本は公式ビューアで開きます。公式ページに切り替えました。ファイルをタップして読んでください。', notOwned: '未購入',
  select: '選択', selectAll: 'すべて選択', deselectAll: '選択解除', selectedCount: n => `${n} 件選択中`, changeStatus: '視聴状態', markCompleted: '視聴済みにする', markUnwatched: '未視聴にする',
  addedMany: (n, list) => `${n} 件を「${list}」に追加しました`, noAudioSelected: 'プレイリストには音声作品のみ追加できます', collectingTracks: n => `${n} 件の音声のトラックを追加しています…`, addedTracks: (n, list) => `${n} トラックを「${list}」に追加しました`,
  addToPlaylistHint: n => `${n} 件の音声の全トラックを追加`, statusChanged: n => `${n} 件の視聴状態を変更しました`, tags: 'ジャンル', viewFailed: 'ページを読み込めませんでした', reload: '再読み込み', useOfficialUi: '公式画面を使う', failedCount: n => `${n} 件失敗`,
  quality: '画質', qualityAuto: '自動', qualityLocked: q => `${q} に固定`, exitFullscreen: '全画面を終了', played: '再生済み',
});
Object.assign(ko, {
  novel: '소설', game: '게임', ageFilter: '연령 등급', ageAllAges: '전연령', genreSection: '장르',
  credits: '제작 정보', creditAuthor: '작가', creditScenario: '시나리오', creditIllust: '일러스트', creditVoice: '성우', creditMusic: '음악',
  seriesAll: '시리즈 전체 보기', seriesTitle: '시리즈 작품', seriesEmpty: '이 언어의 작품이 없습니다', langAll: '모든 언어', langJa: '일본어', langHans: '중국어(간체)', langHant: '중국어(번체)', langEn: '영어', langKo: '한국어', langOther: '기타 언어',
  notPlayable: '이 작품은 Play에서 볼 수 없습니다', notPlayableHint: '게임과 소프트웨어는 다운로드 후 PC에서 실행하세요.', openOfficialReader: '이 책은 공식 뷰어로 열립니다. 공식 페이지로 전환했으니 파일을 눌러 읽으세요.', notOwned: '미구매',
  select: '선택', selectAll: '전체 선택', deselectAll: '선택 해제', selectedCount: n => `${n}개 선택됨`, changeStatus: '시청 상태', markCompleted: '시청 완료로 표시', markUnwatched: '미시청으로 표시',
  addedMany: (n, list) => `${n}개 작품을 「${list}」에 추가했습니다`, noAudioSelected: '플레이리스트에는 음성 작품만 추가할 수 있습니다', collectingTracks: n => `음성 ${n}개의 트랙을 추가하는 중…`, addedTracks: (n, list) => `${n}개 트랙을 「${list}」에 추가했습니다`,
  addToPlaylistHint: n => `음성 ${n}개의 모든 트랙 추가`, statusChanged: n => `${n}개 작품의 시청 상태를 변경했습니다`, tags: '태그', viewFailed: '페이지를 불러오지 못했습니다', reload: '새로고침', useOfficialUi: '공식 화면 사용', failedCount: n => `${n}개 실패`,
  quality: '화질', qualityAuto: '자동', qualityLocked: q => `${q} 고정`, exitFullscreen: '전체 화면 종료', played: '재생 완료',
});

const dictionaries = { 'zh-cn': zhCN, zh: zhCN, 'zh-tw': zhTW, 'zh-hk': zhTW, ja, en, ko };
let current = en;
let language = 'en';
const listeners = new Set();

/** A language tag ('zh-CN', 'ja', 'zh_TW'…) to one of DLook's languages. */
export function fromTag(tag) {
  const raw = String(tag || 'en').toLowerCase().replaceAll('_', '-');
  if (raw.startsWith('zh')) return /tw|hk|hant/.test(raw) ? 'zh-tw' : 'zh-cn';
  const base = raw.split('-')[0];
  return dictionaries[base] ? base : 'en';
}

// DLsite Play's own choice (i18n chunk of play.dlsite.com): the `locale` cookie that
// www.dlsite.com's language switch writes, then navigator.language(s), matched exactly
// against this table; nothing matching means English.
const SITE_LOCALES = { en: 'en', 'en-us': 'en', ja: 'ja', 'ja-jp': 'ja', 'zh-cn': 'zh-cn', 'zh-hans-cn': 'zh-cn', 'zh-tw': 'zh-tw', 'zh-hant-tw': 'zh-tw', ko: 'ko', 'ko-kr': 'ko' };
function cookie(name) {
  for (const part of document.cookie.split(';')) {
    const [key, ...value] = part.trim().split('=');
    if (key === name) { try { return decodeURIComponent(value.join('=')); } catch { return value.join('='); } }
  }
  return '';
}
export function siteLanguage() {
  for (const candidate of [cookie('locale'), navigator.language, ...(navigator.languages ?? [])]) {
    const match = candidate && SITE_LOCALES[candidate.toLowerCase().replace('_', '-')];
    if (match) return match;
  }
  return 'en';
}

/**
 * On dlsite.com, decide like DLsite Play does instead of reading <html lang>: the page is
 * served as lang="ja" and Play only corrects it once its own i18n has started, which can
 * happen after DLook has read it (seen on Firefox for Android). Elsewhere (the extension's
 * offline page, the dev harness) <html lang> is the source.
 */
export function detect() {
  if (/(?:^|\.)dlsite\.com$/.test(location.hostname)) return siteLanguage();
  return fromTag(document.documentElement.lang || navigator.language);
}

export function setLanguage(next) {
  if (next === language && current) return;
  language = next;
  current = dictionaries[next] ?? en;
  for (const listener of listeners) listener(next);
}

export const lang = () => language;
export const onLanguage = listener => { listeners.add(listener); return () => listeners.delete(listener); };

/** Translates a key; function entries receive the extra arguments. */
export function t(key, ...args) {
  const value = current[key] ?? en[key] ?? zhCN[key] ?? key;
  return typeof value === 'function' ? value(...args) : value;
}

/** Picks a localized name from DLsite's { ja_JP, zh_CN, en_US, ... } objects. */
export function localized(value) {
  if (!value) return '';
  if (typeof value === 'string') return value;
  const locale = { 'zh-cn': ['zh_CN', 'zh_TW'], 'zh-tw': ['zh_TW', 'zh_CN'], ja: ['ja_JP'], ko: ['ko_KR'], en: ['en_US'] }[language] ?? ['en_US'];
  for (const key of [...locale, 'ja_JP', 'en_US']) if (value[key]) return value[key];
  return Object.values(value).find(Boolean) ?? '';
}

setLanguage(detect());
